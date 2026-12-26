import * as THREE from '../../../three.module.js';
import { createPbrMaterial } from '../pbrTextures.js';
import {
  createArchitecturalWindow, createBeveledBox, createBookRow, createFramedGlassArt,
  createRealisticPlant, createWarmDeskLamp,
} from './realisticProps.js';

// Replace the seven toon/block sets. The other seven already use cinema builders.
const variants = {
  cop_adam_office: 'office', cop_adam_war_room: 'briefing', cop_adam_storage: 'storage',
  cop_adam_hangar: 'hangar', roblox_room: 'loft', roblox_town: 'town', minecraft_village: 'village',
};

export function buildRealisticSet(id) {
  const variant = Object.hasOwn(variants, id) ? variants[id] : null;
  if (!variant) return null;
  const group = new THREE.Group();
  const village = variant === 'village';
  const exterior = village || variant === 'town';
  const industrial = variant === 'storage' || variant === 'hangar';
  const night = variant === 'briefing';
  const put = (obj, x, y, z) => {
    obj.position.set(x, y, z);
    group.add(obj);
    return obj;
  };
  const box = (mat, w, h, d, x, y, z) => {
    const m = put(new THREE.Mesh(createBeveledBox(w, h, d), mat), x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const wood = createPbrMaterial('oak_wood');
  const metal = createPbrMaterial('brushed_metal', { metalness: 0.74, color: 0x48525a });
  const wall = createPbrMaterial(industrial || variant === 'town' ? 'brick_wall' : 'plaster_wall',
    { color: night ? 0x43505e : 0xe5d9c6 });
  const ground = createPbrMaterial(industrial || exterior ? 'concrete' : 'wood_floor', {
    color: village ? 0xb9a686 : 0xe6e2da, roughness: 0.83,
  });
  const key = put(new THREE.DirectionalLight(night ? 0xabc8ff : 0xffe2be, exterior ? 3.2 : 1.75), -4, 6, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.012;
  group.add(new THREE.HemisphereLight(0xe1edff, 0x877362, night ? 0.35 : 0.8));
  box(ground, 40, 0.16, 40, 0, -0.08, 0);
  if (exterior) {
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x365065, roughness: 0.14, metalness: 0.66 });
    for (let i = -3; i <= 3; i++) {
      const x = i * 4.6;
      const z = -7 - Math.cos(i * 4);
      const floors = village ? 1 : 2 + Math.abs(i % 2);
      const h = 3 * floors;
      box(i % 2 ? wall : wood, 4.34, h, 4, x, h / 2, z);
      box(wood, 1, 2.18, 0.12, x, 1.09, z + 2);
      for (const side of [-1, 1]) {
        if (village) box(metal, 2.82, 0.14, 4.65, x + side * 1.16, h + 0.54, z).rotation.z = -side * 0.48;
        for (let j = 0; j < floors; j++) {
          const y = 1.52 + 3 * j;
          box(metal, 1.09, 1.55, 0.12, x + side * 1.28, y, z + 2);
          box(glass, 0.96, 1.42, 0.08, x + side * 1.28, y, z + 2.06);
          box(wood, 1.2, 0.08, 0.27, x + side * 1.28, y - 0.78, z + 2.08);
        }
      }
      if (!village) box(metal, 4.48, 0.1, 1.25, x, 2.56, z + 2.36);
      put(createRealisticPlant(2.6), x - 1.9, 0, z + 2.8);
    }
  } else {
    const h = industrial ? 6 : 3.75;
    const z = industrial ? -6 : -3.9;
    box(wall, 12, h, 0.15, 0, h / 2, z);
    for (const side of [-1, 1]) {
      box(wall, 0.15, h, 14, side * 6, h / 2, 0);
      put(createArchitecturalWindow({ lightIntensity: night ? 0.35 : 3 }), side * 5.88, 2, -1).rotation.y = -side * Math.PI / 2;
    }
    if (industrial) {
      for (let i = -5; i <= 5; i += 2) {
        box(metal, 0.15, h, 0.24, i, h / 2, z + 0.16);
        box(metal, 0.16, 0.2, 12, i, h, 0);
        if (variant === 'storage' || Math.abs(i) > 3) {
          for (let j = 0; j < 4; j++) {
            box(metal, 2, 0.08, 1.1, i, 0.14 + j, z + 0.8);
            for (const dx of [-0.46, 0.46]) box(wood, 0.85, 0.75, 0.92, i + dx, 0.56 + j, z + 0.8);
          }
        }
      }
      if (variant === 'hangar') {
        for (let j = 0; j < 20; j++) box(metal, 5.8, 0.22, 0.14, 0, 0.12 + j * 0.23, z + 0.4);
      }
    } else {
      put(createFramedGlassArt({ width: night ? 3 : 1.3, isDark: night }), 0.32, 2, z + 0.16);
      box(wood, 4, 0.11, 0.62, 0, 0.91, z + 0.45);
      for (const x of [-1.9, 1.9]) box(metal, 0.07, 0.91, 0.55, x, 0.455, z + 0.45);
      put(createWarmDeskLamp(), 1.44, 0.97, z + 0.46);
      put(createBookRow(), -0.85, 0.97, z + 0.48);
      put(createRealisticPlant(2.3), -2.32, 0, z + 0.81);
      if (variant === 'loft') put(createArchitecturalWindow(), -1.85, 2.2, z + 0.2);
    }
  }
  return {
    group, background: new THREE.Color(exterior ? 0xb3cfde : 0x282330),
    fog: exterior ? new THREE.FogExp2(0xc2d5de, 0.047) : null,
    hdri: night ? 'studio_dramatic' : 'daylight_window',
  };
}
