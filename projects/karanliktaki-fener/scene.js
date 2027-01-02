// scene.js — "Karanlıktaki Fener" — GünCut 3B Sinema Reels (1080x1920 @ 30fps)
// 6 Sinematik Sahne (4 Paylaşımlı 3B Ortam) | Kontrollü Düşük-Orta Pozlama | Box3-Kesin Yerleşim | Dinamik Beat Senkronu
import * as THREE from './lib/three.module.js';
import {
  CinemaDirector,
  createCatalogObject,
  createCinemaEnvironment,
  createDustMotes,
  preloadGunduzTextures,
  setAssetBaseUrl,
  updateManagedObjectAnimation,
} from './lib/engine/cinema/index.js';
import { applyCameraTrack } from './lib/engine/camera.js';
import { CAPTIONS, SHOT_TIMES, QUOTE_START_S3 } from './captions.js';

setAssetBaseUrl('./assets');
await preloadGunduzTextures('./assets/gunduz', [
  'default',
  'focused',
  'thinking',
  'idea',
  'happy',
  'victory',
]);
await new Promise((r) => setTimeout(r, 40));

// GPU (Colab T4) üzerinde 'ultra' profil (1080x1920, GTAO + 2048 gölge + 12-tap Bokeh + SMAA) çalışır.
// ?cpuDirect=1 parametresiyle CPU SwiftShader'da EffectComposer yerine doğrudan Three.js AgX+HDRI+PBR+volumetrik
// hattı kullanılır (~15-20x daha hızlı); renk grade ve 1080x1920 Lanczos + keskin altyazı ffmpeg'de uygulanır.
const _qs = new URLSearchParams(window.location.search);
const _fastRender = _qs.get('fastRender') === '1';
const _cpuDirect = _qs.get('cpuDirect') === '1';
const _stageW = _cpuDirect ? 432 : _fastRender ? 540 : 1080;
const _stageH = _cpuDirect ? 768 : _fastRender ? 960 : 1920;

const director = new CinemaDirector({
  root: document.getElementById('root'),
  style: 'cinema',
  width: _stageW,
  height: _stageH,
  captions: _cpuDirect ? [] : CAPTIONS,
  qualityTier: (_fastRender || _cpuDirect) ? 'fast' : 'ultra',
});

if (_cpuDirect) {
  director.renderer.shadowMap.autoUpdate = false;
  let _lastShotId = null;
  let _frameTick = 0;
  // Doğrudan Three.js AgX + HDRI + PBR + önbellekli gölge + volumetrik render
  director.renderAt = function cpuDirectRenderAt(t) {
    const time = Math.max(0, Number(t) || 0);
    let curr = this.shots[this.shots.length - 1];
    for (let i = 0; i < this.shots.length; i++) {
      if (time >= this.shots[i].start && time < this.shots[i].end) {
        curr = this.shots[i];
        break;
      }
    }
    if (!curr) return;
    const localT = Math.max(0, time - curr.start);
    if (typeof curr.update === 'function') curr.update.call(curr, localT, time);
    if (curr.scene) {
      curr.scene.environmentIntensity = curr.cinema?.envIntensity ?? 0.45;
      curr.scene.traverse((obj) => {
        if (obj.userData?.updateVolumetric) {
          obj.userData.updateVolumetric(localT, curr.cinema?.volumetricIntensity ?? 0.65, true);
        }
      });
    }
    if (curr.id !== _lastShotId || (curr.id === 's02_rain_walk' && _frameTick % 8 === 0)) {
      this.renderer.shadowMap.needsUpdate = true;
      _lastShotId = curr.id;
    }
    _frameTick++;
    this.renderer.toneMappingExposure = (curr.cinema?.exposure ?? 0.70) * 1.12;
    this.renderer.setRenderTarget(null);
    this.renderer.render(curr.scene, curr.camera);
  };
} else if (_fastRender) {
  const _origAddShot = director.addShot.bind(director);
  director.addShot = (shot) => {
    const nextShot = {
      ...shot,
      cinema: { ...(shot.cinema || {}), dofEnabled: false, dofStrength: 0 },
    };
    return _origAddShot(nextShot);
  };
}

function makeCam(fov = 44) {
  return new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.08, 160);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

// Yerleşik ortam ışık ve neon/ampul parıltılarını sinematik dengede tutar (aşırı parlaklığı kesin olarak önler).
function tameEnvironmentLighting(scene, { lightScale = 0.56, emissiveScale = 0.46 } = {}) {
  const seenMats = new Set();
  scene.traverse((obj) => {
    if (obj.isLight) {
      obj.intensity *= lightScale;
    }
    if (obj.isMesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (seenMats.has(m)) continue;
        seenMats.add(m);
        if (typeof m.emissiveIntensity === 'number' && m.emissiveIntensity > 0.85) {
          m.emissiveIntensity *= emissiveScale;
        }
      }
    }
  });
}

// Gerçek PBR Pirinç Vintage Fener — prepare() sonrası fit() ile tam hedef metre yüksekliğine oturur
// ve alev/nokta ışık cam haznenin tam ortasına hizalanır (sıfır havada süzülme, sıfır aşırı parlaklık!).
function createGlowingLantern(id, {
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  targetHeight = 0.36,
  glowIntensity = 1.65,
  glowDistance = 4.2,
  lightOffset = [0, 0, 0.08],
} = {}) {
  const holder = new THREE.Group();
  holder.position.set(...position);
  holder.rotation.set(
    (rotation[0] * Math.PI) / 180,
    (rotation[1] * Math.PI) / 180,
    (rotation[2] * Math.PI) / 180
  );

  const lanternObj = createCatalogObject({
    id,
    catalogId: 'polyhaven_Lantern_01',
    kind: 'polyhaven',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  });
  holder.add(lanternObj.root);

  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffc872,
    emissive: 0xff8a26,
    emissiveIntensity: 1.55,
    roughness: 0.25,
    metalness: 0.0,
  });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), flameMat);
  flame.scale.set(0.8, 1.45, 0.8);

  const glow = new THREE.PointLight(0xffa44c, glowIntensity, glowDistance, 1.9);
  holder.add(flame, glow);

  return {
    root: holder,
    modelRoot: lanternObj.root,
    glow,
    flame,
    targetHeight,
    baseIntensity: glowIntensity,
    lightOffset,
    fittedHeight: targetHeight,
    fit() {
      this.modelRoot.scale.set(1, 1, 1);
      this.modelRoot.position.set(0, 0, 0);
      this.modelRoot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(this.modelRoot);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      if (size.y > 0.001) {
        const s = this.targetHeight / size.y;
        this.modelRoot.scale.setScalar(s);
        this.modelRoot.position.set(-center.x * s, -box.min.y * s, -center.z * s);
        this.fittedHeight = this.targetHeight;
      }
      const h = this.fittedHeight;
      flame.position.set(0, h * 0.40, 0);
      const r = h * 0.055;
      flame.scale.set((r / 0.018) * 0.8, (r / 0.018) * 1.45, (r / 0.018) * 0.8);
      glow.position.set(this.lightOffset[0], h * 0.42 + this.lightOffset[1], this.lightOffset[2]);
    },
    update(t, intensityMul = 1.0) {
      const flicker =
        1.0 +
        Math.sin(t * 7.1) * 0.045 +
        Math.sin(t * 13.3 + 1.1) * 0.028 +
        Math.cos(t * 19.7) * 0.014;
      glow.intensity = glowIntensity * intensityMul * flicker;
    },
  };
}

function fitModelToHeight(managedObj, desiredHeight) {
  const r = managedObj.root;
  r.scale.set(1, 1, 1);
  r.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(r);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (size.y > 0.001) {
    const s = desiredHeight / size.y;
    r.scale.setScalar(s);
    r.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(r);
    if (Number.isFinite(box2.min.y)) {
      r.position.y += (0 - box2.min.y);
    }
    return desiredHeight;
  }
  return 0;
}

function measureWorldTopY(obj3d) {
  obj3d.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj3d);
  return Number.isFinite(box.max.y) ? box.max.y : 0;
}

const [T0, T1, T2, T3, T4, T5, T6] = SHOT_TIMES;

// =============================================================================
// ORTAM 1: GECE NOİR GÜNDÜZ OFİSİ — SAHNE 1 AÇILIŞ KANCASI (T0 -> T1)
// =============================================================================
const officeEnv = createCinemaEnvironment('gunduz_night_exec', {
  studioMonitor: {
    badge: 'ÖZLÜ HİKÂYE ●',
    title: 'KARANLIKTAKİ FENER',
    subtitle: 'BİR GECE, BİR CEVAP',
  },
  renderer: director.renderer,
});
tameEnvironmentLighting(officeEnv.scene, { lightScale: 0.56, emissiveScale: 0.45 });

const gunduzS1 = createCatalogObject({
  id: 'gunduz_s1',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [0, 0, -0.88],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  params: { expression: 'focused', speaking: true, gesture: 'explain' },
});

const deskLanternS1 = createGlowingLantern('lantern_s1', {
  position: [-0.46, 0.802, -0.30],
  rotation: [0, 22, 0],
  targetHeight: 0.30,
  glowIntensity: 1.55,
  glowDistance: 3.4,
  lightOffset: [0.06, 0.02, 0.08],
});

const hourglassS1 = createCatalogObject({
  id: 'hourglass_s1',
  catalogId: 'sculta_kum_saati',
  kind: 'sculta',
  position: [0.88, 0.80, -0.42],
  rotation: [0, -24, 0],
  scale: [0.68, 0.68, 0.68],
});

officeEnv.scene.add(gunduzS1.root, deskLanternS1.root, hourglassS1.root);

director.addShot({
  id: 's01_hook',
  start: T0,
  end: T1,
  fadeIn: 0,
  fadeMode: 'cut',
  environment: 'gunduz_night_exec',
  cinema: {
    look: 'noir_night',
    exposure: 0.72,
    contrast: 1.16,
    saturation: 1.06,
    temperature: -0.02,
    bloomStrength: 0.09,
    vignetteStrength: 0.38,
    dofStrength: 0.30,
    volumetricIntensity: 0.62,
    filmGrainStrength: 0.019,
    envIntensity: 0.46,
  },
  hdri: officeEnv.hdriId,
  scene: officeEnv.scene,
  camera: makeCam(44),
  update(t) {
    const dur = Math.max(0.5, T1 - T0);
    const u = clamp01(t / dur);
    const lookAtLantern = u > 0.56 && u < 0.82;

    gunduzS1.data.params.expression = u > 0.65 ? 'thinking' : 'focused';
    gunduzS1.data.params.gesture = u > 0.62 ? 'open_hands' : u > 0.35 ? 'desk_lean' : 'explain';
    gunduzS1.data.params.lookYaw = lookAtLantern ? -0.18 : 0.02;
    gunduzS1.data.params.speaking = u < 0.94;
    updateManagedObjectAnimation(gunduzS1, t, 'gunduz_night_exec');
    deskLanternS1.update(t, 1.0);

    if (officeEnv.setMonitor) {
      officeEnv.setMonitor({
        badge: 'ÖZLÜ HİKÂYE ●',
        title: u > 0.55 ? 'ZİFİRİ GECE' : 'KARANLIKTAKİ FENER',
        subtitle: u > 0.55 ? 'ELİNDE BİR IŞIK...' : 'BİR GECE, BİR CEVAP',
        progress: 0.14 + u * 0.76,
      });
    }

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [0.74, 1.56, 2.52], look: [-0.04, 1.24, -0.78], fov: 45 },
        { t: dur * 0.48, pos: [0.12, 1.48, 2.22], look: [-0.06, 1.22, -0.76], fov: 43, ease: 'inOutCubic' },
        { t: dur, pos: [-0.58, 1.50, 2.18], look: [-0.10, 1.18, -0.66], fov: 42, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.020, impulses: [{ t: dur * 0.58, amp: 0.042, fovKick: -1.5, decay: 8.5 }], seed: 11 }
    );
  },
});

// =============================================================================
// ORTAM 2: PAYLAŞIMLI YAĞMURLU GECE SOKAĞI (SAHNE 2, SAHNE 3 VE SAHNE 5)
// Tek ortam + 3 hafif katman grubu -> %40 daha hızlı hazırlık ve yarı yarıya VRAM!
// =============================================================================
const streetEnv = createCinemaEnvironment('night_rain_street', {
  renderer: director.renderer,
});
tameEnvironmentLighting(streetEnv.scene, { lightScale: 0.54, emissiveScale: 0.44 });

const s2Group = new THREE.Group();
const s3Group = new THREE.Group();
const s5Group = new THREE.Group();
streetEnv.scene.add(s2Group, s3Group, s5Group);

function activateStreetBeat(which) {
  s2Group.visible = which === 2;
  s3Group.visible = which === 3;
  s5Group.visible = which === 5;
}

// --- SAHNE 2 VARLIKLARI (Yürüyüş) ---
const blindWalker = createCatalogObject({
  id: 'deniz_walker',
  catalogId: 'char_deniz',
  kind: 'character',
  position: [0.0, 0, -2.5],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  params: {
    outfit: 'casual',
    shirtColor: 0x2c3847,
    expression: 'default',
    speaking: false,
    poseMode: 'walk',
    gesture: 'idle',
  },
});

const carriedLantern = createGlowingLantern('lantern_walk', {
  position: [0.24, 0.59, -2.35],
  rotation: [0, 18, 0],
  targetHeight: 0.34,
  glowIntensity: 1.45,
  glowDistance: 4.5,
  lightOffset: [0.08, -0.02, 0.16],
});

const hydrantS2 = createCatalogObject({
  id: 'hydrant_s2',
  catalogId: 'polyhaven_fire_hydrant',
  kind: 'polyhaven',
  position: [-2.15, 0.08, -1.65],
  rotation: [0, 28, 0],
  scale: [1, 1, 1],
});

const crateS2 = createCatalogObject({
  id: 'crate_s2',
  catalogId: 'polyhaven_wooden_crate_01',
  kind: 'polyhaven',
  position: [2.05, 0.08, -2.85],
  rotation: [0, -18, 0],
  scale: [1, 1, 1],
});

s2Group.add(blindWalker.root, carriedLantern.root, hydrantS2.root, crateS2.root);

// --- SAHNE 3 VARLIKLARI (Karşılaşma) ---
const blindManS3 = createCatalogObject({
  id: 'deniz_blind_s3',
  catalogId: 'char_deniz',
  kind: 'character',
  position: [-0.59, 0, -1.25],
  rotation: [0, 32, 0],
  scale: [1, 1, 1],
  params: {
    outfit: 'casual',
    shirtColor: 0x2c3847,
    expression: 'default',
    speaking: false,
    poseMode: 'standing',
    gesture: 'idle',
    lookYaw: 0.22,
  },
});

const passerbyS3 = createCatalogObject({
  id: 'deniz_passerby_s3',
  catalogId: 'char_deniz',
  kind: 'character',
  position: [0.59, 0, -1.18],
  rotation: [0, -34, 0],
  scale: [1, 1, 1],
  params: {
    outfit: 'casual',
    shirtColor: 0x743a2e,
    expression: 'surprised',
    speaking: false,
    poseMode: 'standing',
    gesture: 'open_hands',
    lookYaw: -0.22,
  },
});

const lanternCrateS3 = createCatalogObject({
  id: 'crate_s3',
  catalogId: 'polyhaven_wooden_crate_01',
  kind: 'polyhaven',
  position: [-0.08, 0, -0.92],
  rotation: [0, 14, 0],
  scale: [1, 1, 1],
});

const encounterLantern = createGlowingLantern('lantern_s3', {
  position: [-0.08, 0.64, -0.92],
  rotation: [0, 18, 0],
  targetHeight: 0.38,
  glowIntensity: 2.1,
  glowDistance: 4.8,
  lightOffset: [0, 0.04, 0.14],
});

s3Group.add(blindManS3.root, passerbyS3.root, lanternCrateS3.root, encounterLantern.root);

// --- SAHNE 5 VARLIKLARI (Rembrandt Yakın Plan Cevap) ---
const blindSpeakerS5 = createCatalogObject({
  id: 'deniz_speaker_s5',
  catalogId: 'char_deniz',
  kind: 'character',
  position: [-0.14, 0, -1.05],
  rotation: [0, 10, 0],
  scale: [1, 1, 1],
  params: {
    outfit: 'casual',
    shirtColor: 0x2c3847,
    expression: 'smile',
    speaking: true,
    poseMode: 'standing',
    gesture: 'explain',
    lookYaw: -0.05,
  },
});

const speakerBarrelS5 = createCatalogObject({
  id: 'barrel_s5',
  catalogId: 'polyhaven_Barrel_01',
  kind: 'polyhaven',
  position: [0.44, 0, -0.62],
  rotation: [0, -18, 0],
  scale: [1, 1, 1],
});

const speakerLanternS5 = createGlowingLantern('lantern_s5', {
  position: [0.44, 0.96, -0.62],
  rotation: [0, -24, 0],
  targetHeight: 0.36,
  glowIntensity: 1.95,
  glowDistance: 4.2,
  lightOffset: [-0.08, 0.04, 0.10],
});

s5Group.add(blindSpeakerS5.root, speakerBarrelS5.root, speakerLanternS5.root);

// SAHNE 2 SHOT
director.addShot({
  id: 's02_rain_walk',
  start: T1,
  end: T2,
  fadeIn: 0.28,
  fadeMode: 'dissolve',
  environment: 'night_rain_street',
  cinema: {
    look: 'noir_night',
    exposure: 0.70,
    contrast: 1.16,
    saturation: 1.05,
    temperature: -0.04,
    bloomStrength: 0.09,
    vignetteStrength: 0.40,
    dofStrength: 0.30,
    volumetricIntensity: 0.70,
    filmGrainStrength: 0.022,
    envIntensity: 0.45,
  },
  hdri: streetEnv.hdriId,
  scene: streetEnv.scene,
  camera: makeCam(45),
  update(t) {
    activateStreetBeat(2);
    const dur = Math.max(0.5, T2 - T1);
    const u = clamp01(t / dur);

    const walkZ = -2.55 + u * 2.05;
    const stepPhase = t * 5.7;
    const bob = Math.cos(2 * stepPhase) * 0.022;
    const armSwingZ = -Math.sin(stepPhase) * 0.16;

    blindWalker.root.position.set(0.0, 0, walkZ);
    updateManagedObjectAnimation(blindWalker, t, 'night_rain_street');

    carriedLantern.root.position.set(0.24, 0.59 + bob, walkZ + armSwingZ + 0.04);
    carriedLantern.root.rotation.z = armSwingZ * 0.32;
    carriedLantern.root.rotation.x = -armSwingZ * 0.45;
    carriedLantern.update(t, 1.0);

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-1.15, 1.24, walkZ + 3.25], look: [0.05, 1.14, walkZ], fov: 46 },
        { t: dur * 0.52, pos: [0.46, 1.32, walkZ + 2.75], look: [0.08, 1.10, walkZ + 0.04], fov: 44, ease: 'inOutCubic' },
        { t: dur, pos: [1.05, 1.38, walkZ + 2.52], look: [0.10, 1.08, walkZ + 0.06], fov: 43, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.022, impulses: [{ t: dur * 0.42, amp: 0.038, fovKick: -1.3, decay: 8 }], seed: 22 }
    );
  },
});

// SAHNE 3 SHOT
director.addShot({
  id: 's03_encounter',
  start: T2,
  end: T3,
  fadeIn: 0.24,
  fadeMode: 'whip_left',
  environment: 'night_rain_street',
  cinema: {
    look: 'noir_night',
    exposure: 0.71,
    contrast: 1.16,
    saturation: 1.06,
    temperature: -0.03,
    bloomStrength: 0.09,
    vignetteStrength: 0.38,
    dofStrength: 0.26,
    volumetricIntensity: 0.68,
    filmGrainStrength: 0.020,
    envIntensity: 0.46,
  },
  hdri: streetEnv.hdriId,
  scene: streetEnv.scene,
  camera: makeCam(46),
  update(t) {
    activateStreetBeat(3);
    const dur = Math.max(0.5, T3 - T2);
    const u = clamp01(t / dur);
    const absT = T2 + t;
    const isQuote = absT >= QUOTE_START_S3;

    passerbyS3.data.params.speaking = isQuote && u < 0.94;
    passerbyS3.data.params.expression = isQuote ? 'surprised' : 'smile';
    passerbyS3.data.params.gesture = isQuote ? 'open_hands' : 'explain';

    blindManS3.data.params.speaking = false;
    blindManS3.data.params.expression = 'default';
    blindManS3.data.params.gesture = u > 0.72 ? 'chin_think' : 'idle';

    updateManagedObjectAnimation(blindManS3, t, 'night_rain_street');
    updateManagedObjectAnimation(passerbyS3, t + 1.3, 'night_rain_street');
    encounterLantern.update(t, 1.0);

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-0.88, 1.56, 3.22], look: [0.0, 1.18, -1.20], fov: 47 },
        { t: dur * 0.48, pos: [0.08, 1.50, 2.92], look: [0.02, 1.20, -1.20], fov: 45, ease: 'inOutCubic' },
        { t: dur, pos: [0.82, 1.52, 2.86], look: [0.04, 1.22, -1.18], fov: 44, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.022, impulses: [{ t: Math.max(0.2, QUOTE_START_S3 - T2), amp: 0.045, fovKick: -1.6, decay: 9 }], seed: 33 }
    );
  },
});

// =============================================================================
// ORTAM 3: KARANLIK STÜDYO — SAHNE 4 FENER VE PUSULA MAKRO METAFORU (T3 -> T4)
// =============================================================================
const closeupEnv = createCinemaEnvironment('empty_stage', {
  backgroundColor: 0x04060a,
  renderer: director.renderer,
});
tameEnvironmentLighting(closeupEnv.scene, { lightScale: 0.42, emissiveScale: 0.42 });
// Arka fonu koyu sinematik kadife tona çek (açık gri stüdyo duvarı görünmesin)
closeupEnv.scene.traverse((obj) => {
  if (obj.isMesh && obj.material && obj.material.color) {
    obj.material.color.multiplyScalar(0.18);
  }
});

const heroTable = createCatalogObject({
  id: 'table_s4',
  catalogId: 'polyhaven_round_wooden_table_01',
  kind: 'polyhaven',
  position: [0, 0, -0.50],
  rotation: [0, 18, 0],
  scale: [1, 1, 1],
});

let heroTableTopY = 0.78;
const heroLantern = createGlowingLantern('lantern_hero_s4', {
  position: [-0.08, heroTableTopY, -0.52],
  rotation: [0, -16, 0],
  targetHeight: 0.54,
  glowIntensity: 2.0,
  glowDistance: 4.5,
  lightOffset: [0.04, 0.02, 0.14],
});

const compassS4 = createCatalogObject({
  id: 'compass_s4',
  catalogId: 'polyhaven_seadogs_compass',
  kind: 'polyhaven',
  position: [0.20, heroTableTopY, -0.34],
  rotation: [0, -38, 0],
  scale: [1, 1, 1],
});

const heroSpot = createCatalogObject({
  id: 'spot_s4',
  catalogId: 'light_spot_beam',
  kind: 'light',
  position: [0.35, 3.6, 0.1],
  rotation: [0, 0, 8],
  params: { color: '#ffcf8a', intensity: 7.5, distance: 10, beamOpacity: 0.075 },
});

const heroRim = createCatalogObject({
  id: 'rim_s4',
  catalogId: 'light_rim',
  kind: 'light',
  position: [-2.1, 2.2, -1.9],
  params: { color: '#5fa4e8', intensity: 2.4, distance: 9 },
});

const heroDust = createDustMotes({
  count: 150,
  bounds: [3.0, 2.2, 3.0],
  center: [0, 1.15, -0.5],
  color: 0xffcf88,
  size: 14,
  opacity: 0.38,
  seed: 404,
});

closeupEnv.scene.add(
  heroTable.root,
  heroLantern.root,
  compassS4.root,
  heroSpot.root,
  heroRim.root,
  heroDust.points
);

director.addShot({
  id: 's04_lantern_closeup',
  start: T3,
  end: T4,
  fadeIn: 0.26,
  fadeMode: 'zoom_in',
  disableFramingGuard: true,
  environment: 'empty_stage',
  cinema: {
    look: 'noir_night',
    exposure: 0.68,
    contrast: 1.18,
    saturation: 1.08,
    temperature: 0.04,
    bloomStrength: 0.10,
    vignetteStrength: 0.42,
    dofStrength: 0.38,
    volumetricIntensity: 0.62,
    filmGrainStrength: 0.020,
    envIntensity: 0.44,
  },
  hdri: 'studio_dramatic',
  scene: closeupEnv.scene,
  camera: makeCam(40),
  update(t) {
    const dur = Math.max(0.5, T4 - T3);
    const u = clamp01(t / dur);

    const lift = Math.max(0, Math.min(1, (u - 0.36) / 0.42));
    const smoothLift = lift * lift * (3 - 2 * lift);
    heroLantern.root.position.y = heroTableTopY + smoothLift * 0.10;
    heroLantern.root.rotation.y = (-16 * Math.PI) / 180 + u * 0.42;
    heroLantern.update(t, 0.94 + smoothLift * 0.22);

    const lookY = heroTableTopY + 0.24 + smoothLift * 0.05;
    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-0.88, heroTableTopY + 0.56, 1.05], look: [0.02, lookY, -0.48], fov: 42 },
        { t: dur * 0.50, pos: [0.06, heroTableTopY + 0.44, 0.86], look: [0.00, lookY + 0.02, -0.48], fov: 38, ease: 'inOutCubic' },
        { t: dur, pos: [0.84, heroTableTopY + 0.52, 0.98], look: [-0.02, lookY + 0.04, -0.48], fov: 39, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.016, impulses: [{ t: dur * 0.38, amp: 0.032, fovKick: -1.4, decay: 7.5 }], seed: 44 }
    );
  },
});

// SAHNE 5 SHOT (Paylaşımlı Yağmurlu Gece Sokağı)
director.addShot({
  id: 's05_punchline',
  start: T4,
  end: T5,
  fadeIn: 0.24,
  fadeMode: 'dissolve',
  environment: 'night_rain_street',
  cinema: {
    look: 'noir_night',
    exposure: 0.71,
    contrast: 1.16,
    saturation: 1.07,
    temperature: -0.01,
    bloomStrength: 0.09,
    vignetteStrength: 0.39,
    dofStrength: 0.34,
    volumetricIntensity: 0.68,
    filmGrainStrength: 0.020,
    envIntensity: 0.45,
  },
  hdri: streetEnv.hdriId,
  scene: streetEnv.scene,
  camera: makeCam(44),
  update(t) {
    activateStreetBeat(5);
    const dur = Math.max(0.5, T5 - T4);
    const u = clamp01(t / dur);

    blindSpeakerS5.data.params.speaking = u < 0.94;
    blindSpeakerS5.data.params.expression = u > 0.55 ? 'smile' : 'focused';
    blindSpeakerS5.data.params.gesture = u > 0.52 ? 'open_hands' : 'explain';
    updateManagedObjectAnimation(blindSpeakerS5, t, 'night_rain_street');
    speakerLanternS5.update(t, 1.0);

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-0.72, 1.54, 1.88], look: [0.06, 1.32, -0.95], fov: 45 },
        { t: dur * 0.52, pos: [-0.14, 1.50, 1.66], look: [0.04, 1.34, -0.96], fov: 43, ease: 'inOutCubic' },
        { t: dur, pos: [0.54, 1.52, 1.72], look: [0.00, 1.35, -0.98], fov: 42, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.018, impulses: [{ t: dur * 0.48, amp: 0.042, fovKick: -1.6, decay: 8.5 }], seed: 55 }
    );
  },
});

// =============================================================================
// ORTAM 4: SICAK AKŞAM KÜTÜPHANESİ — SAHNE 6 ÖZLÜ KAPANIŞ (T5 -> T6)
// =============================================================================
const libraryEnv = createCinemaEnvironment('cinematic_library_cafe', {
  renderer: director.renderer,
});
tameEnvironmentLighting(libraryEnv.scene, { lightScale: 0.48, emissiveScale: 0.34 });

// Gündüz'ün kepinin tam arkasındaki orta sarkıt Edison ampulünü yukarı çek
libraryEnv.scene.traverse((obj) => {
  if (obj.isMesh && Math.abs(obj.position.x - 0.05) < 0.08 && obj.position.z < -2.2 && obj.position.y > 2.2) {
    obj.position.y += 0.65;
  }
});

const gunduzFinal = createCatalogObject({
  id: 'gunduz_s6',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [0, 0, -0.88],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  params: { expression: 'thinking', speaking: true, gesture: 'chin_think' },
});

const finaleLantern = createGlowingLantern('lantern_s6', {
  position: [0.58, 0.802, -0.34],
  rotation: [0, -28, 0],
  targetHeight: 0.30,
  glowIntensity: 1.45,
  glowDistance: 3.2,
  lightOffset: [-0.04, 0.02, 0.08],
});

const pocketWatchS6 = createCatalogObject({
  id: 'watch_s6',
  catalogId: 'polyhaven_vintage_pocket_watch',
  kind: 'polyhaven',
  position: [0.22, 0.802, -0.22],
  rotation: [0, 26, 0],
  scale: [0.16, 0.16, 0.16],
});

const booksS6 = createCatalogObject({
  id: 'books_s6',
  catalogId: 'sculta_buyutecli_kitaplar',
  kind: 'sculta',
  position: [-0.56, 0.80, -0.34],
  rotation: [0, 22, 0],
  scale: [0.74, 0.74, 0.74],
});

libraryEnv.scene.add(gunduzFinal.root, finaleLantern.root, pocketWatchS6.root, booksS6.root);

director.addShot({
  id: 's06_moral_finale',
  start: T5,
  end: T6,
  fadeIn: 0.28,
  fadeMode: 'whip_right',
  environment: 'cinematic_library_cafe',
  cinema: {
    look: 'golden_cinema',
    exposure: 0.67,
    contrast: 1.15,
    saturation: 1.08,
    temperature: 0.07,
    bloomStrength: 0.08,
    vignetteStrength: 0.36,
    dofStrength: 0.30,
    volumetricIntensity: 0.56,
    filmGrainStrength: 0.017,
    envIntensity: 0.46,
  },
  hdri: libraryEnv.hdriId,
  scene: libraryEnv.scene,
  camera: makeCam(45),
  update(t) {
    const dur = Math.max(0.5, T6 - T5);
    const u = clamp01(t / dur);

    const isIdea = u >= 0.36 && u < 0.74;
    const isVictory = u >= 0.74;
    gunduzFinal.data.params.expression = isVictory ? 'victory' : isIdea ? 'idea' : 'thinking';
    gunduzFinal.data.params.lightbulb = false;
    gunduzFinal.data.params.gesture = isVictory ? 'thumbs_up' : isIdea ? 'open_hands' : 'chin_think';
    gunduzFinal.data.params.speaking = u < 0.92;
    updateManagedObjectAnimation(gunduzFinal, t, 'cinematic_library_cafe');
    finaleLantern.update(t, 1.0);

    applyCameraTrack(
      this.camera,
      [
        { t: 0.0, pos: [-0.70, 1.56, 2.54], look: [0.02, 1.24, -0.78], fov: 46 },
        { t: dur * 0.50, pos: [0.10, 1.50, 2.26], look: [0.04, 1.24, -0.78], fov: 44, ease: 'inOutCubic' },
        { t: dur, pos: [0.64, 1.52, 2.34], look: [0.06, 1.24, -0.76], fov: 44, ease: 'outCubic' },
      ],
      t,
      { drift: 0.020, impulses: [{ t: dur * 0.38, amp: 0.046, fovKick: -1.6, decay: 9 }], seed: 66 }
    );
  },
});

// =============================================================================
// FRAME 0 HAZIRLIK + GERÇEK BOX3 PROP OTURTMA + HYPERFRAMES KÖPRÜSÜ
// =============================================================================
await director.prepare();

// Tüm Poly Haven GLB'ler yüklendikten sonra gerçek metre boyutlarına ve yüzey yüksekliklerine oturt
fitModelToHeight(hydrantS2, 0.78);
hydrantS2.root.position.y = 0.08;
fitModelToHeight(crateS2, 0.65);
crateS2.root.position.y = 0.08;

fitModelToHeight(lanternCrateS3, 0.64);
const crateS3TopY = measureWorldTopY(lanternCrateS3.root);

fitModelToHeight(heroTable, 0.78);
heroTableTopY = measureWorldTopY(heroTable.root);
fitModelToHeight(compassS4, 0.14);
compassS4.root.position.set(0.20, heroTableTopY, -0.34);

fitModelToHeight(speakerBarrelS5, 0.96);
const barrelS5TopY = measureWorldTopY(speakerBarrelS5.root);

deskLanternS1.fit();
carriedLantern.fit();
encounterLantern.fit();
encounterLantern.root.position.y = crateS3TopY;
heroLantern.fit();
heroLantern.root.position.y = heroTableTopY;
speakerLanternS5.fit();
speakerLanternS5.root.position.y = barrelS5TopY;
finaleLantern.fit();

activateStreetBeat(2);
director.mount('main');
const curT = window.__timelines?.main?.time?.() ?? 0;
director.renderAt(curT, true);
