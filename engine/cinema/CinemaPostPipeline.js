import * as THREE from "../../three.module.js";
import { EffectComposer } from "../vendor/three-addons.js";
import { RenderPass } from "../vendor/three-addons.js";
import { GTAOPass } from "../vendor/three-addons.js";
import { UnrealBloomPass } from "../vendor/three-addons.js";
import { ShaderPass } from "../vendor/three-addons.js";
import { OutputPass } from "../vendor/three-addons.js";
import { SMAAPass } from "../vendor/three-addons.js";
import {
  CINEMA_LOOK_PRESETS,
  QUALITY_TIER_PROFILES
} from "./cinemaPresets.js";
class SafeGTAOPass extends GTAOPass {
  _hiddenCache = new WeakMap();
  _getHiddenNodes(scene) {
    const childCount = scene.children.length;
    const cached = this._hiddenCache.get(scene);
    if (cached && cached.childCount === childCount) return cached.nodes;
    const nodes = [];
    scene.traverse((obj) => {
      if (obj.userData?.isVolumetric || obj.userData?.isLightGizmo || obj.name === "rc_skydome" || obj.name === "rb_skydome") {
        nodes.push(obj);
      }
    });
    this._hiddenCache.set(scene, { childCount, nodes });
    return nodes;
  }
  render(renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
    const nodes = this._getHiddenNodes(this.scene);
    const hidden = [];
    for (let i = 0; i < nodes.length; i++) {
      const obj = nodes[i];
      if (obj.visible) {
        obj.visible = false;
        hidden.push(obj);
      }
    }
    try {
      super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    } finally {
      for (let i = 0; i < hidden.length; i++) hidden[i].visible = true;
    }
  }
}
const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uCameraNear: { value: 0.08 },
    uCameraFar: { value: 180 },
    uFocusDist: { value: 2.8 },
    uDofStrength: { value: 0.34 },
    uDofEnabled: { value: 1 },
    uDofTaps: { value: 12 },
    uContrast: { value: 1.18 },
    uSaturation: { value: 1.08 },
    uTemperature: { value: 0.06 },
    uShadowTint: { value: new THREE.Color(0.88, 0.95, 1.08) },
    uHighlightTint: { value: new THREE.Color(1.08, 1.01, 0.91) },
    uVignette: { value: 0.34 },
    uChromatic: { value: 12e-4 },
    uGrainStrength: { value: 0.036 },
    uTime: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    #include <packing>
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 uResolution;
    uniform float uCameraNear;
    uniform float uCameraFar;
    uniform float uFocusDist;
    uniform float uDofStrength;
    uniform float uDofEnabled;
    uniform int uDofTaps;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uTemperature;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uGrainStrength;
    uniform float uTime;
    varying vec2 vUv;

    float getLinearDepth(vec2 uv) {
      float fragCoordZ = texture2D(tDepth, uv).x;
      float viewZ = perspectiveDepthToViewZ(fragCoordZ, uCameraNear, uCameraFar);
      return -viewZ;
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);

      // 1. \u0130nce sinema lens kenar kromatik sapmas\u0131
      vec3 baseCol;
      if (uChromatic > 0.00005) {
        vec2 caOff = centered * uChromatic * (0.6 + r2 * 2.4);
        baseCol.r = texture2D(tDiffuse, clamp(vUv + caOff, 0.001, 0.999)).r;
        baseCol.g = texture2D(tDiffuse, vUv).g;
        baseCol.b = texture2D(tDiffuse, clamp(vUv - caOff, 0.001, 0.999)).b;
      } else {
        baseCol = texture2D(tDiffuse, vUv).rgb;
      }

      vec3 col = baseCol;

      // 2. Derinlik Tabanl\u0131 Sinematik Bokeh Alan Derinli\u011Fi (DOF)
      if (uDofEnabled > 0.5 && uDofStrength > 0.01) {
        float depth = getLinearDepth(vUv);
        // Odak b\xF6lgesi: karakterin y\xFCz\xFCn\xFC/g\xF6vdesini keskin tutan g\xFCvenli odak aral\u0131\u011F\u0131
        float relDist = abs(depth - uFocusDist) / max(uFocusDist * 0.65, 0.85);
        // \xD6n plandaki objeler hafif, arka plan ise sinematik olarak daha belirgin bulan\u0131kla\u015F\u0131r
        float coc = smoothstep(0.24, 1.35, relDist) * uDofStrength;
        // Arka plan derinliklerinde bokeh daha kremsi
        if (depth > uFocusDist * 1.15) {
          coc *= 1.25;
        }
        coc = clamp(coc, 0.0, 1.0);

        if (coc > 0.015) {
          // Alt\u0131n a\xE7\u0131 sarmal Poisson diski (en fazla 16 \xF6rnek, h\u0131zl\u0131 ve p\xFCr\xFCzs\xFCz dairesel bokeh)
          float maxRadius = (3.5 + coc * 11.5);
          vec3 acc = col * 1.4;
          float wSum = 1.4;
          const float GOLDEN = 2.39996323;
          for (int i = 1; i <= 16; i++) {
            if (i > uDofTaps) break;
            float fi = float(i);
            float rad = sqrt(fi / float(uDofTaps)) * maxRadius;
            float ang = fi * GOLDEN;
            vec2 off = vec2(cos(ang), sin(ang)) * rad * texel;
            vec2 sUv = clamp(vUv + off, 0.002, 0.998);
            float sDepth = getLinearDepth(sUv);
            // Keskin \xF6n plandaki \xF6znenin arka plana s\u0131zmas\u0131n\u0131 \xF6nle
            float fgGuard = (sDepth < uFocusDist * 0.92 && depth > uFocusDist * 1.08) ? 0.15 : 1.0;
            vec3 sCol = texture2D(tDiffuse, sUv).rgb;
            // Parlak bokeh noktalar\u0131na hafif vurgu
            float hiBoost = 1.0 + smoothstep(0.85, 2.2, max(sCol.r, max(sCol.g, sCol.b))) * 0.45;
            float w = fgGuard * hiBoost;
            acc += sCol * w;
            wSum += w;
          }
          col = mix(col, acc / wSum, coc);
        }
      }

      // 3. Sinematik Renk S\u0131cakl\u0131\u011F\u0131 (Lineer uzayda do\u011Fal beyaz dengesi)
      col.r *= (1.0 + uTemperature * 0.42);
      col.g *= (1.0 + uTemperature * 0.06);
      col.b *= (1.0 - uTemperature * 0.44);

      // 4. Split-Toning (G\xF6lgelerde sinematik so\u011Fuk derinlik, parlak alanlarda s\u0131cak film vurgusu)
      float luma = dot(max(col, vec3(0.0)), vec3(0.2126, 0.7152, 0.0722));
      float shadowMask = 1.0 - smoothstep(0.02, 0.42, luma);
      float hiMask = smoothstep(0.32, 1.15, luma);
      col *= mix(vec3(1.0), uShadowTint, shadowMask * 0.65);
      col *= mix(vec3(1.0), uHighlightTint, hiMask * 0.55);

      // 5. Filmik S-E\u011Frisi Kontrast (lineer orta gri 0.18 etraf\u0131nda derin kontrast!)
      col = max(col, vec3(0.0));
      vec3 midPivot = vec3(0.18);
      col = midPivot * pow(max(col / midPivot, vec3(0.0001)), vec3(uContrast));

      // 6. Doygunluk
      float luma2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma2), col, uSaturation);

      // 7. Sinematik Vinyet
      vec2 vigUv = centered * vec2(1.05, 1.16);
      float vig = 1.0 - dot(vigUv, vigUv) * uVignette * 2.15;
      col *= clamp(vig, 0.42, 1.0);

      // 8. \u0130nce Organik 35mm Film Greni (Alg\u0131sal parlakl\u0131k \xF6l\xE7ekli \u2014 koyu siyahlar\u0131 asla griye \xE7evirmez!)
      if (uGrainStrength > 0.001) {
        float seed = fract(uTime * 17.31);
        float n = hash12(vUv * uResolution + seed * 1000.0) - 0.5;
        // Lineer uzayda ger\xE7ek film greni sinyal seviyesiyle orant\u0131l\u0131d\u0131r (s\u0131f\u0131r siyah g\xFCr\xFClt\xFCs\xFC!)
        float perceptualScale = (0.04 + 0.96 * smoothstep(0.015, 0.28, luma2)) * 0.14;
        col *= (1.0 + n * uGrainStrength * 1.8 * smoothstep(0.02, 0.25, luma2));
        col += vec3(n * uGrainStrength * perceptualScale);
      }

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `
};
const TransitionShader = {
  uniforms: {
    tA: { value: null },
    tB: { value: null },
    uMix: { value: 0 },
    // 0: dissolve, 1: whip_left, 2: flash, 3: whip_right, 4: whip_up, 5: zoom_in, 6: zoom_out, 7: cut_punch
    uMode: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tA;
    uniform sampler2D tB;
    uniform float uMix;
    uniform int uMode;
    varying vec2 vUv;

    void main() {
      float p = clamp(uMix, 0.0, 1.0);
      vec3 col;

      if (uMode == 1 || uMode == 3 || uMode == 4) {
        vec2 dir = uMode == 1 ? vec2(1.0, 0.0)
                 : uMode == 3 ? vec2(-1.0, 0.0)
                 : vec2(0.0, 1.0);
        float blurAmt = sin(p * 3.14159265) * 0.095;
        vec2 shiftA = vUv + dir * p;
        vec2 shiftB = vUv - dir * (1.0 - p);
        float proj = abs(dir.x) > 0.5
          ? (dir.x > 0.0 ? 1.0 - vUv.x : vUv.x)
          : (1.0 - vUv.y);
        float seam = smoothstep(p - 0.18, p + 0.18, proj);
        vec3 accA = vec3(0.0);
        vec3 accB = vec3(0.0);
        for (int k = -3; k <= 3; k++) {
          vec2 off = dir * (float(k) / 3.0) * blurAmt;
          accA += texture2D(tA, clamp(shiftA + off, 0.002, 0.998)).rgb;
          accB += texture2D(tB, clamp(shiftB + off, 0.002, 0.998)).rgb;
        }
        col = mix(accB / 7.0, accA / 7.0, seam);
      } else if (uMode == 5 || uMode == 6) {
        float dirSign = uMode == 5 ? 1.0 : -1.0;
        float scaleA = dirSign > 0.0 ? (1.0 + p * 0.80) : max(0.38, 1.0 - p * 0.42);
        float scaleB = dirSign > 0.0 ? max(0.38, 0.58 + p * 0.42) : (1.52 - p * 0.52);
        vec2 zUvA = (vUv - 0.5) / scaleA + 0.5;
        vec2 zUvB = (vUv - 0.5) / scaleB + 0.5;
        vec3 cA = texture2D(tA, clamp(zUvA, 0.002, 0.998)).rgb;
        vec3 cB = texture2D(tB, clamp(zUvB, 0.002, 0.998)).rgb;
        col = mix(cA, cB, smoothstep(0.14, 0.86, p));
      } else if (uMode == 2) {
        vec3 cA = texture2D(tA, vUv).rgb;
        vec3 cB = texture2D(tB, vUv).rgb;
        col = mix(cA, cB, smoothstep(0.25, 0.75, p)) + vec3(sin(p * 3.14159265) * 0.65);
      } else if (uMode == 7) {
        float punch = sin((1.0 - p) * 3.14159265) * 0.045;
        vec2 pUv = (vUv - 0.5) / (1.0 + punch) + 0.5;
        col = texture2D(tB, clamp(pUv, 0.002, 0.998)).rgb;
      } else {
        vec3 cA = texture2D(tA, vUv).rgb;
        vec3 cB = texture2D(tB, vUv).rgb;
        col = mix(cA, cB, p);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `
};
// In fast mode GTAO is absent. Sampling a fixed depth texture can create
// a WebGL feedback loop when that target is also the destination.
class CinemaGradePass extends ShaderPass {
  render(renderer, write, read, ...args) {
    this.uniforms.tDepth.value = read.depthTexture;
    super.render(renderer, write, read, ...args);
  }
}

class CinemaPostPipeline {
  renderer;
  scene;
  camera;
  composer;
  renderPass;
  gtaoPass;
  bloomPass;
  gradePass;
  outputPass;
  smaaPass;
  depthTexture;
  blitScene;
  blitCamera;
  blitMat;
  transitionScene;
  transitionMat;
  transTargetA = null;
  transTargetB = null;
  width = 360;
  height = 640;
  qualityTier = "balanced";
  constructor(renderer, scene, camera, width = 360, height = 640) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.width = Math.max(16, Math.round(width));
    this.height = Math.max(16, Math.round(height));
    this.depthTexture = new THREE.DepthTexture(this.width, this.height, THREE.UnsignedIntType);
    const rt = new THREE.WebGLRenderTarget(this.width, this.height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthTexture: this.depthTexture
    });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.renderToScreen = false;
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);
    this.gtaoPass = new SafeGTAOPass(scene, camera, this.width, this.height);
    this.gtaoPass.output = GTAOPass.OUTPUT.Default;
    this.gtaoPass.blendIntensity = 0.85;
    this.gtaoPass.updateGtaoMaterial({
      radius: 0.42,
      distanceExponent: 1.45,
      thickness: 0.95,
      scale: 1.05,
      samples: 12
    });
    this.gtaoPass.updatePdMaterial({
      lumaPhi: 8,
      depthPhi: 2,
      normalPhi: 3,
      radius: 6,
      samples: 12
    });
    this.composer.addPass(this.gtaoPass);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.34,
      0.52,
      0.92
    );
    this.composer.addPass(this.bloomPass);
    this.gradePass = new CinemaGradePass(CinemaGradeShader);
    this.gradePass.uniforms.uResolution.value.set(this.width, this.height);
    this.composer.addPass(this.gradePass);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
    this.smaaPass = new SMAAPass();
    this.composer.addPass(this.smaaPass);
    this.blitScene = new THREE.Scene();
    this.blitCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.blitMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        varying vec2 vUv;
        void main() {
          gl_FragColor = texture2D(tDiffuse, vUv);
        }
      `,
      depthTest: false,
      depthWrite: false
    });
    this.blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blitMat));
    this.transitionScene = new THREE.Scene();
    this.transitionMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(TransitionShader.uniforms),
      vertexShader: TransitionShader.vertexShader,
      fragmentShader: TransitionShader.fragmentShader,
      depthTest: false,
      depthWrite: false
    });
    this.transitionScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.transitionMat));
    this.setQualityTier("balanced");
  }
  setScene(scene) {
    this.scene = scene;
    this.renderPass.scene = scene;
    this.gtaoPass.scene = scene;
  }
  setCamera(camera) {
    this.camera = camera;
    this.renderPass.camera = camera;
    this.gtaoPass.camera = camera;
    this.gradePass.uniforms.uCameraNear.value = camera.near;
    this.gradePass.uniforms.uCameraFar.value = camera.far;
  }
  setQualityTier(tier) {
    this.qualityTier = tier;
    const profile = QUALITY_TIER_PROFILES[tier] || QUALITY_TIER_PROFILES.balanced;
    this.gtaoPass.enabled = profile.enableGtao;
    this.gtaoPass.updateGtaoMaterial({ samples: profile.gtaoSamples });
    this.gtaoPass.updatePdMaterial({ samples: profile.pdSamples ?? 6 });
    this.smaaPass.enabled = profile.enableSmaa;
    this.gradePass.uniforms.uDofTaps.value = profile.dofTaps;
    this.setSize(this.width, this.height);
  }
  getQualityTier() {
    return this.qualityTier;
  }
  setSize(width, height, forcePixelRatio) {
    const w = Math.max(16, Math.round(width));
    const h = Math.max(16, Math.round(height));
    this.width = w;
    this.height = h;
    const profile = QUALITY_TIER_PROFILES[this.qualityTier] || QUALITY_TIER_PROFILES.balanced;
    const pr = typeof forcePixelRatio === "number" ? forcePixelRatio : Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    const pw = Math.max(16, Math.round(w * pr));
    const ph = Math.max(16, Math.round(h * pr));
    if (this.depthTexture.image.width !== pw || this.depthTexture.image.height !== ph) {
      this.depthTexture.dispose();
      this.depthTexture = new THREE.DepthTexture(pw, ph, THREE.UnsignedIntType);
      this.composer.renderTarget1.depthTexture = this.depthTexture;
    }
    const gtaoW = Math.max(32, Math.round(pw * profile.gtaoScale));
    const gtaoH = Math.max(32, Math.round(ph * profile.gtaoScale));
    this.gtaoPass.setSize(gtaoW, gtaoH);
    const bloomScale = profile.bloomScale ?? 0.5;
    this.bloomPass.setSize(Math.max(32, Math.round(pw * bloomScale)), Math.max(32, Math.round(ph * bloomScale)));
    this.gradePass.uniforms.uResolution.value.set(pw, ph);
  }
  applyCinemaSettings(settings, focusDistance, localTime) {
    const preset = CINEMA_LOOK_PRESETS[settings.look] || CINEMA_LOOK_PRESETS.dramatic_film;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = settings.exposure;
    const bloomStr = Number(settings.bloomStrength || 0);
    this.bloomPass.enabled = bloomStr > 1e-3;
    this.bloomPass.strength = bloomStr;
    this.bloomPass.threshold = preset.bloomThreshold;
    this.bloomPass.radius = 0.36;
    const u = this.gradePass.uniforms;
    u.uCameraNear.value = this.camera.near;
    u.uCameraFar.value = this.camera.far;
    u.uFocusDist.value = Math.max(0.5, focusDistance);
    u.uDofEnabled.value = settings.dofEnabled ? 1 : 0;
    u.uDofStrength.value = settings.dofEnabled ? settings.dofStrength : 0;
    u.uContrast.value = settings.contrast;
    u.uSaturation.value = settings.saturation;
    u.uTemperature.value = settings.temperature;
    u.uShadowTint.value.setRGB(
      preset.shadowTint[0],
      preset.shadowTint[1],
      preset.shadowTint[2]
    );
    u.uHighlightTint.value.setRGB(
      preset.highlightTint[0],
      preset.highlightTint[1],
      preset.highlightTint[2]
    );
    u.uVignette.value = settings.vignetteStrength;
    u.uChromatic.value = preset.chromaticAberration;
    u.uGrainStrength.value = settings.filmGrainEnabled ? settings.filmGrainStrength : 0;
    u.uTime.value = localTime;
  }
  /**
   * Aktif kameradan tam post-processing hattını çalıştırıp sonucu ekrandaki hedef dikdörtgene çizer.
   */
  renderToViewportRect(canvasW, canvasH, rect) {
    this.renderer.setScissorTest(false);
    this.composer.render();
    this.blitMat.uniforms.tDiffuse.value = this.composer.readBuffer.texture;
    const prevTM = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setRenderTarget(null);
    if (rect) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, canvasW, canvasH);
      this.renderer.setClearColor(724500, 1);
      this.renderer.clear();
      const yBottom = canvasH - (rect.y + rect.height);
      this.renderer.setScissorTest(true);
      this.renderer.setScissor(rect.x, yBottom, rect.width, rect.height);
      this.renderer.setViewport(rect.x, yBottom, rect.width, rect.height);
      this.renderer.render(this.blitScene, this.blitCamera);
      this.renderer.setScissorTest(false);
    } else {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, canvasW, canvasH);
      this.renderer.render(this.blitScene, this.blitCamera);
    }
    this.renderer.toneMapping = prevTM;
  }
  /**
   * Mevcut post-işlenmiş kareyi geçiş buffer'ına (slot 'A' veya 'B') kopyalar.
   * fastTransition=true iken hızlı whip/zoom geçiş karelerinde çift GTAO darboğazını önler.
   */
  captureSlotForTransition(slot, width, height, fastTransition = false) {
    const ensureRT = (existing) => {
      if (existing && existing.width === width && existing.height === height) return existing;
      existing?.dispose();
      return new THREE.WebGLRenderTarget(width, height, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType
      });
    };
    if (slot === "A") this.transTargetA = ensureRT(this.transTargetA);
    else this.transTargetB = ensureRT(this.transTargetB);
    const target = slot === "A" ? this.transTargetA : this.transTargetB;
    const prevGtao = this.gtaoPass.enabled;
    if (fastTransition && prevGtao) {
      this.gtaoPass.enabled = false;
    }
    try {
      this.renderer.setScissorTest(false);
      this.composer.render();
      this.blitMat.uniforms.tDiffuse.value = this.composer.readBuffer.texture;
      const prevTM = this.renderer.toneMapping;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setRenderTarget(target);
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.render(this.blitScene, this.blitCamera);
      this.renderer.setRenderTarget(null);
      this.renderer.toneMapping = prevTM;
    } finally {
      this.gtaoPass.enabled = prevGtao;
    }
  }
  /**
   * Slot A ve Slot B'yi belirtilen geçiş modu ve ilerleme (0..1) ile ana canvas'a çizer.
   */
  renderTransitionBlit(mode, mix, width, height) {
    if (!this.transTargetA || !this.transTargetB) return;
    const modeMap = {
      cut: 0,
      dissolve: 0,
      whip_left: 1,
      flash: 2,
      whip_right: 3,
      whip_up: 4,
      zoom_in: 5,
      zoom_out: 6,
      cut_punch: 7
    };
    this.transitionMat.uniforms.tA.value = this.transTargetA.texture;
    this.transitionMat.uniforms.tB.value = this.transTargetB.texture;
    this.transitionMat.uniforms.uMix.value = mix;
    this.transitionMat.uniforms.uMode.value = modeMap[mode] ?? 0;
    const prevTM = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setRenderTarget(null);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, width, height);
    this.renderer.render(this.transitionScene, this.blitCamera);
    this.renderer.toneMapping = prevTM;
  }
  dispose() {
    this.composer.dispose();
    this.gtaoPass.dispose();
    this.bloomPass.dispose();
    this.depthTexture.dispose();
    this.blitMat.dispose();
    this.transitionMat.dispose();
    this.transTargetA?.dispose();
    this.transTargetB?.dispose();
  }
}
export {
  CinemaPostPipeline
};
