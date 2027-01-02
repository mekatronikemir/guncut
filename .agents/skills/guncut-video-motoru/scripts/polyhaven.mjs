#!/usr/bin/env node
// scripts/polyhaven.mjs — Ücretsiz Poly Haven CC0 API İstemcisi ve 3 Kademeli 3B Varlık Çözümleyici
// Kademe 1: Yerel assets (Sculta katalogu + daha önce indirilmiş Poly Haven önbelleği + proje custom modelleri)
// Kademe 2: Poly Haven CC0 API (https://api.polyhaven.com — ücretsiz, API anahtarı gerektirmez)
// Kademe 3: Sculta WASM fallback (npm run sculta-build ile sıfırdan su geçirmez .glb üretimi)

import fs from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

const POLYHAVEN_API = 'https://api.polyhaven.com';
const USER_AGENT = 'GunCut-Video-Motoru/2.0 (https://github.com/mekatronikemir/guncut)';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const POLYHAVEN_DIR = path.join(repoRoot, 'engine', 'assets', 'models', 'polyhaven');
const POLYHAVEN_MANIFEST = path.join(POLYHAVEN_DIR, 'manifest.json');
const SCULTA_MANIFEST = path.join(repoRoot, 'engine', 'assets', 'models', 'sculta', 'manifest.json');

// Türkçe sık kullanılan 3B nesne terimleri -> İngilizce Poly Haven arama anahtarları
const TR_TO_EN = {
  sandalye: ['chair', 'stool', 'armchair'],
  koltuk: ['armchair', 'sofa', 'couch'],
  masa: ['table', 'desk'],
  lamba: ['lamp', 'lantern', 'chandelier', 'light'],
  fener: ['lantern', 'flashlight', 'lamp'],
  avize: ['chandelier', 'lamp'],
  kamera: ['camera'],
  saat: ['clock', 'watch'],
  kitap: ['book', 'books'],
  bitki: ['plant', 'potted', 'fern', 'monstera'],
  saksi: ['pot', 'plant', 'planter'],
  vazo: ['vase'],
  fici: ['barrel'],
  sandik: ['chest', 'crate', 'box'],
  kasa: ['cash', 'register', 'safe', 'crate'],
  kahve: ['coffee', 'espresso', 'mug', 'cup'],
  fincan: ['cup', 'mug'],
  kupa: ['mug', 'cup', 'trophy'],
  sise: ['bottle', 'wine'],
  tabak: ['plate', 'bowl'],
  bicak: ['knife'],
  tencere: ['pot', 'pan'],
  dolap: ['cabinet', 'shelf', 'cupboard', 'wardrobe'],
  raf: ['shelf', 'bookcase'],
  telefon: ['phone', 'telephone'],
  bilgisayar: ['computer', 'laptop', 'monitor'],
  televizyon: ['television', 'tv'],
  radyo: ['radio'],
  mikrofon: ['microphone'],
  gitar: ['guitar'],
  keman: ['violin'],
  kask: ['helmet'],
  araba: ['car', 'vehicle'],
  bisiklet: ['bicycle', 'bike'],
  agac: ['tree'],
  kaya: ['rock', 'stone', 'boulder'],
  tas: ['stone', 'rock'],
  kapi: ['door'],
  pencere: ['window'],
  ayna: ['mirror'],
  cerceve: ['frame', 'picture'],
  hali: ['rug', 'carpet'],
  yastik: ['pillow', 'cushion'],
  yatak: ['bed'],
  kutu: ['box', 'crate'],
  alet: ['tool', 'wrench', 'hammer', 'pliers'],
  cekic: ['hammer'],
  anahtar: ['wrench', 'key'],
  heykel: ['statue', 'bust', 'sculpture'],
  bust: ['bust', 'statue'],
  mum: ['candle', 'candlestick'],
  kup: ['jug', 'pitcher', 'jar'],
  kavanoz: ['jar'],
  sepet: ['basket'],
  kova: ['bucket'],
  merdiven: ['ladder', 'stairs'],
  bank: ['bench'],
  direk: ['pole', 'post', 'lamp'],
  cop: ['trash', 'bin', 'dumpster'],
  tabela: ['sign', 'board'],
  matkap: ['drill'],
  kaset: ['cassette', 'player'],
  pusula: ['compass'],
  satranc: ['chess'],
  bavul: ['suitcase', 'luggage'],
  canta: ['chest', 'suitcase', 'bag'],
  cay: ['tea', 'teapot', 'cup'],
  yangin: ['fire', 'hydrant', 'alarm'],
  musluk: ['hydrant', 'faucet'],
  kanepe: ['sofa', 'couch'],
  sehpa: ['table', 'coffee'],
  hazine: ['treasure', 'chest'],
  tokmak: ['hammer', 'mallet'],
  boru: ['pipe', 'wrench'],
  devre: ['circuit', 'board'],
  kart: ['circuit', 'board'],
  egrelti: ['fern', 'plant'],
  samdan: ['candle', 'candleholders', 'candlestick'],
  telsiz: ['radio', 'transceiver'],
  ankesorlu: ['payphone', 'phone'],
  koli: ['cardboard', 'box'],
  varil: ['barrel', 'drum'],
  ansiklopedi: ['encyclopedia', 'book'],
  yazarkasa: ['cash', 'register'],
  at: ['horse', 'statue'],
  mermer: ['marble', 'bust'],
};

function normalizeText(str) {
  return String(str || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenizeQuery(query) {
  const rawTokens = normalizeText(query).split(/\s+/).filter((t) => t.length >= 2);
  const expanded = new Set(rawTokens);
  for (const tok of rawTokens) {
    if (TR_TO_EN[tok]) {
      for (const en of TR_TO_EN[tok]) expanded.add(en);
    }
  }
  return { rawTokens, expanded: Array.from(expanded) };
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

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Poly Haven API hatası (${res.status}): ${url}`);
  }
  return res.json();
}

async function downloadFile(url, destPath) {
  await mkdir(path.dirname(destPath), { recursive: true });
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) {
    throw new Error(`İndirme hatası (${res.status}): ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(destPath, buf);
  return buf.length;
}

async function getPolyhavenIndex(type = 'models') {
  const cacheFile = path.join(POLYHAVEN_DIR, `.index-${type}.json`);
  try {
    if (fs.existsSync(cacheFile)) {
      const stat = fs.statSync(cacheFile);
      if (Date.now() - stat.mtimeMs < CACHE_TTL_MS) {
        return JSON.parse(await readFile(cacheFile, 'utf8'));
      }
    }
  } catch {
    // ignore stale cache
  }
  const data = await fetchJson(`${POLYHAVEN_API}/assets?t=${encodeURIComponent(type)}`);
  await mkdir(POLYHAVEN_DIR, { recursive: true });
  await writeFile(cacheFile, JSON.stringify(data), 'utf8');
  return data;
}

function readJsonSafe(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch {
    // ignore
  }
  return fallback;
}

function scoreEntry(tokens, haystackFields) {
  const { rawTokens, expanded } = tokens;
  if (expanded.length === 0) return 0;

  let score = 0;
  let matchedRaw = 0;

  const idNorm = normalizeText(haystackFields.id);
  const nameNorm = normalizeText(haystackFields.name);
  const tagNorms = (haystackFields.tags || []).map(normalizeText);
  const catNorms = (haystackFields.categories || []).map(normalizeText);
  const descNorm = normalizeText(haystackFields.description || '');
  const idWords = new Set(idNorm.split(' ').filter(Boolean));
  const nameWords = new Set(nameNorm.split(' ').filter(Boolean));
  const tagWords = new Set(tagNorms.flatMap((t) => t.split(' ')).filter(Boolean));
  const catWords = new Set(catNorms.flatMap((c) => c.split(' ')).filter(Boolean));

  const fullQuery = rawTokens.join(' ');
  if (fullQuery && (idNorm === fullQuery || nameNorm === fullQuery)) {
    score += 12;
  }

  for (const tok of expanded) {
    let hit = false;
    if (idWords.has(tok) || nameWords.has(tok)) {
      score += 5;
      hit = true;
    } else if (tagWords.has(tok)) {
      score += 3;
      hit = true;
    } else if (catWords.has(tok)) {
      score += 1.5;
      hit = true;
    } else if (nameNorm.includes(tok) || idNorm.includes(tok)) {
      score += 2.5;
      hit = true;
    } else if (descNorm && descNorm.includes(tok)) {
      score += 1.5;
      hit = true;
    }
    if (hit && rawTokens.includes(tok)) matchedRaw++;
  }

  // Çok kelimeli sorgularda kapsama oranını hesaba kat (örn. "kuantum zaman makinesi" -> "espresso makinesi" yanlış eşleşmesin)
  if (rawTokens.length > 1) {
    let matchedConcepts = 0;
    for (const raw of rawTokens) {
      const variants = [raw, ...(TR_TO_EN[raw] || [])];
      const conceptHit = variants.some(
        (v) =>
          idWords.has(v) ||
          nameWords.has(v) ||
          tagWords.has(v) ||
          catWords.has(v) ||
          nameNorm.includes(v) ||
          idNorm.includes(v)
      );
      if (conceptHit) matchedConcepts++;
    }
    const coverage = matchedConcepts / rawTokens.length;
    if (coverage < 0.5) return 0;
    score *= coverage;
    if (matchedConcepts === rawTokens.length) {
      score += 4;
    }
  }

  return Number(score.toFixed(2));
}

function searchLocalModels(query, projectDir = null) {
  const tokens = tokenizeQuery(query);
  const candidates = [];

  // 1a. Hazır Sculta 3B modelleri
  const scultaList = readJsonSafe(SCULTA_MANIFEST, []);
  for (const m of scultaList) {
    const sc = scoreEntry(tokens, {
      id: m.id,
      name: m.name,
      categories: [m.category || ''],
      tags: [m.id, m.category || ''],
      description: m.description || '',
    });
    if (sc > 0) {
      candidates.push({
        score: sc,
        source: 'local_sculta',
        id: m.id,
        catalogId: `sculta_${m.id}`,
        name: m.name,
        assetUrl: `models/sculta/${m.id}.glb`,
        diskPath: path.join(repoRoot, 'engine', 'assets', 'models', 'sculta', `${m.id}.glb`),
      });
    }
  }

  // 1b. Daha önce indirilmiş Poly Haven modelleri
  const phList = readJsonSafe(POLYHAVEN_MANIFEST, []);
  for (const m of phList) {
    const diskPath = path.join(repoRoot, 'engine', 'assets', m.assetUrl);
    if (!fs.existsSync(diskPath)) continue;
    const sc = scoreEntry(tokens, {
      id: m.id,
      name: `${m.trName || ''} ${m.name || ''}`.trim(),
      categories: m.categories || [],
      tags: m.tags || [],
    });
    if (sc > 0) {
      candidates.push({
        score: sc,
        source: 'local_polyhaven',
        id: m.id,
        catalogId: `polyhaven_${m.id}`,
        name: m.trName || m.name,
        assetUrl: m.assetUrl,
        diskPath,
        license: 'CC0',
      });
    }
  }

  // 1c. Proje içi özel modeller (projects/<slug>/assets/models/custom/*.glb)
  if (projectDir) {
    const customDir = path.join(projectDir, 'assets', 'models', 'custom');
    if (fs.existsSync(customDir)) {
      for (const file of fs.readdirSync(customDir)) {
        if (!/\.(glb|gltf)$/i.test(file)) continue;
        const base = file.replace(/\.(glb|gltf)$/i, '');
        const sc = scoreEntry(tokens, { id: base, name: base, tags: [base] });
        if (sc > 0) {
          candidates.push({
            score: sc,
            source: 'local_custom',
            id: base,
            catalogId: 'glb_custom',
            name: base,
            assetUrl: `models/custom/${file}`,
            diskPath: path.join(customDir, file),
          });
        }
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

async function searchPolyhaven(query, { type = 'models', limit = 10 } = {}) {
  const index = await getPolyhavenIndex(type);
  const tokens = tokenizeQuery(query);
  const results = [];

  for (const [id, meta] of Object.entries(index)) {
    const sc = scoreEntry(tokens, {
      id,
      name: meta.name || id,
      categories: meta.categories || [],
      tags: meta.tags || [],
    });
    if (sc > 0) {
      results.push({
        id,
        name: meta.name || id,
        score: sc,
        categories: meta.categories || [],
        tags: (meta.tags || []).slice(0, 12),
        downloadCount: meta.download_count || 0,
      });
    }
  }

  results.sort((a, b) => b.score - a.score || b.downloadCount - a.downloadCount);
  return results.slice(0, limit);
}

function copyDirRecursive(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirRecursive(s, d);
    else if (entry.isFile()) fs.copyFileSync(s, d);
  }
}

async function fetchPolyhavenModel(assetId, { res = '1k', projectDir = null, optimize = true, trName = null, maxTriangles = 8000, maxTextureSize = 512 } = {}) {
  const [info, files] = await Promise.all([
    fetchJson(`${POLYHAVEN_API}/info/${encodeURIComponent(assetId)}`),
    fetchJson(`${POLYHAVEN_API}/files/${encodeURIComponent(assetId)}`),
  ]);

  const gltfResMap = files?.gltf;
  if (!gltfResMap) {
    throw new Error(`Poly Haven modelinde glTF formatı bulunamadı: ${assetId}`);
  }
  const chosenRes = gltfResMap[res] ? res : Object.keys(gltfResMap)[0];
  const gltfEntry = gltfResMap[chosenRes]?.gltf;
  if (!gltfEntry?.url) {
    throw new Error(`Poly Haven glTF URL bulunamadı: ${assetId} (${chosenRes})`);
  }

  const targetDir = path.join(POLYHAVEN_DIR, assetId);
  await mkdir(targetDir, { recursive: true });

  const mainFileName = path.basename(new URL(gltfEntry.url).pathname);
  const mainDest = path.join(targetDir, mainFileName);
  let totalBytes = 0;

  totalBytes += await downloadFile(gltfEntry.url, mainDest);

  const includes = gltfEntry.include || {};
  for (const [relPath, fileObj] of Object.entries(includes)) {
    if (!fileObj?.url) continue;
    const dest = path.join(targetDir, relPath);
    totalBytes += await downloadFile(fileObj.url, dest);
  }

  let finalAssetUrl = `models/polyhaven/${assetId}/${mainFileName}`;
  let finalDiskPath = mainDest;
  let finalKb = +(totalBytes / 1024).toFixed(1);
  let filesCount = 1 + Object.keys(includes).length;
  let optimizedMeta = null;

  if (optimize) {
    try {
      const { optimizeGlbFile, syncOpenModelsCatalog } = await import(
        path.join(repoRoot, 'scripts', 'optimize-models.mjs')
      );
      const outGlb = path.join(targetDir, `${assetId}.glb`);
      const report = await optimizeGlbFile(mainDest, outGlb, {
        maxTriangles,
        maxTextureSize,
        textureQuality: 80,
      });
      // Ham çok-dosyalı .gltf/.bin/textures dosyalarını temizle
      for (const entry of fs.readdirSync(targetDir, { withFileTypes: true })) {
        if (entry.name === `${assetId}.glb`) continue;
        fs.rmSync(path.join(targetDir, entry.name), { recursive: true, force: true });
      }
      finalAssetUrl = `models/polyhaven/${assetId}/${assetId}.glb`;
      finalDiskPath = outGlb;
      finalKb = report.afterKb;
      filesCount = 1;
      optimizedMeta = {
        format: 'glb+meshopt+webp',
        sizeKb: report.afterKb,
        beforeKb: report.beforeKb,
        savedPct: report.savedPct,
        triangles: report.after.triangles,
        drawCalls: report.after.primitives,
        maxTextureSize,
        optimizedAt: new Date().toISOString(),
      };
      // Sync catalog after manifest write below
      fetchPolyhavenModel._syncCatalog = syncOpenModelsCatalog;
    } catch (optErr) {
      // Optimizasyon kütüphaneleri yüklü değilse ham glTF ile devam et
      console.error(`Uyarı: model optimizasyonu atlandı (${assetId}):`, optErr.message);
    }
  }

  // Manifesti güncelle
  const manifest = readJsonSafe(POLYHAVEN_MANIFEST, []);
  const existing = manifest.find((m) => m.id === assetId);
  const record = {
    id: assetId,
    catalogId: `polyhaven_${assetId}`,
    name: info?.name || assetId,
    ...(trName || existing?.trName ? { trName: trName || existing.trName } : {}),
    categories: info?.categories || [],
    tags: info?.tags || [],
    resolution: chosenRes,
    assetUrl: finalAssetUrl,
    license: 'CC0',
    sourceUrl: `https://polyhaven.com/a/${assetId}`,
    ...(optimizedMeta ? { optimized: optimizedMeta } : {}),
    downloadedAt: new Date().toISOString(),
  };
  const idx = manifest.findIndex((m) => m.id === assetId);
  if (idx >= 0) manifest[idx] = record;
  else manifest.push(record);
  await writeFile(POLYHAVEN_MANIFEST, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  if (typeof fetchPolyhavenModel._syncCatalog === 'function') {
    fetchPolyhavenModel._syncCatalog(manifest);
  }

  // Proje belirtildiyse projenin assets klasörüne de kopyala
  if (projectDir) {
    copyDirRecursive(targetDir, path.join(projectDir, 'assets', 'models', 'polyhaven', assetId));
  }

  return {
    ...record,
    diskPath: finalDiskPath,
    totalKb: finalKb,
    filesCount,
  };
}

async function fetchPolyhavenHdri(assetId, { res = '1k', projectDir = null } = {}) {
  const files = await fetchJson(`${POLYHAVEN_API}/files/${encodeURIComponent(assetId)}`);
  const hdriResMap = files?.hdri;
  if (!hdriResMap) throw new Error(`HDRI bulunamadı: ${assetId}`);
  const chosenRes = hdriResMap[res] ? res : Object.keys(hdriResMap)[0];
  const hdrUrl = hdriResMap[chosenRes]?.hdr?.url;
  if (!hdrUrl) throw new Error(`.hdr URL bulunamadı: ${assetId} (${chosenRes})`);

  const dest = path.join(repoRoot, 'engine', 'assets', 'textures', 'hdri', `${assetId}.hdr`);
  const bytes = await downloadFile(hdrUrl, dest);
  if (projectDir) {
    const projDest = path.join(projectDir, 'assets', 'textures', 'hdri', `${assetId}.hdr`);
    await mkdir(path.dirname(projDest), { recursive: true });
    fs.copyFileSync(dest, projDest);
  }
  return {
    id: assetId,
    type: 'hdri',
    resolution: chosenRes,
    assetUrl: `textures/hdri/${assetId}.hdr`,
    diskPath: dest,
    sizeKb: +(bytes / 1024).toFixed(1),
    license: 'CC0',
  };
}

async function fetchPolyhavenTexture(assetId, { res = '1k', projectDir = null } = {}) {
  const files = await fetchJson(`${POLYHAVEN_API}/files/${encodeURIComponent(assetId)}`);
  const targetDir = path.join(repoRoot, 'engine', 'assets', 'textures', 'pbr', assetId);
  await mkdir(targetDir, { recursive: true });

  const pickMap = (key) => {
    const m = files?.[key];
    if (!m) return null;
    const chosen = m[res] ? res : Object.keys(m)[0];
    return m[chosen]?.jpg?.url || m[chosen]?.png?.url || null;
  };

  const maps = {
    albedo: pickMap('Diffuse'),
    normal: pickMap('nor_gl') || pickMap('nor_dx'),
    roughness: pickMap('Rough') || pickMap('arm'),
  };

  let totalBytes = 0;
  const saved = {};
  for (const [slot, url] of Object.entries(maps)) {
    if (!url) continue;
    const ext = path.extname(new URL(url).pathname) || '.jpg';
    const dest = path.join(targetDir, `${slot}${ext}`);
    totalBytes += await downloadFile(url, dest);
    saved[slot] = path.relative(repoRoot, dest);
  }

  if (projectDir) {
    copyDirRecursive(targetDir, path.join(projectDir, 'assets', 'textures', 'pbr', assetId));
  }

  return {
    id: assetId,
    type: 'texture',
    resolution: res,
    saved,
    totalKb: +(totalBytes / 1024).toFixed(1),
    license: 'CC0',
  };
}

function slugify(str) {
  return normalizeText(str).replace(/\s+/g, '_').slice(0, 40) || 'custom_model';
}

async function resolveAsset(query, { projectDir = null, res = '1k', minScore = 4 } = {}) {
  // KADEME 1: Yerel assets (Sculta + indirilmiş Poly Haven önbelleği + proje custom)
  const localMatches = searchLocalModels(query, projectDir);
  if (localMatches.length > 0 && localMatches[0].score >= minScore) {
    const best = localMatches[0];
    if (projectDir && best.source === 'local_polyhaven') {
      copyDirRecursive(
        path.join(POLYHAVEN_DIR, best.id),
        path.join(projectDir, 'assets', 'models', 'polyhaven', best.id)
      );
    }
    return {
      status: 'FOUND_LOCAL',
      tier: 1,
      query,
      ...best,
      usageSnippet:
        best.source === 'local_sculta'
          ? `createCatalogObject({ catalogId: '${best.catalogId}', position: [0, 0, 0] })`
          : `createCatalogObject({ catalogId: 'glb_custom', customGlbUrl: '${best.assetUrl}', position: [0, 0, 0] })`,
    };
  }

  // KADEME 2: Poly Haven CC0 API
  try {
    const phMatches = await searchPolyhaven(query, { type: 'models', limit: 5 });
    if (phMatches.length > 0 && phMatches[0].score >= minScore) {
      const top = phMatches[0];
      const downloaded = await fetchPolyhavenModel(top.id, { res, projectDir });
      return {
        status: 'DOWNLOADED_POLYHAVEN',
        tier: 2,
        query,
        score: top.score,
        ...downloaded,
        alternatives: phMatches.slice(1, 4).map((a) => ({ id: a.id, name: a.name, score: a.score })),
        usageSnippet: `createCatalogObject({ catalogId: 'glb_custom', customGlbUrl: '${downloaded.assetUrl}', position: [0, 0, 0] })`,
      };
    }
  } catch (err) {
    // Ağ/API hatasında sessizce Kademe 3 (Sculta) fallback'ine düş
    const slug = slugify(query);
    const relOut = projectDir
      ? path.relative(repoRoot, path.join(projectDir, 'assets', 'models', 'custom', `${slug}.glb`))
      : `engine/assets/models/custom/${slug}.glb`;
    return {
      status: 'FALLBACK_SCULTA',
      tier: 3,
      query,
      reason: `Poly Haven API erişilemedi (${err.message}); Sculta WASM ile kendin üret.`,
      suggestedOutPath: relOut,
      command: `npm run sculta-build -- --inline "<sculta-kodu>" --out ${relOut}`,
      usageSnippet: `createCatalogObject({ catalogId: 'glb_custom', customGlbUrl: 'models/custom/${slug}.glb', position: [0, 0, 0] })`,
    };
  }

  // KADEME 3: Sculta WASM ile özel tasarım
  const slug = slugify(query);
  const relOut = projectDir
    ? path.relative(repoRoot, path.join(projectDir, 'assets', 'models', 'custom', `${slug}.glb`))
    : `engine/assets/models/custom/${slug}.glb`;
  return {
    status: 'FALLBACK_SCULTA',
    tier: 3,
    query,
    reason: 'Yerel assets ve Poly Haven CC0 kataloğunda yeterli eşleşme bulunamadı; Sculta WASM ile sıfırdan .glb üret.',
    suggestedOutPath: relOut,
    command: `npm run sculta-build -- --inline "<sculta-kodu>" --out ${relOut}`,
    usageSnippet: `createCatalogObject({ catalogId: 'glb_custom', customGlbUrl: 'models/custom/${slug}.glb', position: [0, 0, 0] })`,
  };
}

async function main() {
  const args = parseArgs(process.argv);
  const cmd = args._[0];
  const projectDir = args.project ? path.resolve(repoRoot, String(args.project)) : null;

  if (!cmd || cmd === 'help' || args.help) {
    console.log(`Kullanım:
  npm run polyhaven -- search "<sorgu>" [--type models|textures|hdris] [--limit 10]
  npm run polyhaven -- fetch <assetId> [--type models|textures|hdris] [--res 1k|2k] [--project projects/<ad>]
  npm run resolve-asset -- "<sorgu>" [--project projects/<ad>] [--res 1k] [--min-score 4]
`);
    process.exit(0);
  }

  if (cmd === 'search') {
    const query = args._.slice(1).join(' ');
    if (!query) throw new Error('Arama sorgusu gerekli.');
    const type = String(args.type || 'models');
    const limit = Number(args.limit || 10);
    const results = await searchPolyhaven(query, { type, limit });
    console.log(JSON.stringify({ query, type, count: results.length, results }, null, 2));
    return;
  }

  if (cmd === 'fetch') {
    const assetId = args._[1];
    if (!assetId) throw new Error('Poly Haven asset ID gerekli (örn. Camera_01).');
    const type = String(args.type || 'models');
    const res = String(args.res || '1k');
    let result;
    if (type === 'hdris' || type === 'hdri') {
      result = await fetchPolyhavenHdri(assetId, { res, projectDir });
    } else if (type === 'textures' || type === 'texture') {
      result = await fetchPolyhavenTexture(assetId, { res, projectDir });
    } else {
      result = await fetchPolyhavenModel(assetId, { res, projectDir });
    }
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
    return;
  }

  if (cmd === 'resolve') {
    const query = args._.slice(1).join(' ');
    if (!query) throw new Error('Çözümlenecek 3B nesne sorgusu gerekli (örn. "vintage fener").');
    const res = String(args.res || '1k');
    const minScore = Number(args['min-score'] ?? 4);
    const result = await resolveAsset(query, { projectDir, res, minScore });
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  throw new Error(`Bilinmeyen komut: ${cmd}`);
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err.message }, null, 2));
  process.exit(1);
});
