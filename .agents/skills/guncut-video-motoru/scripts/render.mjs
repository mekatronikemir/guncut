#!/usr/bin/env node
// scripts/render.mjs — Windows/Mac/Linux uyumlu tek komutlu HyperFrames check + snapshot + render + master + diagnose orkestratörü
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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
if (!args.project) {
  console.error(
    'Kullanim: node render.mjs --project projects/<slug> [--check] [--snapshot 0.8,5.0,10.0] [--render] [--master] [--diagnose] [--quality looks|draft]'
  );
  process.exit(1);
}

const projectDir = path.resolve(repoRoot, args.project);
if (!fs.existsSync(path.join(projectDir, 'index.html'))) {
  console.error(`Proje bulunamadi (index.html yok): ${projectDir}`);
  process.exit(1);
}

// Windows ffprobe-static yolunu yalnızca win32'de otomatik ayarla (Linux/Colab'da yerel ffprobe kullanılır)
const env = { ...process.env };
if (!env.HYPERFRAMES_FFPROBE_PATH && process.platform === 'win32') {
  const winFfprobe = path.join(repoRoot, 'node_modules', 'ffprobe-static', 'bin', 'win32', 'x64', 'ffprobe.exe');
  if (fs.existsSync(winFfprobe)) {
    env.HYPERFRAMES_FFPROBE_PATH = winFfprobe;
  }
}

const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const run = (cmd, cmdArgs, cwd = projectDir) => {
  console.log(`\n> ${cmd} ${cmdArgs.join(' ')}`);
  const isWinCmd = process.platform === 'win32' && /\.(cmd|bat)$/i.test(cmd);
  const res = isWinCmd
    ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', cmd, ...cmdArgs], {
        cwd,
        env,
        stdio: 'inherit',
      })
    : spawnSync(cmd, cmdArgs, {
        cwd,
        env,
        stdio: 'inherit',
      });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
};

const doCheck = args.check || args.render || args.snapshot || (!args.master && !args.diagnose);
if (doCheck) {
  run(npxCmd, ['hyperframes', 'check', '--json'], projectDir);
}

if (args.snapshot) {
  const times = typeof args.snapshot === 'string' ? args.snapshot : '0.8,3.0,6.0';
  const outDir = path.join(projectDir, 'snap-check');
  fs.mkdirSync(outDir, { recursive: true });
  run(npxCmd, ['hyperframes', 'snapshot', '--at', times, '--output', outDir], projectDir);
}

const rawMp4 = path.join(projectDir, 'out-raw.mp4');
const finalMp4 = path.join(projectDir, 'final.mp4');

if (args.render) {
  const quality = args.quality || 'looks';
  const renderArgs = ['hyperframes', 'render', '--quality', quality, '-o', 'out-raw.mp4'];
  if (args.gpu) renderArgs.push('--gpu');
  if (args['browser-gpu']) renderArgs.push('--browser-gpu');
  if (args.workers) renderArgs.push('--workers', String(args.workers));
  run(npxCmd, renderArgs, projectDir);
}

if (args.master) {
  if (!fs.existsSync(rawMp4)) {
    console.error(`Mastering icin out-raw.mp4 bulunamadi: ${rawMp4}`);
    process.exit(1);
  }
  const masterScript = path.join(__dirname, 'master.mjs');
  run(process.execPath, [masterScript, rawMp4, finalMp4], repoRoot);
}

if (args.diagnose) {
  const targetMp4 = fs.existsSync(finalMp4) ? finalMp4 : rawMp4;
  if (!fs.existsSync(targetMp4)) {
    console.error(`Teshis icin video bulunamadi: ${targetMp4}`);
    process.exit(1);
  }
  const diagScript = path.join(__dirname, 'diagnose.py');
  const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  run(pyCmd, [diagScript, targetMp4], repoRoot);
}

console.log('\nTum secili render/dogrulama adimlari basariyla tamamlandi.');
