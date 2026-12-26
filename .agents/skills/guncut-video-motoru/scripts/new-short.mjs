#!/usr/bin/env node
// scripts/new-short.mjs — Yeni, tam bağımsız bir GünCut Otonom 3B Sinema Video projesi iskeleti oluşturur veya motorunu günceller.
// Desteklenen tarzlar: --style cinema (varsayılan) | realistic_3d | cop-adam | roblox | minecraft | tarih

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

const rawArgs = process.argv.slice(2);
const positional = [];
let style = 'cinema';

for (let i = 0; i < rawArgs.length; i++) {
  const a = rawArgs[i];
  if (a === '--style' && rawArgs[i + 1]) {
    style = rawArgs[i + 1].toLowerCase().trim();
    i++;
  } else if (a.startsWith('--style=')) {
    style = a.slice('--style='.length).toLowerCase().trim();
  } else if (!a.startsWith('--')) {
    positional.push(a);
  }
}

const VALID_STYLES = new Set(['cinema', 'realistic_3d', 'cop-adam', 'roblox', 'minecraft', 'tarih']);
if (!VALID_STYLES.has(style)) {
  console.error(`Gecersiz tarz: "${style}". Desteklenen tarzlar: cinema, realistic_3d, cop-adam, roblox, minecraft, tarih`);
  process.exit(1);
}

const slug = positional[0];
const duration = Number(positional[1]) || 60;

if (!slug) {
  console.error('Kullanim: node new-short.mjs <proje-adi> [sure-saniye] [--style cinema|realistic_3d|cop-adam|roblox|minecraft|tarih]');
  process.exit(1);
}

function copyDirRecursive(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

const projectDir = path.join(repoRoot, 'projects', slug);
const libDir = path.join(projectDir, 'lib');
const engineTarget = path.join(libDir, 'engine');
const assetsDir = path.join(projectDir, 'assets');

fs.mkdirSync(engineTarget, { recursive: true });
fs.mkdirSync(assetsDir, { recursive: true });

// 1. Three.js 0.187.0 ESM paketini kopyala
const threeBuild = path.join(repoRoot, 'node_modules', 'three', 'build');
for (const file of ['three.module.js', 'three.core.js']) {
  const src = path.join(threeBuild, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Three.js bulunamadi (${src}). Once proje kokunde 'npm install' calistirin.`);
  }
  fs.copyFileSync(src, path.join(libDir, file));
}

// 2. Tum motor JS/MJS dosyalarini kopyala (klasik + cinema + vendor/three-addons.js; assets haric)
const engineSrc = path.join(repoRoot, 'engine');
for (const entry of fs.readdirSync(engineSrc, { withFileTypes: true })) {
  if (entry.name === 'assets') continue;
  const srcPath = path.join(engineSrc, entry.name);
  const dstPath = path.join(engineTarget, entry.name);
  if (entry.isDirectory()) {
    copyDirRecursive(srcPath, dstPath);
  } else if (entry.isFile() && /\.(js|mjs)$/i.test(entry.name)) {
    fs.copyFileSync(srcPath, dstPath);
  }
}

// 3. Tum varliklari (font, Gunduz PNG + gunduz_3d.glb, 14 Sculta .glb, 4 HDRI, 10 PBR doku seti) kopyala
const assetsSrc = path.join(engineSrc, 'assets');
for (const sub of ['fonts', 'gunduz', 'models', 'textures']) {
  copyDirRecursive(path.join(assetsSrc, sub), path.join(assetsDir, sub));
}

// 4. Proje tarz bilgisini kaydet
const styleMetaPath = path.join(projectDir, 'style.json');
const styleExplicit = rawArgs.some((a) => a === '--style' || a.startsWith('--style='));
if (!fs.existsSync(styleMetaPath) || styleExplicit) {
  fs.writeFileSync(styleMetaPath, JSON.stringify({ style }, null, 2) + '\n', 'utf8');
} else {
  try {
    const saved = JSON.parse(fs.readFileSync(styleMetaPath, 'utf8'));
    if (saved?.style && VALID_STYLES.has(saved.style)) style = saved.style;
  } catch {}
}

// 5. Baslangic index.html, captions.js ve scene.js (mevcutsa uzerine yazmaz!)
const bgHex =
  style === 'roblox'
    ? '#2a8fff'
    : style === 'minecraft'
      ? '#76b5ff'
      : style === 'tarih'
        ? '#1b1411'
        : '#0d1119';

const labelMap = {
  cinema: 'GünCut Sinema 3B',
  'cop-adam': 'Çöp Adam Short',
  roblox: 'Roblox Short',
  minecraft: 'Minecraft Short',
  tarih: 'Tarihi Hikâye Short',
};
const label = labelMap[style] || 'GünCut Sinema 3B';

const indexPath = path.join(projectDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  fs.writeFileSync(
    indexPath,
    `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${slug} — ${label}</title>
  <style>
    @font-face {
      font-family: 'RCBlack';
      src: url('./assets/fonts/NotoSans-Black.ttf') format('truetype');
      font-weight: 900;
      font-style: normal;
      font-display: block;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: ${bgHex}; }
    #root { position: relative; width: 100%; height: 100%; overflow: hidden; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="${duration}" data-width="1080" data-height="1920">
    <!-- Seslendirme, BGM ve SFX <audio> etiketleri buraya eklenir -->
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = {
      _t: 0,
      _d: ${duration},
      duration() { return this._d; },
      time(t) { if (t === undefined) return this._t; this._t = t; if (window.__rcDirector) window.__rcDirector.renderAt(t); return this; },
      seek(t) { return this.time(t); },
      pause() { return this; },
      progress(p) { return p === undefined ? this._t / this._d : this.time(p * this._d); }
    };
  </script>
  <script type="module" src="./scene.js"></script>
</body>
</html>
`,
    'utf8'
  );
}

const captionsJs = path.join(projectDir, 'captions.js');
if (!fs.existsSync(captionsJs)) {
  fs.writeFileSync(captionsJs, `export const VOICE_DURATION = ${duration};\nexport const CAPTIONS = [];\n`, 'utf8');
}

const realistic = style === 'realistic_3d';
const sceneJs = path.join(projectDir, 'scene.js');
if (!fs.existsSync(sceneJs)) {
  fs.writeFileSync(
    sceneJs,
    realistic ? `// Gündüz ofiste anlatır. Hikâye planları ayrı kamera ve oyuncularla kurulur.
import { runStudioProject } from './lib/engine/cinema/StudioProjectPlayer.js';
import { realisticStory } from './lib/engine/realisticStory.js';
import { CAPTIONS } from './captions.js';

const project = realisticStory(${duration});
await runStudioProject(project, { captions: CAPTIONS });
` : `// scene.js — GünCut Otonom Sinema Video Motoru başlangıç sahnesi
import * as THREE from './lib/three.module.js';
import {
  CinemaDirector,
  createCinemaEnvironment,
  createCatalogObject,
  preloadGunduzTextures,
  setAssetBaseUrl,
  updateManagedObjectAnimation,
} from './lib/engine/cinema/index.js';
import { applyCameraTrack } from './lib/engine/camera.js';
import { CAPTIONS } from './captions.js';

setAssetBaseUrl('./assets');
await preloadGunduzTextures('./assets/gunduz');
await new Promise((r) => setTimeout(r, 40));

const director = new CinemaDirector({
  root: document.getElementById('root'),
  style: '${style}',
  width: 1080,
  height: 1920,
  captions: CAPTIONS,
  qualityTier: 'ultra',
});

const office = createCinemaEnvironment('gunduz_studio_clean', {
  style: '${style}',
  studioMonitor: { badge: 'GÜNDÜZ ●', title: '${slug.toUpperCase()}', subtitle: 'GÜNCUT MOTORU' },
  renderer: director.renderer,
});

const gunduz = createCatalogObject({
  id: 'gunduz_main',
  catalogId: 'char_gunduz',
  kind: 'character',
  position: [0, 0, -0.88],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  params: { expression: 'default', speaking: true, gesture: 'explain' },
});
office.scene.add(gunduz.root);

const cam = new THREE.PerspectiveCamera(44, 1080 / 1920, 0.08, 160);

director.addShot({
  id: 's01_intro',
  start: 0,
  end: ${duration},
  fadeIn: 0,
  fadeMode: 'cut',
  environment: 'gunduz_studio_clean',
  hdri: office.hdriId,
  scene: office.scene,
  camera: cam,
  update(t) {
    updateManagedObjectAnimation(gunduz, t, 'gunduz_studio_clean');
    applyCameraTrack(
      cam,
      [
        { t: 0, pos: [0.42, 1.56, 2.02], look: [0, 1.24, -0.78], fov: 44 },
        { t: ${duration}, pos: [-0.36, 1.52, 1.88], look: [0, 1.24, -0.78], fov: 42, ease: 'inOutCubic' },
      ],
      t,
      { drift: 0.022, seed: 1 }
    );
  },
});

await director.prepare();
director.mount('main');
`,
    'utf8'
  );
}

console.log(`Proje hazir / motor guncellendi (${style}): ${path.relative(repoRoot, projectDir)}`);
console.log(`Motor + Sinema + Three.js -> ${path.relative(repoRoot, libDir)}`);
console.log(`Varliklar (HDRI + PBR + Sculta + Gunduz 3B + Font) -> ${path.relative(repoRoot, assetsDir)}`);
