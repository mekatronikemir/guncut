#!/usr/bin/env node
// scripts/sculta-build.mjs — Sculta WASM ile sıfırdan su geçirmez 3B .glb model üretir
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSculta } from '../../../../engine/sculta-edge.mjs';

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

const args = parseArgs(process.argv);
if ((!args.code && !args.inline) || !args.out) {
  console.error('Kullanim: node sculta-build.mjs --code <dosya.sculta> --out <cikti.glb>');
  console.error('     veya: node sculta-build.mjs --inline "<sculta kodu>" --out <cikti.glb>');
  process.exit(1);
}

const wasmPath = path.join(repoRoot, 'engine', 'assets', 'wasm', 'sculta.wasm');
const wasmBytes = await readFile(wasmPath);
const engine = await loadSculta(wasmBytes);
const code = args.inline ? String(args.inline) : await readFile(path.resolve(args.code), 'utf8');

const session = engine.createSession();
try {
  const obs = session.eval(code, { strict: true });
  const partNames = Object.keys(obs.parts || {});
  if (partNames.length === 0) {
    throw new Error('Sculta kodu hic parca uretmedi.');
  }
  const watertight = partNames.every((p) => obs.parts[p].watertight);
  const faces = partNames.reduce((s, p) => s + (obs.parts[p].faces || 0), 0);
  const glb = session.exportSceneBytes('glb');
  const outPath = path.resolve(args.out);
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, glb);

  console.log(
    JSON.stringify(
      {
        ok: true,
        out: outPath,
        parts: partNames.length,
        partNames,
        faces,
        watertight,
        sizeKb: +(glb.length / 1024).toFixed(1),
      },
      null,
      2
    )
  );
} finally {
  session.free();
}
