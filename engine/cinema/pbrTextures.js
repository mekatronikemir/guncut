import * as THREE from "../../three.module.js";
import { HDRLoader, RoomEnvironment } from "../vendor/three-addons.js";
import { resolveAssetUrl } from "./assetPaths.js";
const _textureLoader = new THREE.TextureLoader();
const _hdrLoader = new HDRLoader();
const _baseTripletCache = /* @__PURE__ */ new Map();
const _tripletCache = /* @__PURE__ */ new Map();
const _envCache = /* @__PURE__ */ new Map();
const _envPromiseCache = /* @__PURE__ */ new Map();
const _pendingTextures = /* @__PURE__ */ new Set();

function loadTrackedTexture(url, isColor, repeat, fallbackImg) {
  let done;
  const p = new Promise((r) => { done = r; });
  _pendingTextures.add(p);
  const tex = _textureLoader.load(
    url,
    (t) => {
      configureTex(t, isColor, repeat, true);
      _pendingTextures.delete(p);
      done();
    },
    void 0,
    () => {
      tex.image = fallbackImg;
      tex.needsUpdate = true;
      _pendingTextures.delete(p);
      done();
    }
  );
  configureTex(tex, isColor, repeat, false);
  return tex;
}

async function waitAllPendingTextures() {
  while (_pendingTextures.size > 0) {
    await Promise.all(Array.from(_pendingTextures));
  }
}

async function preloadPbrTextures(ids = [
  "oak_wood", "walnut_wood", "plaster_wall", "wood_floor", "dark_leather",
  "brick_wall", "wet_asphalt", "concrete", "woven_fabric", "brushed_metal"
]) {
  for (const id of ids) getPbrTextures(id, [1, 1]);
  await waitAllPendingTextures();
}
function configureTex(tex, isColor, repeat, markNeedsUpdate = false) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (markNeedsUpdate) tex.needsUpdate = true;
  return tex;
}
function buildProceduralFallback(id) {
  const S = 128;
  const diffC = document.createElement("canvas");
  diffC.width = S;
  diffC.height = S;
  const dCtx = diffC.getContext("2d");
  const roughC = document.createElement("canvas");
  roughC.width = S;
  roughC.height = S;
  const rCtx = roughC.getContext("2d");
  const palette = {
    oak_wood: ["#b6895b", "#8d623c", 148],
    walnut_wood: ["#4d3321", "#2f1e13", 135],
    plaster_wall: ["#e3dfd7", "#d4cfc5", 225],
    wood_floor: ["#7e5b3e", "#593e28", 130],
    dark_leather: ["#222730", "#161a22", 165],
    brick_wall: ["#7c3f32", "#522921", 215],
    wet_asphalt: ["#23272e", "#171a20", 85],
    concrete: ["#6d7278", "#52565c", 210],
    woven_fabric: ["#243f6b", "#1b3154", 225],
    brushed_metal: ["#9ba4b0", "#7c8591", 90]
  };
  const [cA, cB, rBase] = palette[id] || ["#808080", "#606060", 180];
  dCtx.fillStyle = cA;
  dCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = `rgb(${rBase},${rBase},${rBase})`;
  rCtx.fillRect(0, 0, S, S);
  for (let i = 0; i < 32; i++) {
    const y = i / 32 * S;
    dCtx.fillStyle = i % 2 === 0 ? cB : cA;
    dCtx.globalAlpha = 0.14;
    dCtx.fillRect(0, y, S, 4);
  }
  dCtx.globalAlpha = 1;
  const normC = document.createElement("canvas");
  normC.width = S;
  normC.height = S;
  const nCtx = normC.getContext("2d");
  nCtx.fillStyle = "rgb(128,128,255)";
  nCtx.fillRect(0, 0, S, S);
  return {
    diff: new THREE.CanvasTexture(diffC),
    norm: new THREE.CanvasTexture(normC),
    rough: new THREE.CanvasTexture(roughC)
  };
}
function cloneWithRepeat(baseTex, isColor, repeat) {
  const c = baseTex.clone();
  configureTex(c, isColor, repeat, true);
  return c;
}
function getPbrTextures(id, repeat = [1, 1]) {
  const key = `${id}|${repeat[0]}x${repeat[1]}`;
  if (_tripletCache.has(key)) return _tripletCache.get(key);
  let baseTriplet = _baseTripletCache.get(id);
  if (!baseTriplet) {
    const base = resolveAssetUrl(`textures/pbr/${id}`);
    const fallback = buildProceduralFallback(id);
    baseTriplet = {
      map: loadTrackedTexture(`${base}/diff.jpg`, true, [1, 1], fallback.diff.image),
      normalMap: loadTrackedTexture(`${base}/nor_gl.jpg`, false, [1, 1], fallback.norm.image),
      roughnessMap: loadTrackedTexture(`${base}/rough.jpg`, false, [1, 1], fallback.rough.image)
    };
    _baseTripletCache.set(id, baseTriplet);
    _tripletCache.set(`${id}|1x1`, baseTriplet);
    if (repeat[0] === 1 && repeat[1] === 1) return baseTriplet;
  }
  const triplet = {
    map: cloneWithRepeat(baseTriplet.map, true, repeat),
    normalMap: cloneWithRepeat(baseTriplet.normalMap, false, repeat),
    roughnessMap: cloneWithRepeat(baseTriplet.roughnessMap, false, repeat)
  };
  _tripletCache.set(key, triplet);
  return triplet;
}
function createPbrMaterial(id, opts = {}) {
  const {
    repeat = [1, 1],
    color = 16777215,
    roughness = 1,
    metalness = 0,
    normalScale = 0.85,
    envMapIntensity = 1,
    clearcoat = 0,
    clearcoatRoughness = 0.25,
    sheen = 0,
    sheenColor = 16777215,
    sheenRoughness = 0.65,
    side = THREE.FrontSide,
    useDiffuseMap = true
  } = opts;
  const set = getPbrTextures(id, repeat);
  const common = {
    color: new THREE.Color(color),
    map: useDiffuseMap ? set.map : null,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: set.roughnessMap,
    roughness,
    metalness,
    envMapIntensity,
    side
  };
  // Clearcoat veya sheen kullanılmadığında daha hafif MeshStandardMaterial shader'ı kullan (aynı görsel, ~%40 daha hızlı!)
  if (clearcoat <= 0 && sheen <= 0) {
    return new THREE.MeshStandardMaterial(common);
  }
  return new THREE.MeshPhysicalMaterial({
    ...common,
    clearcoat,
    clearcoatRoughness,
    sheen,
    sheenColor: new THREE.Color(sheenColor),
    sheenRoughness
  });
}
function attachPbrDetailMaps(mat, id, repeat = [2, 2], normalScale = 0.45) {
  const set = getPbrTextures(id, repeat);
  mat.normalMap = set.normalMap;
  mat.normalScale = new THREE.Vector2(normalScale, normalScale);
  mat.roughnessMap = set.roughnessMap;
  mat.needsUpdate = true;
}
function getImmediateFallbackEnv(renderer) {
  const key = "__room_fallback__";
  if (_envCache.has(key)) return _envCache.get(key);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  _envCache.set(key, envTex);
  return envTex;
}
function loadHdriEnvironment(renderer, hdriId) {
  if (_envCache.has(hdriId)) {
    return Promise.resolve(_envCache.get(hdriId));
  }
  if (_envPromiseCache.has(hdriId)) {
    return _envPromiseCache.get(hdriId);
  }
  const p = new Promise((resolve) => {
    const url = resolveAssetUrl(`textures/hdri/${hdriId}.hdr`);
    _hdrLoader.load(
      url,
      (hdrTex) => {
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        const envRT = pmrem.fromEquirectangular(hdrTex);
        hdrTex.dispose();
        pmrem.dispose();
        _envCache.set(hdriId, envRT.texture);
        resolve(envRT.texture);
      },
      void 0,
      () => {
        resolve(getImmediateFallbackEnv(renderer));
      }
    );
  });
  _envPromiseCache.set(hdriId, p);
  return p;
}
export {
  attachPbrDetailMaps,
  createPbrMaterial,
  getImmediateFallbackEnv,
  getPbrTextures,
  loadHdriEnvironment,
  preloadPbrTextures,
  waitAllPendingTextures
};
