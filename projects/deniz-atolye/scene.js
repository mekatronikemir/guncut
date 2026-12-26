// scene.js — GünCut Otonom Sinema Video Motoru başlangıç sahnesi
import * as THREE from './lib/three.module.js';
import {
  CinemaDirector,
  createCinemaEnvironment,
  createCatalogObject,
  createPbrMaterial,
  setAssetBaseUrl,
  updateManagedObjectAnimation,
} from './lib/engine/cinema/index.js';
import { applyCameraTrack } from './lib/engine/camera.js';
import { CAPTIONS } from './captions.js';

setAssetBaseUrl('./assets');


const director = new CinemaDirector({
  root: document.getElementById('root'),
  style: 'realistic_3d',
  width: 1080,
  height: 1920,
  captions: CAPTIONS,
  qualityTier: 'ultra',
});

const workshop = createCinemaEnvironment('cop_adam_hangar', {
  style: 'realistic_3d',
  renderer: director.renderer,
});

// Bu projeye özgü set. Ana katalog veya oynatıcı değişmeden yeni bir atölye kurulur.
const steel = createPbrMaterial('brushed_metal', { metalness: 0.78, roughness: 0.48 });
const timber = createPbrMaterial('oak_wood');
const red = new THREE.MeshStandardMaterial({ color: 0x9e351e, roughness: 0.38 });
function place(geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  workshop.scene.add(m);
  return m;
}
function box(material, w, h, d, ...pos) {
  return place(new THREE.BoxGeometry(w,h,d), material, ...pos);
}
box(timber, 3.6,0.095,0.8, 0,0.92,-1.36);
box(steel, 3.5,1.28,0.08, 0,1.67,-1.73);
for (const side of [-1,1]) {
  for (const z of [-1.68,-1.04]) box(steel,0.075,0.9,0.075,side*1.68,0.45,z);
  box(red,0.82,0.74,0.64,side*1.06,0.47,-1.38);
  for (let j=0;j<5;j++) box(steel,0.74,0.035,0.05,side*1.06,0.21+j*0.14,-1.045);
  for (let j=0;j<6;j++) {
    const x = side*(0.56+j*0.138);
    const h = 0.19+j*0.038;
    box(steel,0.035,h,0.03,x,2.03-h/2,-1.65);
    place(new THREE.TorusGeometry(0.036,0.012,8,24),steel,x,2.055,-1.65);
    box(red,0.046,0.135,0.042,x,2.03-h,-1.65);
  }
}
const strip = new THREE.RectAreaLight(0xffdfb4, 7, 3.2, 0.18);
strip.position.set(0,2.29,-1.36);
strip.lookAt(0,1.1,-1.65);
workshop.scene.add(strip);
box(new THREE.MeshBasicMaterial({color:0xffedce}),3.2,0.035,0.09,0,2.31,-1.47);

const deniz = createCatalogObject({
  id: 'deniz_main',
  catalogId: 'char_deniz',
  kind: 'character',
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  params: { expression: 'default', speaking: true, gesture: 'explain' },
});
workshop.scene.add(deniz.root);

const cam = new THREE.PerspectiveCamera(44, 1080 / 1920, 0.08, 160);

director.addShot({
  id: 's01_intro',
  start: 0,
  end: 4,
  fadeIn: 0,
  fadeMode: 'cut',
  environment: 'cop_adam_hangar',
  hdri: workshop.hdriId,
  scene: workshop.scene,
  camera: cam,
  update(t) {
    deniz.data.params.gesture = t < 2 ? 'explain' : 'point_screen';
    updateManagedObjectAnimation(deniz, t, 'cop_adam_hangar');
    applyCameraTrack(
      cam,
      [
        { t: 0, pos: [0.42, 1.56, 2.52], look: [0, 1.25, 0], fov: 44 },
        { t: 4, pos: [-0.36, 1.52, 1.83], look: [0, 1.36, 0], fov: 42, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.022, seed: 1 }
    );
  },
});

await director.prepare();
director.mount('main');
