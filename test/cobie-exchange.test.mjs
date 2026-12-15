import assert from 'node:assert/strict';
import { test } from 'node:test';
import sample from '../examples/proyek-aset.json' with { type:'json' };
import planning from '../examples/proyek-bim.json' with { type:'json' };
import { gridOf, sheetNames } from '../src/cobie/schema.mjs';
import { reviewExchange } from '../src/cobie/review.mjs';
import { validateV3 } from '../src/cobie/validate.mjs';

const local = projectInput => reviewExchange({ projectInput, source:'project' });
const incoming = (grids, projectInput, version) => reviewExchange({ grids, projectInput, version, source:'csv' });
const original = structuredClone(sample);
const { tables } = await local(sample);
const projectRow = (p, id) => p.planning.plans.flatMap(plan => plan.rows).find(r => r.id === id);
const codes = result => result.report.issues.map(row => row.code);
const change = async mutate => {
  const project = structuredClone(sample);
  mutate(project);
  return local(project);
};

test('COBie V3 maps the installed units and source lineage without copying costs or changing the input', async () => {
  const { report } = await local(sample);
  assert.deepEqual(sample, original);
  assert.deepEqual(Object.keys(tables), sheetNames);
  assert.equal(sheetNames.length, 19);
  assert.equal(report.status, 'ready_for_review');
  assert.deepEqual(report.issues, []);
  assert.equal(report.informationManagement.accepted, false);
  assert.equal(report.informationManagement.cdeState, null);
  assert.deepEqual(report.operations, []);
  assert.equal(report.context.baseline, 'MIDP-FM-R03');
  assert.equal(report.context.tidpRevision, 'R03');
  assert.equal(report.context.tidpId, 'TIDP-FM');
  assert.equal(report.context.milestone, 'M2');
  assert.equal(report.context.modelRevision, 'R03');
  assert.equal(report.counts.Document, 10);
  assert.equal(tables.Document.every(row => row.Reference === 'n/a' && row.Description.includes('R03')), true);
  assert.equal(tables.Instruction[0].Status, 'IFC4');
  assert.equal(String(tables.Type[0].WarrantyDurationParts), '12');
  assert.deepEqual(report.assets.map(a => [a.id,a.elementId,a.type,a.room,a.systems,a.warrantyEnd,a.nextServiceOn]), [
    ['FCU-01','U01','FCU-05','R-101',['HVAC-01'],'2025-12-15','2026-04-15'],
    ['FCU-02','U02','FCU-05','R-102',['HVAC-01'],'2026-12-15','2026-04-30'],
  ]);
  assert.ok(report.assets.every(a => a.documents.length === 5));
  const keys = report.sources.map(r => r.key);
  for (const key of ['AIR','EIR','BEP','MODEL','QA','COB','SITE','OM','WARRANTY','CX','WO','TIDP-MEP','TIDP-FM','TR']) {
    assert.ok(keys.includes(key), key);
  }
  assert.ok(!keys.includes('RATE'));
});

test('COBie V3 holds back planning, stale revisions, unconfirmed predecessors and conflicting evidence', async () => {
  assert.ok(codes(await local(planning)).includes('installed_required'));
  for (const [code, mutation] of [
    ['midp_source_mismatch', p => { p.planning.midp.sources[1].revision = 'R02'; }],
    ['profile_source', p => { p.cobie.metadataRevision = 'R01'; }],
    ['profile_source', p => { p.sources.find(s => s.key === 'COB').currentForPurpose = false; }],
    ['profile_source', p => { p.sources.find(s => s.key === 'COB').suitabilityCode = 'tidak-berlaku'; }],
    ['delivery_mismatch', p => { p.cobie.modelRevision = 'R01'; }],
    ['delivery_mismatch', p => { projectRow(p,'FM-7D').format = 'COBie V3.9 PDF'; }],
    ['delivery_mismatch', p => { projectRow(p,'FM-7D').format = 'COBie V3 Release 2 XLSX'; }],
    ['delivery_unconfirmed', p => {
      const prior = projectRow(p,'MEP-4D');
      delete prior.actual;
      delete prior.actualSource;
      Object.assign(projectRow(p,'FM-7D'), { actual:'2026-04-30', actualSource:'TR' });
    }],
    ['installation_progress_conflict', p => { p.assets.rows[1].installedOn = '2024-12-10'; }],
    ['asset_serial_missing', p => { p.assets.rows[0].serial = 'n/a'; }],
    ['asset_mapping', p => { p.cobie.bindings[0].elementId = 'U02'; }],
    ['asset_unexpected', p => { p.cobie.bindings.push({ ...p.cobie.bindings[0], assetId:'OUT' }); }],
    ['binding_duplicate', p => { p.cobie.bindings[1].assetIdentifier = 'aim-fcu-01'; }],
    ['binding_duplicate', p => { p.cobie.bindings[1].tagNumber = 'FCU-01'; }],
    ['binding_invalid', p => { p.cobie.bindings[0].resource = 'N/A'; }],
    ['export_before_data', p => { p.cobie.instruction.ExportDateTime = '2026-04-29'; }],
    ['document_conflict', p => { p.sources.find(s => s.key === 'SITE').id = 'OM-FCU'; }],
    ['document_source', p => { p.cobie.documents[0].file = 'n/a'; }],
    ['document_source', p => { p.cobie.documents[0].revision = 'R01'; }],
    ['document_unmapped', p => { p.cobie.documents.pop(); }],
    ['measurement_missing', p => { delete p.cobie.tables.Facility[0].Latitude; }],
  ]) {
    const result = await change(mutation);
    assert.ok(codes(result).includes(code), code + ' → ' + codes(result));
    assert.equal(result.tables, null);
    assert.equal(result.report.status, 'needs_clarification');
  }
});

test('COBie V3 excludes unrelated sources even when used by another task team', async () => {
  const result = await change(p => { projectRow(p,'MEP-5D').actualSource = 'RATE'; });
  assert.equal(result.report.status, 'ready_for_review');
  assert.ok(!result.report.sources.some(r => r.key === 'RATE'));
  const extra = await change(p => { p.cobie.documents.push({ ...p.cobie.documents[0], source:'RATE' }); });
  assert.ok(codes(extra).includes('document_unexpected'));
  assert.ok(!extra.report.sources.some(r => r.key === 'RATE'));
});

test('business keys tolerate row reordering, but detect legal rooms or serials assigned to the wrong unit', async () => {
  const grids = gridOf(tables);
  for (const name of ['Component','Space','Document','Attribute']) grids[name].splice(1,grids[name].length,...grids[name].slice(1).reverse());
  grids.System[1][7] = 'FCU-02, FCU-01';
  const sorted = await incoming(grids, sample);
  assert.ok(sorted.report.comparison);
  assert.deepEqual(sorted.report.issues, []);
  grids.Component[1][7] = 'R-101';
  grids.Component[1][4] = 'SIM-FCU-999';
  assert.deepEqual((await incoming(grids)).report.issues, []);
  grids.Document.pop();
  const mismatch = await incoming(grids, sample);
  assert.equal(mismatch.tables, null);
  assert.deepEqual(mismatch.report.issues.map(i => [i.code,i.table,i.row,i.field]), [
    ['project_mismatch','Component',2,'SerialNumber'], ['project_mismatch','Component',2,'Space.Name'],
    ['project_row_missing','Document',1,'Name'],
  ]);
  const err = await incoming(grids,planning);
  assert.equal(err.report.comparison, false);
  assert.equal(err.tables, null);
});

test('mutating an incoming row or deleting a column cannot change the COBie schema for subsequent checks', async () => {
  const g = gridOf(tables);
  for (const row of g.Component) row.splice(4, 1);
  assert.ok(codes(await incoming(g,sample)).includes('missing_column'));
  assert.equal(gridOf(tables).Component[0][4],'SerialNumber');
  assert.equal((await local(sample)).report.assets[0].serial, 'SIM-FCU-501');
  for (const bad of [{ Component:[null] }, { Instruction:'x' }, { Space:[[{}]] }]) {
    await assert.rejects(incoming(bad),/struktur/);
  }
  await assert.rejects(incoming(g,null,'4'),/versi/);
});

test('V3 honors text coordinates, timestamps, Excel fractional days and rejects impossible or reversed dates', async () => {
  const g = gridOf(tables);
  g.Facility[1].splice(5,3,'38°54’12.438″N','77°2’1.0314″W','2,432');
  g.Event[1][10] = '2026-04-15T20:00:00+07:00';
  g.Event[1][11] = '2026-04-15T14:00:00Z';
  g.Event[2][10] = Date.parse('2026-04-30') / 86400000 + 25569.5;
  const reviewed = await incoming(g);
  assert.deepEqual(reviewed.report.issues,[]);
  assert.equal(reviewed.report.assets[1].nextServiceOn, '2026-04-30T12:00:00.000');
  g.Event[1][11] = '2026-04-15T12:30:00Z';
  g.Facility[1][5] = '90°00’01″S';
  g.Facility[1][6] = '106°12’00″N';
  g.Instruction[5][1] = '2026-02-29';
  g.Component[1][12] = 60;
  const invalid = await incoming(g);
  assert.ok(codes(invalid).includes('date_order'));
  assert.equal(codes(invalid).filter(code => code === 'invalid_value').length, 4);
  assert.equal(invalid.report.assets[0].nextServiceOn, null);
});

test('V3 retains planned events linked via Job and suppresses service dates for conflicting Event targets', async () => {
  const g = gridOf(tables);
  g.Event[1].splice(5,2,'Job','PM-FCU-01');
  const indirect = await incoming(g);
  assert.equal(indirect.report.assets[0].nextServiceOn,'2026-04-15');
  assert.deepEqual(indirect.report.issues, []);
  g.Event[1].splice(5,2,'Component','FCU-02');
  const bad = await incoming(g);
  assert.ok(codes(bad).includes('event_job_conflict'));
  assert.deepEqual(bad.report.assets.map(a => a.nextServiceOn),[null,'2026-04-30']);
});

test('V3 checks required fields, conditional lists, typed values, references and the IFC version separately', () => {
  const t = structuredClone(tables);
  t.Instruction[0].Status = 'Published';
  t.Instruction[0].OriginatingCompany = 'Inconnu';
  t.Attribute[0].AllowedValues = 'Inlet, Outlet';
  t.Component[0].SerialNumber = 12345;
  t.Type[0].NominalHeight = 'n/a';
  t.Component[0].Description = 'n/a';
  t.Level[0].Category = 'Lantai';
  t.PickList[0]['Level.Category'] = 'Lantai';
  t.Type[0].Description = '=1+1';
  t.Facility.push({...t.Facility[0], Name:'SIM-FAC-2'});
  const errors = validateV3(t);
  for (const code of ['facility_count','required_value','reference_missing','not_in_picklist','attribute_outside_list','pick_invalid','numeric_placeholder']) {
    assert.ok(errors.some(e => e.code === code), code);
  }
  assert.deepEqual(errors.filter(e => e.code === 'invalid_value').map(e => e.field),['Status','Description','SerialNumber']);
});
