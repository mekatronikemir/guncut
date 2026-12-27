// scene.js — Otomatik üretilen GünCut Spec / proje.json Sinema Oynatıcısı
import { runStudioProject } from './lib/engine/cinema/StudioProjectPlayer.js';
import { CAPTIONS } from './captions.js';

const res = await fetch('./spec.json');
const project = await res.json();

await runStudioProject(project, {
  root: document.getElementById('root'),
  captions: CAPTIONS,
  assetBaseUrl: './assets',
  qualityTier: 'fast',
  compositionId: 'main',
});
