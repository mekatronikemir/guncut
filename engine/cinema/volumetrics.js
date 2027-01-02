import * as THREE from "../../three.module.js";
function createVolumetricBeam(opts = {}) {
  const {
    color = 16768936,
    topRadius = 0.22,
    bottomRadius = 1.45,
    length = 4.2,
    opacity = 0.16,
    softness = 2.1,
    noiseStrength = 0.28,
    shape = "cone",
    width = 1.8,
    depth = 1.5
  } = opts;
  let geo;
  if (shape === "shaft") {
    geo = new THREE.CylinderGeometry(width * 0.45, width * 0.72, length, 24, 1, true);
    geo.scale(1, 1, depth / Math.max(0.2, width));
  } else {
    geo = new THREE.CylinderGeometry(topRadius, bottomRadius, length, 32, 1, true);
  }
  geo.translate(0, -length * 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
      uSoftness: { value: softness },
      uNoiseStrength: { value: noiseStrength }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uSoftness;
      uniform float uNoiseStrength;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        // Kenarlarda keskin \xE7izgi olu\u015Fmamas\u0131 i\xE7in bak\u0131\u015F a\xE7\u0131s\u0131na g\xF6re yumu\u015Fak Fresnel s\xF6n\xFCmleme
        float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float edgeFade = pow(clamp(ndv, 0.0, 1.0), uSoftness);

        // Yukar\u0131dan a\u015Fa\u011F\u0131ya do\u011Fru do\u011Fal \u0131\u015F\u0131k da\u011F\u0131l\u0131m\u0131 (\xFCstte yumu\u015Fak ba\u015Flang\u0131\xE7, altta eriyi\u015F)
        float topFade = smoothstep(1.0, 0.84, vUv.y);
        float bottomFade = pow(smoothstep(0.0, 0.88, vUv.y), 1.35);

        // Huzme i\xE7inde hafif s\xFCz\xFClen atmosferik \u0131\u015F\u0131k \u015Feritleri
        float streak1 = sin(vUv.x * 31.4159 + uTime * 0.25) * 0.5 + 0.5;
        float streak2 = sin(vUv.x * 56.548 - uTime * 0.18 + vUv.y * 4.0) * 0.5 + 0.5;
        float mist = mix(1.0 - uNoiseStrength, 1.0 + uNoiseStrength * 0.5, streak1 * 0.6 + streak2 * 0.4);

        float alpha = edgeFade * topFade * bottomFade * mist * uOpacity;
        if (alpha < 0.001) discard;

        gl_FragColor = vec4(uColor * (1.15 + vUv.y * 0.35), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "cinema_volumetric_beam";
  mesh.userData.isVolumetric = true;
  mesh.userData.baseOpacity = opacity;
  mesh.renderOrder = 10;
  return { mesh, material: mat, baseOpacity: opacity };
}
function createDustMotes(opts = {}) {
  const {
    count = 160,
    bounds = [5.2, 3.2, 4.8],
    center = [0, 1.85, -0.9],
    color = 16771266,
    size = 18,
    opacity = 0.42,
    seed = 42
  } = opts;
  let s = seed >>> 0;
  const rand = () => {
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = center[0] + (rand() - 0.5) * bounds[0];
    positions[i * 3 + 1] = center[1] + (rand() - 0.5) * bounds[1];
    positions[i * 3 + 2] = center[2] + (rand() - 0.5) * bounds[2];
    phases[i * 3 + 0] = rand() * Math.PI * 2;
    phases[i * 3 + 1] = 0.25 + rand() * 0.65;
    phases[i * 3 + 2] = rand() * Math.PI * 2;
    scales[i] = 0.45 + rand() * 1.15;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 3));
  geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uSize: { value: size },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      attribute vec3 aPhase;
      attribute float aScale;
      uniform float uTime;
      uniform float uSize;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * aPhase.y * 0.55 + aPhase.x) * 0.14;
        p.y += cos(uTime * aPhase.y * 0.42 + aPhase.z) * 0.11;
        p.z += sin(uTime * aPhase.y * 0.38 + aPhase.x * 1.3) * 0.12;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(0.8, -mvPos.z);
        gl_PointSize = clamp((uSize * aScale) / dist, 1.5, 11.0);
        float twinkle = 0.55 + 0.45 * sin(uTime * (1.2 + aPhase.y) + aPhase.z);
        vAlpha = twinkle * smoothstep(9.0, 2.2, dist);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c) * 2.0;
        if (d > 1.0) discard;
        float glow = pow(1.0 - d, 2.2);
        gl_FragColor = vec4(uColor, glow * vAlpha * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const points = new THREE.Points(geo, mat);
  points.name = "cinema_dust_motes";
  points.userData.isVolumetric = true;
  points.userData.baseOpacity = opacity;
  points.renderOrder = 11;
  return { points, material: mat, baseOpacity: opacity };
}
function createRainStreaks(opts = {}) {
  const {
    count = 320,
    areaWidth = 10,
    areaDepth = 12,
    height = 6.5,
    color = 12574719,
    opacity = 0.24
  } = opts;
  let s = 9001;
  const rand = () => {
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const pos = new Float32Array(count * 2 * 3);
  const meta = new Float32Array(count * 2 * 2);
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * areaWidth;
    const y = rand() * height;
    const z = -6 + rand() * areaDepth;
    const spd = 6.5 + rand() * 3.5;
    const len = 0.26 + rand() * 0.22;
    const i0 = i * 6;
    pos[i0 + 0] = x;
    pos[i0 + 1] = y;
    pos[i0 + 2] = z;
    pos[i0 + 3] = x - 0.03;
    pos[i0 + 4] = y - len;
    pos[i0 + 5] = z;
    const m0 = i * 4;
    meta[m0 + 0] = spd;
    meta[m0 + 1] = 1;
    meta[m0 + 2] = spd;
    meta[m0 + 3] = 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aMeta", new THREE.BufferAttribute(meta, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: height },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      attribute vec2 aMeta;
      uniform float uTime;
      uniform float uHeight;
      varying float vEnd;
      void main() {
        vec3 p = position;
        float fall = mod(p.y - uTime * aMeta.x, uHeight);
        if (fall < 0.0) fall += uHeight;
        p.y = fall;
        vEnd = aMeta.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vEnd;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity * (0.25 + 0.75 * vEnd));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.name = "cinema_rain_streaks";
  lines.userData.isVolumetric = true;
  lines.userData.baseOpacity = opacity;
  lines.renderOrder = 12;
  return { lines, material: mat, baseOpacity: opacity };
}
const _volumetricCache = new WeakMap();
function updateVolumetricsInGroup(root, t, intensityScale, enabled) {
  const childCount = root.children?.length ?? 0;
  let cached = _volumetricCache.get(root);
  if (!cached || cached.childCount !== childCount) {
    const nodes = [];
    root.traverse((obj) => {
      if (obj.userData?.isVolumetric) nodes.push(obj);
    });
    cached = { childCount, nodes };
    _volumetricCache.set(root, cached);
  }
  const nodes = cached.nodes;
  const shouldShow = enabled && intensityScale > 0.01;
  for (let i = 0; i < nodes.length; i++) {
    const obj = nodes[i];
    obj.visible = shouldShow;
    if (!shouldShow) continue;
    const mat = obj.material;
    if (mat?.uniforms) {
      if (mat.uniforms.uTime) mat.uniforms.uTime.value = t;
      if (mat.uniforms.uOpacity && typeof obj.userData.baseOpacity === "number") {
        mat.uniforms.uOpacity.value = obj.userData.baseOpacity * intensityScale;
      }
    }
  }
}
export {
  createDustMotes,
  createRainStreaks,
  createVolumetricBeam,
  updateVolumetricsInGroup
};
