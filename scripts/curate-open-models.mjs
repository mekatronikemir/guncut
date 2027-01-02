#!/usr/bin/env node
// scripts/curate-open-models.mjs — Poly Haven CC0 açık kaynaklı 3B model kütüphanesini indirir,
// Meshopt + WebP + üçgen bütçesi ile tek dosyalı .glb olarak optimize eder ve motor kataloğuna kaydeder.

import fs from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { optimizeGlbFile, syncOpenModelsCatalog } from './optimize-models.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const POLYHAVEN_API = 'https://api.polyhaven.com';
const USER_AGENT = 'GunCut-Video-Motoru/2.1 (https://github.com/mekatronikemir/guncut)';
const POLYHAVEN_DIR = path.join(repoRoot, 'engine', 'assets', 'models', 'polyhaven');
const POLYHAVEN_MANIFEST = path.join(POLYHAVEN_DIR, 'manifest.json');

// 50 seçkin, çok amaçlı CC0 açık kaynaklı 3B model (Poly Haven)
const CURATED_MODELS = [
  // Stüdyo, Teknoloji & Medya
  { id: 'Camera_01', trName: 'Retro Fotoğraf Makinesi' },
  { id: 'vintage_video_camera', trName: 'Vintage Video Kamerası' },
  { id: 'Television_01', trName: 'Retro Tüplü Televizyon' },
  { id: 'boombox', trName: 'Retro Boombox Radyo' },
  { id: 'cassette_player', trName: 'Kaset Çalar' },
  { id: 'security_camera_01', trName: 'Güvenlik Kamerası' },
  { id: 'vintage_radio_transceiver', trName: 'Telsiz ve Radyo Alıcısı' },
  { id: 'korean_public_payphone_01', trName: 'Ankesörlü Sokak Telefonu' },
  { id: 'circuit_board', trName: 'Elektronik Devre Kartı' },

  // Saatler, Ofis & Kütüphane
  { id: 'alarm_clock_01', trName: 'Klasik Çalar Saat' },
  { id: 'mantel_clock_01', trName: 'Klasik Masa Saati' },
  { id: 'vintage_pocket_watch', trName: 'Antika Cep Saati' },
  { id: 'vintage_grandfather_clock_01', trName: 'Antika Büyük Salon Saati' },
  { id: 'Ukulele_01', trName: 'Akustik Ukulele' },
  { id: 'book_encyclopedia_set_01', trName: 'Ansiklopedi Kitap Seti' },
  { id: 'desk_lamp_arm_01', trName: 'Mafsallı Masa Lambası' },
  { id: 'CashRegister_01', trName: 'Antika Yazar Kasa' },

  // Mobilya & İç Mekân
  { id: 'modern_arm_chair_01', trName: 'Modern Tekli Koltuk' },
  { id: 'sofa_02', trName: 'Modern Kanepe' },
  { id: 'wooden_table_02', trName: 'Ahşap Masa' },
  { id: 'round_wooden_table_01', trName: 'Yuvarlak Ahşap Sehpa' },
  { id: 'metal_office_desk', trName: 'Metal Ofis Masası' },
  { id: 'steel_frame_shelves_01', trName: 'Çelik Çerçeveli Raf' },
  { id: 'GothicCabinet_01', trName: 'Klasik Ahşap Dolap' },

  // Aydınlatma & Atmosfer
  { id: 'Lantern_01', trName: 'Pirinç Vintage Fener' },
  { id: 'brass_candleholders', trName: 'Pirinç Şamdan ve Mum' },
  { id: 'street_lamp_01', trName: 'Klasik Sokak Lambası' },
  { id: 'modern_ceiling_lamp_01', trName: 'Modern Tavan Sarkıt Lambası' },

  // Atölye, Aletler & Endüstriyel
  { id: 'Drill_01', trName: 'Akülü Matkap' },
  { id: 'metal_tool_chest', trName: 'Metal Alet Çantası' },
  { id: 'wooden_hammer_01', trName: 'Ahşap Tokmak Çekiç' },
  { id: 'pipe_wrench', trName: 'Boru Anahtarı' },
  { id: 'Barrel_01', trName: 'Endüstriyel Varil Fıçı' },
  { id: 'wooden_crate_01', trName: 'Ahşap Kasa Sandık' },
  { id: 'cardboard_box_01', trName: 'Karton Koli' },

  // Kafe, Dekorasyon, Sanat & Hikâye
  { id: 'chess_set', trName: 'Satranç Takımı' },
  { id: 'marble_bust_01', trName: 'Mermer Heykel Büst' },
  { id: 'horse_statue_01', trName: 'At Heykeli' },
  { id: 'treasure_chest', trName: 'Hazine Sandığı' },
  { id: 'vintage_suitcase', trName: 'Vintage Deri Bavul' },
  { id: 'seadogs_compass', trName: 'Antika Denizci Pusulası' },
  { id: 'tea_set_01', trName: 'Porselen Çay ve Kahve Takımı' },
  { id: 'brass_vase_03', trName: 'Pirinç Dekoratif Vazo' },

  // Doğa, Bitki & Sokak
  { id: 'potted_plant_02', trName: 'Saksılı Salon Bitkisi' },
  { id: 'potted_plant_04', trName: 'Dekoratif Saksı Bitkisi' },
  { id: 'fern_02', trName: 'Eğrelti Otu Bitkisi' },
  { id: 'tree_small_02', trName: 'Küçük Ağaç' },
  { id: 'boulder_01', trName: 'Doğal Kaya' },
  { id: 'fire_hydrant', trName: 'Yangın Musluğu' },
  { id: 'metal_trash_can', trName: 'Metal Çöp Kutusu' },
];

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
  return res.json();
}

async function downloadFile(url, destPath) {
  await mkdir(path.dirname(destPath), { recursive: true });
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`Download HTTP ${res.status} (${url})`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(destPath, buf);
  return buf.length;
}

async function processOne(spec, existingMap) {
  const { id, trName } = spec;
  const targetDir = path.join(POLYHAVEN_DIR, id);
  const finalGlb = path.join(targetDir, `${id}.glb`);

  // Eğer zaten optimize edilmiş .glb varsa sadece trName/metadata tazele
  const existing = existingMap.get(id);
  if (existing && fs.existsSync(finalGlb) && existing.optimized?.format === 'glb+meshopt+webp') {
    return {
      status: 'cached',
      record: { ...existing, trName },
      beforeKb: existing.optimized.beforeKb || existing.optimized.sizeKb,
      afterKb: existing.optimized.sizeKb,
    };
  }

  const [info, files] = await Promise.all([
    fetchJson(`${POLYHAVEN_API}/info/${encodeURIComponent(id)}`),
    fetchJson(`${POLYHAVEN_API}/files/${encodeURIComponent(id)}`),
  ]);

  const gltfResMap = files?.gltf;
  if (!gltfResMap) throw new Error(`glTF formatı yok: ${id}`);
  const chosenRes = gltfResMap['1k'] ? '1k' : Object.keys(gltfResMap)[0];
  const gltfEntry = gltfResMap[chosenRes]?.gltf;
  if (!gltfEntry?.url) throw new Error(`glTF URL yok: ${id}`);

  const tmpDir = path.join(targetDir, '.raw');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  await mkdir(tmpDir, { recursive: true });

  const mainFileName = path.basename(new URL(gltfEntry.url).pathname);
  const mainDest = path.join(tmpDir, mainFileName);
  let rawBytes = await downloadFile(gltfEntry.url, mainDest);

  const includes = gltfEntry.include || {};
  await Promise.all(
    Object.entries(includes).map(async ([relPath, fileObj]) => {
      if (!fileObj?.url) return;
      const bytes = await downloadFile(fileObj.url, path.join(tmpDir, relPath));
      rawBytes += bytes;
    })
  );

  // Optimize: tek dosyalı .glb + Meshopt + Quantize + Simplify (<= 7500 üçgen) + WebP 512px
  const report = await optimizeGlbFile(mainDest, finalGlb, {
    maxTriangles: 7500,
    maxTextureSize: 512,
    textureQuality: 78,
    simplifyError: 0.004,
    meshoptLevel: 'medium',
  });

  // Geçici ham dosyaları sil
  fs.rmSync(tmpDir, { recursive: true, force: true });
  for (const entry of fs.readdirSync(targetDir, { withFileTypes: true })) {
    if (entry.name === `${id}.glb`) continue;
    fs.rmSync(path.join(targetDir, entry.name), { recursive: true, force: true });
  }

  const record = {
    id,
    catalogId: `polyhaven_${id}`,
    name: info?.name || id,
    trName,
    categories: info?.categories || [],
    tags: info?.tags || [],
    resolution: chosenRes,
    assetUrl: `models/polyhaven/${id}/${id}.glb`,
    license: 'CC0',
    sourceUrl: `https://polyhaven.com/a/${id}`,
    optimized: {
      format: 'glb+meshopt+webp',
      sizeKb: report.afterKb,
      beforeKb: Number((rawBytes / 1024).toFixed(1)),
      savedPct: Number((((rawBytes / 1024 - report.afterKb) / Math.max(1, rawBytes / 1024)) * 100).toFixed(1)),
      triangles: report.after.triangles,
      beforeTriangles: report.before.triangles,
      drawCalls: report.after.primitives,
      beforeDrawCalls: report.before.primitives,
      maxTextureSize: 512,
      optimizedAt: new Date().toISOString(),
    },
    downloadedAt: new Date().toISOString(),
  };

  return {
    status: 'downloaded',
    record,
    beforeKb: record.optimized.beforeKb,
    afterKb: report.afterKb,
  };
}

async function main() {
  await mkdir(POLYHAVEN_DIR, { recursive: true });
  const existing = fs.existsSync(POLYHAVEN_MANIFEST)
    ? JSON.parse(fs.readFileSync(POLYHAVEN_MANIFEST, 'utf8'))
    : [];
  const existingMap = new Map(existing.map((m) => [m.id, m]));

  const CONCURRENCY = 5;
  const queue = [...CURATED_MODELS];
  const results = new Map();
  const failures = [];
  let done = 0;

  async function worker() {
    while (queue.length > 0) {
      const spec = queue.shift();
      try {
        const res = await processOne(spec, existingMap);
        results.set(spec.id, res);
        done++;
        console.log(
          `[${done}/${CURATED_MODELS.length}] ${spec.id} (${spec.trName}): ${res.beforeKb} KB -> ${res.afterKb} KB (${res.record.optimized.triangles} tris, ${res.record.optimized.drawCalls} draw calls) [${res.status}]`
        );
      } catch (err) {
        done++;
        failures.push({ id: spec.id, error: err.message });
        console.error(`[${done}/${CURATED_MODELS.length}] HATA ${spec.id}: ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  // Mevcut diğer (manuel indirilmiş) modelleri koru + sıralı manifest yaz
  const finalManifest = [];
  const seen = new Set();
  for (const spec of CURATED_MODELS) {
    const res = results.get(spec.id);
    if (res) {
      finalManifest.push(res.record);
      seen.add(spec.id);
    }
  }
  for (const m of existing) {
    if (!seen.has(m.id)) {
      finalManifest.push(m);
    }
  }

  await writeFile(POLYHAVEN_MANIFEST, JSON.stringify(finalManifest, null, 2) + '\n', 'utf8');
  const syncedCount = syncOpenModelsCatalog(finalManifest);

  const totalBeforeKb = Array.from(results.values()).reduce((s, r) => s + (r.beforeKb || 0), 0);
  const totalAfterKb = Array.from(results.values()).reduce((s, r) => s + (r.afterKb || 0), 0);
  const totalBeforeTris = finalManifest.reduce((s, m) => s + (m.optimized?.beforeTriangles || m.optimized?.triangles || 0), 0);
  const totalAfterTris = finalManifest.reduce((s, m) => s + (m.optimized?.triangles || 0), 0);

  console.log('\n=== ÖZET ===');
  console.log(
    JSON.stringify(
      {
        ok: failures.length === 0,
        totalOpenModels: finalManifest.length,
        syncedCatalogEntries: syncedCount,
        failures,
        totalBeforeMb: Number((totalBeforeKb / 1024).toFixed(2)),
        totalAfterMb: Number((totalAfterKb / 1024).toFixed(2)),
        savedPct:
          totalBeforeKb > 0
            ? Number((((totalBeforeKb - totalAfterKb) / totalBeforeKb) * 100).toFixed(1))
            : 0,
        totalBeforeTriangles: totalBeforeTris,
        totalAfterTriangles: totalAfterTris,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
