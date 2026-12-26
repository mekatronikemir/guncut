import * as THREE from "../../three.module.js";
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function buildGunduzHeadPbrMaps(headCanvas, fileName) {
  const S = 512;
  const srcC = document.createElement("canvas");
  srcC.width = S;
  srcC.height = S;
  const sCtx = srcC.getContext("2d", { willReadFrequently: true });
  sCtx.drawImage(headCanvas, 0, 0, S, S);
  const src = sCtx.getImageData(0, 0, S, S).data;
  const isIdea = fileName === "idea.png";
  const isGlowFocus = fileName === "glow_focus.png";
  const luma = new Float32Array(S * S);
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = S;
  roughCanvas.height = S;
  const rCtx = roughCanvas.getContext("2d");
  const roughImg = rCtx.createImageData(S, S);
  const rData = roughImg.data;
  const emCanvas = document.createElement("canvas");
  emCanvas.width = S;
  emCanvas.height = S;
  const eCtx = emCanvas.getContext("2d");
  const emImg = eCtx.createImageData(S, S);
  const eData = emImg.data;
  const ccCanvas = document.createElement("canvas");
  ccCanvas.width = S;
  ccCanvas.height = S;
  const ccCtx = ccCanvas.getContext("2d");
  const ccImg = ccCtx.createImageData(S, S);
  const ccData = ccImg.data;
  let hasBrightEmissive = false;
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const i = y * S + x;
      const p = i * 4;
      const a = src[p + 3];
      const r = src[p + 0] / 255;
      const g = src[p + 1] / 255;
      const b = src[p + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      luma[i] = a > 12 ? lum : 0;
      if (a < 12) {
        rData[p + 0] = rData[p + 1] = rData[p + 2] = 220;
        rData[p + 3] = 255;
        ccData[p + 0] = ccData[p + 1] = ccData[p + 2] = 0;
        ccData[p + 3] = 255;
        eData[p + 0] = eData[p + 1] = eData[p + 2] = 0;
        eData[p + 3] = 255;
        continue;
      }
      let rough = 0.84;
      let clearcoat = 0;
      let emBoost = 0.09;
      const dEyeL = Math.hypot((u - 0.395) / 0.068, (v - 0.455) / 0.065);
      const dEyeR = Math.hypot((u - 0.605) / 0.068, (v - 0.455) / 0.065);
      const inEye = dEyeL < 1 || dEyeR < 1;
      const dNose = Math.hypot((u - 0.5) / 0.072, (v - 0.525) / 0.055);
      const inNose = dNose < 1 && lum < 0.48;
      const isBlueCap = b > r + 0.08 && b > 0.28 && v < 0.48;
      const isDarkHair = lum < 0.24 && !inEye && !inNose;
      if (inEye) {
        rough = 0.28;
        clearcoat = 0.48;
        emBoost = 0.14;
      } else if (inNose) {
        rough = 0.3;
        clearcoat = 0.45;
        emBoost = 0.07;
      } else if (isBlueCap) {
        rough = 0.78;
        emBoost = 0.06;
      } else if (isDarkHair) {
        rough = 0.56;
        emBoost = 0.05;
      }
      if (isIdea && v < 0.31 && u > 0.34 && u < 0.68 && r > 0.72 && g > 0.56) {
        rough = 0.18;
        clearcoat = 0.75;
        emBoost = 0.82;
        hasBrightEmissive = true;
      } else if (isGlowFocus && inEye && lum > 0.45) {
        rough = 0.1;
        clearcoat = 1;
        emBoost = 0.85;
        hasBrightEmissive = true;
      }
      const grain = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1 * 0.03;
      const rv = Math.round(clamp(rough + grain, 0.1, 0.96) * 255);
      rData[p + 0] = rData[p + 1] = rData[p + 2] = rv;
      rData[p + 3] = 255;
      const ccv = Math.round(clamp(clearcoat, 0, 1) * 255);
      ccData[p + 0] = ccData[p + 1] = ccData[p + 2] = ccv;
      ccData[p + 3] = 255;
      eData[p + 0] = Math.round(clamp(r * emBoost, 0, 1) * 255);
      eData[p + 1] = Math.round(clamp(g * emBoost, 0, 1) * 255);
      eData[p + 2] = Math.round(clamp(b * emBoost, 0, 1) * 255);
      eData[p + 3] = 255;
    }
  }
  rCtx.putImageData(roughImg, 0, 0);
  ccCtx.putImageData(ccImg, 0, 0);
  eCtx.putImageData(emImg, 0, 0);
  const normCanvas = document.createElement("canvas");
  normCanvas.width = S;
  normCanvas.height = S;
  const nCtx = normCanvas.getContext("2d");
  const normImg = nCtx.createImageData(S, S);
  const nData = normImg.data;
  const strength = 1.45;
  for (let y = 0; y < S; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(S - 1, y + 1);
    for (let x = 0; x < S; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(S - 1, x + 1);
      const tl = luma[ym * S + xm];
      const t = luma[ym * S + x];
      const tr = luma[ym * S + xp];
      const l = luma[y * S + xm];
      const r = luma[y * S + xp];
      const bl = luma[yp * S + xm];
      const b = luma[yp * S + x];
      const br = luma[yp * S + xp];
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nz = 1;
      const invLen = 1 / Math.hypot(dx, dy, nz);
      const p = (y * S + x) * 4;
      nData[p + 0] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nData[p + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      nData[p + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nData[p + 3] = 255;
    }
  }
  nCtx.putImageData(normImg, 0, 0);
  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;
  const clearcoatMap = new THREE.CanvasTexture(ccCanvas);
  clearcoatMap.colorSpace = THREE.NoColorSpace;
  clearcoatMap.anisotropy = 4;
  clearcoatMap.needsUpdate = true;
  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;
  emissiveMap.needsUpdate = true;
  return { normalMap, roughnessMap, clearcoatMap, emissiveMap, hasBrightEmissive };
}
let _furNormalCache = null;
function getGunduzFurNormalMap() {
  if (_furNormalCache) return _furNormalCache;
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgb(128,128,255)";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const x = i * 53 % S;
    const y = i * 97 % S;
    const len = 10 + i % 14;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(155,140,255,0.45)" : "rgba(102,118,255,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y + len * 0.5, x - 1, y + len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  _furNormalCache = tex;
  return tex;
}
export {
  buildGunduzHeadPbrMaps,
  getGunduzFurNormalMap
};
