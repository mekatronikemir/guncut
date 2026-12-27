#!/usr/bin/env node
// scripts/master.mjs — Rick's Clips Broadcast Ses Mastering (-14.0 LUFS / -1.8 dBTP / LRA 2.5)
// HyperFrames render ciktisini videoya dokunmadan (kayipsiz) tam Shorts ses standardina getirir.

import path from 'node:path';
import { spawnSync } from 'node:child_process';

const input = process.argv[2];
const output = process.argv[3];

if (!input || !output) {
  console.error('Kullanim: node master.mjs <girdi.mp4> <cikti-final.mp4>');
  process.exit(1);
}

const inPath = path.resolve(input);
const outPath = path.resolve(output);

console.log(`1/2 Ses olcumu yapiliyor: ${path.relative(process.cwd(), inPath)}`);
const pass1 = spawnSync(
  'ffmpeg',
  [
    '-i',
    inPath,
    '-vn',
    '-af',
    'highpass=f=34,loudnorm=I=-14:TP=-1.8:LRA=3:print_format=json',
    '-f',
    'null',
    '-',
  ],
  { encoding: 'utf8' },
);

if (pass1.status !== 0) {
  console.error(pass1.stderr || 'ffmpeg pass 1 basarisiz');
  process.exit(1);
}

const jsonMatch = (pass1.stderr || '').match(/\{[\s\S]*"input_i"[\s\S]*?\}/);
if (!jsonMatch) {
  console.error('loudnorm olcum JSON cikisi bulunamadi.');
  process.exit(1);
}
const m = JSON.parse(jsonMatch[0]);
console.log(`   Olculen: I=${m.input_i} LUFS, TP=${m.input_tp} dBTP, LRA=${m.input_lra} LU`);

const filter = (ceiling) =>
  'highpass=f=34,' +
  [
    `loudnorm=I=-14:TP=${ceiling}:LRA=3`,
    `measured_I=${m.input_i}`,
    `measured_TP=${m.input_tp}`,
    `measured_LRA=${m.input_lra}`,
    `measured_thresh=${m.input_thresh}`,
    `offset=${m.target_offset}`,
    `linear=true`,
  ].join(':');

console.log(`2/2 Mastering uygulanıyor (-14.0 LUFS)...`);
// AAC may raise inter-sample peaks. Always retry from the original stream.
let ceiling = -1.8;
for (let attempt = 0; attempt < 3; attempt++) {
  const pass2 = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      inPath,
      '-c:v',
      'copy',
      '-af',
      filter(ceiling),
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      outPath,
    ],
    { encoding: 'utf8' },
  );

  if (pass2.status !== 0) {
    console.error(pass2.stderr || 'ffmpeg pass 2 basarisiz');
    process.exit(1);
  }

  const check = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-i',
      outPath,
      '-vn',
      '-af',
      'loudnorm=I=-14:TP=-1.8:LRA=3:print_format=json',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' },
  );
  const result = check.stderr?.match(/\{\s*"input_i"[\s\S]*?\}/);
  if (check.status !== 0 || !result) throw Error('AAC ölçümü yapılamadı');
  const { input_i, input_tp } = JSON.parse(result[0]);
  console.log('AAC', input_i, 'LUFS', input_tp, 'dBTP');
  if (Number(input_tp) <= -1.8) break;
  if (attempt === 2) throw Error('AAC tepe değeri -1.8 dBTP sınırını aştı');
  ceiling -= Number(input_tp) + 1.8 + 0.15;
}

console.log(`Final mastered video hazir: ${path.relative(process.cwd(), outPath)}`);
