// node --test scripts/realistic-3d.test.mjs
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveCast, realisticStory } from '../engine/realisticStory.js';
import { DEFAULT_STYLE, getStylePreset } from '../engine/styles.js';
import { ENVIRONMENT_PRESETS } from '../engine/modelCatalog.js';

const root = fileURLToPath(new URL('../', import.meta.url));
function run(name, ...args) {
  return execFileSync(process.execPath, [
    join(root, '.agents/skills/guncut-video-motoru/scripts', name + '.mjs'), ...args,
  ], { cwd: root, encoding: 'utf8' });
}

test('realistic_3d is opt-in and the narrator is discoverable', () => {
  assert.equal(DEFAULT_STYLE, 'cinema');
  assert.equal(getStylePreset('realistic_3d').id, 'realistic_3d');
  const catalog = JSON.parse(run('catalog'));
  assert.ok(catalog.styles.includes('realistic_3d'));
  for (const id of ['char_gunduz', 'char_deniz']) {
    assert.ok(catalog.characters.some(character => character.id === id));
  }
});

test('JS and JSON workflows package the offline assets and preserve hand-written scenes', t => {
  const temp = join(root, 'projects', 'deniz-test-' + randomUUID());
  mkdirSync(temp);
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const slug = basename(temp);
  const read = file => readFileSync(join(temp, file), 'utf8');
  run('new-short', slug, '4', '--style', 'realistic_3d');
  assert.match(read('scene.js'), /realisticStory\(4\)/);
  assert.ok(existsSync(join(temp, 'assets/gunduz/gunduz_3d.glb')));
  for (const file of ['base.glb', 'skin.jpg', 'LICENSE.txt']) {
    assert.ok(existsSync(join(temp, 'assets/models/deniz', file)), file);
  }
  writeFileSync(join(temp, 'scene.js'), '// custom');
  run('new-short', slug);
  assert.equal(read('scene.js'), '// custom');
  assert.equal(JSON.parse(read('style.json')).style, 'realistic_3d');

  const spec = {
    style: 'realistic_3d',
    scenes: ENVIRONMENT_PRESETS.map(({ id }) => ({
      environment: id, duration: 2, objects: [{ catalogId: 'char_gunduz' }],
    })),
  };
  const input = join(temp, 'input.json');
  writeFileSync(input, JSON.stringify(spec));
  run('from-spec', '--spec', input, '--slug', slug);
  assert.equal(JSON.parse(read('spec.json')).scenes.length, spec.scenes.length);
  assert.match(read('scene.js'), /runStudioProject/);
});

test('Gündüz remains Gündüz and unoccupied story shots stay empty', () => {
  const host = { catalogId:'char_gunduz', position:[1,0,0], params:{expression:'idea'} };
  const scene = {objects:[host]};
  assert.equal(resolveCast('realistic_3d',scene).objects[0],host);
  assert.deepEqual(resolveCast('realistic_3d',{role:'story'}).objects,[]);
  assert.equal(resolveCast('realistic_3d',{role:'narrator'}).objects[0].catalogId,'char_gunduz');
  assert.deepEqual(resolveCast('roblox',{role:'narrator'}).objects,[]);
  const workshop = {environment:'realistic_workshop',objects:[{catalogId:'char_deniz'}]};
  assert.deepEqual(resolveCast('realistic_3d',workshop).objects,workshop.objects);
});

test('starter interleaves host shots and independent action with continuous gear time', () => {
  for (const duration of [12,27,60]) {
    const { scenes } = realisticStory(duration);
    assert.ok(Math.abs(scenes.reduce((total,sc)=>total+sc.duration,0)-duration)<1e-6);
    assert.equal(scenes[0].role,'narrator');
    assert.equal(scenes.at(-1).role,'narrator');
    assert.ok(scenes.slice(1,-1).some(sc=>sc.role==='narrator'));
    let position=0;
    for (const sc of scenes) {
      if(sc.role==='narrator') {
        assert.equal(sc.objects[0].catalogId,'char_gunduz');
        assert.ok(sc.objects[0].params.speaking);
      } else {
        const [actor, gears]=sc.objects;
        assert.equal(actor.catalogId,'char_deniz');
        assert.equal(actor.params.speaking,false);
        assert.equal(gears.catalogId,'prop_gear_train');
        assert.equal(actor.params.timeOffset,gears.params.timeOffset);
        assert.ok(Math.abs(position-gears.params.timeOffset)<1e-6);
        position+=sc.duration*gears.params.timeScale;
      }
    }
  }
});

import { validateRealisticProject } from '../engine/realisticStory.js';
import { actionPose, ACTION_LIBRARY } from '../engine/humanActions.js';
import { activeGroup } from '../engine/captions.js';
import { fitScreen } from '../engine/cinema/screenFraming.js';
import * as T from 'three';

test('reject missing hook, inactive story and third identical shot', () => {
  const project = realisticStory();
  const check = (scenes) => validateRealisticProject({ ...project, scenes });
  const [host, story] = project.scenes;
  assert.equal(check(project.scenes).errors.length, 0);
  assert.ok(check([story, host]).errors.length);
  assert.ok(check([host, { role: 'story' }, host]).warnings.length);
  assert.ok(check([host, { role: 'story' }, host]).errors.length);
  assert.ok(check([host, story, story, story, host]).errors.length);
  for (const name of ['carpentry-demo', 'zeigarnik-v2']) {
    const data = JSON.parse(readFileSync(join(root, 'projects', name, 'spec.json')));
    assert.deepEqual(validateRealisticProject(data), { errors: [], warnings: [] });
  }
});

test('deterministic two-hand targets on seek and custom normalized tracks', () => {
  for (const name of Object.keys(ACTION_LIBRARY)) {
    if (name === 'custom_ik') continue;
    const a = actionPose(name, 0.3);
    const b = actionPose(name, 1.9);
    assert.notDeepEqual(a, b, name);
    assert.deepEqual(a, actionPose(name, 0.3));
    assert.ok([...a.left, ...a.right].every(Number.isFinite));
  }
  const track = [
    { t: 0, pos: [0, 1, 0] },
    { t: 1, pos: [1, 2, 1] },
  ];
  assert.deepEqual(
    actionPose('custom_ik', 1.5, { frequency: 1, leftHandTrack: track, rightHandTrack: track }).left,
    [0.5, 1.5, 0.5],
  );
});

test('studio screen fits a narrow 9:16 camera including rotated corners', () => {
  const screen = new T.Mesh(new T.PlaneGeometry(0.525, 0.33));
  screen.position.set(0.44, 1, -0.36);
  screen.rotation.y = -0.38;
  screen.scale.setScalar(0.86);
  screen.updateMatrixWorld();
  const camera = new T.PerspectiveCamera(41, 9 / 16, 0.08, 180);
  camera.position.set(-0.36, 1.53, 1.64);
  camera.lookAt(0, 1.28, -0.78);
  camera.updateMatrixWorld();
  const corners = fitScreen(screen, camera);
  assert.equal(corners.length, 4);
  for (const p of corners) assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) <= 0.95 && Math.abs(p.z) <= 1);
});

test('active captions preserve word timing and avoid a single trailing word', () => {
  const cue = { start: 0, end: 4, text: 'bir iki üç dört' };
  assert.deepEqual(
    activeGroup(cue, 2.1).words.map((w) => w.text),
    ['üç', 'dört'],
  );
  assert.equal(
    activeGroup(
      {
        ...cue,
        words: [
          { text: 'bir', start: 0 },
          { text: 'iki', start: 0.1 },
        ],
      },
      0.2,
    ).index,
    1,
  );
});

test('packaged HumanActorRig has connected hips, shoulders and named hand sockets', async (t) => {
  const dir = join(root, 'projects', 'actor-test-' + randomUUID());
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  run('new-short', basename(dir), '4', '--style', 'realistic_3d');
  const lib = join(dir, 'lib');
  const three = await import(join(lib, 'three.module.js'));
  const { GLTFLoader } = await import(join(lib, 'engine/vendor/three-addons.js'));
  // No browser required. Stub only image and scan IO.
  t.mock.method(three.TextureLoader.prototype, 'load', () => new three.Texture());
  t.mock.method(three.TextureLoader.prototype, 'loadAsync', async () => new three.Texture());
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async () => ({
    scene: new three.Mesh(new three.SphereGeometry(0.1)),
  }));
  const { HumanActorRig } = await import(join(lib, 'engine/deniz.js'));
  const old = globalThis.document;
  t.after(() => {
    globalThis.document = old;
  });
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
  const rig = new HumanActorRig({ outfit: 'student' });
  await rig.root.userData.rigReady;
  assert.ok(rig.body.getObjectByName('pelvis'));
  assert.equal(rig.body.children.filter((c) => c.name === 'deltoid').length, 2);
  for (const name of ['rightHandSocket', 'leftHandSocket'])
    assert.equal(rig.body.getObjectByName(name), rig[name]);
  for (const action of ['carpentry_saw', 'waiter_serve', 'study_write', 'operate_gears']) {
    rig.applySeatedNarrator(1, { action, seed: 1, lookPitch: 0, lookYaw: 0, energy: 1 });
    const pos = rig.rightHandSocket.getWorldPosition(new three.Vector3());
    assert.ok(Number.isFinite(pos.length()));
    if (action !== 'operate_gears') {
      const pose = actionPose(action, 1);
      const grip = new three.Vector3(...pose.right);
      grip.z += pose.advance ?? 0;
      assert.ok(pos.distanceTo(grip) < 1e-6, action);
    }
  }
});

test('invalid tracks and story mismatches fail at render preflight', () => {
  const scene = {
    role: 'story',
    environment: 'night_rain_street',
    objects: [{ catalogId: 'char_deniz', params: { action: 'study_write' } }],
  };
  const host = { role: 'narrator' };
  const project = { style: 'realistic_3d', scenes: [host, scene, host] };
  assert.match(validateRealisticProject(project).errors.join(), /ortam/);
  scene.objects[0].params.action = 'custom_ik';
  assert.match(validateRealisticProject(project).errors.join(), /rightHandTrack/);
});

test('RMS envelope normalizes speech and preserves silence', async (t) => {
  const dir = join(root, 'projects', 'audio-test-' + randomUUID());
  mkdirSync(dir);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { writeEnvelope } = await import('../.agents/skills/guncut-video-motoru/scripts/envelope.mjs');
  const file = join(dir, 'sample.wav');
  const input = Buffer.alloc(24000);
  for (let i = 0; i < 6000; i++) input.writeInt16LE(i % 2 ? 8000 : -8000, 2 * i);
  execFileSync('ffmpeg', ['-v', 'error', '-f', 's16le', '-ar', '12000', '-ac', '1', '-i', '-', file], {
    input,
  });
  writeEnvelope(file);
  const { fps, levels } = JSON.parse(readFileSync(join(dir, 'voice_envelope.json')));
  assert.equal(fps, 30);
  assert.equal(levels.length, 30);
  assert.equal(levels[0], 1);
  assert.equal(levels.at(-1), 0);
});
