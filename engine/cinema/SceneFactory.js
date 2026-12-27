import { grips } from '../humanActions.js';
import { props } from '../actionCatalog.js';
import { actionProp, buildActionSet } from './environments/actionSets.js';
// engine/cinema/SceneFactory.js — GünCut 3B Sinema Motoru Ortam, Karakter, Nesne, Işık, Sculta GLB ve Animasyon Fabrikası
// ViewportController.ts'nin %100 UI-bağımsız, deterministik ve headless-render uyumlu saf motor sürümüdür.
import * as THREE from '../../three.module.js';
import { GLTFLoader, RectAreaLightUniformsLib } from '../vendor/three-addons.js';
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
import { StickmanRig } from '../stickman.js';
import { applyLightingPreset, addOutline } from '../toon.js';
import {
  createRoom,
  createDesk,
  createChair,
  createPendantLamp,
  createRedButton,
  createMug,
  createPoster,
  createBookshelf,
  createFilingCabinet,
  createWallClock,
  createBreakerPanel,
  createWindow,
} from '../props.js';
import { RobloxRig, applyRobloxLighting } from '../roblox.js';
import {
  createCobblestoneGround,
  createRobloxShopBuilding,
  createRobloxTree,
  createStreetLamp,
  createRobloxRoom,
  createCashStack,
  createDocumentProp,
} from '../roblox-props.js';
import { MinecraftRig, VillagerRig, IronGolemRig, applyMinecraftLighting } from '../minecraft.js';
import {
  createMinecraftGround,
  createOakTree,
  createVillageHouse,
  createChest,
  createTorch,
} from '../minecraft-props.js';
import { findCatalogItem } from '../modelCatalog.js';

const DEG2RAD = Math.PI / 180;
let _rectAreaReady = false;
const _gltfLoader = new GLTFLoader();
const _gltfCache = new Map();
const _pendingGlbs = new Set();

export function ensureRectAreaLights() {
  if (!_rectAreaReady) {
    RectAreaLightUniformsLib.init();
    _rectAreaReady = true;
  }
}

/**
 * Bir GLB dosyasını (hazır Sculta veya özel yol) yükler, PBR materyallerini yükseltir
 * ve yükleme tamamlanana kadar promise'i bekletme havuzuna ekler.
 */
export function loadCinemaGlb(url, { outline = false, isGunduzSculpt = false, isExternal = false, envMapIntensity = 1.2 } = {}) {
  const resolvedUrl = resolveAssetUrl(url);
  const holder = new THREE.Group();

  let basePromise = _gltfCache.get(resolvedUrl);
  if (!basePromise) {
    basePromise = new Promise((resolve, reject) => {
      _gltfLoader.load(
        resolvedUrl,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(err)
      );
    });
    _gltfCache.set(resolvedUrl, basePromise);
  }

  const job = basePromise
    .then((template) => {
      const clone = template.clone(true);
      upgradeGlbMaterials(clone, { isGunduzSculpt, envMapIntensity });

      if (outline) {
        clone.traverse((child) => {
          if (child.isMesh) {
            try {
              addOutline(child, 0.014, 0x11131a);
            } catch {
              // ignore
            }
          }
        });
      }

      if (isExternal) {
        normalizeExternalGlb(clone, 1.25);
      } else {
        const box = new THREE.Box3().setFromObject(clone);
        if (Number.isFinite(box.min.y)) {
          clone.position.y -= box.min.y;
        }
      }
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
 * 14 hazır GünCut ortamından herhangi birini tam Three.js Scene + HDRI + volumetrik olarak kurar.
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

  const realisticSet = opts.style === 'realistic_3d' && (buildActionSet(envId,opts.stage) || buildRealisticSet(envId));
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
  } else if (envId.startsWith('cop_adam_')) {
    const presetMap = {
      cop_adam_office: { light: 'office_bright', wall: 'wainscot', floor: 'planks', ceiling: 'beams', hdri: 'daylight_window' },
      cop_adam_war_room: { light: 'war_room_dramatic', wall: 'wood', floor: 'planks', ceiling: 'beams', hdri: 'warm_interior' },
      cop_adam_hangar: { light: 'hangar_morning', wall: 'industrial', floor: 'concrete', ceiling: 'trusses', hdri: 'daylight_window' },
      cop_adam_storage: { light: 'office_storage', wall: 'industrial', floor: 'concrete', ceiling: 'beams', hdri: 'studio_dramatic' },
    };
    const cfg = presetMap[envId] || presetMap.cop_adam_office;
    applyLightingPreset(scene, cfg.light);
    if (!scene.background) scene.background = new THREE.Color(0x161a24);
    hdriId = cfg.hdri;

    const room = createRoom({
      width: 8.6,
      height: 4.0,
      depth: 7.4,
      wallStyle: cfg.wall,
      floorStyle: cfg.floor,
      ceilingStyle: cfg.ceiling,
    });
    scene.add(room);

    const lamp = createPendantLamp({ wireLen: 0.72, lightIntensity: 2.3 });
    lamp.position.set(0, 4.0, -0.7);
    scene.add(lamp);

    const win = createWindow({ width: 1.8, height: 1.65, hasBeam: false });
    win.position.set(-4.24, 2.25, -1.1);
    win.rotation.y = Math.PI / 2;
    scene.add(win);

    const shaft = createVolumetricBeam({
      color: 0xffe4ad,
      shape: 'shaft',
      width: 1.5,
      depth: 1.3,
      length: 4.6,
      opacity: 0.11,
      softness: 2.2,
    });
    shaft.mesh.position.set(-4.0, 2.35, -1.0);
    shaft.mesh.rotation.set(0.15, 0, -Math.PI * 0.34);

    const dust = createDustMotes({
      count: 90,
      bounds: [4.8, 2.8, 4.4],
      center: [-0.4, 1.8, -1.1],
      color: 0xffe8ba,
      size: 14,
      opacity: 0.28,
      seed: 51,
    });
    scene.add(shaft.mesh, dust.points);

    const shelf = createBookshelf({ width: 1.4, height: 2.25, seed: 3 });
    shelf.position.set(-2.6, 0, -3.15);
    scene.add(shelf);

    const cab = createFilingCabinet({ topLabel: 'ARŞİV' });
    cab.position.set(2.5, 0, -3.0);
    scene.add(cab);

    const poster = createPoster({ title: 'GÜNDÜZ', subtitle: 'REELS STÜDYO', tapeNote: 'CANLI!' });
    poster.position.set(0.2, 2.35, -3.62);
    scene.add(poster);
  } else if (envId === 'roblox_town' || envId === 'roblox_room') {
    applyRobloxLighting(scene, envId === 'roblox_town' ? 'sunny_town' : 'bright_indoor');
    if (!scene.background) scene.background = new THREE.Color(0x52a8ff);
    hdriId = 'daylight_window';

    if (envId === 'roblox_town') {
      scene.add(createCobblestoneGround(32, 32));
      const shopL = createRobloxShopBuilding({ color: 0xf472b6, awningColor: 0x2563eb, signText: 'GÜNDÜZ' });
      shopL.position.set(-4.2, 0, -5.2);
      shopL.rotation.y = 0.25;
      const shopR = createRobloxShopBuilding({ color: 0x38bdf8, awningColor: 0xf59e0b, signText: 'REELS' });
      shopR.position.set(4.2, 0, -5.4);
      shopR.rotation.y = -0.25;
      const tree1 = createRobloxTree({ scale: 1.1 });
      tree1.position.set(-3.2, 0, -1.6);
      const tree2 = createRobloxTree({ scale: 1.0 });
      tree2.position.set(3.4, 0, -1.9);
      const sl = createStreetLamp();
      sl.position.set(2.1, 0, -2.5);
      const sunShaft = createVolumetricBeam({
        color: 0xfff3cc,
        shape: 'shaft',
        width: 3.2,
        depth: 2.4,
        length: 8.5,
        opacity: 0.08,
        softness: 2.4,
      });
      sunShaft.mesh.position.set(-3.2, 7.5, -2.5);
      sunShaft.mesh.rotation.set(0.15, 0, -0.35);
      scene.add(shopL, shopR, tree1, tree2, sl, sunShaft.mesh);
    } else {
      scene.add(createRobloxRoom({ width: 8, height: 3.8, depth: 7 }));
    }
  } else if (envId === 'minecraft_village') {
    applyMinecraftLighting(scene, 'sunny_village');
    if (!scene.background) scene.background = new THREE.Color(0x76b5ff);
    hdriId = 'daylight_window';

    scene.add(createMinecraftGround(34, 34, 'grass_block'));
    const house = createVillageHouse({});
    house.position.set(-3.8, 0, -5.5);
    house.rotation.y = 0.22;
    const tree = createOakTree({ trunkH: 4, seed: 7 });
    tree.position.set(3.2, 0, -3.5);
    const godRay = createVolumetricBeam({
      color: 0xffe4a0,
      shape: 'shaft',
      width: 3.2,
      depth: 2.2,
      length: 8.5,
      opacity: 0.075,
      softness: 2.5,
    });
    godRay.mesh.position.set(2.8, 7.6, -4.6);
    godRay.mesh.rotation.set(0.18, 0, 0.34);
    const dust = createDustMotes({
      count: 90,
      bounds: [7.5, 3.6, 6.5],
      center: [0, 1.8, -1.5],
      color: 0xfff0be,
      size: 14,
      opacity: 0.34,
      seed: 77,
    });
    scene.add(house, tree, godRay.mesh, dust.points);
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
      const defaults=grips[p.action]??[];
      const attachments=p.attachProps??objSpec.attachProps??{};
      for(const [i,key] of ['rightHand','leftHand'].entries()){
        const spec=Object.hasOwn(attachments,key)?attachments[key]:{catalogId:defaults[i]};
        if(!spec)continue;
        if(spec.catalogId?.startsWith('char_'))throw Error('El soketi yalnızca nesne kabul eder');
        if(!spec.catalogId&&!spec.customGlbUrl)continue;
        const prop=createCatalogObject({...spec,position:spec.offset??spec.position,params:{...spec.params,held:true,action:p.action}});
        rig[key+'Socket'].add(prop.root);
      }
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
    case 'char_stickman': {
      const rig = new StickmanRig({
        skinColor: '#ffffff',
        outfit: String(p.outfit || 'suit'),
        primaryColor: String(p.primaryColor || '#2d4b7a'),
        secondaryColor: String(p.secondaryColor || '#c92a24'),
        headwear: String(p.headwear || 'side_part_dark'),
        expression: String(p.expression || 'neutral'),
        glasses: Boolean(p.glasses),
        mustache: Boolean(p.mustache),
      });
      built = { root: rig.root, rig };
      break;
    }
    case 'char_roblox': {
      const rig = new RobloxRig({
        shirtColor: String(p.shirtColor || '#2563eb'),
        pantsColor: String(p.pantsColor || '#1e293b'),
        skinColor: String(p.skinColor || '#f8d29d'),
        hairStyle: String(p.hairStyle || 'spiky'),
        expression: String(p.expression || 'happy'),
        badgeText: p.badgeText ? String(p.badgeText) : undefined,
      });
      built = { root: rig.root, rig };
      break;
    }
    case 'char_minecraft': {
      const rig = new MinecraftRig({
        shirtColor: String(p.shirtColor || '#00a8a8'),
        pantsColor: String(p.pantsColor || '#3b4cca'),
      });
      built = { root: rig.root, rig };
      break;
    }
    case 'char_villager': {
      const rig = new VillagerRig({ robeColor: String(p.robeColor || '#6d4c41') });
      built = { root: rig.root, rig };
      break;
    }
    case 'char_iron_golem': {
      const rig = new IronGolemRig({});
      built = { root: rig.root, rig };
      break;
    }
    case 'prop_desk':
      built = { root: createDesk({ width: Number(p.width || 1.9), depth: Number(p.depth || 0.9), height: Number(p.height || 0.8) }) };
      break;
    case 'prop_chair':
      built = { root: createChair({ color: new THREE.Color(String(p.color || '#9b3939')).getHex(), executive: p.executive !== false }) };
      break;
    case 'prop_pendant_lamp':
      built = { root: createPendantLamp({ wireLen: Number(p.wireLen || 0.75), lightIntensity: Number(p.lightIntensity || 2.1) }) };
      break;
    case 'prop_red_button':
      built = { root: createRedButton({ label: String(p.label || 'KOVMA'), sublabel: String(p.sublabel || 'BUTONU') }) };
      break;
    case 'prop_mug':
      built = { root: createMug({ label: String(p.label || 'GÜNDÜZ'), color: String(p.color || '#f8fafc') }) };
      break;
    case 'prop_poster':
      built = {
        root: createPoster({
          title: String(p.title || 'HEDEF'),
          subtitle: String(p.subtitle || 'GÜNDÜZ'),
          tapeNote: String(p.tapeNote || 'ACİL!'),
        }),
      };
      break;
    case 'prop_bookshelf':
      built = { root: createBookshelf({ width: Number(p.width || 1.35), height: Number(p.height || 2.3) }) };
      break;
    case 'prop_filing_cabinet':
      built = { root: createFilingCabinet({ topLabel: String(p.topLabel || 'GİZLİ') }) };
      break;
    case 'prop_wall_clock':
      built = { root: createWallClock({ radius: Number(p.radius || 0.42) }) };
      break;
    case 'prop_breaker_panel':
      built = { root: createBreakerPanel() };
      break;
    case 'prop_cash_stack':
      built = { root: createCashStack(Number(p.count || 6)) };
      break;
    case 'prop_roblox_document':
      built = { root: createDocumentProp({ title: String(p.title || 'RAPOR'), stamp: String(p.stamp || 'ONAYLI') }) };
      break;
    case 'prop_mc_chest':
      built = { root: createChest({ openAngle: Number(p.openAngle || 0.55) }) };
      break;
    case 'prop_mc_torch':
      built = { root: createTorch({}) };
      break;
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
      if(Object.hasOwn(props,catalogId)){
        built={root:actionProp(catalogId,p)};
        break;
      }
      const item = findCatalogItem(catalogId);
      const url = objSpec.customGlbUrl || item?.glbUrl;
      if (url) {
        const isGunduzSculpt = catalogId === 'char_gunduz_sculta_glb';
        const isExternal = catalogId === 'glb_custom';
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
    if (targetExpr === 'victory' && localTime % 3.8 > 0.65) targetExpr = 'default';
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
      action:p.action, actionTarget:p.actionTarget, handSide:p.handSide,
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
  } else if (catalogId === 'char_stickman' && rig) {
    rig.setFace({
      expression: String(p.expression || 'neutral'),
      mouthOpen: p.talking ? 0.35 + Math.abs(Math.sin(localTime * 11)) * 0.5 : 0,
      glasses: Boolean(p.glasses),
      mustache: Boolean(p.mustache),
    });
    rig.setHeadColor(p.angryPurple ? '#9b4dca' : null);
    rig.setSteam(Boolean(p.steam), localTime);
    if (p.poseMode === 'walk') {
      rig.applyWalk(localTime, 3.2, 0.55);
    } else if (p.poseMode === 'seated') {
      rig.applySeated(localTime, { feetUp: Boolean(p.feetUp) });
    } else {
      rig.applyIdle(localTime, 1);
    }
    if (p.talking) rig.applyTalking(localTime, true);
    if (Number(p.rightArmRaise || 0) > 0.01) {
      const r = Number(p.rightArmRaise);
      rig.poseArm('right', { sx: -1.4 * r, sz: 0.35 * r, ex: -0.7 * r, ez: 0 });
    }
    if (Number(p.leftArmRaise || 0) > 0.01) {
      const l = Number(p.leftArmRaise);
      rig.poseArm('left', { sx: -1.4 * l, sz: -0.35 * l, ex: -0.7 * l, ez: 0 });
    }
  } else if (catalogId === 'char_roblox' && rig) {
    if (typeof rig.applyIdle === 'function') rig.applyIdle(localTime, 1);
  } else if (catalogId === 'char_minecraft' && rig) {
    if (p.poseMode === 'walk' && typeof rig.applyWalk === 'function') {
      rig.applyWalk(localTime, 2.8);
    } else if (typeof rig.applyIdle === 'function') {
      rig.applyIdle(localTime, 1);
    }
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
