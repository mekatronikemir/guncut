#!/usr/bin/env node
// scripts/optimize-models.mjs — GünCut 3B Model Optimizasyon Hattı
// Çok dosyalı .gltf/.bin/doku veya ham .glb modellerini tek dosyalı, WebP dokulu,
// üçgen bütçeli (Meshopt Simplifier), nicemlenmiş (KHR_mesh_quantization) ve
// EXT_meshopt_compression sıkıştırmalı yüksek performanslı .glb'ye dönüştürür.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  dedup,
  flatten,
  join,
  meshopt,
  prune,
  quantize,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const quietLogger = new Logger(Logger.Verbosity.ERROR);

let _ioPromise = null;

async function getIO() {
  if (!_ioPromise) {
    _ioPromise = (async () => {
      await Promise.all([
        MeshoptDecoder.ready,
        MeshoptEncoder.ready,
        MeshoptSimplifier.ready,
      ]);
      return new NodeIO()
        .setLogger(quietLogger)
        .registerExtensions(ALL_EXTENSIONS)
        .registerDependencies({
          'meshopt.decoder': MeshoptDecoder,
          'meshopt.encoder': MeshoptEncoder,
        });
    })();
  }
  return _ioPromise;
}

export function measureDocumentStats(document) {
  let triangles = 0;
  let primitives = 0;
  let meshes = 0;
  let vertices = 0;
  const root = document.getRoot();
  for (const mesh of root.listMeshes()) {
    meshes++;
    for (const prim of mesh.listPrimitives()) {
      primitives++;
      const pos = prim.getAttribute('POSITION');
      if (pos) vertices += pos.getCount();
      const idx = prim.getIndices();
      if (idx) {
        triangles += Math.floor(idx.getCount() / 3);
      } else if (pos) {
        triangles += Math.floor(pos.getCount() / 3);
      }
    }
  }
  const textures = root.listTextures().length;
  const materials = root.listMaterials().length;
  return { meshes, primitives, vertices, triangles, materials, textures };
}

function measureInputTreeBytes(inputPath) {
  if (!fs.existsSync(inputPath)) return 0;
  const ext = path.extname(inputPath).toLowerCase();
  if (ext === '.glb') {
    return fs.statSync(inputPath).size;
  }
  // .gltf: sum the .gltf + its sibling .bin and textures directory
  const dir = path.dirname(inputPath);
  let total = 0;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) total += fs.statSync(p).size;
    }
  };
  walk(dir);
  return total;
}

/**
 * Bir .gltf veya .glb modelini tek dosyalı optimize .glb'ye çevirir.
 *
 * @param {string} inputPath - Kaynak .gltf veya .glb yolu
 * @param {string} outputPath - Hedef .glb yolu
 * @param {object} [opts]
 * @param {number} [opts.maxTriangles=8000] - Hedef azami üçgen bütçesi (0 = sadeleştirme kapalı)
 * @param {number} [opts.maxTextureSize=512] - Doku azami kenar çözünürlüğü (px)
 * @param {number} [opts.textureQuality=80] - WebP kalite (1..100)
 * @param {boolean} [opts.preserveNodeNames=false] - İskeletli modeller için düğüm adlarını koru (flatten/join kapatır)
 * @param {number} [opts.simplifyError=0.004] - Meshopt sadeleştirme geometrik hata eşiği
 * @param {'medium'|'high'} [opts.meshoptLevel='medium'] - Meshopt sıkıştırma düzeyi
 */
export async function optimizeGlbFile(inputPath, outputPath, opts = {}) {
  const {
    maxTriangles = 8000,
    maxTextureSize = 512,
    textureQuality = 80,
    preserveNodeNames = false,
    simplifyError = 0.004,
    meshoptLevel = 'medium',
  } = opts;

  const io = await getIO();
  const beforeBytes = measureInputTreeBytes(inputPath);
  const document = await io.read(inputPath);
  document.setLogger(quietLogger);
  const before = measureDocumentStats(document);

  const transforms = [
    dedup(),
    weld({ tolerance: 0.0001 }),
  ];

  if (!preserveNodeNames) {
    transforms.push(flatten(), join({ keepNamed: false }));
  }

  if (document.getRoot().listTextures().length > 0) {
    transforms.push(
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        resize: [maxTextureSize, maxTextureSize],
        quality: textureQuality,
      })
    );
  }

  await document.transform(...transforms);

  // Kademeli uyarlanabilir üçgen bütçesi (yüksek poligonlu fotogrametri taramalarının videoyu kasmasını önler)
  if (maxTriangles > 0) {
    let curStats = measureDocumentStats(document);
    if (curStats.triangles > maxTriangles) {
      const ratio1 = Math.max(0.05, Math.min(1, maxTriangles / curStats.triangles));
      await document.transform(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio: ratio1,
          error: simplifyError,
          lockBorder: false,
        })
      );
      curStats = measureDocumentStats(document);
      if (curStats.triangles > maxTriangles * 1.45) {
        const ratio2 = Math.max(0.08, Math.min(1, (maxTriangles * 1.1) / curStats.triangles));
        await document.transform(
          simplify({
            simplifier: MeshoptSimplifier,
            ratio: ratio2,
            error: Math.max(simplifyError * 6, 0.03),
            lockBorder: false,
          })
        );
      }
    }
  }

  await document.transform(
    quantize({
      quantizePosition: 14,
      quantizeNormal: 10,
      quantizeTexcoord: 12,
    }),
    meshopt({
      encoder: MeshoptEncoder,
      level: meshoptLevel,
    }),
    prune()
  );

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  // Write atomically via temp file in case inputPath === outputPath
  const tmpOut = `${outputPath}.tmp.glb`;
  await io.write(tmpOut, document);
  fs.renameSync(tmpOut, outputPath);

  const afterBytes = fs.statSync(outputPath).size;
  const after = measureDocumentStats(document);
  const savedPct = beforeBytes > 0 ? Number((((beforeBytes - afterBytes) / beforeBytes) * 100).toFixed(1)) : 0;

  return {
    input: path.relative(repoRoot, inputPath),
    output: path.relative(repoRoot, outputPath),
    beforeKb: Number((beforeBytes / 1024).toFixed(1)),
    afterKb: Number((afterBytes / 1024).toFixed(1)),
    savedPct,
    before,
    after,
  };
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        args[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const k = a.slice(2);
        const next = argv[i + 1];
        if (!next || next.startsWith('--')) args[k] = true;
        else {
          args[k] = next;
          i++;
        }
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

async function optimizePolyhavenLibrary(opts) {
  const phDir = path.join(repoRoot, 'engine', 'assets', 'models', 'polyhaven');
  const manifestPath = path.join(phDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return [];
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const results = [];

  for (const item of manifest) {
    const currentAbs = path.join(repoRoot, 'engine', 'assets', item.assetUrl);
    if (!fs.existsSync(currentAbs)) continue;
    const targetDir = path.join(phDir, item.id);
    const outGlb = path.join(targetDir, `${item.id}.glb`);

    const report = await optimizeGlbFile(currentAbs, outGlb, opts);

    // Eski çok-dosyalı .gltf, .bin ve textures/ klasörünü temizle (yalnızca optimize .glb kalsın)
    for (const entry of fs.readdirSync(targetDir, { withFileTypes: true })) {
      if (entry.name === `${item.id}.glb`) continue;
      fs.rmSync(path.join(targetDir, entry.name), { recursive: true, force: true });
    }

    item.assetUrl = `models/polyhaven/${item.id}/${item.id}.glb`;
    item.optimized = {
      format: 'glb+meshopt+webp',
      sizeKb: report.afterKb,
      triangles: report.after.triangles,
      drawCalls: report.after.primitives,
      maxTextureSize: opts.maxTextureSize,
      optimizedAt: new Date().toISOString(),
    };
    results.push({ id: item.id, ...report });
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  syncOpenModelsCatalog(manifest);
  return results;
}

export function syncOpenModelsCatalog(manifestInput = null) {
  const manifestPath = path.join(repoRoot, 'engine', 'assets', 'models', 'polyhaven', 'manifest.json');
  const manifest =
    manifestInput ||
    (fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : []);
  const entries = manifest.map((m) => ({
    id: m.id,
    catalogId: m.catalogId || `polyhaven_${m.id}`,
    name: m.trName || m.name || m.id,
    originalName: m.name || m.id,
    categories: m.categories || [],
    tags: (m.tags || []).slice(0, 12),
    assetUrl: m.assetUrl,
    license: m.license || 'CC0',
    sourceUrl: m.sourceUrl || `https://polyhaven.com/a/${m.id}`,
    optimized: m.optimized || null,
  }));
  const outPath = path.join(repoRoot, 'engine', 'openModelsCatalog.js');
  const code = `// engine/openModelsCatalog.js — Otomatik üretilen Açık Kaynaklı CC0 3B Model Kataloğu (Poly Haven CC0 + Meshopt/WebP optimize)
// Güncellemek için: npm run optimize-models
export const OPEN_MODELS_CATALOG = ${JSON.stringify(entries, null, 2)};
`;
  fs.writeFileSync(outPath, code, 'utf8');
  return entries.length;
}

async function optimizeScultaLibrary(opts) {
  const scultaDir = path.join(repoRoot, 'engine', 'assets', 'models', 'sculta');
  if (!fs.existsSync(scultaDir)) return [];
  const results = [];
  for (const file of fs.readdirSync(scultaDir).sort()) {
    if (!file.endsWith('.glb')) continue;
    const abs = path.join(scultaDir, file);
    const report = await optimizeGlbFile(abs, abs, {
      ...opts,
      maxTriangles: opts.maxTriangles || 6000,
      preserveNodeNames: true,
    });
    results.push({ id: file.replace(/\.glb$/, ''), ...report });
  }
  return results;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = parseArgs(process.argv);
  const maxTriangles = Number(args['max-tris'] ?? 8000);
  const maxTextureSize = Number(args['max-tex'] ?? 512);
  const textureQuality = Number(args['tex-quality'] ?? 80);
  const preserveNodeNames = Boolean(args['preserve-nodes']);

  if (args.input) {
    const inputPath = path.resolve(repoRoot, String(args.input));
    const outputPath = args.output
      ? path.resolve(repoRoot, String(args.output))
      : inputPath.replace(/\.(gltf|glb)$/i, '.glb');
    const report = await optimizeGlbFile(inputPath, outputPath, {
      maxTriangles,
      maxTextureSize,
      textureQuality,
      preserveNodeNames,
    });
    console.log(JSON.stringify({ ok: true, ...report }, null, 2));
  } else {
    const scope = String(args.scope || 'all');
    const summary = { ok: true, polyhaven: [], sculta: [] };
    if (scope === 'all' || scope === 'polyhaven') {
      summary.polyhaven = await optimizePolyhavenLibrary({
        maxTriangles,
        maxTextureSize,
        textureQuality,
      });
    }
    if (scope === 'all' || scope === 'sculta') {
      summary.sculta = await optimizeScultaLibrary({
        maxTriangles,
        maxTextureSize,
        textureQuality,
      });
    }
    const all = [...summary.polyhaven, ...summary.sculta];
    const totalBeforeKb = all.reduce((s, r) => s + r.beforeKb, 0);
    const totalAfterKb = all.reduce((s, r) => s + r.afterKb, 0);
    const totalBeforeTris = all.reduce((s, r) => s + r.before.triangles, 0);
    const totalAfterTris = all.reduce((s, r) => s + r.after.triangles, 0);
    console.log(
      JSON.stringify(
        {
          ok: true,
          modelsProcessed: all.length,
          totalBeforeKb: Number(totalBeforeKb.toFixed(1)),
          totalAfterKb: Number(totalAfterKb.toFixed(1)),
          totalSavedPct:
            totalBeforeKb > 0
              ? Number((((totalBeforeKb - totalAfterKb) / totalBeforeKb) * 100).toFixed(1))
              : 0,
          totalBeforeTriangles: totalBeforeTris,
          totalAfterTriangles: totalAfterTris,
          polyhavenCount: summary.polyhaven.length,
          scultaCount: summary.sculta.length,
        },
        null,
        2
      )
    );
  }
}
