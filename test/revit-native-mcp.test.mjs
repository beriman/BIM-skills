import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPilotMcp, digest } from '../native-revit/mcp-server.mjs';

test('MCP pilot binds queue creation to the exact local approval and native receipt', async t => {
  const root = await mkdtemp(join(tmpdir(), 'bim-revit-approval-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const handle = createPilotMcp(root);
  let requestId = 0;
  const request = (method, params) => handle({ jsonrpc: '2.0', id: ++requestId, method, params });
  assert.equal((await request('tools/list')).error.code, -32002);
  await request('initialize');
  assert.equal((await request('tools/list')).result.tools.length, 3);

  const payload = JSON.stringify({ schema: 'bim-revit2024-synthetic-v1' });
  const id = digest(payload);
  const envelope = JSON.stringify({ id, payload });
  const tool = (name, args) => request('tools/call', { name, arguments: args });
  const queue = () => tool('queue_revit_pilot', { id });
  await writeFile(join(root, 'preview-' + id + '.json'), envelope);
  assert.equal((await queue()).result.isError, true);
  assert.equal((await tool('revit_pilot_result', { id: '../malicious' })).result.isError, true);
  await writeFile(join(root, 'approve-' + id + '.json'), JSON.stringify({ id }));
  assert.equal((await queue()).result.structuredContent.status, 'queued');
  assert.equal(await readFile(join(root, 'request-' + id + '.json'), 'utf8'), envelope);
  await writeFile(join(root, 'running-' + id + '.json'), envelope);
  assert.equal((await queue()).result.structuredContent.status, 'running');
  await writeFile(join(root, 'receipt-' + id + '.json'), JSON.stringify({ id, status: 'verified' }));
  assert.equal((await queue()).result.structuredContent.status, 'verified');
});