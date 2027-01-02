#!/usr/bin/env node
// scripts/build-three-addons.mjs — Three.js 0.187.0 sinema eklentilerini tek saf tarayıcı ESM modülüne paketler
import esbuild from 'esbuild';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'engine', 'vendor');
fs.mkdirSync(outDir, { recursive: true });

const entrySource = `
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
export { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
export { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
export { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
export { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
export { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
export { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
`;

const rewriteThreePlugin = {
  name: 'rewrite-three-external',
  setup(build) {
    build.onResolve({ filter: /^three$/ }, () => ({
      path: '../../three.module.js',
      external: true,
    }));
  },
};

const outFile = path.join(outDir, 'three-addons.js');

await esbuild.build({
  stdin: {
    contents: entrySource,
    resolveDir: rootDir,
    loader: 'js',
  },
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['chrome110'],
  outfile: outFile,
  plugins: [rewriteThreePlugin],
  banner: {
    js: '// Otomatik derlenmiş Three.js 0.187.0 Sinema Addon Paketi (zero-bundler HyperFrames ESM uyumlu)\n',
  },
});

const stat = fs.statSync(outFile);
console.log(`three-addons.js hazir: ${path.relative(rootDir, outFile)} (${(stat.size / 1024).toFixed(1)} KB)`);
