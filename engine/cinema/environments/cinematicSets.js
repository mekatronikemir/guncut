import * as THREE from "../../../three.module.js";
import { createPbrMaterial } from "../pbrTextures.js";
import { createDustMotes, createRainStreaks, createVolumetricBeam } from "../volumetrics.js";
import {
  createArchitecturalWindow,
  createBeveledBox,
  createBookRow,
  createCeramicMug,
  createCinemaLaptop,
  createExecutiveChair,
  createExecutiveDesk,
  createRealisticPlant,
  createStudioBroadcastMic,
  createWarmDeskLamp
} from "./realisticProps.js";
function buildCinemaPodcastStudio(monitorCfg) {
  const group = new THREE.Group();
  const roomW = 8;
  const roomH = 4;
  const roomD = 7.6;
  group.userData.rcRoomBounds = { halfW: roomW * 0.5, halfD: roomD * 0.5, height: roomH };
  const amb = new THREE.AmbientLight(5401494, 0.1);
  const hemi = new THREE.HemisphereLight(9746687, 1708556, 0.18);
  const key = new THREE.SpotLight(16767392, 26, 14, Math.PI * 0.24, 0.62, 1.5);
  key.position.set(1.6, 3.7, 2.2);
  key.target.position.set(0, 1.15, -0.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -3e-4;
  key.shadow.normalBias = 0.015;
  group.add(key, key.target);
  const rim = new THREE.DirectionalLight(3718648, 2);
  rim.position.set(-3.4, 3, -2.2);
  const softbox = new THREE.RectAreaLight(16770756, 2.9, 1.8, 0.9);
  softbox.position.set(0.15, 3.55, 0.6);
  softbox.lookAt(0, 1.2, -0.8);
  group.add(amb, hemi, rim, softbox);
  const acousticWallMat = createPbrMaterial("woven_fabric", {
    repeat: [5, 3],
    color: 1580070,
    roughness: 0.95,
    normalScale: 0.72,
    envMapIntensity: 0.45
  });
  const floorMat = createPbrMaterial("wood_floor", {
    repeat: [3.2, 3.2],
    color: 3877406,
    roughness: 0.54,
    normalScale: 0.75,
    clearcoat: 0.34,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.1
  });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 856087, roughness: 0.95 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), acousticWallMat);
  backWall.position.set(0, roomH / 2, -roomD / 2);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), acousticWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), acousticWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), acousticWallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, roomH / 2, roomD / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(backWall, leftWall, rightWall, frontWall, floor, ceiling);
  const walnutSlat = createPbrMaterial("walnut_wood", {
    repeat: [0.5, 3],
    color: 6045225,
    roughness: 0.58,
    clearcoat: 0.22
  });
  const slatGeo = createBeveledBox(0.068, roomH - 0.1, 0.055, 6e-3, 2);
  for (let i = -14; i <= 14; i++) {
    if (Math.abs(i) < 5) continue;
    const slat = new THREE.Mesh(slatGeo, walnutSlat);
    slat.position.set(i * 0.16, roomH / 2, -roomD / 2 + 0.04);
    slat.castShadow = true;
    slat.receiveShadow = true;
    group.add(slat);
  }
  const amberTubeMat = new THREE.MeshStandardMaterial({
    color: 16757575,
    emissive: 16752430,
    emissiveIntensity: 3.2,
    roughness: 0.18
  });
  const cyanTubeMat = new THREE.MeshStandardMaterial({
    color: 3718648,
    emissive: 959977,
    emissiveIntensity: 2.6,
    roughness: 0.18
  });
  const brassMat = createPbrMaterial("brushed_metal", {
    color: 13212229,
    roughness: 0.26,
    metalness: 0.92
  });
  for (const s of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.85, 14), s < 0 ? cyanTubeMat : amberTubeMat);
    tube.position.set(s * 0.78, 2, -roomD / 2 + 0.06);
    group.add(tube);
    const tubeLight = new THREE.PointLight(s < 0 ? 3718648 : 16755268, 2.2, 4.5, 1.7);
    tubeLight.position.set(s * 0.78, 2, -roomD / 2 + 0.25);
    group.add(tubeLight);
    const sconceBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), brassMat);
    sconceBase.rotation.x = Math.PI / 2;
    sconceBase.position.set(s * 1.48, 2.38, -roomD / 2 + 0.03);
    const sconceBulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 14), amberTubeMat);
    sconceBulb.position.set(s * 1.48, 2.28, -roomD / 2 + 0.14);
    const sconcePt = new THREE.PointLight(16757844, 2.8, 5.2, 1.6);
    sconcePt.position.set(s * 1.48, 2.28, -roomD / 2 + 0.22);
    group.add(sconceBase, sconceBulb, sconcePt);
  }
  const shelf = new THREE.Mesh(createBeveledBox(1.5, 0.045, 0.26, 6e-3, 2), walnutSlat);
  shelf.position.set(0, 1.98, -roomD / 2 + 0.16);
  const books = createBookRow({ count: 11, widthSpan: 0.78, seed: 31 });
  books.position.set(-0.22, 2.005, -roomD / 2 + 0.16);
  const plant = createRealisticPlant(0.82);
  plant.position.set(0.46, 2.005, -roomD / 2 + 0.16);
  group.add(shelf, books, plant);
  const spotBeam = createVolumetricBeam({
    color: 16766875,
    topRadius: 0.28,
    bottomRadius: 1.55,
    length: 3.6,
    opacity: 0.085,
    softness: 2.3,
    noiseStrength: 0.28
  });
  spotBeam.mesh.position.set(0.32, roomH - 0.15, -1.55);
  spotBeam.mesh.rotation.set(0.18, 0, 0.14);
  group.add(spotBeam.mesh);
  const dust = createDustMotes({
    count: 190,
    bounds: [4.6, 3, 4.4],
    center: [0, 1.85, -0.8],
    color: 16768936,
    size: 18,
    opacity: 0.52,
    seed: 202
  });
  group.add(dust.points);
  const deskZ = -0.5;
  const deskH = 0.8;
  const desk = createExecutiveDesk({
    width: 2.9,
    depth: 1,
    height: deskH,
    woodId: "walnut_wood",
    woodTint: 7031604,
    padTint: 1448484
  });
  desk.position.set(0, 0, deskZ);
  group.add(desk);
  const mic = createStudioBroadcastMic();
  mic.position.set(-0.62, deskH, deskZ + 0.18);
  const laptop = createCinemaLaptop();
  laptop.position.set(0.64, deskH, deskZ + 0.04);
  laptop.rotation.y = -0.58;
  if (monitorCfg) laptop.userData.setMonitor(monitorCfg);
  const mug = createCeramicMug(1254976);
  mug.position.set(-0.32, deskH + 8e-3, deskZ + 0.28);
  const lamp = createWarmDeskLamp({ lightIntensity: 4.2, beamOpacity: 0.14 });
  lamp.position.set(-1.05, deskH, deskZ - 0.22);
  lamp.rotation.y = -0.55;
  const chair = createExecutiveChair(1252139);
  chair.position.set(0, 0, deskZ - 0.72);
  group.add(mic, laptop, mug, lamp, chair);
  return {
    group,
    background: new THREE.Color(461329),
    fog: new THREE.FogExp2(593174, 0.036),
    hdri: "studio_dramatic",
    setMonitor: laptop.userData.setMonitor
  };
}
function createNeonSign(text, colorHex, glowHex) {
  const g = new THREE.Group();
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#090b12";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 136);
  ctx.shadowColor = colorHex;
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 72px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.48, 0.08),
    new THREE.MeshStandardMaterial({ color: 1119260, roughness: 0.6, metalness: 0.6 })
  );
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 0.44),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: 2.6,
      roughness: 0.15
    })
  );
  face.position.z = 0.044;
  const pt = new THREE.PointLight(glowHex, 4.2, 6.5, 1.6);
  pt.position.set(0, -0.1, 0.55);
  g.add(box, face, pt);
  return g;
}
function buildNightRainStreet() {
  const group = new THREE.Group();
  const amb = new THREE.AmbientLight(3824783, 0.16);
  const hemi = new THREE.HemisphereLight(4945848, 1185055, 0.28);
  const moonKey = new THREE.DirectionalLight(10208511, 1.55);
  moonKey.position.set(5, 9.5, 5.5);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.camera.near = 0.5;
  moonKey.shadow.camera.far = 28;
  moonKey.shadow.camera.left = -8;
  moonKey.shadow.camera.right = 8;
  moonKey.shadow.camera.top = 8;
  moonKey.shadow.camera.bottom = -8;
  moonKey.shadow.bias = -4e-4;
  moonKey.shadow.normalBias = 0.02;
  group.add(amb, hemi, moonKey);
  const wetAsphaltMat = createPbrMaterial("wet_asphalt", {
    repeat: [6, 10],
    color: 5396580,
    roughness: 0.32,
    normalScale: 0.9,
    clearcoat: 0.88,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.55
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 34), wetAsphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -4);
  road.receiveShadow = true;
  group.add(road);
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 988448,
    roughness: 0.03,
    metalness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.1,
    transparent: true,
    opacity: 0.72
  });
  const puddleCoords = [
    [-0.9, -0.8, 1.8, 1.2],
    [1.1, -2.4, 2.1, 1.4],
    [-0.3, -4.6, 2.5, 1.6],
    [0.5, 0.8, 1.4, 0.9]
  ];
  for (const [px, pz, rx, rz] of puddleCoords) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 24), puddleMat);
    p.scale.set(rx, rz, 1);
    p.rotation.x = -Math.PI / 2;
    p.position.set(px, 4e-3, pz);
    p.receiveShadow = true;
    group.add(p);
  }
  const curbMat = createPbrMaterial("concrete", {
    repeat: [2, 10],
    color: 5988974,
    roughness: 0.55,
    normalScale: 0.75,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.2
  });
  for (const s of [-1, 1]) {
    const walk = new THREE.Mesh(createBeveledBox(3.4, 0.16, 30, 0.02, 2), curbMat);
    walk.position.set(s * 4.7, 0.08, -4);
    walk.receiveShadow = true;
    group.add(walk);
  }
  const brickMat = createPbrMaterial("brick_wall", {
    repeat: [3, 3.5],
    color: 7362640,
    roughness: 0.84,
    normalScale: 0.95,
    envMapIntensity: 0.7
  });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 16766358,
    emissive: 16757575,
    emissiveIntensity: 1.9,
    roughness: 0.15
  });
  const coolWinMat = new THREE.MeshStandardMaterial({
    color: 9684477,
    emissive: 3900150,
    emissiveIntensity: 1.5,
    roughness: 0.15
  });
  for (const s of [-1, 1]) {
    for (let b = 0; b < 3; b++) {
      const bz = -1.5 - b * 5.2;
      const bh = 6.8 + b % 2 * 1.8;
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, bh, 4.9),
        b % 2 === 0 ? brickMat : curbMat
      );
      bldg.position.set(s * 5.8, bh / 2, bz);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      group.add(bldg);
      for (let floorIdx = 0; floorIdx < 3; floorIdx++) {
        for (let wIdx = 0; wIdx < 2; wIdx++) {
          const isLit = (b + floorIdx + wIdx) % 3 !== 0;
          if (!isLit) continue;
          const win = new THREE.Mesh(
            new THREE.PlaneGeometry(0.95, 1.25),
            (floorIdx + wIdx) % 2 === 0 ? warmWinMat : coolWinMat
          );
          win.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
          win.position.set(s * 4.18, 1.55 + floorIdx * 1.9, bz - 1.1 + wIdx * 2.2);
          group.add(win);
        }
      }
    }
  }
  const neon1 = createNeonSign("G\xDCND\xDCZ", "#ff4d6d", 16726891);
  neon1.position.set(-4.05, 3.1, -3.4);
  neon1.rotation.y = Math.PI / 2 - 0.18;
  const neon2 = createNeonSign("ST\xDCDYO", "#38bdf8", 959977);
  neon2.position.set(4.05, 3.4, -5.2);
  neon2.rotation.y = -Math.PI / 2 + 0.18;
  group.add(neon1, neon2);
  const ironMat = createPbrMaterial("brushed_metal", {
    color: 1777705,
    roughness: 0.42,
    metalness: 0.85
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 16770216,
    emissive: 16757575,
    emissiveIntensity: 3.8,
    roughness: 0.1
  });
  const lampPositions = [
    [-2.85, 0, -2.2],
    [2.85, 0, -5.6],
    [-2.85, 0, -9.2]
  ];
  for (const [lx, ly, lz] of lampPositions) {
    const dir = lx < 0 ? 1 : -1;
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 4.4, 14), ironMat);
    pole.position.y = 2.2;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.06), ironMat);
    arm.position.set(dir * 0.45, 4.35, 0);
    const lantern = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 16), ironMat);
    lantern.position.set(dir * 0.86, 4.28, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), lampBulbMat);
    bulb.position.set(dir * 0.86, 4.18, 0);
    const spot = new THREE.SpotLight(16760419, 28, 12, Math.PI * 0.34, 0.7, 1.5);
    spot.position.set(dir * 0.86, 4.12, 0);
    spot.target.position.set(dir * 0.86, 0, 0);
    const cone = createVolumetricBeam({
      color: 16761966,
      topRadius: 0.14,
      bottomRadius: 1.85,
      length: 4.1,
      opacity: 0.15,
      softness: 2,
      noiseStrength: 0.3
    });
    cone.mesh.position.set(dir * 0.86, 4.14, 0);
    lg.add(pole, arm, lantern, bulb, spot, spot.target, cone.mesh);
    group.add(lg);
  }
  for (let i = 0; i < 9; i++) {
    const sx = -10 + i * 2.5;
    const sh = 6 + i * 37 % 9;
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, sh, 2),
      new THREE.MeshStandardMaterial({ color: 725280, roughness: 0.9 })
    );
    tower.position.set(sx, sh / 2, -16.5 - i % 3 * 1.4);
    group.add(tower);
  }
  const rain = createRainStreaks({
    count: 260,
    areaWidth: 9.5,
    areaDepth: 11,
    height: 6.2,
    color: 14216447,
    opacity: 0.11
  });
  group.add(rain.lines);
  const streetAmberBounce = new THREE.PointLight(16754491, 4.5, 9, 1.5);
  streetAmberBounce.position.set(-1.8, 1.8, -1.5);
  const streetCyanBounce = new THREE.PointLight(3718648, 3.8, 9.5, 1.5);
  streetCyanBounce.position.set(2.2, 2.1, -3);
  const heroKey = new THREE.SpotLight(16769461, 14, 11, Math.PI * 0.26, 0.65, 1.5);
  heroKey.position.set(1.4, 3.6, 2.2);
  heroKey.target.position.set(0, 1.2, -0.8);
  group.add(streetAmberBounce, streetCyanBounce, heroKey, heroKey.target);
  return {
    group,
    background: new THREE.Color(395796),
    fog: new THREE.FogExp2(528157, 0.048),
    hdri: "night_street"
  };
}
function buildCinematicLibraryCafe() {
  const group = new THREE.Group();
  const roomW = 8.4;
  const roomH = 4.2;
  const roomD = 7.8;
  group.userData.rcRoomBounds = { halfW: roomW * 0.5, halfD: roomD * 0.5, height: roomH };
  const amb = new THREE.AmbientLight(16768962, 0.14);
  const hemi = new THREE.HemisphereLight(16768952, 2365199, 0.24);
  const key = new THREE.DirectionalLight(16765588, 2.35);
  key.position.set(3.2, 5.2, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 18;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -35e-5;
  key.shadow.normalBias = 0.016;
  const coolRim = new THREE.DirectionalLight(6333946, 1.35);
  coolRim.position.set(-4.2, 3.2, -2);
  group.add(amb, hemi, key, coolRim);
  const brickMat = createPbrMaterial("brick_wall", {
    repeat: [3.4, 2],
    color: 10908770,
    roughness: 0.88,
    normalScale: 1,
    envMapIntensity: 0.65
  });
  const walnutMat = createPbrMaterial("walnut_wood", {
    repeat: [2.2, 1.8],
    color: 7030576,
    roughness: 0.56,
    normalScale: 0.65,
    clearcoat: 0.24
  });
  const floorMat = createPbrMaterial("wood_floor", {
    repeat: [3.6, 3.4],
    color: 6900017,
    roughness: 0.54,
    normalScale: 0.75,
    clearcoat: 0.3,
    envMapIntensity: 1.05
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), brickMat);
  backWall.position.set(0, roomH / 2, -roomD / 2);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), brickMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), brickMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), brickMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, roomH / 2, roomD / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: 2365972, roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(backWall, leftWall, rightWall, frontWall, floor, ceiling);
  for (let z = -2.6; z <= 2.6; z += 1.75) {
    const beam = new THREE.Mesh(createBeveledBox(roomW, 0.22, 0.2, 0.01, 2), walnutMat);
    beam.position.set(0, roomH - 0.11, z);
    beam.castShadow = true;
    group.add(beam);
  }
  for (const bx of [-1.85, 1.85]) {
    const caseG = new THREE.Group();
    caseG.position.set(bx, 0, -roomD / 2 + 0.22);
    const frameBack = new THREE.Mesh(new THREE.BoxGeometry(1.72, 3.4, 0.04), walnutMat);
    frameBack.position.set(0, 1.7, -0.14);
    const sideL = new THREE.Mesh(createBeveledBox(0.06, 3.45, 0.34, 8e-3, 2), walnutMat);
    sideL.position.set(-0.86, 1.725, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.86;
    caseG.add(frameBack, sideL, sideR);
    for (let r = 0; r < 6; r++) {
      const sy = 0.24 + r * 0.56;
      const board = new THREE.Mesh(createBeveledBox(1.72, 0.04, 0.32, 6e-3, 2), walnutMat);
      board.position.set(0, sy, 0);
      board.castShadow = true;
      board.receiveShadow = true;
      caseG.add(board);
      if (r < 5) {
        const row = createBookRow({
          count: 15,
          widthSpan: 1.56,
          seed: Math.round((bx + 4) * 19 + r * 13)
        });
        row.position.set(0, sy + 0.02, 0.02);
        caseG.add(row);
      }
    }
    group.add(caseG);
  }
  const brassMat = createPbrMaterial("brushed_metal", {
    color: 13935692,
    roughness: 0.24,
    metalness: 0.92
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 16768921,
    emissive: 16754491,
    emissiveIntensity: 3.6,
    roughness: 0.14
  });
  const pendantSpecs = [
    [-0.55, 2.75, -2.5],
    [0.05, 2.48, -2.65],
    [0.62, 2.86, -2.42]
  ];
  for (const [px, py, pz] of pendantSpecs) {
    const cordLen = roomH - py;
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(6e-3, 6e-3, cordLen, 8),
      new THREE.MeshStandardMaterial({ color: 1446930, roughness: 0.8 })
    );
    cord.position.set(px, py + cordLen * 0.5, pz);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.075, 14), brassMat);
    socket.position.set(px, py, pz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), bulbMat);
    bulb.scale.set(0.88, 1.22, 0.88);
    bulb.position.set(px, py - 0.08, pz);
    const pt = new THREE.PointLight(16757844, 3.2, 6.2, 1.6);
    pt.position.set(px, py - 0.12, pz);
    group.add(cord, socket, bulb, pt);
  }
  const win = createArchitecturalWindow({
    width: 2.1,
    height: 2.5,
    skyTop: "#0d2247",
    skyBot: "#295794",
    lightColor: 8173823,
    lightIntensity: 3.6,
    beamColor: 9225471,
    beamOpacity: 0.14,
    hasBlinds: false,
    frameColor: 3022613
  });
  win.position.set(-roomW / 2 + 0.04, 2.25, -0.95);
  win.rotation.y = Math.PI / 2;
  group.add(win);
  const dust = createDustMotes({
    count: 170,
    bounds: [5, 3, 4.6],
    center: [0, 1.9, -1],
    color: 16765580,
    size: 16,
    opacity: 0.48,
    seed: 303
  });
  group.add(dust.points);
  const deskZ = -0.5;
  const deskH = 0.8;
  const table = createExecutiveDesk({
    width: 2.4,
    depth: 0.98,
    height: deskH,
    woodId: "oak_wood",
    woodTint: 10909518,
    padTint: 2497815
  });
  table.position.set(0, 0, deskZ);
  group.add(table);
  const lamp = createWarmDeskLamp({
    lightIntensity: 4,
    beamOpacity: 0.12,
    shadeColor: 1460786
    // Klasik kütüphane zümrüt yeşili abajur!
  });
  lamp.position.set(-0.82, deskH, deskZ - 0.16);
  lamp.rotation.y = -0.45;
  const mug = createCeramicMug(15459285);
  mug.position.set(0.42, deskH + 8e-3, deskZ + 0.22);
  const bookCover = new THREE.Mesh(
    createBeveledBox(0.38, 0.014, 0.26, 4e-3, 2),
    createPbrMaterial("dark_leather", { color: 4860187, roughness: 0.72 })
  );
  bookCover.position.set(0.05, deskH + 0.015, deskZ + 0.18);
  bookCover.rotation.y = 0.08;
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.012, 0.24),
    new THREE.MeshStandardMaterial({ color: 13286048, roughness: 0.96, metalness: 0 })
  );
  pages.position.set(0.05, deskH + 0.024, deskZ + 0.18);
  pages.rotation.y = 0.08;
  const chair = createExecutiveChair(3810329);
  chair.position.set(0, 0, deskZ - 0.72);
  group.add(lamp, mug, bookCover, pages, chair);
  return {
    group,
    background: new THREE.Color(1314057),
    fog: new THREE.FogExp2(1445643, 0.032),
    hdri: "warm_interior"
  };
}
function buildCinemaEmptyStage(bgHex) {
  const group = new THREE.Group();
  const baseBg = new THREE.Color(bgHex || "#0d1119");
  const amb = new THREE.AmbientLight(13358561, 0.16);
  const hemi = new THREE.HemisphereLight(14742270, 1448742, 0.28);
  const key = new THREE.DirectionalLight(16773596, 2.5);
  key.position.set(3.8, 6.2, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 22;
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -6;
  key.shadow.bias = -35e-5;
  key.shadow.normalBias = 0.016;
  const rim = new THREE.DirectionalLight(6333946, 1.75);
  rim.position.set(-4.2, 4, -3.5);
  const softbox = new THREE.RectAreaLight(16774372, 3.2, 2.6, 1.4);
  softbox.position.set(0, 4.2, 1.2);
  softbox.lookAt(0, 0.8, -0.5);
  group.add(amb, hemi, key, rim, softbox);
  const floorMat = createPbrMaterial("concrete", {
    repeat: [6, 6],
    color: 2501688,
    roughness: 0.46,
    normalScale: 0.42,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.15
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  const grid = new THREE.GridHelper(16, 16, 3885153, 1909811);
  grid.position.y = 3e-3;
  grid.material.transparent = true;
  grid.material.opacity = 0.28;
  group.add(grid);
  const beam = createVolumetricBeam({
    color: 16770236,
    topRadius: 0.45,
    bottomRadius: 2.2,
    length: 4.5,
    opacity: 0.095,
    softness: 2.2,
    noiseStrength: 0.24
  });
  beam.mesh.position.set(0.2, 4.5, -0.4);
  group.add(beam.mesh);
  const dust = createDustMotes({
    count: 110,
    bounds: [5.5, 3.4, 5],
    center: [0, 1.8, -0.5],
    color: 16771270,
    size: 14,
    opacity: 0.34,
    seed: 404
  });
  group.add(dust.points);
  return {
    group,
    background: baseBg,
    fog: new THREE.FogExp2(baseBg.getHex(), 0.038),
    hdri: "studio_dramatic"
  };
}
export {
  buildCinemaEmptyStage,
  buildCinemaPodcastStudio,
  buildCinematicLibraryCafe,
  buildNightRainStreet
};
