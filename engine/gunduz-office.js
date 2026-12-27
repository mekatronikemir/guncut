// engine/gunduz-office.js — Sade, Modern ve Profesyonel 3B Gündüz Yönetici / Podcast Ofisi (v2)
// Karmaşadan arındırılmış mimari tasarım: sıcak doğal meşe/ceviz, mat mimari duvarlar,
// zarif stüdyo aydınlatması, minimal çalışma masası, şık laptop ve sade masa mikrofonu.
// 3 tema: 'studio_clean' (varsayılan, alias: 'studio_warm') | 'night_exec' (alias: 'night_study') | 'daylight_creator'

import * as THREE from '../three.module.js';
import { applyCameraTrack } from './camera.js';
import { GunduzRig } from './gunduz.js';

function createCanvasTexture(width, height, drawFn, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function cleanMesh(geometry, color, opts = {}) {
  const {
    map = null,
    roughness = 0.68,
    metalness = 0.05,
    emissive = 0x000000,
    emissiveIntensity = 0,
    castShadow = true,
    receiveShadow = true,
    side = THREE.FrontSide,
    transparent = false,
    opacity = 1,
  } = opts;

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    map,
    roughness,
    metalness,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    side,
    transparent,
    opacity,
  });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

const OFFICE_THEMES = {
  studio_clean: {
    bg: 0xe6e2da,
    fog: [0xe6e2da, 0.012],
    wallMain: '#ece8e0',
    wallLower: '#dfd9ce',
    trimColor: '#c8bfb0',
    slatWood: 0xb98d62,
    deskWood: 0xc2986c,
    deskPad: 0x262e3d,
    floorWood: '#9a7856',
    ceiling: '#f4f1eb',
    chairCol: 0x24344d,
    wallAccentText: 'rgba(30, 52, 86, 0.14)',
    ambient: [0xfaf6ef, 0.85],
    hemi: [0xffffff, 0x9e8c78, 0.58],
    key: [0xfff8ec, 1.38, [3.8, 6.2, 5.2]],
    rim: [0xdbeafe, 0.52, [-4.2, 3.6, -2.6]],
    wallWash: 0xffe8c2,
    wallWashInt: 0.7,
    winSkyTop: '#bfdbfe',
    winSkyBot: '#fff7ed',
    isNight: false,
  },
  night_exec: {
    bg: 0x182334,
    fog: [0x182334, 0.016],
    wallMain: '#1f2d42',
    wallLower: '#172233',
    trimColor: '#2d3f59',
    slatWood: 0x5c3e28,
    deskWood: 0x573b27,
    deskPad: 0x161d29,
    floorWood: '#3a291c',
    ceiling: '#192436',
    chairCol: 0x162238,
    wallAccentText: 'rgba(148, 197, 255, 0.14)',
    ambient: [0xaec4e6, 0.72],
    hemi: [0xdbeafe, 0x2c221b, 0.48],
    key: [0xffe7c2, 1.48, [3.2, 5.8, 5.0]],
    rim: [0x60a5fa, 0.72, [-4.0, 3.6, -2.5]],
    wallWash: 0xffd28a,
    wallWashInt: 1.35,
    winSkyTop: '#0f172a',
    winSkyBot: '#1e3a5f',
    isNight: true,
  },
  daylight_creator: {
    bg: 0xeef2f7,
    fog: [0xeef2f7, 0.01],
    wallMain: '#f4f6f9',
    wallLower: '#e5eaf1',
    trimColor: '#cfd7e3',
    slatWood: 0xc9a47c,
    deskWood: 0xd4b28c,
    deskPad: 0x2c3648,
    floorWood: '#b39270',
    ceiling: '#ffffff',
    chairCol: 0x2a4063,
    wallAccentText: 'rgba(37, 99, 235, 0.12)',
    ambient: [0xffffff, 0.92],
    hemi: [0xffffff, 0xa8b8ce, 0.62],
    key: [0xfffcf5, 1.42, [4.2, 6.8, 5.6]],
    rim: [0xbae6fd, 0.5, [-4.5, 3.8, -2.8]],
    wallWash: 0xfff3db,
    wallWashInt: 0.45,
    winSkyTop: '#93c5fd',
    winSkyBot: '#f8fafc',
    isNight: false,
  },
};

function resolveTheme(name) {
  if (name === 'studio_warm') return OFFICE_THEMES.studio_clean;
  if (name === 'night_study') return OFFICE_THEMES.night_exec;
  return OFFICE_THEMES[name] || OFFICE_THEMES.studio_clean;
}

/**
 * Minimalist Alüminyum Stüdyo Dizüstü Bilgisayarı (sade, temiz kurumsal önizleme ekranı).
 */
function createMinimalLaptop() {
  const g = new THREE.Group();
  const aluCol = 0xcbd5e1;

  // İnce alüminyum taban
  const base = cleanMesh(new THREE.BoxGeometry(0.58, 0.018, 0.39), aluCol, {
    roughness: 0.3,
    metalness: 0.65,
  });
  base.position.y = 0.009;
  g.add(base);

  // Mat koyu klavye yuvası
  const kb = cleanMesh(new THREE.BoxGeometry(0.5, 0.004, 0.2), 0x1e2530, {
    roughness: 0.65,
    metalness: 0.1,
    castShadow: false,
  });
  kb.position.set(0, 0.019, -0.04);
  g.add(kb);

  // Ekran kapağı (zarif açılı)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.018, -0.185);
  lidGroup.rotation.x = -0.24;

  const lidBack = cleanMesh(new THREE.BoxGeometry(0.58, 0.38, 0.014), aluCol, {
    roughness: 0.28,
    metalness: 0.68,
  });
  lidBack.position.y = 0.19;
  lidGroup.add(lidBack);

  const bezel = cleanMesh(new THREE.BoxGeometry(0.56, 0.365, 0.004), 0x0f172a, {
    roughness: 0.22,
    metalness: 0.15,
    castShadow: false,
  });
  bezel.position.set(0, 0.19, 0.008);
  lidGroup.add(bezel);

  // Sade yüksek çözünürlüklü ekran Canvas'ı
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.525, 0.33),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  screen.position.set(0, 0.192, 0.011);
  lidGroup.add(screen);
  g.add(lidGroup);

  let lastKey = '';
  const drawScreen = ({
    badge = 'GÜNDÜZ',
    title = 'YENİ HİKÂYE',
    subtitle = 'HAZIRLANIYOR',
    accent = '#3b82f6',
    progress = 0.35,
  } = {}) => {
    const pq = Math.round(progress * 30) / 30;
    const key = `${badge}|${title}|${subtitle}|${accent}|${pq}`;
    if (key === lastKey) return;
    lastKey = key;

    const w = canvas.width;
    const h = canvas.height;
    const gr = ctx.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#0f172a');
    gr.addColorStop(1, '#1e293b');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);

    // Üst ince rozet
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(38, 42, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 56, 43);

    // Temiz başlık
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 38px sans-serif';
    String(title)
      .split('\n')
      .slice(0, 2)
      .forEach((ln, idx) => ctx.fillText(ln, 34, 118 + idx * 46, w - 68));

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(subtitle, 34, 224, w - 68);

    // Minimal ilerleme çubuğu
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(34, 266, w - 68, 10);
    ctx.fillStyle = accent;
    ctx.fillRect(34, 266, (w - 68) * Math.max(0.05, Math.min(1, pq)), 10);

    tex.needsUpdate = true;
  };

  drawScreen();
  g.userData.setMonitor = drawScreen;
  return g;
}

/**
 * Sade, Mat Siyah Profesyonel Masaüstü Podcast Mikrofonu (yüzden tamamen uzak alt-sol yerleşim).
 */
function createCleanDeskMic() {
  const g = new THREE.Group();
  const matteBlack = 0x1e242e;
  const metalGray = 0x3b4454;

  // Ağır yuvarlak masa tabanı
  const base = cleanMesh(new THREE.CylinderGeometry(0.1, 0.11, 0.022, 24), matteBlack, {
    roughness: 0.45,
    metalness: 0.45,
  });
  base.position.y = 0.011;
  g.add(base);

  // Dikey şık stand
  const stand = cleanMesh(new THREE.CylinderGeometry(0.014, 0.016, 0.24, 14), metalGray, {
    roughness: 0.35,
    metalness: 0.6,
  });
  stand.position.y = 0.13;
  g.add(stand);

  // Mikrofon gövdesi (zarif açılı)
  const head = new THREE.Group();
  head.position.set(0.03, 0.27, -0.02);
  head.rotation.set(0.15, 0.35, -0.32);

  const body = cleanMesh(new THREE.CylinderGeometry(0.036, 0.034, 0.145, 20), matteBlack, {
    roughness: 0.42,
    metalness: 0.35,
  });
  const cap = cleanMesh(new THREE.SphereGeometry(0.036, 18, 12), 0x333c4a, {
    roughness: 0.55,
    metalness: 0.5,
  });
  cap.position.y = 0.072;
  cap.scale.set(1, 1.12, 1);

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.007, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  led.position.set(0, -0.02, 0.036);

  head.add(body, cap, led);
  g.add(head);

  g.userData.led = led;
  return g;
}

/**
 * Sade, Mat Seramik Kahve Kupası + Mantar Altlık (karikatür duman topları yok!).
 */
function createMinimalMug() {
  const g = new THREE.Group();

  const coaster = cleanMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.008, 22), 0xb88b5a, {
    roughness: 0.88,
    metalness: 0,
    castShadow: false,
  });
  coaster.position.y = 0.004;
  g.add(coaster);

  const cup = cleanMesh(new THREE.CylinderGeometry(0.068, 0.064, 0.145, 24), 0x1e3a5f, {
    roughness: 0.38,
    metalness: 0.05,
  });
  cup.position.y = 0.08;
  const rim = cleanMesh(new THREE.TorusGeometry(0.066, 0.006, 10, 24), 0xf1f5f9, {
    roughness: 0.3,
    castShadow: false,
  });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.15;
  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.062, 18),
    new THREE.MeshBasicMaterial({ color: 0x2e190d })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.142;

  const handle = cleanMesh(new THREE.TorusGeometry(0.04, 0.01, 10, 18, Math.PI), 0x1e3a5f, {
    roughness: 0.38,
  });
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.066, 0.08, 0);

  g.add(cup, rim, coffee, handle);
  return g;
}

/**
 * Sade Mimari Saksı Bitkisi (arka rafta sakin, doğal yeşil vurgu).
 */
function createMinimalPlant() {
  const g = new THREE.Group();
  const pot = cleanMesh(new THREE.CylinderGeometry(0.115, 0.092, 0.19, 20), 0xf4f1eb, {
    roughness: 0.72,
  });
  pot.position.y = 0.095;
  g.add(pot);

  const soil = cleanMesh(new THREE.CircleGeometry(0.105, 16), 0x3b2c20, {
    roughness: 0.95,
    castShadow: false,
  });
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.186;
  g.add(soil);

  // 5 zarif uzun yaprak (minimalist salon bitkisi)
  const leafCols = [0x3d6b4f, 0x4b7d5e, 0x2f5940];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const stem = cleanMesh(new THREE.CylinderGeometry(0.006, 0.008, 0.24, 6), 0x2f5940, {
      roughness: 0.7,
      castShadow: false,
    });
    stem.position.set(Math.cos(a) * 0.04, 0.26, Math.sin(a) * 0.04);
    stem.rotation.set(Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32);

    const leaf = cleanMesh(
      new THREE.SphereGeometry(0.072, 12, 10),
      leafCols[i % leafCols.length],
      { roughness: 0.58, castShadow: false }
    );
    leaf.scale.set(0.62, 1.45, 0.18);
    leaf.position.set(Math.cos(a) * 0.095, 0.36 + (i % 2) * 0.04, Math.sin(a) * 0.095);
    leaf.rotation.set(0.25, -a + Math.PI / 2, 0.35);
    g.add(stem, leaf);
  }
  return g;
}

/**
 * Sade, Modern Mimari Çerçeveli Duvar Tablosu (arka plana derinlik ve profesyonellik katar).
 */
function createMinimalArtFrame(isNight = false) {
  const g = new THREE.Group();
  const w = 0.96;
  const h = 1.24;

  const frame = cleanMesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.04), isNight ? 0x3b2c20 : 0x2c3442, {
    roughness: 0.52,
  });
  g.add(frame);

  const artTex = createCanvasTexture(384, 512, (ctx, cw, ch) => {
    ctx.fillStyle = isNight ? '#24344c' : '#f7f4ee';
    ctx.fillRect(0, 0, cw, ch);
    // Minimalist Bauhaus geometrik kompozisyon
    ctx.fillStyle = isNight ? '#334d73' : '#dbe4f0';
    ctx.beginPath();
    ctx.arc(cw * 0.52, ch * 0.42, 118, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2559a3';
    ctx.beginPath();
    ctx.arc(cw * 0.42, ch * 0.56, 78, 0, Math.PI, false);
    ctx.fill();

    ctx.fillStyle = isNight ? '#c28b52' : '#d4a36a';
    ctx.fillRect(cw * 0.56, ch * 0.48, 72, 120);
  });

  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.85 })
  );
  art.position.z = 0.023;
  g.add(art);
  return g;
}

/**
 * 3B Sade Profesyonel Gündüz Ofisi için sinematik kamera presetleri.
 * Temiz portre kompozisyonu: Gündüz merkezde net, masa & laptop/mikrofon dengeli alt üçlüde!
 */
export const GUNDUZ_CAMERAS = {
  push_in_hook: (dur = 3.6) => [
    { t: 0.0, pos: [-0.72, 1.66, 2.55], look: [0.0, 1.44, -1.05], fov: 44, dof: 0.22, focusY: 0.54 },
    { t: dur * 0.44, pos: [0.22, 1.56, 2.1], look: [0.02, 1.44, -1.05], fov: 41, dof: 0.28, focusY: 0.54, ease: 'whip' },
    { t: dur, pos: [0.68, 1.6, 2.38], look: [0.06, 1.42, -1.02], fov: 43, dof: 0.24, focusY: 0.54, ease: 'outCubic' },
  ],
  hero_talk: (dur = 3.2) => [
    { t: 0.0, pos: [0.74, 1.62, 2.45], look: [0.0, 1.44, -1.05], fov: 43, dof: 0.24, focusY: 0.54 },
    { t: dur * 0.5, pos: [-0.26, 1.56, 2.15], look: [0.0, 1.45, -1.05], fov: 41, dof: 0.28, focusY: 0.54, ease: 'whip' },
    { t: dur, pos: [-0.72, 1.62, 2.42], look: [0.02, 1.44, -1.05], fov: 43, dof: 0.24, focusY: 0.54, ease: 'outCubic' },
  ],
  monitor_dive: (dur = 2.6) => [
    { t: 0.0, pos: [-0.45, 1.6, 2.35], look: [0.04, 1.42, -1.0], fov: 43, dof: 0.24, focusY: 0.54 },
    { t: dur * 0.55, pos: [0.46, 1.48, 2.02], look: [0.34, 1.32, -0.78], fov: 40, dof: 0.26, focusY: 0.52, ease: 'whip' },
    { t: dur, pos: [0.85, 1.32, 1.55], look: [0.72, 1.1, -0.46], fov: 37, dof: 0.14, focusY: 0.5, ease: 'whip' },
  ],
  close_reaction: (dur = 3.4) => [
    { t: 0.0, pos: [-0.68, 1.6, 2.32], look: [0.0, 1.46, -1.05], fov: 42, dof: 0.26, focusY: 0.54 },
    { t: dur * 0.46, pos: [0.22, 1.54, 2.02], look: [0.0, 1.46, -1.05], fov: 40, dof: 0.32, focusY: 0.54, ease: 'whip' },
    { t: dur, pos: [0.74, 1.62, 2.4], look: [0.02, 1.46, -1.05], fov: 43, dof: 0.22, focusY: 0.54, ease: 'outCubic' },
  ],
  wide_studio: (dur = 3.5) => [
    { t: 0.0, pos: [-1.15, 1.82, 3.05], look: [0.0, 1.44, -1.1], fov: 46, dof: 0.14, focusY: 0.54 },
    { t: dur * 0.52, pos: [0.38, 1.72, 2.65], look: [0.0, 1.44, -1.08], fov: 44, dof: 0.18, focusY: 0.54, ease: 'whip' },
    { t: dur, pos: [1.05, 1.76, 2.9], look: [0.0, 1.44, -1.1], fov: 45, dof: 0.14, focusY: 0.54, ease: 'outCubic' },
  ],
  victory_outro: (dur = 2.4) => [
    { t: 0.0, pos: [0.58, 1.58, 2.35], look: [0.0, 1.46, -1.05], fov: 43, dof: 0.24, focusY: 0.54 },
    { t: dur * 0.45, pos: [-0.18, 1.54, 2.05], look: [0.0, 1.46, -1.05], fov: 41, dof: 0.3, focusY: 0.54, ease: 'whip' },
    { t: dur, pos: [-0.52, 1.58, 2.25], look: [0.0, 1.46, -1.05], fov: 42, dof: 0.26, focusY: 0.54, ease: 'outCubic' },
  ],
};

/**
 * Tek çağrıda sade, modern ve profesyonel 3B Gündüz Ofisi + Masada Oturan 3B Görsel-Kaplamalı Gündüz Seti üretir!
 */
export function createGunduzStudioSet(opts = {}) {
  const {
    theme = 'studio_clean', // 'studio_clean' (alias 'studio_warm') | 'night_exec' (alias 'night_study') | 'daylight_creator'
    assetsBaseUrl = './assets/gunduz',
    monitor = {
      badge: 'GÜNDÜZ',
      title: 'YENİ HİKÂYE',
      subtitle: 'CANLI ANİMASYON',
      progress: 0.25,
    },
  } = opts;

  const cfg = resolveTheme(theme);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(cfg.bg);
  scene.fog = new THREE.FogExp2(cfg.fog[0], cfg.fog[1]);

  // ===========================================================================
  // 1. PROFESYONEL 3-NOKTA MİMARİ STÜDYO AYDINLATMASI
  // ===========================================================================
  const amb = new THREE.AmbientLight(cfg.ambient[0], cfg.ambient[1]);
  const hemi = new THREE.HemisphereLight(cfg.hemi[0], cfg.hemi[1], cfg.hemi[2]);

  const key = new THREE.DirectionalLight(cfg.key[0], cfg.key[1]);
  key.position.set(...cfg.key[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -5.5;
  key.shadow.camera.right = 5.5;
  key.shadow.camera.top = 5.5;
  key.shadow.camera.bottom = -5.5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.018;

  const rim = new THREE.DirectionalLight(cfg.rim[0], cfg.rim[1]);
  rim.position.set(...cfg.rim[2]);

  // Arka duvarda yumuşak sıcak mimari ışık yıkaması (Gündüz'ün arkasında sakin derinlik halesi!)
  const wallWash = new THREE.PointLight(cfg.wallWash, cfg.wallWashInt, 7.5, 1.5);
  wallWash.position.set(0, 2.35, -2.6);

  scene.add(amb, hemi, key, rim, wallWash);

  // ===========================================================================
  // 2. SADE MİMARİ OFİS ODASI (Temiz hatlar, sakin yüzeyler, ferah derinlik!)
  // ===========================================================================
  const roomW = 8.4;
  const roomH = 4.2;
  const roomD = 7.4;
  const roomGroup = new THREE.Group();
  roomGroup.userData.rcRoomBounds = { halfW: roomW * 0.5, halfD: roomD * 0.5, height: roomH };

  // Pürüzsüz mat mimari sıva duvar (sadece alt kısımda çok ince yatay çıta + zarif filigran!)
  const backWallTex = createCanvasTexture(1024, 512, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, cfg.wallMain);
    gr.addColorStop(0.68, cfg.wallMain);
    gr.addColorStop(0.685, cfg.trimColor);
    gr.addColorStop(0.7, cfg.wallLower);
    gr.addColorStop(1, cfg.wallLower);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);

    // Arka duvarda çok zarif, göz yormayan kabartma tarzı GÜNDÜZ marka filigranı
    ctx.fillStyle = cfg.wallAccentText;
    ctx.font = '800 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '14px';
    ctx.fillText('GÜNDÜZ', w * 0.5, h * 0.24);
  });

  const sideWallTex = createCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = cfg.wallMain;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = cfg.trimColor;
    ctx.fillRect(0, h * 0.685, w, 6);
    ctx.fillStyle = cfg.wallLower;
    ctx.fillRect(0, h * 0.695, w, h * 0.305);
  });

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomH),
    new THREE.MeshStandardMaterial({ map: backWallTex, roughness: 0.9 })
  );
  backWall.position.set(0, roomH / 2, -roomD / 2);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const sideWallMat = new THREE.MeshStandardMaterial({ map: sideWallTex, roughness: 0.9 });
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), sideWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), sideWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), sideWallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0, roomH / 2, roomD / 2);

  // Sıcak doğal ahşap zemin
  const floorTex = createCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = cfg.floorWood;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = (y / 64) % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
        ctx.fillRect(0, y, w, 64);
        ctx.strokeStyle = 'rgba(25, 16, 10, 0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    { repeat: [3, 3] }
  );
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: cfg.ceiling, roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;

  roomGroup.add(leftWall, rightWall, frontWall, floor, ceiling);

  // Arka duvarın yalnızca uzak sol ve sağ kenarlarında zarif ahşap akustik çıta paneller
  // (Gündüz'ün arkasını tertemiz, sakin ve odaklanmış bırakır!)
  for (const s of [-1, 1]) {
    const backing = cleanMesh(
      new THREE.BoxGeometry(1.18, roomH, 0.03),
      cfg.isNight ? 0x111827 : 0x2a2d34,
      { roughness: 0.9, castShadow: false }
    );
    backing.position.set(s * 2.25, roomH / 2, -roomD / 2 + 0.02);
    roomGroup.add(backing);

    for (let i = 0; i < 8; i++) {
      const slat = cleanMesh(new THREE.BoxGeometry(0.065, roomH, 0.045), cfg.slatWood, {
        roughness: 0.65,
        castShadow: false,
      });
      slat.position.set(s * (1.72 + i * 0.145), roomH / 2, -roomD / 2 + 0.05);
      roomGroup.add(slat);
    }
  }

  scene.add(roomGroup);

  // ===========================================================================
  // 3. MİNİMALİST ARKA PLAN AKSESUARLARI (Sadece 2 dengeli mimari obje!)
  // ===========================================================================
  // Sol üstte tek sade yüzer ahşap raf + minimalist saksı bitkisi + 3 nötr ciltli kitap
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-1.02, 2.02, -roomD / 2 + 0.2);

  const shelfBoard = cleanMesh(new THREE.BoxGeometry(1.12, 0.045, 0.28), cfg.deskWood, {
    roughness: 0.58,
  });
  shelfGroup.add(shelfBoard);

  const plant = createMinimalPlant();
  plant.position.set(-0.28, 0.024, 0.0);
  shelfGroup.add(plant);

  // 3 uyumlu, nötr tonlu ciltli kitap (gökkuşağı karmaşası yok!)
  const bookPalette = [0x1e3a5f, 0xd6cfc2, 0x334155];
  bookPalette.forEach((col, i) => {
    const bk = cleanMesh(new THREE.BoxGeometry(0.058, 0.26 - i * 0.015, 0.19), col, {
      roughness: 0.72,
      castShadow: false,
    });
    bk.position.set(0.16 + i * 0.068, 0.024 + (0.26 - i * 0.015) / 2, -0.01);
    shelfGroup.add(bk);
  });
  scene.add(shelfGroup);

  // Sağ arka duvarda tek sade mimari çerçeveli tablo
  const artFrame = createMinimalArtFrame(cfg.isNight);
  artFrame.position.set(1.04, 2.28, -roomD / 2 + 0.05);
  scene.add(artFrame);

  // Sol yan duvarda büyük sade mimari pencere (yumuşak doğal gün/gece ışığı!)
  const winGroup = new THREE.Group();
  winGroup.position.set(-roomW / 2 + 0.05, 2.2, -1.2);
  winGroup.rotation.y = Math.PI / 2;

  const winFrame = cleanMesh(new THREE.BoxGeometry(2.2, 2.4, 0.08), cfg.isNight ? 0x1e293b : 0x334155, {
    roughness: 0.5,
  });
  const winTex = createCanvasTexture(256, 256, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, cfg.winSkyTop);
    gr.addColorStop(1, cfg.winSkyBot);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  });
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.04, 2.24),
    new THREE.MeshBasicMaterial({ map: winTex })
  );
  winGlass.position.z = 0.045;
  winGroup.add(winFrame, winGlass);
  scene.add(winGroup);

  // ===========================================================================
  // 4. SADE, MODERN YÖNETİCİ ÇALIŞMA MASASI (Yalnızca 3 Temiz Obje!)
  // ===========================================================================
  const deskZ = -0.5;
  const deskH = 0.8;
  const deskW = 2.9;
  const deskD = 1.02;

  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 0, deskZ);

  // İnce, modern ahşap masa tablası
  const deskTop = cleanMesh(new THREE.BoxGeometry(deskW, 0.065, deskD), cfg.deskWood, {
    roughness: 0.5,
    metalness: 0.04,
  });
  deskTop.position.y = deskH - 0.0325;
  deskGroup.add(deskTop);

  // Mat koyu deri sümen / masa pedi
  const deskPad = cleanMesh(new THREE.BoxGeometry(1.38, 0.008, 0.56), cfg.deskPad, {
    roughness: 0.82,
    castShadow: false,
  });
  deskPad.position.set(0, deskH + 0.004, 0.04);
  deskGroup.add(deskPad);

  // Minimalist mat siyah çelik masa ayakları
  for (const s of [-1, 1]) {
    const leg = cleanMesh(new THREE.BoxGeometry(0.065, deskH - 0.065, deskD - 0.16), 0x1e242e, {
      roughness: 0.45,
      metalness: 0.4,
    });
    leg.position.set(s * (deskW / 2 - 0.2), (deskH - 0.065) / 2, 0);
    deskGroup.add(leg);
  }

  // Arka temiz ön panel (modesty panel)
  const panel = cleanMesh(new THREE.BoxGeometry(deskW - 0.48, deskH - 0.24, 0.04), cfg.deskPad, {
    roughness: 0.78,
  });
  panel.position.set(0, (deskH - 0.12) / 2, deskD / 2 - 0.22);
  deskGroup.add(panel);
  scene.add(deskGroup);

  // MASA OBJESİ 1: Minimalist Mat Siyah Masa Mikrofonu (sol-ön)
  const micObj = createCleanDeskMic();
  micObj.position.set(-0.62, deskH, deskZ + 0.18);
  scene.add(micObj);

  // MASA OBJESİ 2: İnce Alüminyum Stüdyo Laptopu (sağ-ön, 9:16 kadrajda ekran net okunaklı)
  const laptopObj = createMinimalLaptop();
  laptopObj.position.set(0.62, deskH, deskZ + 0.04);
  laptopObj.rotation.y = -0.58;
  laptopObj.userData.setMonitor(monitor);
  scene.add(laptopObj);

  // MASA OBJESİ 3: Sade Mat Lacivert Seramik Kahve Kupası (sol-orta ön)
  const mugObj = createMinimalMug();
  mugObj.position.set(-0.32, deskH + 0.006, deskZ + 0.26);
  mugObj.rotation.y = 0.45;
  scene.add(mugObj);

  // Modern Ergonomik Yönetici Koltuğu (Gündüz'ün arkasında sade silüet)
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0, 0, deskZ - 0.72);
  const chSeat = cleanMesh(new THREE.BoxGeometry(0.76, 0.1, 0.68), cfg.chairCol, { roughness: 0.68 });
  chSeat.position.y = 0.46;
  const chBack = cleanMesh(new THREE.BoxGeometry(0.72, 0.92, 0.11), cfg.chairCol, { roughness: 0.68 });
  chBack.position.set(0, 0.98, -0.3);
  const chStem = cleanMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12), 0x1e242e, {
    roughness: 0.35,
    metalness: 0.55,
  });
  chStem.position.y = 0.22;
  chairGroup.add(chSeat, chBack, chStem);
  scene.add(chairGroup);

  // ===========================================================================
  // 5. MASADA OTURAN 3B GÖRSEL-KAPLAMALI GÜNDÜZ KARAKTERİ!
  // ===========================================================================
  const gunduz = new GunduzRig({
    expression: 'default',
    assetsBaseUrl,
    scale: 1.0,
  });
  // Masanın tam arkasında, +Z kameraya dönük; kol/el masa çakışma koruması aktif!
  const deskSurfaceY = deskH + 0.014;
  gunduz.root.position.set(0, 0.06, deskZ - 0.54);
  gunduz.root.rotation.y = 0;
  gunduz.setDeskClearance(deskSurfaceY);
  scene.add(gunduz.root);

  // ===========================================================================
  // 6. KONTROL & GÜNCELLEME API'Sİ (Mevcut tüm sahnelerle %100 uyumlu!)
  // ===========================================================================
  const setMonitor = (cfgM) => laptopObj.userData.setMonitor(cfgM);
  const setChalkboard = () => {}; // Geriye uyumlu no-op (sade ofiste karmaşık kara tahta kaldırıldı)

  function updateStudio(t, state = {}) {
    const {
      expression = 'default',
      speaking = true,
      gesture = 'explain',
      energy = 1.0,
      lookYaw = 0,
      lookPitch = 0,
      headphones,
      lightbulb,
      questionMark,
      handProp = 'none',
      handSide = 'right',
      mouthOpen = null,
      mouthWide = null,
      monitorState = null,
      seed = 1,
    } = state;

    // İfade seçimi (hem doğrudan expression hem aksesuar bayraklarıyla uyumlu!)
    let targetExpr = expression;
    if (lightbulb && targetExpr === 'default') targetExpr = 'idea';
    if (questionMark && targetExpr === 'default') targetExpr = 'thinking';
    if (headphones && targetExpr === 'default') targetExpr = 'focused';
    if (handProp === 'phone' && targetExpr === 'default') targetExpr = 'smug';

    gunduz.setExpression(targetExpr);
    gunduz.applySeatedNarrator(t, {
      speaking,
      gesture,
      energy,
      lookYaw,
      lookPitch,
      handProp,
      handSide,
      mouthOpen,
      mouthWide,
      deskTopY: deskSurfaceY,
      seed,
    });

    if (micObj.userData.led) {
      const pulse = speaking ? 0.72 + Math.sin(t * 8.5) * 0.28 : 0.4;
      micObj.userData.led.material.color.setRGB(0.2 * pulse, 0.78 * pulse, 1.0 * pulse);
    }
    if (monitorState) setMonitor(monitorState);
  }

  function applyCameraPreset(camera, presetName = 'hero_talk', localT = 0, camOpts = {}) {
    const dur = camOpts.duration || 3.2;
    const fn = GUNDUZ_CAMERAS[presetName] || GUNDUZ_CAMERAS.hero_talk;
    const keyframes = fn(dur);
    return applyCameraTrack(camera, keyframes, localT, {
      drift: 0.022,
      seed: camOpts.seed ?? 1,
      impulses: camOpts.impulses || null,
      ...camOpts,
    });
  }

  return {
    scene,
    gunduz,
    deskGroup,
    monitor: laptopObj,
    mic: micObj,
    mug: mugObj,
    lights: { amb, hemi, key, rim, wallWash },
    setMonitor,
    setChalkboard,
    updateStudio,
    applyCameraPreset,
  };
}
