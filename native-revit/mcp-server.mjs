import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, link, unlink } from 'node:fs/promises';
import { join, resolve, isAbsolute } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { demoRevitDrawingNotation } from '../examples/revit-drawing-notation.mjs';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const empty = { type: 'object', additionalProperties: false };
const namedId = { ...empty, properties: { id: { type: 'string', pattern: '^[0-9a-f]{64}$' } }, required: ['id'] };
const tools = [
  { name: 'preview_revit_pilot', description: 'Read generated PDF evidence and prepare one synthetic Revit 2024 wall.', inputSchema: empty },
  { name: 'queue_revit_pilot', description: 'Queue the approved synthetic batch on this local Windows workstation.', inputSchema: namedId },
  { name: 'revit_pilot_result', description: 'Read the native Revit receipt for this batch.', inputSchema: namedId,
    annotations: { readOnlyHint: true } },
];

async function readJson(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function createOnce(path, value) {
  const staging = path + '.' + randomUUID() + '.tmp';
  const handle = await open(staging, 'wx');
  try { await handle.writeFile(value); } finally { await handle.close(); }
  // Hard-link publication is atomic and cannot replace another queue item.
  try { await link(staging, path); }
  finally { await unlink(staging); }
}

function bitmap() {
  const width = 8, height = 8, bytes = Buffer.alloc(54 + width * height * 3);
  bytes.write('BM');
  bytes.writeUInt32LE(bytes.length, 2);
  bytes.writeUInt32LE(54, 10);
  bytes.writeUInt32LE(40, 14);
  bytes.writeInt32LE(width, 18);
  bytes.writeInt32LE(height, 22);
  bytes.writeUInt16LE(1, 26);
  bytes.writeUInt16LE(24, 28);
  for (let y = 0; y < height; y++) {
    const color = y < 4 ? [150, 183, 214] : [85, 116, 143];
    for (let x = 0; x < width; x++) bytes.set(color, 54 + (y * width + x) * 3);
  }
  return bytes;
}

export async function prepareNativePilot(root) {
  const run = join(root, 'evidence-' + randomUUID());
  const report = await demoRevitDrawingNotation(run, { previewOnly: true });
  const wall = report.preview.payload.operations[0];
  const appearance = wall.specificationChecks.layers[0].appearance;
  const texture = bitmap();
  const textureHash = digest(texture);
  await createOnce(join(root, textureHash + '.bmp'), texture).catch(async error => {
    if (error.code !== 'EEXIST' || digest(await readFile(join(root, textureHash + '.bmp'))) !== textureHash) throw error;
  });
  const source = Object.entries(report.readings).map(([id, row]) => ({
    token: id, sheet: row.evidence.source.id, revision: row.evidence.source.revision,
    literal: row.literal, sourceHash: row.evidence.sourceHash, cropHash: row.evidence.cropHash,
  }));
  const payload = JSON.stringify({
    schema: 'bim-revit2024-synthetic-v1',
    mark: wall.key, geometry: wall.geometry, side: wall.specificationChecks.exteriorSide.value,
    layers: wall.specificationChecks.layers.map(layer => ({
      function: layer.function, thicknessMm: layer.thicknessMm, properties: layer.materialProperties,
    })),
    parameters: wall.specificationChecks.parameters.map(({ key, value }) => ({ key, value: String(value) })),
    shadedColor: appearance.find(item => item.field === 'shadedColor').value,
    patternColor: appearance.find(item => item.field === 'surfacePattern').value.color,
    texture: { ...appearance.find(item => item.field === 'renderTexture').value, sha256: textureHash },
    source,
  });
  const id = digest(payload);
  await createOnce(join(root, 'preview-' + id + '.json'), JSON.stringify({ id, payload })).catch(async error => {
    if (error.code !== 'EEXIST') throw error;
    await loadPreview(root, id);
  });
  return { id, source, evidenceDirectory: run, textureHash, wall: JSON.parse(payload) };
}

const validId = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);

async function loadPreview(root, id) {
  if (!validId(id)) throw new Error('Invalid batch ID');
  const preview = await readJson(join(root, 'preview-' + id + '.json'));
  if (!preview || preview.id !== id || typeof preview.payload !== 'string' || digest(preview.payload) !== id) {
    throw new Error('Preview missing or hash mismatch');
  }
  return preview;
}

async function queue(root, id) {
  const preview = await loadPreview(root, id);
  const approval = await readJson(join(root, 'approve-' + id + '.json'));
  if (approval?.id !== id) throw new Error('Local approval for this exact preview is missing');
  const result = await readJson(join(root, 'receipt-' + id + '.json'));
  if (result) return result;
  if (await readJson(join(root, 'running-' + id + '.json'))) return { id, status: 'running' };
  await createOnce(join(root, 'request-' + id + '.json'), JSON.stringify(preview)).catch(error => {
    if (error.code !== 'EEXIST') throw error;
  });
  return { id, status: 'queued' };
}

export function createPilotMcp(root) {
  let initialized = false;
  return async request => {
    const { id, method, params = {} } = request ?? {};
    if (request?.jsonrpc !== '2.0' || typeof method !== 'string') {
      return { jsonrpc: '2.0', id: id ?? null, error: { code: -32600, message: 'Invalid request' } };
    }
    if (id === undefined) return;
    const respond = result => ({ jsonrpc: '2.0', id, result });
    if (method === 'initialize') {
      initialized = true;
      return respond({ protocolVersion: '2025-03-26', capabilities: { tools: {} },
        serverInfo: { name: 'bim-revit-pilot', version: '0.1.0' } });
    }
    if (method === 'ping') return respond({});
    if (!initialized) return { jsonrpc: '2.0', id, error: { code: -32002, message: 'Server not initialized' } };
    if (method === 'tools/list') return respond({ tools });
    if (method !== 'tools/call') return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } };
    try {
      const args = params.arguments ?? {};
      const tool = tools.find(item => item.name === params.name);
      if (!tool) throw new Error('Unknown tool');
      const expected = params.name === 'preview_revit_pilot' ? [] : ['id'];
      if (Object.keys(args).length !== expected.length || expected.some(key => !Object.hasOwn(args, key))) {
        throw new Error('Unexpected tool arguments');
      }
      let result;
      if (params.name === 'preview_revit_pilot') result = await prepareNativePilot(root);
      else if (!validId(args.id)) throw new Error('Invalid batch ID');
      else if (params.name === 'queue_revit_pilot') result = await queue(root, args.id);
      else result = await readJson(join(root, 'receipt-' + args.id + '.json')) ?? { id: args.id, status: 'pending' };
      return respond({ content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result });
    } catch (error) {
      return respond({ isError: true, content: [{ type: 'text', text: error.message }] });
    }
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rootArg = process.env.BIM_REVIT_PILOT_DIR;
  if (!rootArg || !isAbsolute(rootArg)) throw new Error('Set BIM_REVIT_PILOT_DIR to a private absolute directory');
  const root = resolve(rootArg);
  await mkdir(root, { recursive: true });
  if (process.argv[2] === '--approve') {
    const { id } = await loadPreview(root, process.argv[3]);
    await createOnce(join(root, 'approve-' + id + '.json'), JSON.stringify({ id }));
  } else {
    const handle = createPilotMcp(root);
    for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
      let response;
      try { response = await handle(JSON.parse(line)); }
      catch { response = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }; }
      if (response) process.stdout.write(JSON.stringify(response) + '\n');
    }
  }
}