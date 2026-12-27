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
  assert.deepEqual(resolveCast('cinema',{role:'narrator'}).objects,[]);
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
