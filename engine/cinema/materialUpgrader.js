import * as THREE from "../../three.module.js";
import { getPbrTextures } from "./pbrTextures.js";
import { resolveAssetUrl } from "./assetPaths.js";
import {
  getOrBuildSculptFaceMaterial,
  getSharedSculptPartMaterials
} from "./gunduzSculptMaterials.js";
function upgradeGlbMaterials(root, opts = {}) {
  const { isGunduzSculpt = false, envMapIntensity = 1.15 } = opts;
  let metalDetail = null;
  let woodDetail = null;
  const getMetalDetail = () => (metalDetail ||= getPbrTextures("brushed_metal", [2, 2]));
  const getWoodDetail = () => (woodDetail ||= getPbrTextures("walnut_wood", [2, 2]));
  root.traverse((node) => {
    const mesh = node;
    if (!mesh.isMesh) return;
    mesh.receiveShadow = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let hasTransparent = false;
    const upgraded = mats.map((orig) => {
      if (!orig || !(orig instanceof THREE.MeshStandardMaterial)) {
        if (orig?.transparent) hasTransparent = true;
        return orig;
      }
      if (orig.transparent && orig.opacity < 0.85) hasTransparent = true;
      const name = `${orig.name || ""} ${mesh.name || ""}`.toLowerCase();
      if (isGunduzSculpt) {
        const partMats = getSharedSculptPartMaterials();
        const mName = (mesh.name || "").toLowerCase();
        if (mName === "hair_sculpt") return partMats.hair;
        if (mName === "nose") return partMats.nose;
        if (mName === "ear_l" || mName === "ear_r") return partMats.ear;
        if (mName === "cap_crown" || mName === "cap_board") return partMats.cap;
        if (mName.startsWith("tassel_")) return partMats.tassel;
        if (mName === "robe_body") return partMats.robe;
        if (mName === "head_sculpt") {
          const defUrl = resolveAssetUrl("gunduz/default.png");
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = defUrl;
          const cachedPack = getOrBuildSculptFaceMaterial(
            defUrl,
            img.complete && img.naturalWidth > 0 ? img : null,
            img.complete && img.naturalWidth > 0 ? img : null,
            "default.png"
          );
          if (!img.complete) {
            img.onload = () => {
              const readyPack = getOrBuildSculptFaceMaterial(
                `${defUrl}#statue`,
                img,
                img,
                "default.png"
              );
              mesh.material = readyPack.material;
            };
          }
          return cachedPack.material;
        }
        return partMats.ear;
      }
      if (name.includes("glow") || name.includes("bulb") || name.includes("rec_red") || name.includes("led") || name.includes("screen")) {
        const emColor = orig.color.clone();
        orig.emissive.copy(emColor);
        orig.emissiveIntensity = name.includes("screen") ? 0.95 : 2.1;
        orig.roughness = Math.min(orig.roughness, 0.22);
        orig.envMapIntensity = envMapIntensity;
        return orig;
      }
      if (name.includes("glass") || name.includes("lens_glass")) {
        hasTransparent = true;
        const glass = new THREE.MeshPhysicalMaterial({
          color: orig.color.clone(),
          roughness: 0.06,
          metalness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          reflectivity: 1,
          ior: 1.5,
          transparent: true,
          opacity: 0.78,
          envMapIntensity: envMapIntensity * 1.4
        });
        return glass;
      }
      if (orig.metalness >= 0.55 || name.includes("gold") || name.includes("chrome") || name.includes("brass") || name.includes("steel") || name.includes("alu") || name.includes("metal")) {
        orig.metalness = Math.max(orig.metalness, 0.82);
        orig.roughness = Math.min(Math.max(orig.roughness, 0.14), 0.36);
        orig.envMapIntensity = envMapIntensity * 1.3;
        if (!orig.normalMap && !orig.map) {
          const md = getMetalDetail();
          orig.normalMap = md.normalMap;
          orig.normalScale = new THREE.Vector2(0.18, 0.18);
        }
        return orig;
      }
      if (name.includes("wood") || name.includes("walnut") || name.includes("oak")) {
        orig.roughness = Math.max(orig.roughness, 0.46);
        orig.envMapIntensity = envMapIntensity * 0.9;
        if (!orig.normalMap && !orig.map) {
          const wd = getWoodDetail();
          orig.normalMap = wd.normalMap;
          orig.normalScale = new THREE.Vector2(0.35, 0.35);
          orig.roughnessMap = wd.roughnessMap;
        }
        return orig;
      }
      orig.envMapIntensity = envMapIntensity;
      if (name.includes("marble") || name.includes("ceramic")) {
        const phys = new THREE.MeshPhysicalMaterial({
          color: orig.color.clone(),
          map: orig.map,
          normalMap: orig.normalMap,
          roughnessMap: orig.roughnessMap,
          roughness: Math.min(orig.roughness, 0.28),
          metalness: orig.metalness,
          clearcoat: 0.65,
          clearcoatRoughness: 0.18,
          envMapIntensity: envMapIntensity * 1.15
        });
        return phys;
      }
      return orig;
    });
    mesh.castShadow = !hasTransparent;
    mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
  });
}
function normalizeExternalGlb(model, targetMaxDim = 1.25) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z);
  if (maxDim > 1e-3 && (maxDim > 3.2 || maxDim < 0.18)) {
    const scaleFactor = targetMaxDim / maxDim;
    model.scale.multiplyScalar(scaleFactor);
    model.updateMatrixWorld(true);
    box.setFromObject(model);
    box.getCenter(center);
  }
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;
}
export {
  normalizeExternalGlb,
  upgradeGlbMaterials
};
