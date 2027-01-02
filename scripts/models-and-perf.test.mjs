// node --test scripts/models-and-perf.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MODEL_CATALOG, findCatalogItem } from '../engine/modelCatalog.js';
import { OPEN_MODELS_CATALOG } from '../engine/openModelsCatalog.js';
import { QUALITY_TIER_PROFILES } from '../engine/cinema/cinemaPresets.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const assetsRoot = path.join(root, 'engine', 'assets');
const phDir = path.join(assetsRoot, 'models', 'polyhaven');

function runScript(relScript, ...args) {
  return execFileSync(process.execPath, [path.join(root, relScript), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

test('repo includes 50+ optimized CC0 open-source GLB models with valid headers and clean directories', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(phDir, 'manifest.json'), 'utf8'));
  assert.ok(manifest.length >= 50, `Expected >= 50 open models, got ${manifest.length}`);
  assert.equal(OPEN_MODELS_CATALOG.length, manifest.length);

  let totalBytes = 0;
  for (const m of manifest) {
    assert.equal(m.license, 'CC0', `${m.id} must be CC0`);
    assert.match(m.assetUrl, /\.glb$/, `${m.id} should be packed as single-file .glb`);
    const abs = path.join(assetsRoot, m.assetUrl);
    assert.ok(fs.existsSync(abs), `Missing GLB file: ${abs}`);
    const buf = fs.readFileSync(abs);
    assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${m.id} invalid GLB magic header`);
    totalBytes += buf.length;

    // Ensure no leftover unpacked .gltf/.bin/.raw files remain in model folder
    const dirEntries = fs.readdirSync(path.dirname(abs));
    assert.deepEqual(dirEntries, [`${m.id}.glb`], `${m.id} directory should contain only ${m.id}.glb`);

    // Ensure registered in MODEL_CATALOG
    const catItem = findCatalogItem(`polyhaven_${m.id}`);
    assert.ok(catItem, `polyhaven_${m.id} missing from MODEL_CATALOG`);
    assert.equal(catItem.glbUrl, m.assetUrl);
  }

  // Entire 50-model open-source library stays lightweight (< 15 MB)
  assert.ok(totalBytes < 15 * 1024 * 1024, `Total open-model size too large: ${(totalBytes / 1048576).toFixed(2)} MB`);
});

test('catalog CLI reports all Sculta and Poly Haven open-source models', () => {
  const catalog = JSON.parse(runScript('.agents/skills/guncut-video-motoru/scripts/catalog.mjs'));
  assert.ok(catalog.polyhavenModels.length >= 50);
  assert.ok(catalog.scultaModels.length >= 14);
  assert.equal(catalog.summary.polyhavenCount, catalog.polyhavenModels.length);
  assert.equal(catalog.summary.totalCatalogModels, MODEL_CATALOG.length);
});

test('resolve-asset matches Turkish and English queries locally in Tier 1 without network', () => {
  const queries = [
    ['retro fotograf makinesi', 'Camera_01'],
    ['satranc', 'chess_set'],
    ['antika pusula', 'seadogs_compass'],
    ['akulu matkap', 'Drill_01'],
    ['kanepe', 'sofa_02'],
    ['yangin muslugu', 'fire_hydrant'],
    ['vintage fener', 'Lantern_01'],
  ];
  for (const [q, expectedId] of queries) {
    const out = JSON.parse(
      runScript('.agents/skills/guncut-video-motoru/scripts/polyhaven.mjs', 'resolve', q)
    );
    assert.equal(out.status, 'FOUND_LOCAL', `Query "${q}" should resolve locally`);
    assert.equal(out.tier, 1);
    assert.equal(out.id, expectedId, `Query "${q}" expected ${expectedId}, got ${out.id}`);
  }
});

test('anti-lag rendering profiles and MeshoptDecoder bundle are configured', () => {
  const addonsSrc = fs.readFileSync(path.join(root, 'engine', 'vendor', 'three-addons.js'), 'utf8');
  assert.match(addonsSrc, /MeshoptDecoder/, 'three-addons.js must export MeshoptDecoder');

  for (const tier of ['fast', 'balanced', 'ultra']) {
    const p = QUALITY_TIER_PROFILES[tier];
    assert.ok(p, `Missing profile ${tier}`);
    assert.ok(p.gtaoScale <= 0.65, `${tier} gtaoScale should be <= 0.65 to prevent lag`);
    assert.ok(p.pdSamples > 0 && p.pdSamples <= 8, `${tier} pdSamples should be bounded`);
    assert.ok(p.bloomScale > 0 && p.bloomScale <= 0.5, `${tier} bloomScale should be <= 0.5`);
  }
});
