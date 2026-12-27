#!/usr/bin/env node
// scripts/from-spec.mjs — GünCut proje.json veya Ajan JSON Spec dosyasını doğrudan render edilebilir projeye çevirir.
import {validateRealisticProject} from '../../../../engine/realisticStory.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) args[k] = true;
      else {
        args[k] = next;
        i++;
      }
    }
  }
  return args;
}

function slugify(name) {
  const tr = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' };
  return (
    String(name || 'spec-video')
      .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => tr[c] || c)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'spec-video'
  );
}

const args = parseArgs(process.argv);
if (!args.spec) {
  console.error('Kullanim: node from-spec.mjs --spec <proje.json> [--slug <proje-adi>] [--quality ultra|balanced|fast]');
  process.exit(1);
}

const specPath = path.resolve(args.spec);
if (!fs.existsSync(specPath)) {
  console.error(`Spec dosyasi bulunamadi: ${specPath}`);
  process.exit(1);
}

const project = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const report=validateRealisticProject(project);
for(const message of [...report.errors,...report.warnings]) console.warn('WARN',message);
const slug = slugify(args.slug || project.name || path.basename(specPath, '.json'));
const style = project.style || 'cinema';
const quality = args.quality || 'ultra';
const totalDuration = Number(
  (project.scenes || []).reduce((sum, s) => sum + Math.max(0.2, Number(s.duration || 4)), 0).toFixed(2)
) || 10;

// 1. new-short.mjs ile proje altyapısını kur
const newShort = path.join(__dirname, 'new-short.mjs');
const initRes = spawnSync(process.execPath, [newShort, slug, String(totalDuration), '--style', style], {
  stdio: 'inherit',
  cwd: repoRoot,
});
if (initRes.status !== 0) process.exit(initRes.status || 1);

const projectDir = path.join(repoRoot, 'projects', slug);
const customModelsDir = path.join(projectDir, 'assets', 'models', 'custom');
fs.mkdirSync(customModelsDir, { recursive: true });

// 2. Proje içindeki gömülü customGlbBase64 dosyalarını statik .glb dosyalarına çıkar
let customIdx = 0;
for (const sc of project.scenes || []) {
  for (const obj of [...(sc.objects||[]),...(sc.stage?.props||[]),...(sc.objects||[]).flatMap(o=>Object.values(o.params?.attachProps??o.attachProps??{}))]) {
    if (!obj) continue;
    if (obj.customGlbBase64) {
      customIdx++;
      const fname = `${slugify(obj.name || obj.id || `custom_${customIdx}`)}.glb`;
      const outGlb = path.join(customModelsDir, fname);
      fs.writeFileSync(outGlb, Buffer.from(obj.customGlbBase64, 'base64'));
      obj.customGlbUrl = `models/custom/${fname}`;
      delete obj.customGlbBase64;
    } else if (typeof obj.customGlbUrl === 'string' && obj.customGlbUrl.startsWith('blob:')) {
      delete obj.customGlbUrl;
    }
  }
}

// 3. spec.json yaz
fs.writeFileSync(path.join(projectDir, 'spec.json'), JSON.stringify(project, null, 2), 'utf8');

// 4. captions.js güncelle
const mappedCaptions = (project.captions || []).map((c) => ({
  start: Number(c.startTime ?? c.start ?? 0),
  end: Number(c.endTime ?? c.end ?? 0),
  text: String(c.text || ''),
  highlight: Boolean(c.highlight), words:c.words,
}));
fs.writeFileSync(
  path.join(projectDir, 'captions.js'),
  `export const VOICE_DURATION = ${totalDuration};\nexport const CAPTIONS = ${JSON.stringify(mappedCaptions, null, 2)};\n`,
  'utf8'
);

// 5. index.html süresini eşitle
const indexPath = path.join(projectDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace(/data-duration="[^"]*"/, `data-duration="${totalDuration}"`);
html = html.replace(/_d:\s*[\d.]+,/, `_d: ${totalDuration},`);
fs.writeFileSync(indexPath, html, 'utf8');

// 6. StudioProjectPlayer kullanan scene.js yaz
fs.writeFileSync(
  path.join(projectDir, 'scene.js'),
  `// scene.js — Otomatik üretilen GünCut Spec / proje.json Sinema Oynatıcısı
import { runStudioProject } from './lib/engine/cinema/StudioProjectPlayer.js';
import { CAPTIONS } from './captions.js';

const res = await fetch('./spec.json');
const project = await res.json();

await runStudioProject(project, {
  root: document.getElementById('root'),
  captions: CAPTIONS,
  assetBaseUrl: './assets',
  qualityTier: '${quality}',
  compositionId: 'main',
});
`,
  'utf8'
);

console.log(
  JSON.stringify(
    {
      ok: true,
      slug,
      projectDir: path.relative(repoRoot, projectDir),
      scenes: (project.scenes || []).length,
      duration: totalDuration,
      extractedCustomGlbs: customIdx,
    },
    null,
    2
  )
);
