// node --test scripts/realistic-3d.test.mjs
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  assert.match(read('scene.js'), /catalogId: 'char_deniz'/);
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
