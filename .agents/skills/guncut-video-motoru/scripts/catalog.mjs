#!/usr/bin/env node
// scripts/catalog.mjs — Ajanların motorun tüm ortam, sinema paketi, karakter, animasyon, prop, ışık ve Sculta 3B model kataloğunu tek komutla görmesini sağlar.
import {ACTION_LIBRARY} from '../../../../engine/humanActions.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENVIRONMENT_PRESETS, MODEL_CATALOG } from '../../../../engine/modelCatalog.js';
import { CINEMA_LOOK_LIST, QUALITY_TIER_PROFILES } from '../../../../engine/cinema/cinemaPresets.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

const scultaManifestPath = path.join(repoRoot, 'engine', 'assets', 'models', 'sculta', 'manifest.json');
const scultaManifest = fs.existsSync(scultaManifestPath)
  ? JSON.parse(fs.readFileSync(scultaManifestPath, 'utf8'))
  : [];

const hdriDir = path.join(repoRoot, 'engine', 'assets', 'textures', 'hdri');
const hdris = fs.existsSync(hdriDir)
  ? fs.readdirSync(hdriDir).filter((f) => f.endsWith('.hdr')).map((f) => f.replace(/\.hdr$/, ''))
  : [];

const pbrDir = path.join(repoRoot, 'engine', 'assets', 'textures', 'pbr');
const pbrTextures = fs.existsSync(pbrDir)
  ? fs.readdirSync(pbrDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : [];

const catalog = {
  engine: 'guncut-video-motoru',
  version: '2.0.0',
  styles: ['cinema', 'realistic_3d', 'cop-adam', 'roblox', 'minecraft', 'tarih'],
  transitions: ['cut', 'cut_punch', 'dissolve', 'whip_left', 'whip_right', 'whip_up', 'zoom_in', 'zoom_out', 'flash'],
  qualityTiers: Object.keys(QUALITY_TIER_PROFILES),
  cinemaLooks: CINEMA_LOOK_LIST.map((l) => ({ id: l.id, label: l.label, description: l.description })),
  hdris,
  pbrTextures,
  environments: ENVIRONMENT_PRESETS.map((e) => ({
    id: e.id,
    name: e.name,
    styleTag: e.styleTag,
    description: e.description,
    defaultCamPos: e.defaultCamPos,
    defaultCamLook: e.defaultCamLook,
  })),
  characters: MODEL_CATALOG.filter((c) => c.kind === 'character' || c.id === 'char_gunduz_sculta_glb').map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    defaultParams: c.defaultParams,
  })),
  humanActions:Object.keys(ACTION_LIBRARY),
  humanOutfits:['casual','artisan','waiter','student','chef','office','lab'],
  gunduzAnimations: {
    expressions: ['default', 'happy', 'talking', 'focused', 'glow_focus', 'idea', 'thinking', 'victory', 'smug', 'sad', 'panic'],
    gestures: ['explain', 'point_screen', 'open_hands', 'chin_think', 'desk_lean', 'thumbs_up', 'panic_head', 'hold_pen', 'hold_phone', 'wave'],
    handProps: ['none', 'pen', 'glow_pen', 'phone', 'flashlight'],
    accessories: ['lightbulb', 'headphones', 'questionMark'],
  },
  stickmanAnimations: {
    outfits: ['suit', 'office_shirt', 'tshirt', 'hoodie', 'lab_coat', 'police', 'worker', 'toga', 'none'],
    expressions: ['neutral', 'happy', 'big_smile', 'smug', 'angry', 'shocked', 'sad', 'deadpan', 'skeptical', 'cool', 'wink', 'worried'],
    poses: ['idle', 'walk', 'seated'],
    effects: ['angryPurple', 'steam', 'talking', 'glasses', 'mustache'],
  },
  props: MODEL_CATALOG.filter((c) => c.kind === 'prop').map((c) => ({
    id: c.id,
    name: c.name,
    defaultParams: c.defaultParams,
  })),
  lights: MODEL_CATALOG.filter((c) => c.kind === 'light').map((c) => ({
    id: c.id,
    name: c.name,
    defaultParams: c.defaultParams,
  })),
  scultaModels: scultaManifest.map((m) => ({
    catalogId: `sculta_${m.id}`,
    id: m.id,
    name: m.name,
    category: m.category,
    glbAssetPath: `models/sculta/${m.id}.glb`,
    parts: m.parts,
    faces: m.faces,
    watertight: m.watertight,
  })),
};

console.log(JSON.stringify(catalog, null, 2));
