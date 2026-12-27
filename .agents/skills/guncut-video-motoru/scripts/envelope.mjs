import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function writeEnvelope(file) {
  const pcm = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-ac', '1', '-ar', '12000', '-f', 's16le', '-'],
    { maxBuffer: 128 * 1024 * 1024 },
  );
  const rms = [];
  let peak = 1;
  for (let i = 0; i < pcm.length; i += 800) {
    const end = Math.min(pcm.length, i + 800);
    let power = 0;
    for (let j = i; j < end; j += 2) power += pcm.readInt16LE(j) ** 2;
    const level = Math.sqrt((power * 2) / (end - i));
    peak = Math.max(peak, level);
    rms.push(level);
  }
  const levels = rms.map((x) => Number((x / peak).toFixed(4)));
  fs.writeFileSync(path.join(path.dirname(file), 'voice_envelope.json'), JSON.stringify({ fps: 30, levels }));
}
