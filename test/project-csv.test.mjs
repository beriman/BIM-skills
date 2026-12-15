import test from 'node:test';
import assert from 'node:assert/strict';
import sample from '../examples/proyek-bim.json' with { type: 'json' };
import { parseCsv } from '../src/bim-registers.mjs';
import { evaluateProject } from '../src/project/evaluate.mjs';
import { projectCSVs } from '../src/project/csv.mjs';

const common = ['temuan.csv', 'sumber.csv'];
const teams = ['tidp-01.csv', 'tidp-02.csv', 'tidp-03.csv', 'tidp-04.csv', 'tidp-05.csv'];
const planning = ['tidp.csv', ...teams, 'midp.csv', 'perubahan-midp.csv'];
const technical = {
  '4D': ['4d-jadwal.csv'], '5D': ['5d-biaya.csv', '5d-alokasi.csv'],
  '6D': ['6d-karbon.csv', '6d-energi.csv'], '7D': ['7d-aset.csv'],
};
function records(files, name) {
  const [header, ...data] = parseCsv(files[name]);
  return data.map(row => Object.fromEntries(header.map((key, index) => [key, row[index]])));
}

test('project CSVs are deterministic UTF-8 BOM tables with project, revision and data-date trace', async () => {
  const report = await evaluateProject(sample);
  const before = structuredClone(report);
  const files = projectCSVs(report);
  assert.deepEqual(report, before);
  assert.deepEqual(projectCSVs(report), files);
  const expected = [...common, ...planning, ...Object.values(technical).flat(), 'elemen.csv', 'nilai-progres.csv'];
  assert.deepEqual(Object.keys(files).sort(), expected.sort());
  for (const [name, csv] of Object.entries(files)) {
    assert.ok(csv.startsWith('\uFEFF') && csv.endsWith('\r\n'), name);
    assert.doesNotMatch(csv.replaceAll('\r\n', ''), /[\r\n]/);
    const [header, ...data] = parseCsv(csv);
    assert.equal(new Set(header).size, header.length, name);
    assert.ok(data.every(row => row.length === header.length), name);
    for (const row of records(files, name)) {
      assert.equal(row['ID proyek'], sample.project.id);
      assert.equal(row['Tanggal data'], sample.project.asOf);
      assert.equal(row['Status paket'], 'ready_for_review');
      assert.equal(row['Mode proyek'], 'Latihan');
      assert.equal(row['Revisi standar'], sample.policy.revision);
    }
  }
  assert.deepEqual(records(files, 'temuan.csv'), []);
  assert.ok(parseCsv(files['temuan.csv'])[0].includes('Tindak lanjut'));
  const sources = records(files, 'sumber.csv');
  assert.equal(sources.length, report.sources.length);
  assert.equal(sources.find(row => row.Kunci === 'MODEL').Revisi, sample.model.revision);
  const all = records(files, 'tidp.csv');
  const split = teams.flatMap(name => {
    const rows = records(files, name);
    assert.equal(new Set(rows.map(row => row.Tim)).size, 1);
    return rows;
  });
  assert.deepEqual(new Set(split), new Set(all));
  assert.equal(split.length, all.length);
  assert.equal(records(files, 'midp.csv')[0]['Baseline MIDP'], 'MIDP-R02');
  const change = records(files, 'perubahan-midp.csv').find(row => row['ID kontainer'] === 'FM-7D');
  assert.equal(change['Pergeseran (hari)'], '2');
  assert.ok(change['Alasan perubahan']);
});

test('4D–7D exports preserve numeric signs, independent totals, QTO and element links', async () => {
  const files = projectCSVs(await evaluateProject(sample));
  const activity = records(files, '4d-jadwal.csv').find(row => row['ID aktivitas'] === 'A230');
  assert.equal(activity['Pendahulu FS'], 'A220 FS+0');
  assert.equal(activity['Selisih (poin persentase)'], '-10');
  assert.equal(activity['Bukti progres'], 'SITE');
  const costs = records(files, '5d-biaya.csv');
  assert.equal(costs[0]['ID elemen'], 'P1 | P2');
  assert.equal(costs[0]['Revisi model'], 'R02');
  assert.equal(costs[0]['ID keluaran'], 'QS-5D');
  assert.equal(costs[0]['ID TIDP'], 'TIDP-QS');
  assert.equal(costs[0]['Revisi TIDP'], 'R02');
  assert.equal(costs[0]['Sumber tarif'], 'RATE');
  assert.equal(costs[0]['Model − BoQ'], '0');
  assert.equal(costs.at(-1)['Total kontrak'], '6739200');
  assert.equal(costs.at(-1)['Total estimasi'], '7020000');
  assert.equal(costs.at(-1)['Total selisih'], '280800');
  for (const name of ['5d-biaya.csv', '5d-alokasi.csv', 'elemen.csv']) {
    assert.equal(records(files, name).reduce((sum, row) => sum + Number(row.Estimasi), 0), 7020000, name);
  }
  assert.equal(records(files, '6d-karbon.csv').at(-1)['Total kgCO2e'], '606.528');
  assert.equal(records(files, '6d-energi.csv')[0]['EUI (kWh/m²/tahun)'], '115');
  const element = records(files, 'elemen.csv').find(row => row['ID elemen'] === 'P1');
  assert.equal(element['Volume (m³)'], '1.5552');
  assert.equal(element['Luas (m²)'], '12.96');
  assert.equal(element['ID aktivitas'], 'A220');
  assert.equal(element['Item BoQ'], 'AR-014');
  assert.equal(element.kgCO2e, '279.936');
  assert.equal(element['ID aset'], 'PT-L02-01');
  const asset = records(files, '7d-aset.csv').find(row => row['ID aset'] === element['ID aset']);
  assert.equal(asset['Mode aset'], 'planning');
  assert.equal(asset.Terpasang, '');
  assert.equal(asset['Servis berikutnya'], '2027-02-28');
  assert.equal(records(files, 'nilai-progres.csv')[0]['Tercatat − rencana'], '-216000');
});

test('only the selected stages and their dependencies get files, team labels never form paths', async () => {
  const input = structuredClone(sample);
  input.planning.plans[0].team = input.planning.expectedTeams[0] = '../../Tim/ars';
  const choices = { TIDP: ['tidp.csv', ...teams], MIDP: planning, ...technical };
  for (const [stage, names] of Object.entries(choices)) {
    const files = projectCSVs(await evaluateProject(input, { stage }));
    const expected = [...common, ...names, ...(technical[stage] ? ['elemen.csv'] : [])];
    assert.deepEqual(Object.keys(files).sort(), expected.sort());
    if (stage === 'TIDP') assert.ok(teams.some(name => files[name].includes('../../Tim/ars')));
    if (technical[stage]) {
      const row = records(files, names[0])[0];
      assert.equal(row['Baseline MIDP'], '');
      assert.equal(row['Status tahap'], 'ready_for_review');
    }
  }
});

test('disputed 5D items retain review evidence without a total, allocations or downstream values', async () => {
  const input = structuredClone(sample);
  input.cost.items[0].quantity = 22.96;
  const files = projectCSVs(await evaluateProject(input));
  const issue = records(files, 'temuan.csv').find(row => row['Kode temuan'] === 'boq_quantity_mismatch');
  assert.equal(issue.Tahap, '5D');
  assert.equal(issue.Rujukan, 'AR-014');
  assert.match(issue['Tindak lanjut'], /QS/);
  const costs = records(files, '5d-biaya.csv');
  assert.equal(costs[0]['Status tahap'], 'needs_clarification');
  assert.equal(costs[0]['Model − BoQ'], '-1.36');
  assert.equal(costs[0].Estimasi, '');
  assert.ok(costs.every(row => !row['Total estimasi'] && row['Jenis baris'] !== 'Total'));
  assert.equal(files['nilai-progres.csv'], undefined);
  for (const name of ['5d-alokasi.csv', '6d-karbon.csv', '6d-energi.csv']) assert.deepEqual(records(files, name), []);
  assert.ok(records(files, 'elemen.csv').every(row => row.Estimasi === '' && row['Status 6D'] === 'blocked'));
  assert.equal(records(files, '7d-aset.csv')[0]['Status tahap'], 'ready_for_review');
});

test('blocked reports have headers and usable issues even without a project or model', async () => {
  const files = projectCSVs(await evaluateProject(null));
  assert.equal(records(files, 'temuan.csv')[0]['Kode temuan'], 'project_incomplete');
  assert.equal(files['nilai-progres.csv'], undefined);
  assert.equal(files['elemen.csv'], undefined);
  for (const name of Object.keys(files).filter(n => n !== 'temuan.csv')) {
    assert.equal(parseCsv(files[name]).length, 1, name);
  }
  const input = structuredClone(sample);
  input.performance.energy.areaM2 = 0;
  const partial = projectCSVs(await evaluateProject(input, { stage: '6D' }));
  const carbon = records(partial, '6d-karbon.csv');
  assert.ok(carbon.length && carbon.every(row => row['Total kgCO2e'] === '' && row['Status tahap'] === 'needs_clarification'));
  assert.deepEqual(records(partial, '6d-energi.csv'), []);
});

test('an unreported percentage stays empty, including weighted progress, while explicit zero survives', async () => {
  const input = structuredClone(sample);
  const last = input.schedule.activities.at(-1);
  delete last.actualPct;
  delete last.actualSource;
  const files = projectCSVs(await evaluateProject(input));
  const activity = records(files, '4d-jadwal.csv').find(row => row['ID aktivitas'] === last.id);
  assert.equal(activity['Rencana (%)'], '0');
  assert.equal(activity['Aktual (%)'], '');
  const value = records(files, 'nilai-progres.csv')[0];
  assert.equal(value['Nilai rencana'], '4320000');
  assert.equal(value['Nilai progres tercatat'], '');
  assert.equal(value['Tercatat − rencana'], '');
});

test('unsupported quantities stay empty, and scope exclusions retain their evidence', async () => {
  const input = structuredClone(sample);
  delete input.model.walls;
  input.model.mode = 'quantities';
  input.model.elements = [12.96, 8.64, 6.48].map((area_m2, i) =>
    ({ id: 'P' + (i + 1), type: 'P-120', area_m2, locator: 'Baris ' + (i + 1) }));
  input.cost.items.pop();
  input.assets.rows.pop();
  const exclusion = { elementId: 'P3', reason: 'Di luar lingkup', source: 'EIR' };
  for (const [stage, key, name] of [['5D', 'cost', '5d-alokasi.csv'], ['7D', 'assets', '7d-aset.csv']]) {
    input[key].exclusions = [exclusion];
    const files = projectCSVs(await evaluateProject(input, { stage }));
    const element = records(files, 'elemen.csv').at(-1);
    assert.equal(element['Lokasi bukti'], 'Baris 3');
    assert.equal(element['Volume (m³)'], '');
    const omitted = records(files, name).at(-1);
    assert.equal(omitted['ID elemen'], 'P3');
    assert.equal(omitted['Jenis baris'], 'Pengecualian');
    assert.equal(omitted['Alasan pengecualian'], exclusion.reason);
    assert.equal(omitted['Bukti pengecualian'], exclusion.source);
  }
});

test('CSV guards text formulas after spaces, tabs and invisible prefixes and escapes embedded delimiters', async () => {
  const report = await evaluateProject(sample, { stage: 'TIDP' });
  const unsafe = ['=1+1', ' +2', '-3', '\t@A1', ' \t=1', '\r=1', '\n=1', '\u200B=1', '\uFEFF＋1', '＝2', '\t2'];
  const literal = 'Dokumen "A", zona 2; catatan\r\nlanjutan';
  report.issues = [...unsafe, literal].map(message => ({ stage: 'TIDP', id: 'ARS', code: 'review', message }));
  report.stages.TIDP.rows[0].dependsOn = ['@A1', 'ARS-DRW'];
  const files = projectCSVs(report);
  const issues = records(files, 'temuan.csv');
  for (const [i, value] of unsafe.entries()) assert.equal(issues[i]['Tindak lanjut'], "'" + value);
  assert.equal(issues.at(-1)['Tindak lanjut'], literal);
  assert.ok(files['temuan.csv'].includes('"Dokumen ""A"", zona 2; catatan\r\nlanjutan"'));
  assert.equal(records(files, 'tidp.csv')[0].Pendahulu, "'@A1 | ARS-DRW");
});
