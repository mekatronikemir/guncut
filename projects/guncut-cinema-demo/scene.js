// scene.js — GünCut Otonom 3B Sinema Video Motoru Uçtan Uca Demo (14.50 sn)
// 4 Sahne: Sinema Gündüz Ofisi -> Yağmurlu Gece Sokağı + Sculta Kamera -> Çöp Adam Ofisi -> Sinema Podcast Finali
import * as THREE from './lib/three.module.js';
import {
  CinemaDirector,
  createCatalogObject,
  createCinemaEnvironment,
  preloadGunduzTextures,
  setAssetBaseUrl,
  updateManagedObjectAnimation,
} from './lib/engine/cinema/index.js';
import { applyCameraTrack } from './lib/engine/camera.js';
import { CAPTIONS } from './captions.js';

setAssetBaseUrl('./assets');
await preloadGunduzTextures('./assets/gunduz', ['default', 'idea', 'focused', 'victory']);
await new Promise((r) => setTimeout(r, 40));

const director = new CinemaDirector({
  root: document.getElementById('root'),
  style: 'cinema',
  width: 1080,
  height: 1920,
  captions: CAPTIONS,
  qualityTier: 'ultra',
});

function makeCam(fov = 44) {
  return new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.08, 160);
}

// =============================================================================
// SAHNE 1: SİNEMA PBR GÜNDÜZ OFİSİ (0.00 - 5.45s)
// =============================================================================
const officeEnv = createCinemaEnvironment('gunduz_studio_clean', {
  studioMonitor: { badge: 'OTONOM ●', title: 'GÜNCUT 3B', subtitle: 'SİNEMA MOTORU' },
  renderer: director.renderer,
});

const gunduzOffice = createCatalogObject({
  id: 'gunduz_s1',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [0, 0, -0.88],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  params: { expression: 'default', speaking: true, gesture: 'explain' },
});
const kupa = createCatalogObject({
  id: 'kupa_s1',
  catalogId: 'sculta_altin_kupa',
  kind: 'sculta',
  position: [0.98, 0.80, -0.45],
  rotation: [0, -28, 0],
  scale: [0.85, 0.85, 0.85],
});
officeEnv.scene.add(gunduzOffice.root, kupa.root);

director.addShot({
  id: 's01_gunduz_office',
  start: 0.0,
  end: 5.45,
  fadeIn: 0,
  fadeMode: 'cut',
  environment: 'gunduz_studio_clean',
  cinema: { look: 'dramatic_film', dofStrength: 0.34, volumetricIntensity: 0.9 },
  hdri: officeEnv.hdriId,
  scene: officeEnv.scene,
  camera: makeCam(44),
  update(t) {
    const isIdea = t >= 3.10 && t < 4.35;
    const isPoint = t >= 4.35;
    gunduzOffice.data.params.expression = isIdea ? 'idea' : 'default';
    gunduzOffice.data.params.lightbulb = isIdea;
    gunduzOffice.data.params.gesture = isPoint ? 'point_screen' : isIdea ? 'chin_think' : 'explain';
    gunduzOffice.data.params.lookYaw = isPoint ? 0.22 : 0;
    updateManagedObjectAnimation(gunduzOffice, t, 'gunduz_studio_clean');

    if (officeEnv.setMonitor) {
      officeEnv.setMonitor({
        badge: 'OTONOM ●',
        title: isIdea ? 'TAM KONTROL' : 'GÜNCUT 3B',
        subtitle: isPoint ? 'SAHNE GEÇİŞİ >>' : 'SİNEMA MOTORU',
        progress: 0.15 + (t / 5.45) * 0.75,
      });
    }

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [0.78, 1.62, 2.28], look: [0.02, 1.28, -0.82], fov: 45 },
        { t: 2.4, pos: [0.18, 1.54, 1.88], look: [0.0, 1.26, -0.82], fov: 42, ease: 'whip' },
        { t: 5.45, pos: [-0.62, 1.58, 2.08], look: [0.05, 1.26, -0.80], fov: 43, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.024, impulses: [{ t: 3.15, amp: 0.055, fovKick: -2.0, decay: 9 }], seed: 1 }
    );
  },
});

// =============================================================================
// SAHNE 2: YAĞMURLU GECE ŞEHİR SOKAĞI + SCULTA SİNEMA KAMERASI (5.45 - 9.35s)
// =============================================================================
const streetEnv = createCinemaEnvironment('night_rain_street', {
  renderer: director.renderer,
});

const gunduzStreet = createCatalogObject({
  id: 'gunduz_s2',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [-0.36, 0, -1.25],
  rotation: [0, 14, 0],
  scale: [1, 1, 1],
  params: { expression: 'focused', speaking: true, gesture: 'open_hands', headphones: true },
});
const cinemaCamProp = createCatalogObject({
  id: 'cam_s2',
  catalogId: 'sculta_sinema_kamerasi',
  kind: 'sculta',
  position: [0.64, 0, -1.05],
  rotation: [0, 150, 0],
  scale: [1.05, 1.05, 1.05],
});
const streetSpot = createCatalogObject({
  id: 'spot_s2',
  catalogId: 'light_spot_beam',
  kind: 'light',
  position: [0.25, 3.6, -0.4],
  rotation: [0, 0, 12],
  params: { color: '#ffd494', intensity: 18, distance: 12, beamOpacity: 0.11 },
});
streetEnv.scene.add(gunduzStreet.root, cinemaCamProp.root, streetSpot.root);

director.addShot({
  id: 's02_night_street',
  start: 5.45,
  end: 9.35,
  fadeIn: 0.24,
  fadeMode: 'whip_left',
  environment: 'night_rain_street',
  cinema: { look: 'noir_night', dofStrength: 0.36, volumetricIntensity: 1.0 },
  hdri: streetEnv.hdriId,
  scene: streetEnv.scene,
  camera: makeCam(45),
  update(t) {
    gunduzStreet.data.params.gesture = t > 2.4 ? 'point_screen' : 'open_hands';
    updateManagedObjectAnimation(gunduzStreet, t, 'night_rain_street');
    cinemaCamProp.root.rotation.y = (150 * Math.PI) / 180 + Math.sin(t * 1.4) * 0.14;

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-0.85, 1.68, 2.75], look: [0.05, 1.24, -1.18], fov: 46 },
        { t: 2.1, pos: [0.12, 1.54, 2.48], look: [0.08, 1.20, -1.12], fov: 44, ease: 'whip' },
        { t: 3.9, pos: [0.78, 1.58, 2.62], look: [0.14, 1.18, -1.08], fov: 43, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.026, impulses: [{ t: 2.75, amp: 0.06, fovKick: -2.2, decay: 9 }], seed: 2 }
    );
  },
});

// =============================================================================
// SAHNE 3: KLASİK ÇÖP ADAM OFİSİ — SİNEMA HUZMELİ (9.35 - 12.38s)
// =============================================================================
const stickEnv = createCinemaEnvironment('cop_adam_office', {
  renderer: director.renderer,
});

const desk = createCatalogObject({
  id: 'desk_s3',
  catalogId: 'prop_desk',
  kind: 'prop',
  position: [0, 0, -0.75],
});
const redBtn = createCatalogObject({
  id: 'btn_s3',
  catalogId: 'prop_red_button',
  kind: 'prop',
  position: [0.42, 0.80, -0.62],
  params: { label: 'OTONOM', sublabel: 'BAŞLAT' },
});
const mug = createCatalogObject({
  id: 'mug_s3',
  catalogId: 'prop_mug',
  kind: 'prop',
  position: [-0.46, 0.80, -0.60],
  params: { label: 'GÜNDÜZ' },
});
const stickman = createCatalogObject({
  id: 'stick_s3',
  catalogId: 'char_stickman',
  kind: 'character',
  position: [0, 0, -1.35],
  params: {
    outfit: 'suit',
    primaryColor: '#2d4b7a',
    secondaryColor: '#c92a24',
    headwear: 'side_part_dark',
    expression: 'shocked',
    glasses: true,
    talking: true,
    poseMode: 'idle',
  },
});
stickEnv.scene.add(desk.root, redBtn.root, mug.root, stickman.root);

director.addShot({
  id: 's03_cop_adam_office',
  start: 9.35,
  end: 12.38,
  fadeIn: 0.24,
  fadeMode: 'zoom_in',
  environment: 'cop_adam_office',
  cinema: { look: 'stylized_cinema', dofStrength: 0.20, volumetricIntensity: 0.85 },
  hdri: stickEnv.hdriId,
  scene: stickEnv.scene,
  camera: makeCam(45),
  update(t) {
    const pressed = t > 1.25;
    stickman.data.params.expression = pressed ? 'big_smile' : 'shocked';
    stickman.data.params.rightArmRaise = pressed ? 0.65 : 0.15;
    updateManagedObjectAnimation(stickman, t, 'cop_adam_office');

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-0.95, 1.92, 2.88], look: [0.0, 1.48, -1.25], fov: 46 },
        { t: 1.35, pos: [0.18, 1.84, 2.25], look: [0.05, 1.44, -1.25], fov: 43, ease: 'whip' },
        { t: 3.03, pos: [0.85, 1.92, 2.68], look: [0.0, 1.46, -1.25], fov: 44, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.025, impulses: [{ t: 1.30, amp: 0.08, fovKick: -2.4, decay: 8.5 }], seed: 3 }
    );
  },
});

// =============================================================================
// SAHNE 4: KARANLIK SİNEMA / PODCAST STÜDYOSU — ZAFER FİNALİ (12.38 - 14.50s)
// =============================================================================
const podcastEnv = createCinemaEnvironment('cinema_podcast_studio', {
  studioMonitor: { badge: 'HAZIR ●', title: 'GÜNCUT 2.0', subtitle: 'OTONOM MOTOR' },
  renderer: director.renderer,
});

const gunduzFinal = createCatalogObject({
  id: 'gunduz_s4',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [0, 0, -0.88],
  params: { expression: 'victory', speaking: true, gesture: 'thumbs_up' },
});
const klaket = createCatalogObject({
  id: 'klaket_s4',
  catalogId: 'sculta_yonetmen_klakesi',
  kind: 'sculta',
  position: [0.86, 0.80, -0.35],
  rotation: [0, -30, 0],
  scale: [0.85, 0.85, 0.85],
});
podcastEnv.scene.add(gunduzFinal.root, klaket.root);

director.addShot({
  id: 's04_podcast_victory',
  start: 12.38,
  end: 14.50,
  fadeIn: 0.22,
  fadeMode: 'whip_right',
  environment: 'cinema_podcast_studio',
  cinema: { look: 'noir_night', dofStrength: 0.34, volumetricIntensity: 0.95 },
  hdri: podcastEnv.hdriId,
  scene: podcastEnv.scene,
  camera: makeCam(44),
  update(t) {
    gunduzFinal.data.params.speaking = t < 1.85;
    updateManagedObjectAnimation(gunduzFinal, t, 'cinema_podcast_studio');

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-0.56, 1.58, 2.28], look: [0.0, 1.26, -0.82], fov: 45 },
        { t: 2.12, pos: [0.34, 1.54, 2.10], look: [0.0, 1.26, -0.82], fov: 43, ease: 'outCubic' },
      ],
      t,
      { drift: 0.022, impulses: [{ t: 0.25, amp: 0.055, fovKick: -2.0, decay: 9 }], seed: 4 }
    );
  },
});

await director.prepare();
director.mount('main');
