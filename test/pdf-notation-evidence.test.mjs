import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { demoRevitDrawingNotation } from '../examples/revit-drawing-notation.mjs';
import { writeFixture } from '../examples/vector-pdf-fixture.mjs';
import { readVectorNotation } from '../src/pdf-notation-evidence.mjs';

const poppler = ['pdftotext', 'pdftoppm'].every(cmd => spawnSync(cmd, ['-v']).status === 0);
const options = { skip: !poppler && 'Poppler CLI required to read vector PDF regions.' };

function directory(t) {
  const dir = mkdtempSync(join(tmpdir(), 'bim-notation-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('the PDF demo resolves drawing callout and finish, then uses witnessed notation in the Revit simulation', options, async t => {
  const dir = directory(t);
  const report = await demoRevitDrawingNotation(dir);
  const operation = report.preview.payload.operations[0];
  assert.equal(report.simulatedRevit, true);
  assert.equal(report.execution.status, 'committed');
  assert.equal(operation.notations.tag.value, 'P1-A');
  assert.equal(operation.notations.detail.target.locator, '5/ARS-301');
  assert.equal(operation.notations.detail.target.crop.cropHash, report.readings.detail_heading.evidence.cropHash);
  assert.equal(operation.notations.finishes[0].legend.crop.cropHash, report.readings.finish_schedule.evidence.cropHash);
  assert.equal(operation.geometry.baseOffsetMm, 100);
  assert.equal(operation.geometry.heightMm, 2700);
  assert.equal(report.readings.graphics_color.value, '#D4C7AD');
  assert.equal(report.readings.texture.value, 'TX-P1');
  assert.equal(report.readings.hatch.value, 'H-01');
  assert.equal(Object.keys(report.readings).length, 12);
  assert.ok(existsSync(join(dir, 'graphics_color.png')));
});

test('duplicate, ambiguous and missing vector labels are held for review', options, t => {
  const dir = directory(t);
  const file = join(dir, 'sheet.pdf');
  const host = { allowedRoot: dir, verifyAuthorizedSource: () => true };
  const request = { file, source: { id: 'ARS-101', projectId: 'DEMO', revision: '02' },
    page: 1, region: [70, 90, 310, 70], kind: 'detail' };
  writeFixture(file, { labels: ['DETAIL 5/ARS-301', 'DETAIL 6/ARS-301'] });
  assert.equal(readVectorNotation(request, host).reason, 'multiple_candidate_notations');
  writeFixture(file, { labels: ['DETAIL 5'] });
  assert.equal(readVectorNotation(request, host).reason, 'ambiguous_notation');
  assert.equal(readVectorNotation({ ...request, kind: 'finish' }, host).reason, 'notation_label_not_found');
  writeFixture(file, { blank: true });
  assert.equal(readVectorNotation(request, host).reason, 'no_vector_text_in_crop');
});

test('the pilot refuses reading vector labels from an unapproved PDF source', options, t => {
  const dir = directory(t);
  const file = join(dir, 'sheet.pdf');
  writeFixture(file, { labels: ['WALL P1-A'] });
  const result = readVectorNotation({ file, source: { id: 'ARS-101', projectId: 'DEMO', revision: '02' },
    page: 1, region: [70, 90, 310, 26], kind: 'tag' }, { allowedRoot: dir, verifyAuthorizedSource: () => false });
  assert.equal(result.reason, 'source_not_authorized');
  assert.equal(result.cropPng, undefined);
});

test('bare tags and stacked callouts in selected vector bubbles retain exact values', options, t => {
  const dir = directory(t);
  const file = join(dir, 'sheet.pdf');
  const host = { allowedRoot: dir, verifyAuthorizedSource: () => true };
  const request = { file, source: { id: 'ARS-101', projectId: 'DEMO', revision: '02' },
    page: 1, region: [70, 90, 310, 70] };
  writeFixture(file, { labels: ['P1-A'] });
  assert.equal(readVectorNotation({ ...request, kind: 'tag', layout: 'bare' }, host).value, 'P1-A');
  writeFixture(file, { labels: ['5', 'ARS-301'] });
  const result = readVectorNotation({ ...request, kind: 'detail', layout: 'stacked' }, host);
  assert.equal(result.value, '5/ARS-301');
  assert.equal(result.literal, '5\nARS-301');
  writeFixture(file, { labels: ['DINDING P1-A'] });
  assert.equal(readVectorNotation({ ...request, kind: 'tag', label: 'DINDING' }, host).value, 'P1-A');
});
