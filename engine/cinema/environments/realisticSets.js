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
  const brass = new THREE.MeshStandardMaterial({ color: 0xb48143, metalness: 0.78, roughness: 0.33 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xd4c4a9, roughness: 0.84 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xffe0ad, emissive: 0xffce82, emissiveIntensity: 1.55 });
  function pipe(x, y, z, height, radius, mat = metal) {
    const m = put(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 16), mat), x, y, z);
    m.castShadow = true;
    return m;
  }
  // Printed details are generated locally so the sets also work offline.
  function plaque(text,w,h,x,y,z,background,ink) {
    const canvas=document.createElement('canvas');
    canvas.width=512;
    canvas.height=Math.round(512*h/w);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=background;
    ctx.fillRect(0,0,512,canvas.height);
    ctx.strokeStyle=ink;
    ctx.lineWidth=3;
    ctx.strokeRect(9,9,494,canvas.height-18);
    ctx.fillStyle=ink;
    ctx.font='bold '+Math.round(canvas.height*0.52)+'px Arial';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(text,256,canvas.height/2,455);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    put(new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map})),x,y,z);
  }
  const key = put(new THREE.DirectionalLight(night ? 0xabc8ff : 0xffe2be, exterior ? 3.2 : 1.75), -4, 6, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.012;
  group.add(new THREE.HemisphereLight(0xe1edff, 0x877362, night ? 0.35 : 0.8));
  box(ground, 40, 0.16, 40, 0, -0.08, 0);
  if (exterior) {
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x365065, roughness: 0.14, metalness: 0.66 });
    if (!village) {
      box(createPbrMaterial('wet_asphalt',{roughness:0.82}),36,0.025,4.4,0,0,0.22);
      for(let i=-6;i<=6;i++) box(trim,0.88,0.008,0.064,i*1.8,0.015,-1.51);
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 4.6;
      const z = -7 - Math.cos(i * 4);
      const floors = village ? 1 : 2 + Math.abs(i % 2);
      const h = 3 * floors;
      box(i % 2 ? wall : wood, 4.34, h, 4, x, h / 2, z);
      box(wood, 1, 2.18, 0.12, x, 1.09, z + 2);
      box(metal, 4.39, 0.23, 0.15, x, 0.13, z + 2);
      box(ground, 1.35, 0.14, 0.54, x, 0.07, z + 2.22);
      box(trim, 1.2, 0.1, 0.18, x, 2.24, z + 2.04);
      box(brass, 0.055, 0.21, 0.067, x + 0.34, 1.08, z + 2.09);
      pipe(x + 1.96, h/2, z + 2.11, h, 0.055);
      for (const side of [-1, 1]) {
        box(trim, 0.09, 2.13, 0.15, x + side * 0.54, 1.1, z + 2.02);
        if (village) box(metal, 2.82, 0.14, 4.65, x + side * 1.16, h + 0.54, z).rotation.z = -side * 0.48;
        for (let j = 0; j < floors; j++) {
          const y = 1.52 + 3 * j;
          box(metal, 1.09, 1.55, 0.12, x + side * 1.28, y, z + 2);
          box(glass, 0.96, 1.42, 0.08, x + side * 1.28, y, z + 2.06);
          box(metal, 1.02, 0.038, 0.07, x + side*1.28, y + 0.21, z + 2.114);
          box(metal, 0.036, 1.47, 0.065, x + side*1.28, y, z + 2.115);
          if (j>0) {
            box(ground, 1.52, 0.092, 0.69, x + side*1.28, y-0.88, z+2.3);
            box(metal, 1.5, 0.046, 0.052, x+side*1.28, y-0.15, z+2.6);
            for (let k=-3; k<=3; k++) pipe(x+side*1.28+k*0.22,y-0.51,z+2.6,0.72,0.012);
          }
          box(wood, 1.2, 0.08, 0.27, x + side * 1.28, y - 0.78, z + 2.08);
        }
      }
      if (!village) box(metal, 4.48, 0.1, 1.25, x, 2.56, z + 2.36);
      if (village) {
        const triangle = new THREE.Shape();
        triangle.moveTo(-2.17,0);
        triangle.lineTo(0,1.15);
        triangle.lineTo(2.17,0);
        triangle.closePath();
        put(new THREE.Mesh(new THREE.ShapeGeometry(triangle),wood),x,h,z+2.01);
        for(const side of [-1,1]) {
          for(let panel=0;panel<2;panel++) {
            const sx=x+side*(0.62+panel*1.34);
            box(wood,0.21,1.49,0.13,sx,1.52,z+2.1);
            for(const py of [0.94,2.1]) box(metal,0.21,0.052,0.02,sx,py,z+2.18);
          }
        }
        box(wall,0.48,1.64,0.52,x-1.45,h+0.72,z);
        box(metal,0.59,0.09,0.63,x-1.45,h+1.56,z);
      } else {
        const sign = ['FIRIN','KİTAP','ÇİÇEK','KAHVE','ATÖLYE','PASTANE','KIRTASİYE'][i+3];
        plaque(sign,1.94,0.41,x,2.87,z+2.11,i%2?'#19453e':'#732e27','#ffe8b6');
        box(trim,4.5,0.19,0.37,x,h,z+1.97);
        box(ground,4.58,0.12,1.31,x,0.06,-2.67);
        if (i%2===0) {
          pipe(x-1.8,1.58,-2.36,3,0.044);
          pipe(x-1.8,0.28,-2.36,0.44,0.106);
          pipe(x-1.8,3.11,-2.36,0.32,0.135,glow);
          pipe(x-1.8,3.3,-2.36,0.07,0.21);
        }
      }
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
    box(industrial ? metal : trim, 12, 0.14, 0.12, 0, 0.08, z+0.13);
    if (industrial) {
      for (const x of [-2.3,2.3]) {
        pipe(x, h/2, z+0.27, h, 0.058, brass);
        box(metal,2.3,0.14,0.23,x,4.86,z+0.49);
        box(glow,2.14,0.048,0.17,x,4.77,z+0.49);
        box(brass,0.053,0.005,10,x,0.004,0);
      }
      for (let i = -5; i <= 5; i += 2) {
        box(metal, 0.15, h, 0.24, i, h / 2, z + 0.16);
        box(metal, 0.16, 0.2, 12, i, h, 0);
        if (variant === 'storage' || Math.abs(i) > 3) {
          for (let j = 0; j < 4; j++) {
            box(metal, 2, 0.08, 1.1, i, 0.14 + j, z + 0.8);
            for (const dx of [-0.46, 0.46]) {
              const x=i+dx;
              const y=0.56+j;
              box(wood,0.85,0.75,0.92,x,y,z+0.8);
              for(const edge of [-0.31,0.31]) box(metal,0.038,0.75,0.93,x+edge,y,z+0.8);
              box(trim,0.235,0.13,0.012,x-0.11,y+0.125,z+1.264);
              box(metal,0.19,0.015,0.012,x-0.11,y+0.15,z+1.272);
            }
          }
        }
      }
      const safety = new THREE.MeshStandardMaterial({color:0xe5a833});
      for(const side of [-1,1]) {
        const x=side*1.42;
        pipe(x,0.56,-2.28,1.12,0.088,safety);
        for(const y of [0.68,0.88]) pipe(x,y,-2.28,0.085,0.09);
        pipe(x,0.043,-2.28,0.086,0.17);
        box(safety,0.046,0.006,5,side*1.23,0.007,-2.05);
        put(new THREE.PointLight(0xffd8a3,5.8,6),side*1.74,2.64,z+2.25);
      }
      if (variant === 'hangar') {
        plaque('HANGAR   04',2.17,0.57,0,2.8,z+0.5,'#253446','#ffca57');
        for(let i=-3;i<=3;i++) {
          box(metal,0.69,0.43,0.13,i*0.78,1.92,z+0.47);
          box(glow,0.6,0.32,0.04,i*0.78,1.92,z+0.547);
        }
        for(const x of [-2.95,2.95]) box(metal,0.15,4.82,0.3,x,2.41,z+0.44);
        for (let j = 0; j < 20; j++) box(metal, 5.8, 0.22, 0.14, 0, 0.12 + j * 0.23, z + 0.4);
      }
    } else {
      for(let i=-6;i<=6;i++) {
        box(wood,0.043,1.25,0.055,i*0.72,0.65,z+0.116);
      }
      box(wood,11.9,0.057,0.115,0,1.29,z+0.13);
      box(brass,11.9,0.012,0.12,0,1.33,z+0.13);
      for(let i=-2;i<=2;i++) {
        box(wood,0.726,0.24,0.55,i*0.75,0.732,z+0.46);
        box(brass,0.155,0.022,0.041,i*0.75,0.751,z+0.756);
      }
      put(createFramedGlassArt({ width: night ? 3 : 1.3, isDark: night }), 0.32, 2, z + 0.16);
      box(wood, 4, 0.11, 0.62, 0, 0.91, z + 0.45);
      for (const x of [-1.9, 1.9]) box(metal, 0.07, 0.91, 0.55, x, 0.455, z + 0.45);
      if (night) {
        const screen = new THREE.MeshStandardMaterial({color:0x19282e,emissive:0x071215});
        box(screen,2.91,1.15,0.018,0.32,2.26,z+0.235);
        for(let k=0;k<18;k++) {
          const height=0.15+0.34*(1+Math.sin(k*0.91)*0.61+Math.cos(k*2.84)*0.37);
          box(k%5 ? brass : glow,0.078,height,0.016,-0.91+0.143*k,1.76+height/2,z+0.253);
        }
      }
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
