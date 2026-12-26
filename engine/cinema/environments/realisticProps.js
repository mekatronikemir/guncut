import * as THREE from "../../../three.module.js";
import { createPbrMaterial } from "../pbrTextures.js";
import { createVolumetricBeam } from "../volumetrics.js";
function createBeveledBox(w, h, d, bevel = 0.014, segs = 3) {
  const b = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
  const shape = new THREE.Shape();
  const hw = w * 0.5 - b;
  const hh = h * 0.5 - b;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(2e-3, d - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: segs,
    curveSegments: 4
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}
function createExecutiveDesk(opts = {}) {
  const {
    width = 2.95,
    depth = 1.04,
    height = 0.8,
    woodId = "walnut_wood",
    woodTint = 14469042,
    padTint = 2765117
  } = opts;
  const g = new THREE.Group();
  const woodMat = createPbrMaterial(woodId, {
    repeat: [2.2, 1],
    color: woodTint,
    roughness: 0.72,
    normalScale: 0.65,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.95
  });
  const metalMat = createPbrMaterial("brushed_metal", {
    repeat: [2, 2],
    color: 2501686,
    roughness: 0.42,
    metalness: 0.85,
    normalScale: 0.25,
    envMapIntensity: 1.2
  });
  const leatherMat = createPbrMaterial("dark_leather", {
    repeat: [2.4, 1.2],
    color: padTint,
    roughness: 0.82,
    normalScale: 0.55,
    sheen: 0.25,
    sheenColor: 6583435,
    envMapIntensity: 0.75
  });
  const topThickness = 0.058;
  const top = new THREE.Mesh(
    createBeveledBox(width, topThickness, depth, 0.012, 3),
    woodMat
  );
  top.position.y = height - topThickness * 0.5;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.24, 0.045, depth - 0.24),
    metalMat
  );
  apron.position.y = height - topThickness - 0.022;
  apron.castShadow = true;
  g.add(apron);
  const pad = new THREE.Mesh(
    createBeveledBox(1.42, 0.01, 0.58, 4e-3, 2),
    leatherMat
  );
  pad.position.set(0, height + 5e-3, 0.06);
  pad.receiveShadow = true;
  g.add(pad);
  const grommet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 8e-3, 20),
    metalMat
  );
  grommet.position.set(width * 0.34, height + 2e-3, -depth * 0.34);
  g.add(grommet);
  for (const s of [-1, 1]) {
    const legX = s * (width * 0.5 - 0.22);
    const legH = height - topThickness;
    const fPost = new THREE.Mesh(createBeveledBox(0.052, legH, 0.052, 6e-3, 2), metalMat);
    fPost.position.set(legX, legH * 0.5, depth * 0.36);
    fPost.castShadow = true;
    const bPost = new THREE.Mesh(createBeveledBox(0.052, legH, 0.052, 6e-3, 2), metalMat);
    bPost.position.set(legX, legH * 0.5, -depth * 0.36);
    bPost.castShadow = true;
    const botBar = new THREE.Mesh(createBeveledBox(0.052, 0.038, depth * 0.78, 5e-3, 2), metalMat);
    botBar.position.set(legX, 0.022, 0);
    botBar.castShadow = true;
    g.add(fPost, bPost, botBar);
  }
  const panel = new THREE.Mesh(
    createBeveledBox(width - 0.56, height - 0.28, 0.03, 6e-3, 2),
    woodMat
  );
  panel.position.set(0, height * 0.52, depth * 0.24);
  panel.castShadow = true;
  panel.receiveShadow = true;
  g.add(panel);
  return g;
}
function createCinemaLaptop() {
  const g = new THREE.Group();
  const aluMat = createPbrMaterial("brushed_metal", {
    repeat: [1.5, 1.5],
    color: 14213354,
    roughness: 0.26,
    metalness: 0.88,
    normalScale: 0.14,
    envMapIntensity: 1.35
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 1119517,
    roughness: 0.58,
    metalness: 0.15,
    envMapIntensity: 0.8
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 593172,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.3
  });
  const base = new THREE.Mesh(createBeveledBox(0.58, 0.017, 0.39, 5e-3, 2), aluMat);
  base.position.y = 9e-3;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  const kbCanvas = document.createElement("canvas");
  kbCanvas.width = 512;
  kbCanvas.height = 256;
  const kCtx = kbCanvas.getContext("2d");
  kCtx.fillStyle = "#0d1118";
  kCtx.fillRect(0, 0, 512, 256);
  kCtx.fillStyle = "#1b222e";
  for (let row = 0; row < 5; row++) {
    const cols = row === 4 ? 8 : 13;
    for (let col = 0; col < cols; col++) {
      const kw = (512 - 28) / cols - 6;
      const kx = 14 + col * ((512 - 28) / cols);
      const ky = 14 + row * 46;
      kCtx.fillRect(kx, ky, kw, 36);
      kCtx.fillStyle = "rgba(180, 220, 255, 0.28)";
      kCtx.fillRect(kx + 4, ky + 32, kw - 8, 2);
      kCtx.fillStyle = "#1b222e";
    }
  }
  const kbTex = new THREE.CanvasTexture(kbCanvas);
  kbTex.colorSpace = THREE.SRGBColorSpace;
  const kb = new THREE.Mesh(
    new THREE.PlaneGeometry(0.49, 0.18),
    new THREE.MeshStandardMaterial({
      map: kbTex,
      emissiveMap: kbTex,
      emissive: new THREE.Color(9684477),
      emissiveIntensity: 0.22,
      roughness: 0.6
    })
  );
  kb.rotation.x = -Math.PI / 2;
  kb.position.set(0, 0.0185, -0.055);
  g.add(kb);
  const trackpad = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.105),
    new THREE.MeshPhysicalMaterial({
      color: 11187394,
      roughness: 0.18,
      metalness: 0.55,
      clearcoat: 0.7,
      envMapIntensity: 1.2
    })
  );
  trackpad.rotation.x = -Math.PI / 2;
  trackpad.position.set(0, 0.0185, 0.115);
  g.add(trackpad);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(8e-3, 8e-3, 0.44, 12), darkMat);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.018, -0.185);
  g.add(hinge);
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.018, -0.185);
  lidGroup.rotation.x = -0.22;
  const lidBack = new THREE.Mesh(createBeveledBox(0.58, 0.38, 0.012, 4e-3, 2), aluMat);
  lidBack.position.y = 0.19;
  lidBack.castShadow = true;
  lidGroup.add(lidBack);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.562, 0.365, 3e-3), glassMat);
  bezel.position.set(0, 0.19, 7e-3);
  lidGroup.add(bezel);
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.525, 0.33),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(16777215),
      emissiveIntensity: 1.22,
      roughness: 0.12,
      metalness: 0.05
    })
  );
  screen.position.set(0, 0.192, 95e-4);
  lidGroup.add(screen);
  const screenSpill = new THREE.PointLight(6333946, 0.42, 1.4, 2);
  screenSpill.position.set(0, 0.2, 0.22);
  lidGroup.add(screenSpill);
  g.add(lidGroup);
  let lastKey = "";
  const drawScreen = ({
    badge = "YAYINDA \u25CF",
    title = "YEN\u0130 H\u0130K\xC2YE",
    subtitle = "G\xDCND\xDCZ ST\xDCDYO",
    accent = "#38bdf8",
    progress = 0.4
  } = {}) => {
    const pq = Math.round(progress * 30) / 30;
    const key = `${badge}|${title}|${subtitle}|${accent}|${pq}`;
    if (key === lastKey) return;
    lastKey = key;
    const w = canvas.width;
    const h = canvas.height;
    const gr = ctx.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, "#09111f");
    gr.addColorStop(0.6, "#101d33");
    gr.addColorStop(1, "#182946");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 24; x < w - 24; x += 8) {
      const y = h * 0.72 + Math.sin(x * 0.06) * 18 * Math.sin(x * 0.015);
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(46, 50, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#bae6fd";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(badge, 66, 51);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 48px sans-serif";
    String(title).split("\n").slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, 40, 145 + idx * 54, w - 80));
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 24px sans-serif";
    ctx.fillText(subtitle, 40, 265, w - 80);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(40, 326, w - 80, 10);
    ctx.fillStyle = accent;
    ctx.fillRect(40, 326, (w - 80) * Math.max(0.06, Math.min(1, pq)), 10);
    tex.needsUpdate = true;
  };
  drawScreen();
  g.userData.setMonitor = drawScreen;
  return g;
}
function createStudioBroadcastMic() {
  const g = new THREE.Group();
  const matteMetal = createPbrMaterial("brushed_metal", {
    color: 1975342,
    roughness: 0.42,
    metalness: 0.82,
    normalScale: 0.2,
    envMapIntensity: 1.25
  });
  const chromeMat = createPbrMaterial("brushed_metal", {
    color: 12240081,
    roughness: 0.22,
    metalness: 0.94,
    normalScale: 0.15,
    envMapIntensity: 1.4
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 12749373,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.35
  });
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.108, 0.018, 28), matteMetal);
  base1.position.y = 9e-3;
  base1.castShadow = true;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.012, 24), chromeMat);
  base2.position.y = 0.022;
  g.add(base1, base2);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.23, 18), matteMetal);
  stand.position.y = 0.135;
  stand.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 16), accentMat);
  collar.position.y = 0.16;
  g.add(stand, collar);
  const head = new THREE.Group();
  head.position.set(0.025, 0.275, -0.015);
  head.rotation.set(0.14, 0.32, -0.3);
  const ringOut = new THREE.Mesh(new THREE.TorusGeometry(0.056, 6e-3, 12, 28), matteMetal);
  ringOut.rotation.x = Math.PI / 2;
  ringOut.position.y = -0.02;
  head.add(ringOut);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.135, 24), matteMetal);
  body.castShadow = true;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.0365, 3e-3, 10, 24), accentMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.02;
  const grille = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0355, 0.045, 10, 22),
    chromeMat
  );
  grille.position.y = 0.072;
  grille.castShadow = true;
  const led = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 32e-4, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 3718648,
      emissive: 3718648,
      emissiveIntensity: 2.2,
      roughness: 0.2
    })
  );
  led.rotation.x = Math.PI / 2;
  led.position.y = -0.032;
  head.add(body, band, grille, led);
  g.add(head);
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.01, 0.19, -0.02),
    new THREE.Vector3(-0.04, 0.08, -0.07),
    new THREE.Vector3(-0.11, 0.012, -0.14),
    new THREE.Vector3(-0.22, 8e-3, -0.26)
  ]);
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 18, 6e-3, 8, false),
    new THREE.MeshStandardMaterial({ color: 1382690, roughness: 0.78 })
  );
  cable.castShadow = true;
  g.add(cable);
  return g;
}
function createCeramicMug(cupColor = 1914972) {
  const g = new THREE.Group();
  const corkMat = createPbrMaterial("oak_wood", {
    repeat: [2, 2],
    color: 12752744,
    roughness: 0.92,
    normalScale: 0.7
  });
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.09, 9e-3, 26), corkMat);
  coaster.position.y = 45e-4;
  coaster.receiveShadow = true;
  g.add(coaster);
  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cupColor),
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25
  });
  const prof = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.058, 0),
    new THREE.Vector2(0.064, 0.015),
    new THREE.Vector2(0.068, 0.132),
    new THREE.Vector2(0.065, 0.142),
    new THREE.Vector2(0.058, 0.142),
    new THREE.Vector2(0.056, 0.125),
    new THREE.Vector2(0.052, 0.016),
    new THREE.Vector2(0, 0.016)
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), ceramicMat);
  cup.position.y = 9e-3;
  cup.castShadow = true;
  cup.receiveShadow = true;
  g.add(cup);
  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.056, 22),
    new THREE.MeshPhysicalMaterial({
      color: 2364170,
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.4
    })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.132;
  g.add(coffee);
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.064, 0.118, 0),
    new THREE.Vector3(0.105, 0.105, 0),
    new THREE.Vector3(0.106, 0.056, 0),
    new THREE.Vector3(0.062, 0.042, 0)
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 16, 9e-3, 10, false), ceramicMat);
  handle.castShadow = true;
  g.add(handle);
  return g;
}
function createWarmDeskLamp(opts = {}) {
  const { lightIntensity = 3.2, beamOpacity = 0.11, shadeColor = 1777705 } = opts;
  const g = new THREE.Group();
  const brassMat = createPbrMaterial("brushed_metal", {
    color: 13935692,
    roughness: 0.24,
    metalness: 0.92,
    normalScale: 0.16,
    envMapIntensity: 1.4
  });
  const shadeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(shadeColor),
    roughness: 0.34,
    metalness: 0.65,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
    envMapIntensity: 1.1
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.022, 24), brassMat);
  base.position.y = 0.011;
  base.castShadow = true;
  g.add(base);
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(-0.04, 0.24, -0.02),
    new THREE.Vector3(0.02, 0.44, 0.04),
    new THREE.Vector3(0.11, 0.47, 0.06)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 20, 8e-3, 10, false), brassMat);
  arm.castShadow = true;
  g.add(arm);
  const head = new THREE.Group();
  head.position.set(0.12, 0.45, 0.06);
  head.rotation.z = -0.28;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.13, 24, 1, true), shadeMat);
  shade.position.y = -0.03;
  shade.castShadow = true;
  head.add(shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 16774084,
      emissive: 16762980,
      emissiveIntensity: 3.4,
      roughness: 0.15
    })
  );
  bulb.position.y = -0.055;
  head.add(bulb);
  if (lightIntensity > 0) {
    const pt = new THREE.PointLight(16763770, lightIntensity, 4.8, 1.7);
    pt.position.set(0, -0.11, 0);
    head.add(pt);
  }
  if (beamOpacity > 0) {
    const beam = createVolumetricBeam({
      color: 16765058,
      topRadius: 0.09,
      bottomRadius: 0.42,
      length: 0.72,
      opacity: beamOpacity,
      softness: 1.9,
      noiseStrength: 0.18
    });
    beam.mesh.position.set(0, -0.08, 0);
    head.add(beam.mesh);
  }
  g.add(head);
  return g;
}
function createExecutiveChair(leatherTint = 2108221) {
  const g = new THREE.Group();
  const leatherMat = createPbrMaterial("dark_leather", {
    repeat: [2, 2],
    color: leatherTint,
    roughness: 0.74,
    normalScale: 0.6,
    sheen: 0.25,
    sheenColor: 6583435,
    envMapIntensity: 0.85
  });
  const chromeMat = createPbrMaterial("brushed_metal", {
    color: 10134706,
    roughness: 0.24,
    metalness: 0.9,
    envMapIntensity: 1.3
  });
  const seat = new THREE.Mesh(createBeveledBox(0.68, 0.1, 0.62, 0.028, 3), leatherMat);
  seat.position.y = 0.46;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(createBeveledBox(0.64, 0.88, 0.11, 0.032, 3), leatherMat);
  back.position.set(0, 0.94, -0.28);
  back.rotation.x = -0.08;
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);
  const headrest = new THREE.Mesh(createBeveledBox(0.36, 0.2, 0.09, 0.028, 3), leatherMat);
  headrest.position.set(0, 1.48, -0.31);
  headrest.castShadow = true;
  g.add(headrest);
  for (const s of [-1, 1]) {
    const armSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.22, 12), chromeMat);
    armSupport.position.set(s * 0.34, 0.58, -0.04);
    const armPad = new THREE.Mesh(createBeveledBox(0.07, 0.035, 0.36, 0.01, 2), leatherMat);
    armPad.position.set(s * 0.34, 0.69, -0.02);
    g.add(armSupport, armPad);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.4, 16), chromeMat);
  stem.position.y = 0.24;
  g.add(stem);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.32), chromeMat);
    spoke.position.set(Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
    spoke.rotation.y = a;
    g.add(spoke);
  }
  return g;
}
function createRealisticPlant(scale = 1) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const potMat = createPbrMaterial("plaster_wall", {
    color: 15130837,
    roughness: 0.78,
    normalScale: 0.4
  });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.088, 0.2, 24), potMat);
  pot.position.y = 0.1;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.106, 18),
    new THREE.MeshStandardMaterial({ color: 2497042, roughness: 0.96 })
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.194;
  g.add(soil);
  const leafShades = [2510134, 3236420, 1982252, 3895630];
  for (let i = 0; i < 9; i++) {
    const ang = i / 9 * Math.PI * 2 + i % 2 * 0.22;
    const h = 0.26 + i % 3 * 0.07;
    const reach = 0.11 + i % 3 * 0.045;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.18, 0),
      new THREE.Vector3(Math.cos(ang) * reach * 0.45, 0.18 + h * 0.65, Math.sin(ang) * reach * 0.45),
      new THREE.Vector3(Math.cos(ang) * reach, 0.18 + h, Math.sin(ang) * reach)
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 8, 5e-3, 6, false),
      new THREE.MeshStandardMaterial({ color: 2377264, roughness: 0.72 })
    );
    g.add(stem);
    const lShape = new THREE.Shape();
    lShape.moveTo(0, 0);
    lShape.quadraticCurveTo(0.055, 0.055, 0.04, 0.13);
    lShape.quadraticCurveTo(0.015, 0.175, 0, 0.195);
    lShape.quadraticCurveTo(-0.015, 0.175, -0.04, 0.13);
    lShape.quadraticCurveTo(-0.055, 0.055, 0, 0);
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: leafShades[i % leafShades.length],
      roughness: 0.42,
      clearcoat: 0.48,
      clearcoatRoughness: 0.35,
      side: THREE.DoubleSide,
      envMapIntensity: 0.9
    });
    const leaf = new THREE.Mesh(new THREE.ShapeGeometry(lShape, 6), leafMat);
    leaf.position.set(Math.cos(ang) * reach, 0.18 + h, Math.sin(ang) * reach);
    leaf.rotation.set(0.55 + i % 3 * 0.18, -ang + Math.PI * 0.5, 0.15);
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}
function createFramedGlassArt(opts = {}) {
  const { width = 0.96, height = 1.24, isDark = false, seed = 1 } = opts;
  const g = new THREE.Group();
  const frameMat = createPbrMaterial("walnut_wood", {
    color: isDark ? 3877920 : 2435894,
    roughness: 0.48,
    clearcoat: 0.25
  });
  const t = 0.038;
  const d = 0.048;
  const topB = new THREE.Mesh(createBeveledBox(width + t * 2, t, d, 5e-3, 2), frameMat);
  topB.position.set(0, height * 0.5 + t * 0.5, 0);
  const botB = topB.clone();
  botB.position.y = -height * 0.5 - t * 0.5;
  const leftB = new THREE.Mesh(createBeveledBox(t, height, d, 5e-3, 2), frameMat);
  leftB.position.set(-width * 0.5 - t * 0.5, 0, 0);
  const rightB = leftB.clone();
  rightB.position.x = width * 0.5 + t * 0.5;
  [topB, botB, leftB, rightB].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
  });
  g.add(topB, botB, leftB, rightB);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = isDark ? "#1a2333" : "#f3efe6";
  ctx.fillRect(0, 0, 512, 640);
  ctx.fillStyle = isDark ? "#111824" : "#e6dfd3";
  ctx.fillRect(46, 54, 420, 532);
  const gr = ctx.createLinearGradient(46, 54, 466, 586);
  gr.addColorStop(0, isDark ? "#233554" : "#d2dce8");
  gr.addColorStop(1, isDark ? "#131d2e" : "#ede7dc");
  ctx.fillStyle = gr;
  ctx.fillRect(58, 66, 396, 508);
  ctx.fillStyle = seed % 2 === 0 ? "#b86c36" : "#255399";
  ctx.beginPath();
  ctx.arc(240, 290, 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isDark ? "#d99b52" : "#1f2937";
  ctx.fillRect(256, 260, 118, 220);
  const artTex = new THREE.CanvasTexture(canvas);
  artTex.colorSpace = THREE.SRGBColorSpace;
  artTex.anisotropy = 4;
  const backing = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.88 })
  );
  backing.position.z = -8e-3;
  g.add(backing);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshPhysicalMaterial({
      color: 16777215,
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.14,
      envMapIntensity: 1.6
    })
  );
  glass.position.z = 0.014;
  g.add(glass);
  return g;
}
function createBookRow(opts = {}) {
  const {
    count = 10,
    widthSpan = 0.72,
    seed = 7,
    palette = [2045268, 6040361, 2968126, 13221800, 2831168, 8015405, 3877949]
  } = opts;
  let s = seed >>> 0;
  const rand = () => {
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const g = new THREE.Group();
  let cursorX = -widthSpan * 0.5;
  for (let i = 0; i < count; i++) {
    const bw = 0.034 + rand() * 0.028;
    const bh = 0.22 + rand() * 0.085;
    const bd = 0.16 + rand() * 0.04;
    if (cursorX + bw > widthSpan * 0.5) break;
    const col = palette[Math.floor(rand() * palette.length)];
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.62 + rand() * 0.25,
      metalness: 0.04,
      envMapIntensity: 0.75
    });
    const book = new THREE.Mesh(createBeveledBox(bw, bh, bd, 4e-3, 1), mat);
    book.position.set(cursorX + bw * 0.5, bh * 0.5, (rand() - 0.5) * 0.022);
    book.castShadow = true;
    book.receiveShadow = true;
    g.add(book);
    if (i % 3 === 0) {
      const foil = new THREE.Mesh(
        new THREE.BoxGeometry(bw * 0.72, 8e-3, 4e-3),
        new THREE.MeshStandardMaterial({ color: 14266719, roughness: 0.25, metalness: 0.9 })
      );
      foil.position.set(cursorX + bw * 0.5, bh * 0.76, bd * 0.5 + 1e-3);
      g.add(foil);
    }
    cursorX += bw + 4e-3;
  }
  return g;
}
function createArchitecturalWindow(opts = {}) {
  const {
    width = 2.1,
    height = 2.35,
    skyTop = "#9ec5fe",
    skyBot = "#ffe8c2",
    lightColor = 16772050,
    lightIntensity = 5,
    beamColor = 16769712,
    beamOpacity = 0.15,
    hasBlinds = true,
    frameColor = 1975344
  } = opts;
  const g = new THREE.Group();
  const frameMat = createPbrMaterial("brushed_metal", {
    color: frameColor,
    roughness: 0.45,
    metalness: 0.65
  });
  const t = 0.09;
  const d = 0.16;
  const topBar = new THREE.Mesh(createBeveledBox(width + t * 2, t, d, 8e-3, 2), frameMat);
  topBar.position.set(0, height * 0.5 + t * 0.5, 0);
  const botSill = new THREE.Mesh(createBeveledBox(width + t * 2.6, t * 1.1, d * 1.35, 0.01, 2), frameMat);
  botSill.position.set(0, -height * 0.5 - t * 0.5, 0.03);
  const leftBar = new THREE.Mesh(createBeveledBox(t, height, d, 8e-3, 2), frameMat);
  leftBar.position.set(-width * 0.5 - t * 0.5, 0, 0);
  const rightBar = leftBar.clone();
  rightBar.position.x = width * 0.5 + t * 0.5;
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.05, height, 0.08), frameMat);
  const midH = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.08), frameMat);
  midH.position.y = height * 0.12;
  g.add(topBar, botSill, leftBar, rightBar, midV, midH);
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const gr = ctx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, skyTop);
  gr.addColorStop(1, skyBot);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 256, 256);
  const skyTex = new THREE.CanvasTexture(c);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: skyTex,
      emissiveMap: skyTex,
      emissive: new THREE.Color(16777215),
      emissiveIntensity: 1.55,
      roughness: 0.12
    })
  );
  glassPane.position.z = -0.02;
  g.add(glassPane);
  if (hasBlinds) {
    const slatMat = new THREE.MeshStandardMaterial({
      color: 2501686,
      roughness: 0.55,
      metalness: 0.3
    });
    const slatCount = 11;
    for (let i = 0; i < slatCount; i++) {
      const sy = height * 0.44 - i * (height * 0.072);
      const slat = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.038, 0.01), slatMat);
      slat.position.set(0, sy, 0.055);
      slat.rotation.x = 0.55;
      slat.castShadow = true;
      g.add(slat);
    }
  }
  if (lightIntensity > 0) {
    const area = new THREE.RectAreaLight(lightColor, lightIntensity, width * 0.9, height * 0.85);
    area.position.set(0, 0, 0.14);
    area.lookAt(0, -0.5, 4);
    g.add(area);
  }
  if (beamOpacity > 0) {
    const beam = createVolumetricBeam({
      color: beamColor,
      shape: "shaft",
      width: width * 0.85,
      depth: height * 0.65,
      length: 5.2,
      opacity: beamOpacity,
      softness: 2.3,
      noiseStrength: 0.34
    });
    beam.mesh.position.set(0, 0.18, 0.18);
    beam.mesh.rotation.set(Math.PI * 0.38, 0, 0);
    g.add(beam.mesh);
  }
  return g;
}
export {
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
};
