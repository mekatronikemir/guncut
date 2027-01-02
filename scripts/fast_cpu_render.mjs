#!/usr/bin/env node
// scripts/fast_cpu_render.mjs — Parçalı & Devam Edilebilir 3 İşçili cpuDirect Renderer + 1080x1920 @ 30fps + ASS + 14 Kanal Ses + -14 LUFS Mastering
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const args = process.argv.slice(2);
const getArg = (name, def = null) => (args.includes(name) ? args[args.indexOf(name) + 1] : def);
const hasFlag = (name) => args.includes(name);

const projectArg = getArg('--project', 'projects/karanliktaki-fener');
const totalChunks = Number(getArg('--chunks', '6'));
const onlyChunks = getArg('--only', null)
  ? getArg('--only').split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n))
  : null;
const doFinalize = hasFlag('--finalize') || !onlyChunks;
const captureFps = Number(getArg('--capture-fps', '15'));
const outFps = 30;

const repoRoot = process.cwd();
const projectDir = path.resolve(repoRoot, projectArg);
const indexHtml = fs.readFileSync(path.join(projectDir, 'index.html'), 'utf8');
const captionsJson = JSON.parse(fs.readFileSync(path.join(projectDir, 'captions.json'), 'utf8'));

const durMatch = indexHtml.match(/data-duration="([\d.]+)"/);
if (!durMatch) throw new Error('index.html içinde data-duration bulunamadı');
const totalDuration = Number(durMatch[1]);
const totalFrames = Math.ceil(totalDuration * captureFps);

const tmpDir = path.join(projectDir, '_tmp_chunks');
fs.mkdirSync(tmpDir, { recursive: true });

function parseAudioClips(html) {
  const clips = [];
  const regex = /<audio\b([^>]+)>/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const attrs = m[1];
    const get = (name) => {
      const am = attrs.match(new RegExp(`${name}="([^"]+)"`, 'i'));
      return am ? am[1] : null;
    };
    const src = get('src');
    if (!src) continue;
    clips.push({
      id: get('id') || `clip_${clips.length}`,
      src: path.resolve(projectDir, src),
      start: Number(get('data-start') ?? 0),
      duration: get('data-duration') ? Number(get('data-duration')) : null,
      volume: Number(get('data-volume') ?? 1.0),
      fadeIn: Number(get('data-fade-in') ?? 0),
      fadeOut: Number(get('data-fade-out') ?? 0),
    });
  }
  return clips;
}

function fmtAssTime(sec) {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  const cs = Math.floor((s - Math.floor(s)) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function writeAssSubtitles(captions, assPath) {
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Reels,Noto Sans Black,76,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,-1,0,0,0,100,100,-1,0,1,9,4,2,54,54,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const lines = captions.map((c) => {
    const txt = String(c.text || '').replace(/\r?\n/g, '\\N');
    return `Dialogue: 0,${fmtAssTime(c.start)},${fmtAssTime(c.end)},Reels,,0,0,0,,{\\fscx96\\fscy96\\t(0,85,\\fscx100\\fscy100)}${txt}`;
  });
  fs.writeFileSync(assPath, header + lines.join('\n') + '\n', 'utf8');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.hdr': 'application/octet-stream',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ server: srv, port: srv.address().port }));
  });
}

async function renderChunk(chunkIdx, startFrame, endFrame, baseUrl) {
  const chunkPath = path.join(tmpDir, `chunk_${chunkIdx}.mp4`);
  if (fs.existsSync(chunkPath) && fs.statSync(chunkPath).size > 10000) {
    console.log(`  [C${chunkIdx}] Önbellekte mevcut, atlandı (${chunkPath})`);
    return chunkPath;
  }

  const tmpOut = path.join(tmpDir, `chunk_${chunkIdx}.part.mp4`);
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });

  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-r', String(captureFps),
    '-i', 'pipe:0',
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '14',
    '-pix_fmt', 'yuv420p',
    '-r', String(captureFps),
    tmpOut,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const ffDone = new Promise((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg chunk_${chunkIdx} exit ${code}`))));
    ff.on('error', reject);
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 432, height: 768, deviceScaleFactor: 1 });
    await page.goto(`${baseUrl}/?cpuDirect=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => Boolean(window.__rcDirector), { timeout: 90000 });

    const count = endFrame - startFrame;
    const t0 = Date.now();
    for (let f = startFrame; f < endFrame; f++) {
      const t = f / captureFps;
      const b64 = await page.evaluate((sec) => {
        window.__timelines.main.time(sec);
        return document.getElementById('rc-stage').toDataURL('image/jpeg', 0.94).slice(23);
      }, t);
      const buf = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }
      const done = f - startFrame + 1;
      if (done === 15 || done % 40 === 0 || done === count) {
        const elapsed = (Date.now() - t0) / 1000;
        console.log(`  [C${chunkIdx}] ${done}/${count} kare (${(done / Math.max(0.01, elapsed)).toFixed(2)} fps)`);
      }
    }
  } finally {
    ff.stdin.end();
    await ffDone;
    await browser.close();
  }
  fs.renameSync(tmpOut, chunkPath);
  console.log(`  [C${chunkIdx}] TAMAMLANDI -> ${path.basename(chunkPath)}`);
  return chunkPath;
}

function finalizeVideoAndMix(videoRaw15Path, assPath, fontsDir, clips, outRawPath) {
  const validClips = clips.filter((c) => fs.existsSync(c.src));
  const ffArgs = ['-y', '-v', 'error', '-i', videoRaw15Path];
  for (const c of validClips) {
    ffArgs.push('-i', c.src);
  }

  const escAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const escFonts = fontsDir.replace(/\\/g, '/').replace(/:/g, '\\:');

  const vChain = [
    `scale=1080:1920:flags=lanczos`,
    `unsharp=5:5:0.42:3:3:0.0`,
    `eq=contrast=1.08:saturation=1.06:brightness=-0.015`,
    `vignette=PI/6.8`,
    `framerate=fps=${outFps}:interp_start=15:interp_end=240:scene=12`,
    `ass='${escAss}':fontsdir='${escFonts}'`,
  ].join(',');

  const filterParts = [`[0:v]${vChain}[vout]`];
  const labels = [];
  validClips.forEach((c, idx) => {
    const inIdx = idx + 1;
    const chain = [`aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo`];
    if (c.duration !== null && c.duration > 0) {
      chain.push(`atrim=0:${c.duration.toFixed(3)}`, `asetpts=PTS-STARTPTS`);
    }
    if (c.fadeIn > 0) {
      chain.push(`afade=t=in:st=0:d=${c.fadeIn.toFixed(3)}`);
    }
    if (c.fadeOut > 0 && c.duration !== null && c.duration > c.fadeOut) {
      chain.push(`afade=t=out:st=${(c.duration - c.fadeOut).toFixed(3)}:d=${c.fadeOut.toFixed(3)}`);
    }
    chain.push(`volume=${c.volume.toFixed(3)}`);
    const delayMs = Math.max(0, Math.round(c.start * 1000));
    if (delayMs > 0) {
      chain.push(`adelay=${delayMs}|${delayMs}`);
    }
    const lbl = `a${idx}`;
    filterParts.push(`[${inIdx}:a]${chain.join(',')}[${lbl}]`);
    labels.push(`[${lbl}]`);
  });

  filterParts.push(
    `${labels.join('')}amix=inputs=${labels.length}:duration=longest:dropout_transition=0:normalize=0,atrim=0:${totalDuration.toFixed(3)},alimiter=limit=0.95[aout]`
  );

  ffArgs.push(
    '-filter_complex', filterParts.join(';'),
    '-map', '[vout]',
    '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-profile:v', 'high', '-level:v', '4.1',
    '-pix_fmt', 'yuv420p',
    '-r', String(outFps), '-fps_mode', 'cfr', '-g', '60', '-bf', '2',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-t', totalDuration.toFixed(3),
    outRawPath
  );

  const res = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`Upscale/altyazı/miks hatası: ${res.stderr}`);
  }
}

const perChunk = Math.ceil(totalFrames / totalChunks);
const tStart = Date.now();

if (onlyChunks && onlyChunks.length > 0) {
  console.log(`Parçalı render: [${onlyChunks.join(', ')}] / ${totalChunks} (${totalFrames} kare @ ${captureFps}fps)`);
  const { server, port } = await startStaticServer(projectDir);
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const jobs = onlyChunks.map((idx) => {
      const s = idx * perChunk;
      const e = Math.min(totalFrames, s + perChunk);
      return s < e ? renderChunk(idx, s, e, baseUrl) : Promise.resolve(null);
    });
    await Promise.all(jobs);
    console.log(`Parti tamamlandı (${((Date.now() - tStart) / 1000).toFixed(1)}s).`);
  } finally {
    server.close();
  }
}

if (doFinalize) {
  const chunkPaths = [];
  for (let i = 0; i < totalChunks; i++) {
    const p = path.join(tmpDir, `chunk_${i}.mp4`);
    if (!fs.existsSync(p)) throw new Error(`Eksik parça: ${p}`);
    chunkPaths.push(p);
  }
  const listFile = path.join(tmpDir, 'concat.txt');
  fs.writeFileSync(listFile, chunkPaths.map((p) => `file '${p}'`).join('\n') + '\n', 'utf8');
  const videoRaw15 = path.join(tmpDir, 'video_raw15.mp4');
  const concatRes = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', videoRaw15], { encoding: 'utf8' });
  if (concatRes.status !== 0) throw new Error(`Concat hatası: ${concatRes.stderr}`);

  const assPath = path.join(tmpDir, 'captions.ass');
  writeAssSubtitles(captionsJson.captions || [], assPath);

  const clips = parseAudioClips(indexHtml);
  const outRaw = path.join(projectDir, 'out-raw.mp4');
  const finalMp4 = path.join(projectDir, 'final.mp4');
  const fontsDir = path.join(projectDir, 'assets', 'fonts');

  console.log(`\n1080x1920 Lanczos + 30fps akıcı ara-kare + NotoSans-Black altyazı + ${clips.length} kanal ses miksi...`);
  finalizeVideoAndMix(videoRaw15, assPath, fontsDir, clips, outRaw);

  console.log(`\nBroadcast mastering (-14.0 LUFS / -1.8 dBFS) -> final.mp4 ...`);
  const masterScript = path.join(repoRoot, '.agents/skills/guncut-video-motoru/scripts/master.mjs');
  const mRes = spawnSync(process.execPath, [masterScript, outRaw, finalMp4], { stdio: 'inherit' });
  if (mRes.status !== 0) throw new Error('master.mjs başarısız');

  fs.rmSync(tmpDir, { recursive: true, force: true });
  const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
  const mb = (fs.statSync(finalMp4).size / (1024 * 1024)).toFixed(2);
  console.log(`\nTAMAMLANDI! ${finalMp4} (${mb} MB, süre: ${elapsed}s)`);
}
