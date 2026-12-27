import * as THREE from "../../three.module.js";
import { attachPbrDetailMaps } from "./pbrTextures.js";
import { getGunduzFurNormalMap } from "./gunduzMaterials.js";
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
const HAND_CLEANUP_PATCHES = {
  "focused.png": [
    { cx: 0.465, cy: 0.715, rx: 0.165, ry: 0.125 },
    { cx: 0.395, cy: 0.665, rx: 0.085, ry: 0.065 }
  ],
  "idea.png": [{ cx: 0.485, cy: 0.728, rx: 0.125, ry: 0.072 }],
  "thinking.png": [{ cx: 0.485, cy: 0.725, rx: 0.125, ry: 0.078 }],
  "victory.png": [{ cx: 0.39, cy: 0.735, rx: 0.085, ry: 0.078 }],
  "sad.png": [
    { cx: 0.375, cy: 0.715, rx: 0.082, ry: 0.085 },
    { cx: 0.625, cy: 0.715, rx: 0.082, ry: 0.085 }
  ],
  "smug.png": [{ cx: 0.82, cy: 0.7, rx: 0.13, ry: 0.2 }],
  "panic.png": [
    { cx: 0.2, cy: 0.56, rx: 0.125, ry: 0.27 },
    { cx: 0.8, cy: 0.56, rx: 0.125, ry: 0.27 }
  ]
};
const _facePackCache = /* @__PURE__ */ new Map();
function getOrBuildSculptFaceMaterial(cacheKey, exprImg, defaultImg, fileName) {
  if (_facePackCache.has(cacheKey)) return _facePackCache.get(cacheKey);
  const S = 1024;
  const W = 2048;
  const H = 1024;
  const faceC = document.createElement("canvas");
  faceC.width = S;
  faceC.height = S;
  const fCtx = faceC.getContext("2d", { willReadFrequently: true });
  const bgFurGrad = fCtx.createLinearGradient(0, S * 0.32, 0, S * 0.78);
  bgFurGrad.addColorStop(0, "#b9693b");
  bgFurGrad.addColorStop(0.55, "#a85a32");
  bgFurGrad.addColorStop(1, "#894424");
  fCtx.fillStyle = bgFurGrad;
  fCtx.fillRect(0, 0, S, S);
  if (exprImg) {
    const tmpC = document.createElement("canvas");
    tmpC.width = S;
    tmpC.height = S;
    const tCtx = tmpC.getContext("2d", { willReadFrequently: true });
    tCtx.drawImage(exprImg, 0, 0, S, S);
    const patches = HAND_CLEANUP_PATCHES[fileName];
    if (patches && defaultImg && defaultImg !== exprImg) {
      const defC = document.createElement("canvas");
      defC.width = S;
      defC.height = S;
      const dCtx = defC.getContext("2d", { willReadFrequently: true });
      dCtx.drawImage(defaultImg, 0, 0, S, S);
      const dstData = tCtx.getImageData(0, 0, S, S);
      const srcData = dCtx.getImageData(0, 0, S, S).data;
      const dst = dstData.data;
      for (const p of patches) {
        const x0 = Math.max(0, Math.floor((p.cx - p.rx * 1.2) * S));
        const x1 = Math.min(S - 1, Math.ceil((p.cx + p.rx * 1.2) * S));
        const y0 = Math.max(0, Math.floor((p.cy - p.ry * 1.2) * S));
        const y1 = Math.min(S - 1, Math.ceil((p.cy + p.ry * 1.2) * S));
        for (let y = y0; y <= y1; y++) {
          const dy = (y / S - p.cy) / p.ry;
          for (let x = x0; x <= x1; x++) {
            const dx = (x / S - p.cx) / p.rx;
            const r2 = dx * dx + dy * dy;
            if (r2 >= 1.21) continue;
            const dist = Math.sqrt(r2);
            const w = dist <= 0.72 ? 1 : clamp((1.1 - dist) / 0.38, 0, 1);
            const idx = (y * S + x) * 4;
            dst[idx + 0] = Math.round(lerp(dst[idx + 0], srcData[idx + 0], w));
            dst[idx + 1] = Math.round(lerp(dst[idx + 1], srcData[idx + 1], w));
            dst[idx + 2] = Math.round(lerp(dst[idx + 2], srcData[idx + 2], w));
            dst[idx + 3] = Math.round(lerp(dst[idx + 3], srcData[idx + 3], w));
          }
        }
      }
      tCtx.putImageData(dstData, 0, 0);
    }
    const imgData = tCtx.getImageData(0, 0, S, S);
    const data = imgData.data;
    for (let y = 0; y < S; y++) {
      const v = y / S;
      for (let x = 0; x < S; x++) {
        const u = x / S;
        const idx = (y * S + x) * 4;
        const a = data[idx + 3];
        if (a < 18) {
          data[idx + 3] = 0;
          continue;
        }
        const r = data[idx + 0];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const inEyeL = Math.hypot((u - 0.395) / 0.088, (v - 0.455) / 0.085) < 1;
        const inEyeR = Math.hypot((u - 0.605) / 0.088, (v - 0.455) / 0.085) < 1;
        const inBrows = v > 0.378 && v < 0.445 && u > 0.32 && u < 0.68;
        const inMouthZone = v > 0.54 && v < 0.725 && u > 0.32 && u < 0.68;
        const inForeheadCurlZone = v > 0.31 && v < 0.432 && u > 0.435 && u < 0.568 && !inEyeL && !inEyeR;
        if (inForeheadCurlZone) {
          const isDarkCurl = lum < 0.44 || b > r - 18 && lum < 0.58;
          if (isDarkCurl) {
            data[idx + 3] = 0;
            continue;
          }
        }
        const du = (u - 0.5) / 0.255;
        const dv = (v - 0.545) / 0.205;
        const faceDist = Math.hypot(du, dv);
        const isBlue = b > r + 10 && b > 45;
        const isDarkHair = lum < 0.25 && !inEyeL && !inEyeR && !inBrows && !inMouthZone;
        const isWhiteCollar = r > 175 && g > 175 && b > 175 && v > 0.68;
        if (v < 0.335 || v > 0.742 || isBlue || isWhiteCollar) {
          data[idx + 3] = 0;
          continue;
        }
        if (isDarkHair && (v < 0.42 || faceDist > 0.76)) {
          data[idx + 3] = 0;
          continue;
        }
        if (faceDist > 0.94 && !inMouthZone) {
          const fade = 1 - clamp((faceDist - 0.94) / 0.14, 0, 1);
          data[idx + 3] = Math.round(a * fade);
        }
      }
    }
    tCtx.putImageData(imgData, 0, 0);
    fCtx.drawImage(tmpC, 0, 0);
    const noseUnderGrad = fCtx.createRadialGradient(S * 0.5, S * 0.525, 16, S * 0.5, S * 0.525, 62);
    noseUnderGrad.addColorStop(0, "rgba(130, 68, 36, 0.95)");
    noseUnderGrad.addColorStop(0.65, "rgba(165, 92, 50, 0.55)");
    noseUnderGrad.addColorStop(1, "rgba(165, 92, 50, 0.0)");
    fCtx.fillStyle = noseUnderGrad;
    fCtx.beginPath();
    fCtx.ellipse(S * 0.5, S * 0.525, 64, 48, 0, 0, Math.PI * 2);
    fCtx.fill();
  }
  const atlasC = document.createElement("canvas");
  atlasC.width = W;
  atlasC.height = H;
  const aCtx = atlasC.getContext("2d");
  aCtx.drawImage(faceC, 0, 0, S, S);
  const backGrad = aCtx.createLinearGradient(S, 0, S, H);
  backGrad.addColorStop(0, "#b56639");
  backGrad.addColorStop(0.55, "#9d512b");
  backGrad.addColorStop(1, "#7c3c1e");
  aCtx.fillStyle = backGrad;
  aCtx.fillRect(S, 0, S, H);
  aCtx.strokeStyle = "rgba(232, 168, 118, 0.14)";
  aCtx.lineWidth = 3;
  for (let i = 0; i < 240; i++) {
    const fx = S + i * 71 % S;
    const fy = i * 113 % (H - 30);
    aCtx.beginPath();
    aCtx.moveTo(fx, fy);
    aCtx.quadraticCurveTo(fx + 5, fy + 14, fx - 2, fy + 28);
    aCtx.stroke();
  }
  const RW = 512;
  const RH = 256;
  const roughC = document.createElement("canvas");
  roughC.width = RW;
  roughC.height = RH;
  const rCtx = roughC.getContext("2d");
  rCtx.fillStyle = "rgb(218,218,218)";
  rCtx.fillRect(0, 0, RW, RH);
  const ccC = document.createElement("canvas");
  ccC.width = RW;
  ccC.height = RH;
  const ccCtx = ccC.getContext("2d");
  ccCtx.fillStyle = "rgb(0,0,0)";
  ccCtx.fillRect(0, 0, RW, RH);
  for (const ex of [0.395, 0.605]) {
    const gx = ex * 256;
    const gy = 0.455 * RH;
    const rg = rCtx.createRadialGradient(gx, gy, 2, gx, gy, 17);
    rg.addColorStop(0, "rgb(62,62,62)");
    rg.addColorStop(0.75, "rgb(92,92,92)");
    rg.addColorStop(1, "rgb(218,218,218)");
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(gx, gy, 18, 0, Math.PI * 2);
    rCtx.fill();
    const cg = ccCtx.createRadialGradient(gx, gy, 2, gx, gy, 16);
    cg.addColorStop(0, "rgb(145,145,145)");
    cg.addColorStop(0.8, "rgb(100,100,100)");
    cg.addColorStop(1, "rgb(0,0,0)");
    ccCtx.fillStyle = cg;
    ccCtx.beginPath();
    ccCtx.arc(gx, gy, 17, 0, Math.PI * 2);
    ccCtx.fill();
  }
  const isGlowEyes = fileName === "glow_focus.png";
  let emissiveMap = null;
  if (isGlowEyes) {
    const eC = document.createElement("canvas");
    eC.width = RW;
    eC.height = RH;
    const eCtx = eC.getContext("2d");
    eCtx.fillStyle = "#000000";
    eCtx.fillRect(0, 0, RW, RH);
    for (const ex of [0.395, 0.605]) {
      const eg = eCtx.createRadialGradient(ex * 256, 0.455 * RH, 2, ex * 256, 0.455 * RH, 16);
      eg.addColorStop(0.45, "#000000");
      eg.addColorStop(0.72, "#ffe89c");
      eg.addColorStop(1, "#000000");
      eCtx.fillStyle = eg;
      eCtx.beginPath();
      eCtx.arc(ex * 256, 0.455 * RH, 17, 0, Math.PI * 2);
      eCtx.fill();
    }
    emissiveMap = new THREE.CanvasTexture(eC);
    emissiveMap.flipY = false;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  const albedoTex = new THREE.CanvasTexture(atlasC);
  albedoTex.flipY = false;
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.anisotropy = 8;
  albedoTex.needsUpdate = true;
  const roughTex = new THREE.CanvasTexture(roughC);
  roughTex.flipY = false;
  roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.needsUpdate = true;
  const ccTex = new THREE.CanvasTexture(ccC);
  ccTex.flipY = false;
  ccTex.colorSpace = THREE.NoColorSpace;
  ccTex.needsUpdate = true;
  const furNorm = getGunduzFurNormalMap().clone();
  furNorm.flipY = false;
  furNorm.repeat.set(6, 3);
  furNorm.needsUpdate = true;
  const material = new THREE.MeshPhysicalMaterial({
    map: albedoTex,
    normalMap: furNorm,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: roughTex,
    roughness: 1,
    metalness: 0.01,
    sheen: 0.45,
    sheenColor: new THREE.Color(15117436),
    sheenRoughness: 0.72,
    clearcoat: 0.55,
    clearcoatMap: ccTex,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.75,
    emissiveMap: emissiveMap || albedoTex,
    emissive: new THREE.Color(16777215),
    emissiveIntensity: isGlowEyes ? 0.22 : 0.075
  });
  const pack = { material, hasGlowEyes: isGlowEyes };
  _facePackCache.set(cacheKey, pack);
  return pack;
}
let _sharedPartMats = null;
function getSharedSculptPartMaterials() {
  if (_sharedPartMats) return _sharedPartMats;
  const hairNormC = document.createElement("canvas");
  hairNormC.width = 256;
  hairNormC.height = 256;
  const hCtx = hairNormC.getContext("2d");
  hCtx.fillStyle = "rgb(128,128,255)";
  hCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const cx = i * 43 % 256;
    const cy = i * 67 % 256;
    hCtx.strokeStyle = i % 2 === 0 ? "rgba(165,148,255,0.45)" : "rgba(92,108,255,0.45)";
    hCtx.lineWidth = 3;
    hCtx.beginPath();
    hCtx.arc(cx, cy, 14 + i % 10, 0, Math.PI * 1.4);
    hCtx.stroke();
  }
  const hairNorm = new THREE.CanvasTexture(hairNormC);
  hairNorm.wrapS = THREE.RepeatWrapping;
  hairNorm.wrapT = THREE.RepeatWrapping;
  hairNorm.repeat.set(4, 4);
  hairNorm.colorSpace = THREE.NoColorSpace;
  const hair = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(1777190),
    normalMap: hairNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.5,
    metalness: 0.03,
    sheen: 0.52,
    sheenColor: new THREE.Color(4938872),
    sheenRoughness: 0.58,
    envMapIntensity: 0.92
  });
  const nose = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(4858647),
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    sheen: 0.18,
    sheenColor: new THREE.Color(8145461),
    envMapIntensity: 1.05
  });
  const ear = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(10901553),
    normalMap: getGunduzFurNormalMap(),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.8,
    metalness: 0.01,
    sheen: 0.45,
    sheenColor: new THREE.Color(14655856),
    sheenRoughness: 0.68,
    envMapIntensity: 0.78
  });
  const cap = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(2185384),
    roughness: 0.82,
    metalness: 0.02,
    sheen: 0.5,
    sheenColor: new THREE.Color(6921704),
    sheenRoughness: 0.65,
    envMapIntensity: 0.82
  });
  attachPbrDetailMaps(cap, "woven_fabric", [3, 3], 0.34);
  const tassel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(2647999),
    roughness: 0.46,
    metalness: 0.05,
    sheen: 0.72,
    sheenColor: new THREE.Color(9093375),
    sheenRoughness: 0.48,
    envMapIntensity: 0.95
  });
  const robeC = document.createElement("canvas");
  robeC.width = 1024;
  robeC.height = 512;
  const rbCtx = robeC.getContext("2d");
  const rbGrad = rbCtx.createLinearGradient(0, 0, 0, 512);
  rbGrad.addColorStop(0, "#254a84");
  rbGrad.addColorStop(0.55, "#1d3c6e");
  rbGrad.addColorStop(1, "#142c54");
  rbCtx.fillStyle = rbGrad;
  rbCtx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 24; i++) {
    const x = i / 24 * 1024;
    rbCtx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(6,14,32,0.08)";
    rbCtx.fillRect(x, 0, 22, 512);
  }
  const wToPx = (wx, wy) => [
    (0.5 + wx / 2.6) * 512,
    (0.9 - wy / 2.6) * 512
  ];
  rbCtx.fillStyle = "#914926";
  rbCtx.beginPath();
  const [nxL, nyL] = wToPx(-0.36, 0.52);
  const [nxR, nyR] = wToPx(0.36, 0.52);
  const [nxM, nyM] = wToPx(0, 0.25);
  rbCtx.moveTo(nxL, nyL);
  rbCtx.lineTo(nxR, nyR);
  rbCtx.lineTo(nxM, nyM);
  rbCtx.closePath();
  rbCtx.fill();
  rbCtx.strokeStyle = "#dde4ee";
  rbCtx.lineWidth = 22;
  rbCtx.lineCap = "round";
  rbCtx.lineJoin = "round";
  rbCtx.beginPath();
  const [cL2x, cL2y] = wToPx(-0.4, 0.475);
  const [cL1x, cL1y] = wToPx(-0.18, 0.308);
  const [cMx, cMy] = wToPx(0, 0.225);
  const [cR1x, cR1y] = wToPx(0.18, 0.308);
  const [cR2x, cR2y] = wToPx(0.4, 0.475);
  rbCtx.moveTo(cL2x, cL2y);
  rbCtx.quadraticCurveTo(cL1x, cL1y, cMx, cMy);
  rbCtx.quadraticCurveTo(cR1x, cR1y, cR2x, cR2y);
  rbCtx.stroke();
  rbCtx.strokeStyle = "#0f2140";
  rbCtx.lineWidth = 3.5;
  rbCtx.beginPath();
  rbCtx.moveTo(cMx, cMy + 11);
  rbCtx.lineTo(cMx, 512);
  rbCtx.stroke();
  const robeTex = new THREE.CanvasTexture(robeC);
  robeTex.flipY = false;
  robeTex.colorSpace = THREE.SRGBColorSpace;
  robeTex.anisotropy = 8;
  const robe = new THREE.MeshPhysicalMaterial({
    map: robeTex,
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.62,
    sheenColor: new THREE.Color(5998284),
    sheenRoughness: 0.68,
    envMapIntensity: 0.72,
    emissive: new THREE.Color(1452879),
    emissiveIntensity: 0.08
  });
  attachPbrDetailMaps(robe, "woven_fabric", [4, 2], 0.36);
  const robeLower = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(1916014),
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.6,
    sheenColor: new THREE.Color(5998284),
    sheenRoughness: 0.7,
    envMapIntensity: 0.72
  });
  attachPbrDetailMaps(robeLower, "woven_fabric", [3, 2], 0.36);
  const slC = document.createElement("canvas");
  slC.width = 256;
  slC.height = 256;
  const sCtx = slC.getContext("2d");
  const slG = sCtx.createLinearGradient(0, 0, 256, 0);
  slG.addColorStop(0, "#16315b");
  slG.addColorStop(0.5, "#254a84");
  slG.addColorStop(1, "#16315b");
  sCtx.fillStyle = slG;
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.fillStyle = "#0e2040";
  sCtx.fillRect(0, 232, 256, 24);
  sCtx.fillStyle = "#3b6db3";
  sCtx.fillRect(0, 224, 256, 8);
  const slTex = new THREE.CanvasTexture(slC);
  slTex.colorSpace = THREE.SRGBColorSpace;
  const sleeve = new THREE.MeshPhysicalMaterial({
    map: slTex,
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.58,
    sheenColor: new THREE.Color(5998284),
    sheenRoughness: 0.7,
    envMapIntensity: 0.72
  });
  attachPbrDetailMaps(sleeve, "woven_fabric", [2, 2], 0.35);
  const furC = document.createElement("canvas");
  furC.width = 256;
  furC.height = 256;
  const fuCtx = furC.getContext("2d");
  const fuG = fuCtx.createLinearGradient(0, 0, 0, 256);
  fuG.addColorStop(0, "#c4703c");
  fuG.addColorStop(0.55, "#a85932");
  fuG.addColorStop(1, "#7e3c1f");
  fuCtx.fillStyle = fuG;
  fuCtx.fillRect(0, 0, 256, 256);
  fuCtx.strokeStyle = "rgba(232, 165, 112, 0.22)";
  fuCtx.lineWidth = 4;
  for (let i = 0; i < 42; i++) {
    const fx = i * 47 % 256;
    const fy = i * 73 % 240;
    fuCtx.beginPath();
    fuCtx.moveTo(fx, fy);
    fuCtx.quadraticCurveTo(fx + 6, fy + 10, fx + 2, fy + 22);
    fuCtx.stroke();
  }
  const furTex = new THREE.CanvasTexture(furC);
  furTex.colorSpace = THREE.SRGBColorSpace;
  const fur = new THREE.MeshPhysicalMaterial({
    map: furTex,
    normalMap: getGunduzFurNormalMap(),
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.82,
    metalness: 0.01,
    sheen: 0.5,
    sheenColor: new THREE.Color(15445629),
    sheenRoughness: 0.66,
    envMapIntensity: 0.76,
    emissiveMap: furTex,
    emissive: new THREE.Color(16777215),
    emissiveIntensity: 0.06
  });
  _sharedPartMats = { hair, nose, ear, cap, tassel, robe, robeLower, sleeve, fur };
  return _sharedPartMats;
}
function addToothFlattenMorph(headGeo) {
  const pos = headGeo.attributes.position;
  if (!pos || headGeo.morphAttributes.position) return;
  const morphArr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let nz = z;
    if (Math.abs(x) < 0.13 && y > 0.57 && y < 0.75 && z > 0.42) {
      const wx = 1 - clamp((Math.abs(x) - 0.075) / 0.055, 0, 1);
      const wy = 1 - clamp(Math.abs(y - 0.665) / 0.088, 0, 1);
      const w = wx * wy;
      const targetZ = Math.min(z, 0.422);
      nz = lerp(z, targetZ, w);
    }
    morphArr[i * 3 + 0] = x;
    morphArr[i * 3 + 1] = y;
    morphArr[i * 3 + 2] = nz;
  }
  headGeo.morphAttributes.position = [new THREE.BufferAttribute(morphArr, 3)];
}
function createSculptMouthOverlay(headGeo) {
  const xMin = -0.225;
  const xMax = 0.225;
  const yMin = 0.545;
  const yMax = 0.815;
  const segX = 14;
  const segY = 12;
  const srcPos = headGeo.attributes.position;
  const frontPts = [];
  for (let i = 0; i < srcPos.count; i++) {
    const px = srcPos.getX(i);
    const py = srcPos.getY(i);
    const pz = srcPos.getZ(i);
    if (pz > 0.34 && px >= xMin - 0.05 && px <= xMax + 0.05 && py >= yMin - 0.05 && py <= yMax + 0.05) {
      frontPts.push([px, py, pz]);
    }
  }
  const sampleSurfaceZ = (qx, qy) => {
    let bestD = 1e9;
    let bestZ = 0.465;
    for (let i = 0; i < frontPts.length; i++) {
      const dx = frontPts[i][0] - qx;
      const dy = frontPts[i][1] - qy;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        bestZ = frontPts[i][2];
      }
    }
    return Math.min(bestZ, 0.478) + 0.015;
  };
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let iy = 0; iy <= segY; iy++) {
    const ty = iy / segY;
    const wy = lerp(yMax, yMin, ty);
    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX;
      const wx = lerp(xMin, xMax, tx);
      const wz = sampleSurfaceZ(wx, wy);
      pos.push(wx, wy, wz);
      uvs.push(tx, 1 - ty);
    }
  }
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      idx.push(a, c, b);
      idx.push(b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    normalMap: getGunduzFurNormalMap(),
    normalScale: new THREE.Vector2(0.14, 0.14),
    emissiveMap: tex,
    emissive: new THREE.Color(16777215),
    emissiveIntensity: 0.075,
    roughness: 0.8,
    metalness: 0.01,
    sheen: 0.42,
    sheenColor: new THREE.Color(15117436),
    envMapIntensity: 0.75,
    transparent: true,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  mesh.renderOrder = 3;
  let lastKey = "";
  function drawMouth(open = 0, wide = 0.65, mood = "happy") {
    const oq = Math.round(clamp(open, 0, 1) * 28) / 28;
    const wq = Math.round(clamp(wide, 0, 1) * 16) / 16;
    const key = `${oq}|${wq}|${mood}`;
    if (key === lastKey) return;
    lastKey = key;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (oq < 0.03) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const cx = w * 0.5;
    const cy = h * 0.44;
    const patchGrad = ctx.createRadialGradient(cx, cy + 12, 24, cx, cy + 14, 112);
    patchGrad.addColorStop(0, "rgba(182, 102, 60, 0.99)");
    patchGrad.addColorStop(0.58, "rgba(170, 92, 54, 0.96)");
    patchGrad.addColorStop(0.84, "rgba(158, 84, 49, 0.65)");
    patchGrad.addColorStop(1, "rgba(155, 82, 48, 0.0)");
    ctx.fillStyle = patchGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 110, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    const isShock = mood === "panic";
    const isSad = mood === "sad";
    const mouthHalfW = lerp(42, 82, wq) * (isShock ? 0.95 : 1);
    const mouthTopY = cy - 14;
    const mouthOpenH = lerp(16, 90, oq);
    const mouthBotY = mouthTopY + mouthOpenH;
    ctx.save();
    ctx.beginPath();
    if (isShock || isSad) {
      ctx.moveTo(cx - mouthHalfW, mouthBotY - 6);
      ctx.quadraticCurveTo(cx - mouthHalfW * 0.72, mouthTopY - 6, cx, mouthTopY - 2);
      ctx.quadraticCurveTo(cx + mouthHalfW * 0.72, mouthTopY - 6, cx + mouthHalfW, mouthBotY - 6);
      ctx.quadraticCurveTo(cx, mouthBotY + 12, cx - mouthHalfW, mouthBotY - 6);
    } else {
      ctx.moveTo(cx - mouthHalfW, mouthTopY + 2);
      ctx.quadraticCurveTo(cx - mouthHalfW * 0.45, mouthTopY + 14, cx, mouthTopY + 4);
      ctx.quadraticCurveTo(cx + mouthHalfW * 0.45, mouthTopY + 14, cx + mouthHalfW, mouthTopY + 2);
      ctx.bezierCurveTo(
        cx + mouthHalfW * 0.92,
        mouthBotY + 10,
        cx - mouthHalfW * 0.92,
        mouthBotY + 10,
        cx - mouthHalfW,
        mouthTopY + 2
      );
    }
    ctx.closePath();
    const cavityGrad = ctx.createLinearGradient(cx, mouthTopY, cx, mouthBotY + 10);
    cavityGrad.addColorStop(0, "#3a1010");
    cavityGrad.addColorStop(0.55, "#5b1c1c");
    cavityGrad.addColorStop(1, "#722323");
    ctx.fillStyle = cavityGrad;
    ctx.fill();
    ctx.clip();
    if (oq > 0.22) {
      const tongueY = mouthBotY + lerp(16, -2, oq);
      const tongueGrad = ctx.createRadialGradient(cx, tongueY - 8, 4, cx, tongueY + 6, 46);
      tongueGrad.addColorStop(0, "#f49a9a");
      tongueGrad.addColorStop(0.6, "#e67272");
      tongueGrad.addColorStop(1, "#c94f56");
      ctx.fillStyle = tongueGrad;
      ctx.beginPath();
      ctx.ellipse(cx, tongueY, mouthHalfW * 0.66, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const toothW = 22;
    const toothH = lerp(18, 28, Math.min(1, oq * 1.35));
    const toothTop = mouthTopY + 1;
    ctx.fillStyle = "#f2f5fa";
    ctx.strokeStyle = "#38160d";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.roundRect(cx - toothW - 1, toothTop, toothW, toothH, [2, 2, 7, 7]);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx + 1, toothTop, toothW, toothH, [2, 2, 7, 7]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#36140c";
    ctx.lineWidth = 5.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (isShock || isSad) {
      ctx.moveTo(cx - mouthHalfW, mouthBotY - 6);
      ctx.quadraticCurveTo(cx - mouthHalfW * 0.72, mouthTopY - 6, cx, mouthTopY - 2);
      ctx.quadraticCurveTo(cx + mouthHalfW * 0.72, mouthTopY - 6, cx + mouthHalfW, mouthBotY - 6);
      ctx.quadraticCurveTo(cx, mouthBotY + 12, cx - mouthHalfW, mouthBotY - 6);
    } else {
      ctx.moveTo(cx - mouthHalfW, mouthTopY + 2);
      ctx.quadraticCurveTo(cx - mouthHalfW * 0.45, mouthTopY + 14, cx, mouthTopY + 4);
      ctx.quadraticCurveTo(cx + mouthHalfW * 0.45, mouthTopY + 14, cx + mouthHalfW, mouthTopY + 2);
      ctx.bezierCurveTo(
        cx + mouthHalfW * 0.92,
        mouthBotY + 10,
        cx - mouthHalfW * 0.92,
        mouthBotY + 10,
        cx - mouthHalfW,
        mouthTopY + 2
      );
    }
    ctx.closePath();
    ctx.stroke();
    tex.needsUpdate = true;
  }
  return { mesh, drawMouth };
}
function create3DHeadAccessories() {
  const ideaBulb = new THREE.Group();
  ideaBulb.position.set(0, 2.46, 0.14);
  ideaBulb.scale.setScalar(0.82);
  const screwMat = new THREE.MeshStandardMaterial({ color: 11581636, metalness: 0.88, roughness: 0.25 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.13, 20), screwMat);
  base.position.y = -0.17;
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 16770170,
    emissive: 16762941,
    emissiveIntensity: 1.45,
    roughness: 0.14,
    clearcoat: 1,
    transparent: true,
    opacity: 0.94
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 18), glassMat);
  globe.scale.set(0.95, 1.08, 0.95);
  globe.position.y = 0.04;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.085, 0.12, 20), glassMat);
  neck.position.y = -0.09;
  const fil = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 8, 18),
    new THREE.MeshBasicMaterial({ color: 16777215 })
  );
  fil.position.y = 0.04;
  ideaBulb.add(base, neck, globe, fil);
  ideaBulb.visible = false;
  const headphones = new THREE.Group();
  const bandMat = new THREE.MeshPhysicalMaterial({
    color: 1981038,
    roughness: 0.36,
    metalness: 0.35,
    clearcoat: 0.55
  });
  const padMat = new THREE.MeshStandardMaterial({ color: 1382690, roughness: 0.78 });
  const accentRingMat = new THREE.MeshStandardMaterial({
    color: 3718648,
    emissive: 959977,
    emissiveIntensity: 1.8,
    roughness: 0.2
  });
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, 1.06, 0.02),
    new THREE.Vector3(-0.78, 1.54, 0.02),
    new THREE.Vector3(0, 1.72, 0.02),
    new THREE.Vector3(0.78, 1.54, 0.02),
    new THREE.Vector3(0.88, 1.06, 0.02)
  ]);
  const band = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 28, 0.048, 12, false), bandMat);
  band.castShadow = true;
  headphones.add(band);
  for (const s of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(s * 0.86, 1.06, 0.03);
    cup.rotation.z = s * 0.1;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.11, 24), bandMat);
    shell.rotation.z = Math.PI / 2;
    shell.castShadow = true;
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.045, 12, 24), padMat);
    pad.rotation.y = Math.PI / 2;
    pad.position.x = -s * 0.048;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 8, 24), accentRingMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = s * 0.056;
    cup.add(shell, pad, ring);
    headphones.add(cup);
  }
  headphones.visible = false;
  const questionMark = new THREE.Group();
  questionMark.position.set(-0.56, 1.88, 0.22);
  const qMat = new THREE.MeshPhysicalMaterial({
    color: 16765286,
    emissive: 16758531,
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.7,
    clearcoat: 0.8
  });
  const qCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.24, 0),
    new THREE.Vector3(0, 0.34, 0),
    new THREE.Vector3(0.1, 0.26, 0),
    new THREE.Vector3(0.06, 0.14, 0),
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0, 0.02, 0)
  ]);
  const qHook = new THREE.Mesh(new THREE.TubeGeometry(qCurve, 22, 0.038, 12, false), qMat);
  const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), qMat);
  qDot.position.set(0, -0.08, 0);
  questionMark.add(qHook, qDot);
  questionMark.visible = false;
  return { ideaBulb, headphones, questionMark };
}
export {
  addToothFlattenMorph,
  create3DHeadAccessories,
  createSculptMouthOverlay,
  getOrBuildSculptFaceMaterial,
  getSharedSculptPartMaterials
};
