import test from 'node:test';
import assert from 'node:assert/strict';
import { runBim } from '../src/harness.mjs';

const good = { projectId: 'fixture-a', status: 'Published', sourceId: 'ARS-012', revision: '02' };
const read = { type: 'tool', name: 'read_cde', args: { code: 'ARS-012' } };
function scenario(steps, options = {}) {
  let executions = 0;
  return {
    get executions(){ return executions; },
    run: () => runBim({
      context: { projectId: 'fixture-a' }, request: 'Cek partisi Zona A',
      model: { next: async () => steps.shift() },
      authorize: options.authorize ?? (async () => true),
      tools: {
        read_cde: { mode: 'read', schema: { type: 'object' }, validate: a => a?.code === 'ARS-012',
          execute: async () => { executions++; return options.source ?? good; } },
        edit_model: { mode: 'write', validate: () => true,
          execute: async () => { executions++; throw new Error('unexpected write'); } },
      },
    }),
  };
}
test('draft cites the exact published revision supplied by the tool', async () => {
  const s = scenario([read, { type: 'draft', text: 'Draf partisi ARS-012 Rev.02' }]);
  const out = await s.run(); assert.equal(out.status, 'draft');
  assert.deepEqual(out.evidence, [good]); assert.equal(s.executions, 1);
});
test('conflicting detail can ask for clarification', async () => {
  const out = await scenario([read, { type: 'clarify', text: 'Tinggi di potongan berbeda. Mana yang berlaku?' }]).run();
  assert.equal(out.status, 'needs_clarification');
});
test('WIP and a source for a different project are not passed to the model', async () => {
  for (const source of [{...good,status:'WIP'},{...good,projectId:'fixture-b'}]){
    const out = await scenario([read],{source}).run();
    assert.equal(out.status,'invalid_source'); assert.deepEqual(out.evidence,[]);
  }
});
test('unapproved writes do not execute', async () => {
  const s = scenario([{ type:'tool',name:'edit_model',args:{} }]);
  assert.equal((await s.run()).status,'tool_blocked'); assert.equal(s.executions,0);
});
test('a denied source never reaches the next model step', async () => {
  await assert.rejects(scenario([read],{authorize:async x=>x.action!=='read_source'}).run(),/Akses ditolak/);
});
test('no evidence means no accepted draft', async () => {
  assert.equal((await scenario([{type:'draft',text:'Draf tanpa sumber'}]).run()).status,'needs_evidence');
});

test('profiled harness withholds a readable Published record whose permitted use differs', async () => {
  const { input, host, metadata } = (await import('../examples/contractor-package.mjs')).syntheticPackage();
  const run = () => {
    const steps = [read, { type: 'draft', text: 'Usulan P1' }];
    return runBim({ context: input.context, request: 'Periksa P1', informationHost: host, authorize: () => true,
      model: { next: () => steps.shift() }, tools: {
        read_cde: { mode: 'read', validate: () => true, execute: () => ({ ...good,
          projectId: input.context.projectId, sourceId: 'ARS-101' }) },
      } });
  };
  assert.equal((await run()).status, 'draft');
  metadata.get('ARS-101').suitabilityCode = 'SIM-KOORD';
  assert.deepEqual(await run(), { status: 'invalid_source', evidence: [] });
});
