// engine/cinema/SceneFactory.js — GünCut 3B Sinema Motoru Ortam, Karakter, Nesne, Işık, Sculta GLB ve Animasyon Fabrikası
// ViewportController.ts'nin %100 UI-bağımsız, deterministik ve headless-render uyumlu saf motor sürümüdür.
import * as THREE from '../../three.module.js';
import { GLTFLoader, MeshoptDecoder, RectAreaLightUniformsLib } from '../vendor/three-addons.js';
import { resolveAssetUrl } from './assetPaths.js';
import { getImmediateFallbackEnv, loadHdriEnvironment, waitAllPendingTextures } from './pbrTextures.js';
import { normalizeExternalGlb, upgradeGlbMaterials } from './materialUpgrader.js';
import { createDustMotes, createVolumetricBeam, updateVolumetricsInGroup } from './volumetrics.js';
import { buildGunduzCinemaOffice } from './environments/gunduzOffices.js';
import {
  buildCinemaEmptyStage,
  buildCinemaPodcastStudio,
  buildCinematicLibraryCafe,
  buildNightRainStreet,
} from './environments/cinematicSets.js';
import { createWarmDeskLamp } from './environments/realisticProps.js';

import { GearTrain } from './gearTrain.js';
import { buildClockWorkshop } from './environments/clockWorkshop.js';
import { DenizRig } from '../deniz.js';
import { buildRealisticSet } from './environments/realisticSets.js';
import { GunduzRig, preloadGunduzTextures } from '../gunduz.js';
import { findCatalogItem } from '../modelCatalog.js';

const DEG2RAD = Math.PI / 180;
let _rectAreaReady = false;
const _gltfLoader = new GLTFLoader();
if (MeshoptDecoder) {
  _gltfLoader.setMeshoptDecoder(MeshoptDecoder);
}
const _gltfCache = new Map();
const _pendingGlbs = new Set();

export function ensureRectAreaLights() {
  if (!_rectAreaReady) {
    RectAreaLightUniformsLib.init();
    _rectAreaReady = true;
  }
}

/**
 * Bir GLB dosyasını (hazır Sculta, Poly Haven Meshopt/WebP veya özel yol) yükler,
 * PBR materyallerini tek seferde yükseltir ve klonlamayı hafıza dostu önbellekten yapar.
 */
export function loadCinemaGlb(url, { outline = false, isGunduzSculpt = false, isExternal = false, envMapIntensity = 1.2 } = {}) {
  const resolvedUrl = resolveAssetUrl(url);
  const holder = new THREE.Group();
  const cacheKey = `${resolvedUrl}|${isGunduzSculpt ? 1 : 0}|${isExternal ? 1 : 0}|${envMapIntensity}`;

  let basePromise = _gltfCache.get(cacheKey);
  if (!basePromise) {
    basePromise = (async () => {
      if (MeshoptDecoder?.ready) await MeshoptDecoder.ready;
      const gltf = await new Promise((resolve, reject) => {
        _gltfLoader.load(resolvedUrl, resolve, undefined, reject);
      });
      const tpl = gltf.scene;
      upgradeGlbMaterials(tpl, { isGunduzSculpt, envMapIntensity });
      if (isExternal) {
        normalizeExternalGlb(tpl, 1.25);
      } else {
        const box = new THREE.Box3().setFromObject(tpl);
        if (Number.isFinite(box.min.y)) {
          tpl.position.y -= box.min.y;
        }
      }
      tpl.traverse((node) => {
        if (node.isMesh) {
          node.frustumCulled = true;
        }
      });
      return tpl;
    })();
    _gltfCache.set(cacheKey, basePromise);
  }

  const job = basePromise
    .then((template) => {
      const clone = template.clone(true);
      holder.add(clone);
      return holder;
    })
    .catch((err) => {
      console.error('GLB yükleme hatası:', resolvedUrl, err);
      return holder;
    })
    .finally(() => {
      _pendingGlbs.delete(job);
    });

  _pendingGlbs.add(job);
  holder.userData.loadPromise = job;
  return holder;
}

/**
 * Sahnede başlatılan tüm GLB + PBR doku yüklemelerinin bitmesini bekler (Frame 0 garantisi!).
 */
export async function waitAllSceneAssets() {
  while (_pendingGlbs.size > 0) {
    await Promise.all(Array.from(_pendingGlbs));
  }
  await waitAllPendingTextures();
}

/**
 * Hazır GünCut 3B sinema/gerçekçi ortamlarından herhangi birini tam Three.js Scene + HDRI + volumetrik olarak kurar.
 */
export function createCinemaEnvironment(envId = 'gunduz_studio_clean', opts = {}) {
  ensureRectAreaLights();
  const {
    studioMonitor = null,
    backgroundColor = null,
    renderer = null,
  } = opts;

  const scene = new THREE.Scene();
  let hdriId = 'warm_interior';
  let setMonitor = null;

  const applyBuilt = (built) => {
    scene.add(built.group);
    scene.background = built.background;
    scene.fog = built.fog;
    hdriId = built.hdri || 'warm_interior';
    setMonitor = built.setMonitor || null;
  };

  const realisticSet = buildRealisticSet(envId);
  if (envId === 'realistic_workshop') {
    applyBuilt(buildClockWorkshop());
  } else if (realisticSet) {
    applyBuilt(realisticSet);
  } else if (
    envId === 'gunduz_studio_clean' ||
    envId === 'gunduz_night_exec' ||
    envId === 'gunduz_daylight_creator'
  ) {
    applyBuilt(buildGunduzCinemaOffice(envId, studioMonitor || undefined));
  } else if (envId === 'cinema_podcast_studio') {
    applyBuilt(buildCinemaPodcastStudio(studioMonitor || undefined));
  } else if (envId === 'night_rain_street') {
    applyBuilt(buildNightRainStreet());
  } else if (envId === 'cinematic_library_cafe') {
    applyBuilt(buildCinematicLibraryCafe());
  } else if (envId === 'empty_stage') {
    applyBuilt(buildCinemaEmptyStage(backgroundColor || undefined));
  } else {
    applyBuilt(buildCinemaEmptyStage(backgroundColor || undefined));
  }

  if (opts.style === 'realistic_3d' && envId === 'empty_stage') {
    scene.traverse(o => { if (o.isGridHelper || o.type === 'GridHelper') o.visible = false; });
  }
  scene.userData.hdriId = hdriId;
  scene.userData.environmentId = envId;

  if (renderer) {
    scene.environment = getImmediateFallbackEnv(renderer);
    loadHdriEnvironment(renderer, hdriId).then((envTex) => {
      scene.environment = envTex;
    });
  }

  return {
    scene,
    hdriId,
    environmentId: envId,
    setMonitor,
    updateVolumetrics(t, intensity = 1.0, enabled = true) {
      updateVolumetricsInGroup(scene, t, intensity, enabled);
    },
  };
}

/**
 * Katalog kimliğiyle (karakter, prop, ışık veya Sculta 3B model) sahne nesnesi üretir.
 * Işık gizmo görselleri final render'da otomatik gizlenir.
 */
export function createCatalogObject(objSpec, { hideGizmos = true } = {}) {
  const catalogId = objSpec.catalogId || objSpec.id;
  const p = objSpec.params || {};
  let built = null;

  switch (catalogId) {
    case 'prop_gear_train': {
      const rig = new GearTrain();
      built = { root: rig.root, rig };
      break;
    }
    case 'char_deniz': {
      const rig = new DenizRig(p);
      built = { root: rig.root, rig };
      break;
    }
    case 'char_gunduz': {
      const rig = new GunduzRig({
        expression: String(p.expression || 'default'),
        assetsBaseUrl: resolveAssetUrl('gunduz'),
        scale: 1.0,
      });
      built = { root: rig.root, rig };
      break;
    }
    case 'light_spot_beam': {
      const g = new THREE.Group();
      const col = new THREE.Color(String(p.color || '#ffd89b'));
      const spot = new THREE.SpotLight(col, Number(p.intensity ?? 16), Number(p.distance ?? 12), Math.PI * 0.24, 0.6, 1.5);
      spot.castShadow = true;
      spot.shadow.mapSize.set(1024, 1024);
      spot.target.position.set(0, -3.5, 0);
      const beam = createVolumetricBeam({
        color: col,
        topRadius: 0.14,
        bottomRadius: 1.35,
        length: 3.6,
        opacity: Number(p.beamOpacity ?? 0.14),
        softness: 2.0,
      });
      g.add(spot, spot.target, beam.mesh);
      if (!hideGizmos) {
        const housing = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.22, 16),
          new THREE.MeshStandardMaterial({ color: 0x1a1e26, metalness: 0.8, roughness: 0.35 })
        );
        housing.position.y = 0.08;
        housing.userData.isLightGizmo = true;
        g.add(housing);
      }
      built = { root: g, rig: { light: spot, beam } };
      break;
    }
    case 'light_softbox': {
      ensureRectAreaLights();
      const g = new THREE.Group();
      const col = new THREE.Color(String(p.color || '#fff3de'));
      const area = new THREE.RectAreaLight(col, Number(p.intensity ?? 3.6), 1.4, 0.85);
      g.add(area);
      built = { root: g, rig: { light: area } };
      break;
    }
    case 'light_warm_lamp': {
      const lamp = createWarmDeskLamp({
        lightIntensity: Number(p.intensity ?? 3.4),
        beamOpacity: Number(p.beamOpacity ?? 0.12),
      });
      let pt = null;
      lamp.traverse((c) => {
        if (c.isPointLight) pt = c;
      });
      built = { root: lamp, rig: { light: pt } };
      break;
    }
    case 'light_point':
    case 'light_rim': {
      const g = new THREE.Group();
      const col = new THREE.Color(String(p.color || (catalogId === 'light_rim' ? '#60a5fa' : '#ffd89b')));
      const pt = new THREE.PointLight(col, Number(p.intensity ?? 2.6), Number(p.distance ?? 12), 1.5);
      g.add(pt);
      built = { root: g, rig: { light: pt } };
      break;
    }
    default: {
      const item = findCatalogItem(catalogId);
      const url = objSpec.customGlbUrl || item?.glbUrl;
      if (url) {
        const isGunduzSculpt = catalogId === 'char_gunduz_sculta_glb';
        const isExternal =
          catalogId === 'glb_custom' ||
          String(catalogId || '').startsWith('polyhaven_') ||
          String(url).includes('models/polyhaven/');
        const holder = loadCinemaGlb(url, {
          outline: Boolean(p.outline),
          isGunduzSculpt,
          isExternal,
        });
        built = { root: holder };
      } else {
        const fallback = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.5, 0.5),
          new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })
        );
        fallback.position.y = 0.25;
        built = { root: fallback };
      }
      break;
    }
  }

  // Transform uygula (pozisyon, derece cinsinden dönüş, ölçek, görünürlük)
  if (objSpec.position) {
    built.root.position.set(objSpec.position[0], objSpec.position[1], objSpec.position[2]);
  }
  if (objSpec.rotation) {
    built.root.rotation.set(
      objSpec.rotation[0] * DEG2RAD,
      objSpec.rotation[1] * DEG2RAD,
      objSpec.rotation[2] * DEG2RAD
    );
  }
  if (objSpec.scale) {
    built.root.scale.set(objSpec.scale[0], objSpec.scale[1], objSpec.scale[2]);
  }
  if (objSpec.visible === false) {
    built.root.visible = false;
  }

  return {
    data: objSpec,
    root: built.root,
    rig: built.rig || null,
  };
}

/**
 * Bir sahnedeki tüm karakter ve ışık animasyonlarını deterministik olarak yerel zaman t'ye göre günceller.
 */
export function updateManagedObjectAnimation(managed, localTime, environmentId = 'gunduz_studio_clean') {
  const { data, rig } = managed;
  const p = data.params || {};
  const catalogId = data.catalogId || data.id;

  if (catalogId === 'prop_gear_train' || catalogId === 'char_deniz') {
    localTime = localTime * Number(p.timeScale ?? 1) + Number(p.timeOffset ?? 0);
  }
  if (catalogId === 'prop_gear_train' && rig) {
    rig.update(localTime);
  } else if ((catalogId === 'char_gunduz' || catalogId === 'char_deniz') && rig) {
    let targetExpr = String(p.expression || 'default');
    if (p.lightbulb && targetExpr === 'default') targetExpr = 'idea';
    if (p.questionMark && targetExpr === 'default') targetExpr = 'thinking';
    if (p.headphones && targetExpr === 'default') targetExpr = 'focused';
    rig.setExpression(targetExpr);
    if (typeof rig.setAccessories === 'function') {
      rig.setAccessories({
        lightbulb: Boolean(p.lightbulb),
        questionMark: Boolean(p.questionMark),
        headphones: Boolean(p.headphones),
      });
    }
    const hasDesk =
      environmentId.startsWith('gunduz_') ||
      environmentId === 'cinema_podcast_studio' ||
      environmentId === 'cinematic_library_cafe';
    rig.applySeatedNarrator(localTime, {
      speaking: Boolean(p.speaking),
      poseMode: p.poseMode,
      mouthOpen: p.mouthOpen ?? null,
      gesture: String(p.gesture || (catalogId === 'char_deniz' ? 'idle' : 'explain')),
      energy: Number(p.energy ?? 1.0),
      lookYaw: Number(p.lookYaw || 0),
      lookPitch: Number(p.lookPitch || 0),
      handProp: String(p.handProp || 'none'),
      deskTopY: hasDesk ? 0.81 : null,
      seed: Number(p.seed ?? 1),
    });
  } else if (data.kind === 'light' && rig?.light) {
    const col = new THREE.Color(String(p.color || '#ffd89b'));
    rig.light.color.copy(col);
    rig.light.intensity = Number(p.intensity ?? 2.6);
    if ('distance' in rig.light && p.distance !== undefined) {
      rig.light.distance = Number(p.distance);
    }
    if (rig.beam?.material?.uniforms) {
      rig.beam.material.uniforms.uColor.value.copy(col);
      if (p.beamOpacity !== undefined) {
        rig.beam.mesh.userData.baseOpacity = Number(p.beamOpacity);
      }
    }
  }
}

export { preloadGunduzTextures };
