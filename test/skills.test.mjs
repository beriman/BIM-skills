import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import manifest from '../workflows/kontraktor-paket-awal.v1.json' with { type: 'json' };

const root = new URL('../', import.meta.url);
const skills = new URL('skills/', root);
const readme = readFileSync(new URL('README.md', root), 'utf8');
const catalog = readFileSync(new URL('README.md', skills), 'utf8');

test('all BIM skills have distinct names and are linked from the catalog', () => {
  const folders = readdirSync(skills, { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name);
  assert.ok(readme.includes('(skills/README.md)'));
  for (const name of folders) {
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const content = readFileSync(new URL(name + '/SKILL.md', skills), 'utf8').replace(/\r\n/g, '\n');
    assert.ok(content.startsWith('---\nname: ' + name + '\ndescription: '), name);
    assert.ok(catalog.includes('(' + name + '/SKILL.md)'), name);
    assert.match(content, /kriteria lulus/i, name);
    assert.match(content, /(?:uji penerimaan pertama|kasus uji) \(?sintetis/i, name);
  }
});

test('the catalog lists intake and the workflow skills in manifest order', () => {
  const routes = [manifest.skill, ...manifest.stages.map(stage => stage.skill)];
  const sequence = [...catalog.matchAll(/^\| \d+ \| \[[^\]]+\]\(([^)]+)\)/gm)].map(match => 'skills/' + match[1]);
  assert.deepEqual(sequence, routes);
});

test('every skill and both workflow manifests refer to the same ISO 19650 guidance', () => {
  const delivery = JSON.parse(readFileSync(new URL('workflows/bim-delivery.v1.json', root)));
  const policy = manifest.informationManagement;
  assert.deepEqual(delivery.informationManagement, policy);
  assert.equal(policy.reference, 'ISO 19650');
  assert.match(readFileSync(new URL(policy.skill, root), 'utf8'), /name: bim-iso-19650/);
  const guidance = readFileSync(new URL(policy.guidance, root), 'utf8');
  for (const part of [1, 2, 3, 4, 5, 6]) assert.ok(guidance.includes('ISO 19650-' + part + ':'));
  for (const dir of readdirSync(skills, { withFileTypes: true }).filter(d => d.isDirectory())) {
    const text = readFileSync(new URL(dir.name + '/SKILL.md', skills), 'utf8');
    assert.ok(text.includes('(../../' + policy.guidance + ')'), dir.name);
  }
});
