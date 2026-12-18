import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const server = fileURLToPath(new URL('./mcp-server.mjs', import.meta.url));
const child = spawn(process.execPath, [server], { stdio: ['pipe', 'pipe', 'inherit'], env: process.env });
const output = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
let nextId = 0;
async function rpc(method, params) {
  const id = ++nextId;
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  const line = await output.next();
  assert.equal(line.done, false);
  const reply = JSON.parse(line.value);
  assert.equal(reply.id, id);
  assert.equal(reply.error, undefined);
  return reply.result;
}

try {
  const negotiated = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {},
    clientInfo: { name: 'BIM-skills pilot smoke', version: '0.1.0' } });
  assert.equal(negotiated.protocolVersion, '2025-03-26');
  child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  const catalog = await rpc('tools/list', {});
  assert.equal(catalog.tools.length, 3);
  const tool = (name, args = {}) => rpc('tools/call', { name, arguments: args });
  if (process.argv[2] === '--status') {
    const status = await tool('revit_pilot_result', { id: process.argv[3] });
    assert.equal(status.isError, undefined, status.content[0].text);
    console.log(JSON.stringify(status.structuredContent, null, 2));
  } else {
    assert.equal(process.argv[2], '--approve-synthetic', 'Pass --approve-synthetic for this local approved test.');
    const preview = await tool('preview_revit_pilot');
    assert.equal(preview.isError, undefined, preview.content[0].text);
    const { id, source } = preview.structuredContent;
    assert.equal(source.length, 12);
    const denied = await tool('queue_revit_pilot', { id });
    assert.equal(denied.isError, true);
    assert.match(denied.content[0].text, /approval/);
    execFileSync(process.execPath, [server, '--approve', id], { stdio: 'inherit', env: process.env });
    const queued = await tool('queue_revit_pilot', { id });
    assert.equal(queued.structuredContent?.status, 'queued', queued.content[0].text);
    console.log(JSON.stringify({ id, status: 'queued', regionsRead: source.length }, null, 2));
  }
} finally { child.stdin.end(); }