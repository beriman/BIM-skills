import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { cobieView } from '../src/cobie/view.mjs';

const asset = { id: 'FCU-01', elementId: 'U01', type: 'FCU-05', room: 'R-101', level: 'L01',
  systems: ['HVAC', 'AHU'], serial: '00123', installedOn: '2024-12-10', warrantyStart: '2024-12-16',
  warrantyEnd: '2025-12-15', jobs: ['PM-01'], nextServiceOn: '2026-04-15', documents: ['OM-FM'] };
const issue = { code: 'reference_missing', table: 'Component', row: 2, field: 'Type.Name',
  message: 'Cocokkan ejaan dan kapitalisasi dengan Type.Name.' };
const report = { status: 'ready_for_review', version: '3', release: 1, source: 'project',
  project: { id: 'SIM-FASILITAS', area: 'L01', asOf: '2026-04-30', recipient: 'FM', synthetic: true },
  context: { containerId: 'FM-7D', tidpId: 'TIDP-FM', tidpRevision: 'R02', baseline: 'BL-01',
    modelId: 'MEP-MDL', modelRevision: 'R03', air: 'AIR-FM · R03' },
  assets: [asset], counts: { Component: 1, Space: 1, Event: 0 }, issues: [] };

// Run the exported page's actual script without requiring a browser package for node --test.
class Element {
  value = '';
  textContent = '';
  children = [];
  listeners = {};
  setAttribute(key, value) { this[key] = String(value); }
  append(node) { this.children.push(node); }
  replaceChildren() { this.children = []; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  focus() {}
  text() { return [this.textContent, ...this.children.map(c => c.text())].join(' '); }
  fire(type, value) {
    if (value !== undefined) this.value = value;
    this.listeners[type]();
  }
}
const json = html => html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
function open(overrides = {}) {
  const html = cobieView({ ...report, ...overrides });
  const elements = new Map([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => [id, new Element()]));
  const get = id => elements.get(id);
  get('data').textContent = json(html);
  const document = { getElementById: get, createElement: () => new Element() };
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], { document }, { timeout: 2000 });
  return get;
}

test('offline HTML isolates all workbook values and authorizes only its own script and stylesheet', () => {
  const hostile = '</script><script>alert(1)</script><img src=x onerror="alert(2)">&\u2028\u2029';
  const input = { ...report, assets: [{ ...asset, documents: [hostile] }], issues: [{ ...issue, message: hostile }],
    project: { ...report.project, id: hostile }, counts: { [hostile]: 1 } };
  const html = cobieView(input);
  assert.deepEqual(JSON.parse(json(html)), input);
  assert.ok(!html.includes(hostile));
  assert.match(html, /default-src 'none'/);
  assert.doesNotMatch(html, /unsafe-inline|unsafe-eval|\.innerHTML|\.insertAdjacentHTML|\beval\(|<script\s+src=|\bfetch\(/);
  for (const tag of ['script', 'style']) {
    const blocks = [...html.matchAll(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>', 'g'))];
    assert.equal(blocks.length, 1);
    const hash = createHash('sha256').update(blocks[0][1]).digest('base64');
    assert.ok(html.includes(tag + "-src 'sha256-" + hash + "'"));
  }
  const page = open(input);
  for (const id of ['assetDetails', 'title', 'counts', 'issueRows']) assert.ok(page(id).text().includes(hostile));
});

test('the view keeps the comparison context without embedding source registers or export logs', () => {
  const locator = 'private-project-archive/WO-456.pdf';
  const input = { ...report, comparison: true, sources: [{ locator }], operations: [{ locator }],
    context: { ...report.context, exclusions: [{ locator }] } };
  assert.ok(!cobieView(input).includes(locator));
  assert.match(open(input)('context').text(), /Perbandingan dengan proyek 7D.*Elemen yang dikecualikan 1/);
});

test('asset inspection preserves distinct rows, filters exact links and compares against the data date', () => {
  const other = { ...asset, room: 'R-101A', serial: 'A-987', documents: ['OM-R'], nextServiceOn: report.project.asOf };
  const get = open({ assets: [asset, other] });
  assert.match(get('context').text(), /TIDP-FM · R02.*MEP-MDL · R03.*AIR-FM · R03/);
  const box = get('assetDetails');
  assert.match(box.text(), /U01.*00123.*Berakhir.*Lewat jadwal.*FCU-05.*HVAC.*AHU.*R-101.*L01.*PM-01.*OM-FM/);
  const list = get('assetList');
  list.children[1].fire('click');
  assert.equal(list.children[1]['aria-pressed'], 'true');
  assert.match(box.text(), /A-987/);
  assert.doesNotMatch(box.text(), /Lewat jadwal/);
  list.children[0].fire('click');
  const links = box.children.at(-1).children;
  links.find(link => link.text().includes('Space')).children[1].children[0].fire('click');
  assert.equal(list.children.length, 1);
  assert.match(get('related').text(), /Space · R-101/);
  get('assetSearch').fire('input', '987');
  assert.match(box.text(), /Tidak ada aset/);
  get('assetClear').fire('click');
  assert.equal(list.children.length, 2);
  get('assetSearch').fire('input', 'pm-01  om-r');
  assert.match(box.text(), /A-987/);
});

test('large reports search across pages and combine a worksheet filter with issue terms', () => {
  const assets = Array.from({ length: 40 }, (_, i) => ({ ...asset, id: 'A-' + i }));
  const issues = Array.from({ length: 35 }, (_, i) => ({ ...issue, row: i + 2 }));
  issues.push({ ...issue, table: 'Space', row: 36 });
  const get = open({ assets, issues, status: 'needs_clarification', context: null, project: null, source: 'csv' });
  assert.equal(get('review').hidden, false);
  assert.doesNotMatch(get('assetDetails').text(), /Lewat jadwal|Berakhir/);
  get('assetNext').fire('click');
  assert.match(get('assetDetails').text(), /A-10/);
  get('assetSearch').fire('input', 'a-39');
  assert.match(get('assetDetails').text(), /A-39/);
  get('issueNext').fire('click');
  assert.equal(get('issueRows').children.length, 6);
  get('sheetFilter').fire('change', 'Component');
  get('issueSearch').fire('input', '36 TYPE.NAME reference_missing');
  assert.equal(get('issueRows').children.length, 1);
  assert.match(get('issueRows').text(), /Component 36 Type.Name Cocokkan/);
  get('issueClear').fire('click');
  assert.equal(get('issueRows').children.length, 30);
});

test('COBie 2.4 labels Floor correctly and handles empty registers and missing context', () => {
  const profile = { source: 'xlsx', version: '2.4', release: null, project: null, context: null };
  const multiple = open({ ...profile, assets: [{ ...asset, room: 'R-101, R-102' }, asset] });
  assert.match(multiple('assetDetails').text(), /Lantai · Floor/);
  const rooms = multiple('assetDetails').children.at(-1).children.find(link => link.text().includes('Space'));
  rooms.children[1].children[0].fire('click');
  assert.equal(multiple('assetList').children.length, 2);
  const get = open({ ...profile, assets: [], counts: {} });
  assert.equal(get('legacy').hidden, false);
  assert.equal(get('issueTools').hidden, true);
  assert.match(get('assetDetails').text(), /Tidak ada aset/);
  assert.match(get('noIssues').text(), /Tidak ada temuan/);
  assert.match(get('context').text(), /XLSX.*COBie 2\.4/);
  assert.doesNotMatch(get('context').text(), /null|Rilis|undefined/);
});

test('the local receiver comparison is labeled as counts, keeping the AIM identifier separate from the tag', () => {
  const get = open({ importCheck:{ expected:2, received:2, matched:1 }, assets:[{ ...asset, assetIdentifier:'AIM-A', tagNumber:'TAG-A' }] });
  assert.match(get('context').text(),/Hasil impor lokal 1 dari 2 aset cocok.*Baris dari pengelola 2/);
  assert.match(get('assetDetails').text(),/ID aset AIM-A.*Tag TAG-A/);
  get('assetSearch').fire('input','AIM-A');
  assert.equal(get('assetList').children.length,1);
});
