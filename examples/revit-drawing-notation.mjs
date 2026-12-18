import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { scaleToMm } from '../src/drawing-to-3d.mjs';
import { readVectorDimension } from '../src/pdf-dimension-evidence.mjs';
import { readVectorNotation } from '../src/pdf-notation-evidence.mjs';
import { applyApprovedRevitWallBatch, prepareRevitWallBatch } from '../src/revit-wall-batch.mjs';
import { revitBatchFixture } from './revit-wall-batch.mjs';
import { writeFixture } from './vector-pdf-fixture.mjs';

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');

export async function demoRevitDrawingNotation(out, { previewOnly = false } = {}) {
  mkdirSync(out, { recursive: true });
  const { input, host, approve, snapshot } = revitBatchFixture();
  const sourceNames = {
    'ARS-101': ['WALL P1-A', 'DETAIL 5/ARS-301', 'GRID B-4', 'LEVEL L02', 'FINISH F-01'],
    'ARS-201': ['P1 BASE +3.50 m', 'P1 TOP +6.20 m'],
    'ARS-301': ['DETAIL ID 5', 'FINISH F-01', 'SHADE #D4C7AD', 'HATCH H-01', 'TEXTURE TX-P1'],
  };
  const trust = new Map();
  for (const [sheet, labels] of Object.entries(sourceNames)) {
    const file = join(out, sheet + '.pdf');
    writeFixture(file, { title: sheet + ' REV 02', labels, footer: '' });
    trust.set(sheet, sha(file));
  }
  const pdfHost = {
    allowedRoot: out,
    verifyAuthorizedSource: source => source.projectId === input.context.projectId && source.revision === '02' &&
      trust.get(source.id) === source.sourceHash,
  };
  const readings = {};
  function read(sheet, index, kind, expected, dimensionTag) {
    const request = {
      file: join(out, sheet + '.pdf'), source: { projectId: input.context.projectId, id: sheet, revision: '02' },
      page: 1, region: [76, 90 + index * 25, 310, 24],
    };
    const result = dimensionTag ? readVectorDimension({ ...request, tag: dimensionTag, decimal: '.' }, pdfHost)
      : readVectorNotation({ ...request, kind: kind === 'finish_schedule' ? 'finish' : kind }, pdfHost);
    assert.equal(result.status, 'candidate_for_review', sheet + ' ' + kind + ': ' + result.reason);
    const { cropPng, ...reading } = result;
    // Witness these generated labels against the known drawing fixture.
    const observed = dimensionTag ? Number((reading.value * scaleToMm[reading.unit]).toPrecision(12)) : reading.value;
    assert.equal(observed, expected, sheet + ' ' + kind);
    writeFileSync(join(out, kind + '.png'), cropPng);
    readings[kind] = reading;
    return reading;
  }
  function withCrop(source, reading) {
    const { sourceHash, cropHash, page, region } = reading.evidence;
    assert.equal(source.id, reading.evidence.source.id);
    assert.equal(source.revision, reading.evidence.source.revision);
    return { ...source, crop: { sourceHash, cropHash, page, region } };
  }

  const trustedWall = input.walls[0];
  const wall = structuredClone(trustedWall);
  for (const [index, kind] of ['tag', 'detail', 'grid', 'level', 'finish'].entries()) {
    const note = kind === 'finish' ? wall.notations.finishes[0] : wall.notations[kind];
    const reading = read('ARS-101', index, kind, note.value);
    note.value = reading.value;
    note.source = withCrop(note.source, reading);
  }
  const detail = read('ARS-301', 0, 'detail_heading', '5');
  wall.notations.detail.target = withCrop(wall.notations.detail.target, detail);

  const section = wall.views.find(view => view.kind === 'section');
  for (const [index, field] of ['base', 'top'].entries()) {
    const observation = section.observations.find(row => row.field === field);
    const reading = read(section.sheet, index, field, observation.value, 'P1 ' + field.toUpperCase());
    Object.assign(observation, { value: reading.value, unit: reading.unit, imageRef: 'sha256:' + reading.evidence.cropHash });
  }

  const legend = snapshot.finishLegend[0];
  legend.source = withCrop(legend.source, read('ARS-301', 1, 'finish_schedule', legend.code));
  const appearance = wall.requirements.layers[0].appearance;
  const color = read('ARS-301', 2, 'graphics_color', appearance.shadedColor.value);
  const hatch = read('ARS-301', 3, 'hatch', 'H-01');
  const texture = read('ARS-301', 4, 'texture', appearance.renderTexture.value.assetId);
  appearance.shadedColor.value = color.value;
  appearance.renderTexture.value.assetId = texture.value;
  for (const [field, reading] of [['shadedColor', color], ['surfacePattern', hatch], ['renderTexture', texture]]) {
    const item = appearance[field];
    item.sources[0] = withCrop(item.sources[0], reading);
  }
  const verifiedWall = structuredClone(wall);
  const verifyOriginal = host.verifyWallEvidence;
  host.verifyWallEvidence = request => isDeepStrictEqual(request.wall, verifiedWall) &&
    verifyOriginal({ ...request, wall: trustedWall });

  const preview = await prepareRevitWallBatch({ ...input, walls: [wall] }, host);
  assert.equal(preview.status, 'preview_only', preview.reason);
  if (previewOnly) return { readings, preview };
  const execution = await applyApprovedRevitWallBatch(approve(preview), host);
  assert.equal(execution.status, 'committed', execution.reason);
  const report = { simulatedRevit: true, readings, preview, execution };
  writeFileSync(join(out, 'hasil-notasi.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = resolve(process.argv[2] ?? './bim-notation-preview');
  const report = await demoRevitDrawingNotation(out);
  console.log(JSON.stringify({ regionsRead: Object.keys(report.readings).length, result: report.execution.status,
    walls: report.execution.applied.length, report: join(out, 'hasil-notasi.json') }));
}
