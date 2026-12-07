import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const skills = new URL('skills/', root);
const readme = readFileSync(new URL('README.md', root), 'utf8');

test('all seven BIM skills have distinct names and are linked from the catalog', () => {
  const folders = readdirSync(skills, { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name);
  assert.equal(folders.length, 7);
  for (const name of folders) {
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const content = readFileSync(new URL(name + '/SKILL.md', skills), 'utf8');
    assert.ok(content.startsWith('---\nname: ' + name + '\ndescription: '), name);
    assert.ok(readme.includes('(skills/' + name + '/SKILL.md)'), name);
    assert.match(content, /kriteria lulus/i, name);
    assert.match(content, /(?:uji penerimaan pertama|kasus uji) \(?sintetis/i, name);
  }
});
