// engine/cinema/CinemaDirector.js — GünCut Otonom Sinema Yönetmeni (AgX + HDRI + GTAO + Bloom + Bokeh + SMAA + GPU Geçişler + Kadraj Koruyucu + HyperFrames Köprüsü)
import * as THREE from '../../three.module.js';
import { RectAreaLightUniformsLib } from '../vendor/three-addons.js';
import { CinemaPostPipeline } from './CinemaPostPipeline.js';
import { QUALITY_TIER_PROFILES, resolveSceneCinema } from './cinemaPresets.js';
import {
  getImmediateFallbackEnv,
  loadHdriEnvironment,
  waitAllPendingTextures,
} from './pbrTextures.js';
import { updateVolumetricsInGroup } from './volumetrics.js';
import { waitAllSceneAssets } from './SceneFactory.js';
import { CaptionOverlay } from '../captions.js';
import { DEFAULT_STYLE, getStylePreset } from '../styles.js';

let _rectAreaReady = false;
const _scratchInvCam = new THREE.Matrix4();
const _scratchTopLocal = new THREE.Vector3();
const _scratchHeadLocal = new THREE.Vector3();
const _scratchCamBack = new THREE.Vector3();

function whipEase(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
}

function isVisibleInHierarchy(obj) {
  let p = obj;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return true;
}

/**
 * GünCut Sinema Yönetmeni:
 * - Deterministik timeline & shot sözleşmesi (`addShot`, `renderAt`, `mount('main')`)
 * - Tüm 3B shot'ları GünCut CinemaPostPipeline (AgX + HDRI + SafeGTAO + UnrealBloom + Depth Bokeh + Filmic Grade + SMAA) ile işler
 * - Sahne geçişlerini GPU TransitionShader ile (whip_left/right/up, zoom_in/out, dissolve, flash, cut_punch, cut) yapar
 * - `CaptionOverlay` altyazılarını ve opsiyonel Canvas2D katmanlarını destekler
 * - `await director.prepare()` ile Frame 0 öncesi tüm HDRI, PBR doku, GLB, font ve WebGL shader'ların derlenmesini garanti eder
 */
export class CinemaDirector {
  constructor(opts = {}) {
    if (!_rectAreaReady) {
      RectAreaLightUniformsLib.init();
      _rectAreaReady = true;
    }

    const preset = getStylePreset(opts.style || DEFAULT_STYLE);
    const cCfg = preset.captions;

    const {
      root = document.getElementById('root'),
      width = 1080,
      height = 1920,
      captions = [],
      captionOptions = {},
      qualityTier = 'balanced',
      framingGuard = true,
    } = opts;

    this.style = preset.id;
    this.stylePreset = preset;
    this.root = root;
    this.width = width;
    this.height = height;
    this.qualityTier = qualityTier;
    this.enableFramingGuard = framingGuard !== false;
    this.shots = [];
    this._loadedHdriScenes = new WeakSet();
    this._sceneRigCache = new WeakMap();
    this._gizmosHiddenScenes = new WeakSet();
    this._lastRenderedTime = NaN;
    this._rafId = null;

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'rc-stage';
    this.canvas.setAttribute('data-layout-allow-overflow', 'true');
    this.canvas.width = width;
    this.canvas.height = height;
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      display: 'block',
      zIndex: '1',
    });
    this.root.appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false, // SMAA + EffectComposer post-pipeline devralır
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // Yazılımsal WebGL (SwiftShader / llvmpipe / Basic Render Driver) tespiti:
    // Ağır GTAO/SMAA geçişlerinin 20-40sn/kare kasma yapmasını önlemek için otomatik 'fast' profile geçer.
    this.isSoftwareRenderer = false;
    try {
      const gl = this.renderer.getContext();
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
      const rInfo = String(
        (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER)) || ''
      );
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rInfo)) {
        this.isSoftwareRenderer = true;
        if (!opts.allowSoftwareUltra && this.qualityTier !== 'fast') {
          this.qualityTier = 'fast';
        }
      }
    } catch {
      // Ignore WebGL info lookup failure
    }

    this._dummyScene = new THREE.Scene();
    this._dummyCam = new THREE.PerspectiveCamera(45, width / height, 0.08, 160);

    this.pipeline = new CinemaPostPipeline(
      this.renderer,
      this._dummyScene,
      this._dummyCam,
      width,
      height
    );
    this.pipeline.setQualityTier(this.qualityTier);
    this.pipeline.setSize(width, height, 1);

    this.captions = new CaptionOverlay(this.root, captions, {
      ...cCfg,
      ...captionOptions,
    });
  }

  addShot(shot) {
    const dCfg = this.stylePreset.director;
    const fadeIn = shot.fadeIn !== undefined ? shot.fadeIn : (this.shots.length === 0 ? 0 : dCfg.defaultFadeIn);
    const fadeMode = shot.fadeMode || (fadeIn > 0 ? dCfg.defaultFadeMode : 'cut');
    const environment = shot.environment || shot.scene?.userData?.environmentId || 'gunduz_studio_clean';
    const cinema = { ...resolveSceneCinema(environment, shot.cinema) };
    if (this.style === 'realistic_3d' && shot.role !== 'narrator' && !shot.cinema?.look) {
      Object.assign(cinema, {
        bloomStrength: 0.09, saturation: 1.01, contrast: 1.06,
        filmGrainStrength: 0.009, vignetteStrength: 0.17, dofStrength: 0.18,
      }, shot.cinema);
    }

    this.shots.push({
      ...shot,
      fadeIn,
      fadeMode,
      environment,
      cinema,
      cutPunch: shot.cutPunch !== undefined ? shot.cutPunch : (fadeMode === 'cut_punch' ? 0.045 : 0),
    });
    return this;
  }

  _applyQualityShadowBudget(scene) {
    const profile = QUALITY_TIER_PROFILES[this.qualityTier] || QUALITY_TIER_PROFILES.balanced;
    const maxShadow = profile.shadowMapSize || 1024;
    scene.traverse((obj) => {
      if (obj.isLight && obj.castShadow && obj.shadow?.mapSize) {
        if (obj.shadow.mapSize.x > maxShadow || obj.shadow.mapSize.y > maxShadow) {
          obj.shadow.mapSize.set(maxShadow, maxShadow);
          if (obj.shadow.map) {
            obj.shadow.map.dispose();
            obj.shadow.map = null;
          }
        }
      }
      if (obj.userData?.isLightGizmo) {
        obj.visible = false;
      }
    });
    this._gizmosHiddenScenes.add(scene);
  }

  _getSceneRigs(scene) {
    const childCount = scene.children.length;
    const cached = this._sceneRigCache.get(scene);
    if (cached && cached.childCount === childCount) return cached.rigs;
    const rigs = [];
    scene.traverse((obj) => {
      if (obj.userData?.rcRig && typeof obj.userData.rcRig.getFramingAnchorsWorld === 'function') {
        rigs.push({ obj, rig: obj.userData.rcRig });
      }
    });
    this._sceneRigCache.set(scene, { childCount, rigs });
    return rigs;
  }

  /**
   * Frame 0 öncesinde tüm shot'ların HDRI ortam haritalarını, PBR dokularını,
   * Sculta/GLB modellerini, gölge bütçesini, fontları ve WebGL shader'larını eksiksiz hazırlar.
   */
  async prepare() {
    const assetTasks = [];
    const seenScenes = new Set();

    for (const shot of this.shots) {
      if (!shot.scene || seenScenes.has(shot.scene)) continue;
      seenScenes.add(shot.scene);
      shot.scene.traverse((node) => {
        if (node.userData.rigReady) assetTasks.push(node.userData.rigReady);
      });
      const hdriId = shot.hdri || shot.scene.userData?.hdriId || 'warm_interior';
      if (!shot.scene.environment) {
        shot.scene.environment = getImmediateFallbackEnv(this.renderer);
      }
      assetTasks.push(
        loadHdriEnvironment(this.renderer, hdriId).then((envTex) => {
          shot.scene.environment = envTex;
          this._loadedHdriScenes.add(shot.scene);
        })
      );
    }

    await Promise.all([
      ...assetTasks,
      waitAllSceneAssets(),
      waitAllPendingTextures(),
      document.fonts?.ready || Promise.resolve(),
    ]);

    // Kalite profili gölge haritası boyutlarını uygula, sahne önbelleğini kur ve shader'ları ön-derle
    // (sahne geçişlerinde ilk kare donmasını/takılmasını tamamen ortadan kaldırır!)
    const compiledScenes = new Set();
    for (const shot of this.shots) {
      if (!shot.scene || !shot.camera || compiledScenes.has(shot.scene)) continue;
      compiledScenes.add(shot.scene);
      this._applyQualityShadowBudget(shot.scene);
      this._getSceneRigs(shot.scene);
      try {
        this.renderer.compile(shot.scene, shot.camera);
      } catch {
        // Fallback if custom material needs active camera matrices first
      }
    }
    this._lastRenderedTime = NaN;
  }

  _ensureHybrid2D() {
    if (this._hybrid2D) return this._hybrid2D;
    const c = document.createElement('canvas');
    c.width = this.width;
    c.height = this.height;
    const ctx = c.getContext('2d', { alpha: false });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    scene.add(quad);
    this._hybrid2D = { canvas: c, ctx, tex, scene, camera };
    return this._hybrid2D;
  }

  /**
   * 4-katmanlı çalışma zamanı kadraj koruyucu:
   * - İki karakterin kafa çakışmasını engeller (>= 1.08m)
   * - Karakterin üstten/kenardan kesilmesini veya kameranın aşırı yaklaşmasını önler
   */
  guardCharacterFraming(scene, camera, hasTopHud = false) {
    if (!this.enableFramingGuard || !scene || !camera) return null;

    const allRigs = this._getSceneRigs(scene);
    if (allRigs.length === 0) return null;

    const rigs = [];
    for (let i = 0; i < allRigs.length; i++) {
      if (isVisibleInHierarchy(allRigs[i].obj)) rigs.push(allRigs[i]);
    }
    if (rigs.length === 0) return null;

    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);

    const camSaved = {
      pos: camera.position.clone(),
      quat: camera.quaternion.clone(),
      fov: camera.fov,
    };
    const objRestores = [];

    // Katman 1: Yan yana karakter kafa çakışması engeli (>= 1.08m)
    if (rigs.length >= 2) {
      const anchors = rigs.map((r) => ({ ...r, a: r.rig.getFramingAnchorsWorld() }));
      for (let i = 0; i < anchors.length; i++) {
        for (let j = i + 1; j < anchors.length; j++) {
          const A = anchors[i];
          const B = anchors[j];
          const dx = B.a.headCenterPos.x - A.a.headCenterPos.x;
          const dz = B.a.headCenterPos.z - A.a.headCenterPos.z;
          const dist = Math.hypot(dx, dz);
          const minDist = 1.08;
          if (dist > 0.01 && dist < minDist) {
            const push = (minDist - dist) * 0.52;
            const nx = dx / dist;
            const nz = dz / dist;
            objRestores.push({ obj: A.obj, pos: A.obj.position.clone(), quat: A.obj.quaternion.clone() });
            objRestores.push({ obj: B.obj, pos: B.obj.position.clone(), quat: B.obj.quaternion.clone() });
            A.obj.position.x -= nx * push;
            A.obj.position.z -= nz * push;
            B.obj.position.x += nx * push;
            B.obj.position.z += nz * push;
          }
        }
      }
      if (objRestores.length > 0) scene.updateMatrixWorld(true);
    }

    // Katman 2: Aşırı yakın çekim / kafa kesilmesi güvenlik marjı
    const topSafeY = hasTopHud ? 0.72 : 0.90;
    _scratchInvCam.copy(camera.matrixWorld).invert();
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const tanHalfH = tanHalfFov * camera.aspect;
    let reqScale = 1.0;
    let minDepth = Infinity;

    for (let i = 0; i < rigs.length; i++) {
      const a = rigs[i].rig.getFramingAnchorsWorld();
      _scratchTopLocal.copy(a.topPos).applyMatrix4(_scratchInvCam);
      _scratchHeadLocal.copy(a.headCenterPos).applyMatrix4(_scratchInvCam);
      const depth = -_scratchHeadLocal.z;
      if (depth <= 0.15) continue;
      if (depth < minDepth) minDepth = depth;

      const ndcTop = _scratchTopLocal.y / (depth * tanHalfFov);
      if (ndcTop > topSafeY) {
        reqScale = Math.max(reqScale, ndcTop / topSafeY);
      }
      const ndcSide = (Math.abs(_scratchHeadLocal.x) + a.sideRadius * 0.85) / (depth * tanHalfH);
      if (ndcSide > 0.92) {
        reqScale = Math.max(reqScale, ndcSide / 0.92);
      }
    }

    let camMoved = false;
    if (reqScale > 1.01 && Number.isFinite(minDepth)) {
      const pullDist = Math.min(1.6, (Math.pow(reqScale, 0.5) - 1.0) * minDepth);
      _scratchCamBack.set(0, 0, 1).applyQuaternion(camera.quaternion);
      camera.position.addScaledVector(_scratchCamBack, pullDist);
      camera.updateMatrixWorld(true);
      camMoved = true;
    }

    if (!camMoved && objRestores.length === 0) return null;
    return { camSaved, objRestores, camMoved };
  }

  _restoreFraming(shot, saved) {
    if (!saved) return;
    const { camSaved, objRestores, camMoved } = saved;
    for (let i = objRestores.length - 1; i >= 0; i--) {
      const r = objRestores[i];
      r.obj.position.copy(r.pos);
      r.obj.quaternion.copy(r.quat);
    }
    if (camMoved) {
      shot.camera.position.copy(camSaved.pos);
      shot.camera.quaternion.copy(camSaved.quat);
      if (Math.abs(shot.camera.fov - camSaved.fov) > 0.001) {
        shot.camera.fov = camSaved.fov;
        shot.camera.updateProjectionMatrix();
      }
      shot.camera.updateMatrixWorld(true);
    }
    if (objRestores.length > 0) {
      shot.scene.updateMatrixWorld(true);
    }
  }

  _prepareShotForPipeline(shot, localT, globalT, hasHud) {
    // Opsiyonel 2B Canvas2D Hibrit Shot
    if (typeof shot.draw === 'function' && !shot.scene) {
      const h2d = this._ensureHybrid2D();
      h2d.ctx.save();
      h2d.ctx.setTransform(1, 0, 0, 1, 0, 0);
      h2d.ctx.lineCap = 'round';
      h2d.ctx.lineJoin = 'round';
      shot.draw(h2d.ctx, localT, globalT, this.width, this.height);
      h2d.ctx.restore();
      h2d.tex.needsUpdate = true;
      this.pipeline.setScene(h2d.scene);
      this.pipeline.setCamera(h2d.camera);
      this.pipeline.applyCinemaSettings(
        {
          ...shot.cinema,
          dofEnabled: false,
          bloomStrength: 0,
          filmGrainEnabled: false,
          contrast: 1.0,
          saturation: 1.0,
          temperature: 0,
          exposure: 1.0,
          vignetteStrength: 0,
        },
        3.0,
        localT
      );
      return null;
    }

    if (typeof shot.update === 'function') {
      shot.update(localT, globalT);
    }

    if (!this._gizmosHiddenScenes.has(shot.scene)) {
      this._applyQualityShadowBudget(shot.scene);
    }

    const saved =
      shot.disableFramingGuard === true
        ? null
        : this.guardCharacterFraming(shot.scene, shot.camera, hasHud);

    const cinema = shot.cinema;
    shot.scene.environmentIntensity = cinema.envIntensity;

    // Hacimsel huzme, toz ve yağmuru zamana göre güncelle (önbellekli, traverse yok!)
    updateVolumetricsInGroup(
      shot.scene,
      localT,
      cinema.volumetricIntensity,
      cinema.volumetricsEnabled
    );

    // Kamera odak mesafesini hesapla (DOF için)
    const lookVec = shot.camera.userData?.rcLookAt;
    const focusDist = lookVec
      ? shot.camera.position.distanceTo(lookVec)
      : Number(shot.focusDistance || 2.8);

    this.pipeline.setScene(shot.scene);
    this.pipeline.setCamera(shot.camera);
    this.pipeline.applyCinemaSettings(cinema, focusDist, localT);

    return saved;
  }

  /**
   * Verilen t saniyesi için aktif shot'ı (veya iki shot arası GPU geçişini) tam sinema kalitesinde çizer.
   */
  renderAt(t, force = false) {
    const time = Math.max(0, Number(t) || 0);
    if (!force && Math.abs(time - this._lastRenderedTime) < 1e-6) {
      return;
    }
    this._lastRenderedTime = time;
    this.captions.update(time);

    if (this.shots.length === 0) return;

    let activeIdx = this.shots.length - 1;
    for (let i = 0; i < this.shots.length; i++) {
      if (time >= this.shots[i].start && time < this.shots[i].end) {
        activeIdx = i;
        break;
      }
    }

    const curr = this.shots[activeIdx];
    const prev = activeIdx > 0 ? this.shots[activeIdx - 1] : null;
    const localT = Math.max(0, time - curr.start);
    const fadeDur = prev ? (curr.fadeIn || 0) : 0;
    const inFade = prev && fadeDur > 0 && localT < fadeDur && curr.fadeMode !== 'cut';

    const currHudCfg = typeof curr.hud === 'function' ? curr.hud(localT, time) : curr.hud || null;
    this.captions.setTopHud(currHudCfg);
    const hasCurrHud = Boolean(currHudCfg && currHudCfg.text);

    if (inFade) {
      const alpha = Math.max(0, Math.min(1, localT / fadeDur));
      const isWhipOrZoom =
        curr.fadeMode === 'whip_left' ||
        curr.fadeMode === 'whip_right' ||
        curr.fadeMode === 'whip_up' ||
        curr.fadeMode === 'zoom_in' ||
        curr.fadeMode === 'zoom_out';
      const smoothAlpha = isWhipOrZoom ? whipEase(alpha) : alpha * alpha * (3 - 2 * alpha);

      const prevLocalT = Math.max(0, time - prev.start);
      const prevHudCfg = typeof prev.hud === 'function' ? prev.hud(prevLocalT, time) : prev.hud || null;

      // Slot A (Önceki sahne — hızlı geçiş moduyla çift GTAO kasmasını engelle)
      const savedA = this._prepareShotForPipeline(prev, prevLocalT, time, Boolean(prevHudCfg && prevHudCfg.text));
      this.pipeline.captureSlotForTransition('A', this.width, this.height, true);
      this._restoreFraming(prev, savedA);

      // Slot B (Yeni sahne)
      const savedB = this._prepareShotForPipeline(curr, localT, time, hasCurrHud);
      this.pipeline.captureSlotForTransition('B', this.width, this.height, true);
      this._restoreFraming(curr, savedB);

      // GPU Geçiş Birleştirici
      this.pipeline.renderTransitionBlit(curr.fadeMode, smoothAlpha, this.width, this.height);
    } else if (curr.fadeMode === 'cut_punch' && localT < 0.14) {
      const saved = this._prepareShotForPipeline(curr, localT, time, hasCurrHud);
      this.pipeline.captureSlotForTransition('B', this.width, this.height, false);
      this._restoreFraming(curr, saved);
      this.pipeline.renderTransitionBlit('cut_punch', localT / 0.14, this.width, this.height);
    } else {
      const saved = this._prepareShotForPipeline(curr, localT, time, hasCurrHud);
      this.pipeline.renderToViewportRect(this.width, this.height, null);
      this._restoreFraming(curr, saved);
    }
  }

  /**
   * Canlı tarayıcı önizlemesi için akıcı requestAnimationFrame oynatıcısı (kasma/sıçrama önlemeli).
   */
  play(fromTime = 0) {
    this.stop();
    const duration = Number(this.root?.getAttribute('data-duration')) ||
      (this.shots.length ? this.shots[this.shots.length - 1].end : 10);
    let cursor = Math.max(0, Number(fromTime) || 0);
    let lastNow = null;
    const step = (now) => {
      const dt = lastNow === null ? 0 : Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      cursor += dt;
      if (cursor >= duration) {
        this.renderAt(duration);
        this._rafId = null;
        return;
      }
      this.renderAt(cursor);
      this._rafId = requestAnimationFrame(step);
    };
    this.renderAt(cursor, true);
    this._rafId = requestAnimationFrame(step);
  }

  stop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /**
   * HyperFrames `hf-seek` protokolünü ve zaman çizelgesi köprüsünü bağlar.
   */
  mount(compositionId = 'main') {
    const duration = Number(this.root.getAttribute('data-duration')) || 10;
    window.__rcDirector = this;

    window.addEventListener('hf-seek', (e) => {
      const t = e?.detail?.time ?? 0;
      this.renderAt(t);
    });

    if (window.gsap) {
      window.__timelines = window.__timelines || {};
      const tl = window.__timelines[compositionId] || window.gsap.timeline({ paused: true });
      const clock = { t: 0 };
      tl.to(
        clock,
        {
          t: duration,
          duration,
          ease: 'none',
          onUpdate: () => this.renderAt(clock.t),
        },
        0
      );
      window.__timelines[compositionId] = tl;
    }

    let didInitial = false;
    const initialRender = () => {
      if (didInitial) return;
      didInitial = true;
      const curT = window.__timelines?.[compositionId]?.time?.() ?? 0;
      this.renderAt(curT, true);
    };

    if (document.fonts && document.fonts.ready && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => {
        const curT = window.__timelines?.[compositionId]?.time?.() ?? 0;
        this.captions.lastText = null;
        this.renderAt(curT, true);
      });
    }

    if (document.readyState === 'complete') {
      initialRender();
    } else {
      window.addEventListener('load', initialRender, { once: true });
      setTimeout(initialRender, 40);
    }
  }
}
