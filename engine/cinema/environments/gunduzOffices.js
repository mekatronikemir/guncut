import * as THREE from "../../../three.module.js";
import { createPbrMaterial } from "../pbrTextures.js";
import { createDustMotes, createVolumetricBeam } from "../volumetrics.js";
import {
  createArchitecturalWindow,
  createBeveledBox,
  createBookRow,
  createCeramicMug,
  createCinemaLaptop,
  createExecutiveChair,
  createExecutiveDesk,
  createFramedGlassArt,
  createRealisticPlant,
  createStudioBroadcastMic,
  createWarmDeskLamp
} from "./realisticProps.js";
const THEMES = {
  // Yüksek kontrastlı sıcak mimari film stüdyosu (derin gölgeli, tok sinematik duvar & ahşap kontrastı)
  gunduz_studio_clean: {
    bg: 1446930,
    fog: [1446930, 0.018],
    hdri: "warm_interior",
    wallTint: 9405816,
    wainscotTint: 2893345,
    slatWood: "walnut_wood",
    slatTint: 10055241,
    deskWood: "walnut_wood",
    deskTint: 9727823,
    floorTint: 6046252,
    ceilingColor: 1710102,
    chairTint: 1713204,
    ambient: [16115928, 0.1],
    hemi: [16771532, 1709072, 0.18],
    keyColor: 16769205,
    keyIntensity: 1.75,
    keyPos: [3.2, 5.2, 4.2],
    rimColor: 6467327,
    rimIntensity: 1.45,
    rimPos: [-3.8, 3.4, -2.5],
    softboxColor: 16773338,
    softboxIntensity: 1.35,
    coveColor: 16755021,
    coveIntensity: 2.2,
    winSkyTop: "#4c7ec4",
    winSkyBot: "#ffcf86",
    winLightColor: 16768168,
    winLightInt: 2.1,
    beamColor: 16766346,
    beamOpacity: 0.095,
    lampIntensity: 2.2,
    isNight: false
  },
  // Dramatik Gece Yönetici Noir Ofisi (güçlü sıcak/soğuk film kontrastı)
  gunduz_night_exec: {
    bg: 725019,
    fog: [791072, 0.028],
    hdri: "studio_dramatic",
    wallTint: 2832719,
    wainscotTint: 1449774,
    slatWood: "walnut_wood",
    slatTint: 8017724,
    deskWood: "walnut_wood",
    deskTint: 7360054,
    floorTint: 4008991,
    ceilingColor: 1186086,
    chairTint: 1318448,
    ambient: [8037606, 0.12],
    hemi: [9222399, 1840400, 0.22],
    keyColor: 16765590,
    keyIntensity: 2.85,
    keyPos: [2.8, 4.9, 4.1],
    rimColor: 5023487,
    rimIntensity: 2.1,
    rimPos: [-3.6, 3.2, -2.4],
    softboxColor: 16769976,
    softboxIntensity: 2.6,
    coveColor: 16755276,
    coveIntensity: 3.2,
    winSkyTop: "#081226",
    winSkyBot: "#1b3863",
    winLightColor: 6070527,
    winLightInt: 3.4,
    beamColor: 7517439,
    beamOpacity: 0.17,
    lampIntensity: 4,
    isNight: true
  },
  // Ferah Ama Sinematik Yüksek Kontrastlı Gün Işığı Stüdyosu
  gunduz_daylight_creator: {
    bg: 2765117,
    fog: [2765117, 0.015],
    hdri: "daylight_window",
    wallTint: 15328991,
    wainscotTint: 12761256,
    slatWood: "oak_wood",
    slatTint: 13938825,
    deskWood: "oak_wood",
    deskTint: 14203028,
    floorTint: 10913381,
    ceilingColor: 15526628,
    chairTint: 2505044,
    ambient: [16054268, 0.24],
    hemi: [16777215, 7037010, 0.36],
    keyColor: 16774628,
    keyIntensity: 2.8,
    keyPos: [3.8, 5.8, 4.8],
    rimColor: 9684477,
    rimIntensity: 1.25,
    rimPos: [-4, 3.6, -2.6],
    softboxColor: 16777215,
    softboxIntensity: 3.6,
    coveColor: 16769717,
    coveIntensity: 1.6,
    winSkyTop: "#7cb8ff",
    winSkyBot: "#fff5e0",
    winLightColor: 16774368,
    winLightInt: 5.8,
    beamColor: 16773324,
    beamOpacity: 0.15,
    lampIntensity: 1.6,
    isNight: false
  }
};
function buildGunduzCinemaOffice(presetId, monitorCfg) {
  const cfg = THEMES[presetId] || THEMES.gunduz_studio_clean;
  const group = new THREE.Group();
  const amb = new THREE.AmbientLight(cfg.ambient[0], cfg.ambient[1]);
  const hemi = new THREE.HemisphereLight(cfg.hemi[0], cfg.hemi[1], cfg.hemi[2]);
  const key = new THREE.DirectionalLight(cfg.keyColor, cfg.keyIntensity);
  key.position.set(...cfg.keyPos);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 18;
  key.shadow.camera.left = -4.8;
  key.shadow.camera.right = 4.8;
  key.shadow.camera.top = 4.8;
  key.shadow.camera.bottom = -4.8;
  key.shadow.bias = -35e-5;
  key.shadow.normalBias = 0.016;
  const rim = new THREE.DirectionalLight(cfg.rimColor, cfg.rimIntensity);
  rim.position.set(...cfg.rimPos);
  const softbox = new THREE.RectAreaLight(cfg.softboxColor, cfg.softboxIntensity, 2.2, 1.2);
  softbox.position.set(0.35, 3.45, 0.85);
  softbox.lookAt(0, 1.15, -0.75);
  const wallWash = new THREE.PointLight(cfg.coveColor, cfg.isNight ? 3.2 : 1.8, 7, 1.6);
  wallWash.position.set(0, 2.55, -2.9);
  group.add(amb, hemi, key, rim, softbox, wallWash);
  const roomW = 8.4;
  const roomH = 4.1;
  const roomD = 7.4;
  group.userData.rcRoomBounds = { halfW: roomW * 0.5, halfD: roomD * 0.5, height: roomH };
  const wallMat = createPbrMaterial("plaster_wall", {
    repeat: [3.2, 1.8],
    color: cfg.wallTint,
    roughness: 0.92,
    normalScale: 0.55,
    envMapIntensity: 0.65
  });
  const trimMat = createPbrMaterial("walnut_wood", {
    repeat: [4, 1],
    color: cfg.wainscotTint,
    roughness: 0.62,
    normalScale: 0.45
  });
  const floorMat = createPbrMaterial("wood_floor", {
    repeat: [3.5, 3.2],
    color: cfg.floorTint,
    roughness: 0.58,
    normalScale: 0.72,
    clearcoat: 0.28,
    clearcoatRoughness: 0.34,
    envMapIntensity: 1.05
  });
  const ceilMat = new THREE.MeshStandardMaterial({
    color: cfg.ceilingColor,
    roughness: 0.94,
    envMapIntensity: 0.4
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), wallMat);
  backWall.position.set(0, roomH / 2, -roomD / 2);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), wallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, roomH / 2, roomD / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(backWall, leftWall, rightWall, frontWall, floor, ceiling);
  const baseBoard = new THREE.Mesh(createBeveledBox(roomW, 0.16, 0.04, 8e-3, 2), trimMat);
  baseBoard.position.set(0, 0.08, -roomD / 2 + 0.02);
  baseBoard.receiveShadow = true;
  const chairRail = new THREE.Mesh(createBeveledBox(roomW, 0.055, 0.045, 8e-3, 2), trimMat);
  chairRail.position.set(0, 1.24, -roomD / 2 + 0.022);
  chairRail.castShadow = true;
  chairRail.receiveShadow = true;
  const crown = new THREE.Mesh(createBeveledBox(roomW, 0.11, 0.07, 0.01, 2), trimMat);
  crown.position.set(0, roomH - 0.055, -roomD / 2 + 0.035);
  group.add(baseBoard, chairRail, crown);
  const slatMat = createPbrMaterial(cfg.slatWood, {
    repeat: [0.5, 3],
    color: cfg.slatTint,
    roughness: 0.64,
    normalScale: 0.65,
    clearcoat: 0.18
  });
  const feltMat = createPbrMaterial("woven_fabric", {
    repeat: [2, 4],
    color: 1316639,
    roughness: 0.96,
    normalScale: 0.5
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: cfg.coveColor,
    emissive: new THREE.Color(cfg.coveColor),
    emissiveIntensity: cfg.coveIntensity,
    roughness: 0.2
  });
  const backingGeo = new THREE.BoxGeometry(1.36, roomH, 0.03);
  const slatGeo = createBeveledBox(0.062, roomH - 0.14, 0.044, 6e-3, 2);
  const ledGeo = new THREE.BoxGeometry(0.018, roomH - 0.4, 0.012);
  for (const s of [-1, 1]) {
    const backing = new THREE.Mesh(backingGeo, feltMat);
    backing.position.set(s * 2.24, roomH / 2, -roomD / 2 + 0.02);
    backing.receiveShadow = true;
    group.add(backing);
    for (let i = 0; i < 9; i++) {
      const slat = new THREE.Mesh(slatGeo, slatMat);
      slat.position.set(s * (1.64 + i * 0.148), roomH / 2, -roomD / 2 + 0.052);
      slat.castShadow = true;
      slat.receiveShadow = true;
      group.add(slat);
    }
    const led = new THREE.Mesh(ledGeo, ledStripMat);
    led.position.set(s * 1.54, roomH / 2, -roomD / 2 + 0.032);
    group.add(led);
  }
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-0.96, 2.02, -roomD / 2 + 0.18);
  const shelfMat = createPbrMaterial(cfg.deskWood, {
    repeat: [1.5, 0.5],
    color: cfg.deskTint,
    roughness: 0.58,
    clearcoat: 0.2
  });
  const shelfBoard = new THREE.Mesh(createBeveledBox(1.18, 0.046, 0.28, 8e-3, 2), shelfMat);
  shelfBoard.castShadow = true;
  shelfBoard.receiveShadow = true;
  shelfGroup.add(shelfBoard);
  const shelfLed = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.01, 0.015), ledStripMat);
  shelfLed.position.set(0, -0.026, -0.08);
  shelfGroup.add(shelfLed);
  const plant = createRealisticPlant(0.95);
  plant.position.set(-0.32, 0.023, 0.01);
  shelfGroup.add(plant);
  const books = createBookRow({ count: 8, widthSpan: 0.48, seed: 19 });
  books.position.set(0.24, 0.023, 0);
  shelfGroup.add(books);
  group.add(shelfGroup);
  const art = createFramedGlassArt({ width: 0.94, height: 1.22, isDark: cfg.isNight, seed: 3 });
  art.position.set(1.02, 2.26, -roomD / 2 + 0.055);
  group.add(art);
  const win = createArchitecturalWindow({
    width: 2.1,
    height: 2.35,
    skyTop: cfg.winSkyTop,
    skyBot: cfg.winSkyBot,
    lightColor: cfg.winLightColor,
    lightIntensity: cfg.winLightInt,
    beamColor: cfg.beamColor,
    beamOpacity: cfg.beamOpacity,
    hasBlinds: true
  });
  win.position.set(-roomW / 2 + 0.04, 2.25, -2.05);
  win.rotation.y = Math.PI / 2;
  group.add(win);
  const topBeam = createVolumetricBeam({
    color: cfg.isNight ? 16766358 : 16768938,
    topRadius: 0.32,
    bottomRadius: 1.25,
    length: 2.9,
    opacity: cfg.isNight ? 0.075 : 0.045,
    softness: 2.6,
    noiseStrength: 0.22
  });
  topBeam.mesh.position.set(0.15, roomH - 0.1, -1.65);
  group.add(topBeam.mesh);
  const dust = createDustMotes({
    count: 150,
    bounds: [4.8, 2.9, 4.4],
    center: [-0.2, 1.85, -0.95],
    color: cfg.beamColor,
    size: 16,
    opacity: cfg.isNight ? 0.44 : 0.32,
    seed: 101
  });
  group.add(dust.points);
  const deskZ = -0.5;
  const deskH = 0.8;
  const desk = createExecutiveDesk({
    width: 2.95,
    depth: 1.04,
    height: deskH,
    woodId: cfg.deskWood,
    woodTint: cfg.deskTint
  });
  desk.position.set(0, 0, deskZ);
  group.add(desk);
  const mic = createStudioBroadcastMic();
  mic.position.set(-0.66, deskH, deskZ + 0.18);
  group.add(mic);
  const laptop = createCinemaLaptop();
  laptop.position.set(0.64, deskH, deskZ + 0.04);
  laptop.rotation.y = -0.56;
  if (monitorCfg) laptop.userData.setMonitor(monitorCfg);
  group.add(laptop);
  const mug = createCeramicMug(1783389);
  mug.position.set(-0.34, deskH + 8e-3, deskZ + 0.28);
  mug.rotation.y = 0.42;
  group.add(mug);
  const lamp = createWarmDeskLamp({
    lightIntensity: cfg.lampIntensity,
    beamOpacity: cfg.isNight ? 0.13 : 0.07
  });
  lamp.position.set(-1.08, deskH, deskZ - 0.24);
  lamp.rotation.y = -0.52;
  group.add(lamp);
  const chair = createExecutiveChair(cfg.chairTint);
  chair.position.set(0, 0, deskZ - 0.72);
  group.add(chair);
  return {
    group,
    background: new THREE.Color(cfg.bg),
    fog: new THREE.FogExp2(cfg.fog[0], cfg.fog[1]),
    hdri: cfg.hdri,
    setMonitor: laptop.userData.setMonitor
  };
}
export {
  buildGunduzCinemaOffice
};
