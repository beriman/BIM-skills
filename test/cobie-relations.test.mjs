import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRelations } from '../src/cobie/relations.mjs';

const link = (Name, Table, target) => ({ Name, Table, 'Table.Name': target });
const locations = issues => issues.map(({ code, table, row, field }) => [code, table, row, field]);

function example() {
  return {
    Instruction: [{ OriginatingCompany: 'SIM_FM' }],
    Company: [{ Name: 'SIM_FM' }, { Name: 'SIM_OEM' }],
    Facility: [{ Name: 'Gedung' }],
    Level: [{ Name: 'L1' }, { Name: 'L1A', PartOf: 'L1' }],
    SpaceType: [{ Name: 'Office' }],
    Space: [
      { Name: 'R1', 'SpaceType.Name': 'Office', 'Level.Name': 'L1', PartOf: 'n/a' },
      { Name: 'R2', 'SpaceType.Name': 'Office', 'Level.Name': 'L1A' },
    ],
    Zone: [{ Name: 'Z1', 'Space.Name': 'R1, R2' }],
    Type: [{ Name: 'FCU', Manufacturer: 'SIM_OEM', WarrantyGuarantorParts: 'SIM_OEM', WarrantyGuarantorLabor: 'SIM_FM' }],
    Component: [
      { Name: 'U1', 'Type.Name': 'FCU', 'Space.Name': 'R1', 'Space.SecondaryName': 'R2' },
      { Name: 'U2', 'Type.Name': 'FCU', 'Space.Name': 'R2', 'Space.SecondaryName': 'n/a' },
    ],
    System: [{ Name: 'HVAC', 'Component.Name': 'U1, U2', PartOf: ' ' }],
    Resource: [{ Name: 'Tools' }, { Name: 'Labor' }],
    Job: [
      { ...link('Inspect', 'Type', 'FCU'), TaskNumber: 0, Priors: 'n/a' },
      { ...link('Service', 'Type', 'FCU'), PartOf: 'Inspect', TaskNumber: '1', Priors: 0 },
      { ...link('Record', 'Type', 'FCU'), TaskNumber: '2', Priors: '0, 1', 'Resource.Name': 'Tools,Labor' },
    ],
    Event: [
      { ...link('E1', 'Job', 'Service'), 'Job.Name': 'Service', 'Company.Name': 'SIM_FM' },
      { ...link('E2', 'Job', 'Record'), 'Job.Name': 'Record', 'Company.Name': 'SIM_FM' },
    ],
    Package: [{ Name: 'Work', 'Company.Name': 'SIM_FM', 'Event.Name': 'E1, E2' }],
    Risk: [{ Name: 'Delay', 'Company.Name': 'SIM_FM', SpatialTable: 'Zone', 'SpatialTable.Name': 'Z1',
      PhysicalTable: 'System', 'PhysicalTable.Name': 'HVAC', ProcessTable: 'Package', 'ProcessTable.Name': 'Work' }],
    Document: [link('OM', 'Component', 'U1'), link('OM', 'Component', 'U2')],
    Attribute: [link('Flow', 'Component', 'U1'), link('Flow', 'Component', 'U2')],
    Coordinate: [link('Origin', 'Level', 'L1'), { ...link('Point', 'Component', 'U1'), RelativeTo: 'Origin' }],
    PickList: [{ Table: 'Component' }],
  };
}

test('COBie V3 resolves all named tables, forward links and optional blanks without modifying the workbook', () => {
  const tables = example();
  tables.Level.reverse();
  tables.Risk.push({ Name: 'Other', 'Company.Name': 'SIM_FM', SpatialTable: 'n/a', 'SpatialTable.Name': null });
  tables.Resource.unshift({}, { Name: ' ' });
  const original = structuredClone(tables);
  assert.deepEqual(validateRelations(tables), []);
  assert.deepEqual(tables, original);
  assert.deepEqual(validateRelations({ Instruction: [{}], PickList: [{}], Component: [{}, {}] }), []);
});

test('simple keys require text and preserve worksheet row numbers after blank rows', () => {
  const tables = { Company: [{ Name: 'SIM' }, {}, { Name: 'SIM' }, { Name: 'Sim' }, { Name: 6 }, { Phone: '01' }],
    Space: [{ Name: 'R1,R2' }], Component: [{ Name: 'n/a', Description: 'Unit' }] };
  assert.deepEqual(locations(validateRelations(tables)), [
    ['key_duplicate', 'Company', 4, 'Name'], ['key_case_ambiguous', 'Company', 5, 'Name'],
    ['key_type', 'Company', 6, 'Name'], ['key_missing', 'Company', 7, 'Name'],
    ['key_comma', 'Space', 2, 'Name'], ['key_missing', 'Component', 2, 'Name'],
  ]);
});

test('all compound keys detect duplicates, including collisions at an underscore boundary', () => {
  for (const table of ['Job', 'Event', 'Document', 'Attribute', 'Coordinate']) {
    const tables = example();
    tables[table].push({ ...tables[table][0] });
    assert.ok(validateRelations(tables).some(i => i.code === 'key_duplicate' && i.table === table));
  }
  const collisions = { Type: [{ Name: 'B' }, { Name: 'Type_B' }],
    Attribute: [link('A_Type', 'Type', 'B'), link('A', 'Type', 'Type_B'), { Name: 'X', Table: 'Type' }] };
  assert.deepEqual(locations(validateRelations(collisions)), [
    ['key_duplicate', 'Attribute', 3, 'Name'], ['key_missing', 'Attribute', 4, 'Table.Name'],
  ]);
});

test('repeated names with distinct keys are valid until a name-only reference becomes ambiguous', () => {
  const tables = example();
  tables.Job.push(link('Service', 'Component', 'U1'));
  tables.Event.push({ ...link('E1', 'Job', 'Inspect'), 'Job.Name': 'Inspect', 'Company.Name': 'SIM_FM' });
  assert.deepEqual(locations(validateRelations(tables)), [
    ['reference_ambiguous', 'Event', 2, 'Table.Name'], ['reference_ambiguous', 'Event', 2, 'Job.Name'],
    ['reference_ambiguous', 'Package', 2, 'Event.Name'],
  ]);
});

test('Event catches conflicting direct Component and Job references even when both targets exist', () => {
  const tables = example();
  Object.assign(tables.Job[1], link('Service', 'Component', 'U1'));
  Object.assign(tables.Event[0], link('E1', 'Component', 'U2'));
  tables.Event[1]['Table.Name'] = 'Inspect';
  assert.deepEqual(locations(validateRelations(tables)), [
    ['event_job_conflict', 'Event', 2, 'Table.Name'], ['event_job_conflict', 'Event', 3, 'Table.Name'],
  ]);
  tables.Event[0]['Table.Name'] = 'U1';
  // A separate document or a component associated with a type-level Job is also valid.
  tables.Document.push(link('RecordSheet', 'Type', 'FCU'));
  Object.assign(tables.Event[1], link('E2', 'Document', 'RecordSheet'));
  assert.deepEqual(validateRelations(tables), []);
  Object.assign(tables.Event[1], link('E2', 'Component', 'U2'));
  assert.deepEqual(validateRelations(tables), []);
});

test('a repeated Job name needs a unique component key and no competing scope', () => {
  const tables = {
    Type: [{ Name: 'FCU' }],
    Component: ['U1', 'U2', 'U3'].map(Name => ({ Name, 'Type.Name': 'FCU' })),
    Job: [link('PM', 'Component', 'U1'), link('PM', 'Component', 'U2')],
    Event: [{ ...link('E1', 'Component', 'U2'), 'Job.Name': 'PM' }],
  };
  assert.deepEqual(validateRelations(tables), []);
  tables.Job.reverse();
  assert.deepEqual(validateRelations(tables), []);
  tables.Event[0]['Table.Name'] = 'U3';
  const ambiguous = [['reference_ambiguous', 'Event', 2, 'Job.Name']];
  assert.deepEqual(locations(validateRelations(tables)), ambiguous);
  tables.Event[0]['Table.Name'] = 'U2';
  tables.Job.unshift(link('PM', 'Type', 'FCU'));
  assert.deepEqual(locations(validateRelations(tables)), ambiguous);
  tables.Job.reverse();
  assert.deepEqual(locations(validateRelations(tables)), ambiguous);
  tables.Job[2] = link('PM', 'Component', 'U2');
  assert.deepEqual(locations(validateRelations(tables)), [['key_duplicate', 'Job', 4, 'Name'], ...ambiguous]);
});

test('a reference must match the exact target spelling, type and table', () => {
  const tables = example();
  tables.Instruction[0].OriginatingCompany = 'sim_fm';
  tables.Space[1]['Level.Name'] = 'Office';
  tables.Type[0].WarrantyGuarantorLabor = 'SIM_FM ';
  tables.Component[0]['Type.Name'] = 'U1';
  tables.Component[1]['Space.Name'] = 2;
  tables.Document[1]['Table.Name'] = 'Z1';
  tables.Attribute[1].Table = 'constructor';
  assert.deepEqual(locations(validateRelations(tables)), [
    ['reference_missing', 'Instruction', 8, 'OriginatingCompany'], ['reference_missing', 'Space', 3, 'Level.Name'],
    ['reference_missing', 'Type', 2, 'WarrantyGuarantorLabor'], ['reference_missing', 'Component', 2, 'Type.Name'],
    ['reference_type', 'Component', 3, 'Space.Name'], ['reference_missing', 'Document', 3, 'Table.Name'],
    ['reference_table_invalid', 'Attribute', 3, 'Table'],
  ]);
});

test('references in a list must be distinct, nonempty and resolvable, including secondary rooms and events', () => {
  const tables = example();
  tables.Zone[0]['Space.Name'] = 'R1,,R2';
  tables.Component[0]['Space.SecondaryName'] = 'R1, R2';
  tables.System[0]['Component.Name'] = 'U1, U1, U3';
  tables.Job[2]['Resource.Name'] = 'Tools, Missing';
  tables.Package[0]['Event.Name'] = 'E2, n/a';
  assert.deepEqual(locations(validateRelations(tables)), [
    ['reference_list_invalid', 'Zone', 2, 'Space.Name'], ['reference_list_invalid', 'Component', 2, 'Space.SecondaryName'],
    ['reference_list_invalid', 'System', 2, 'Component.Name'], ['reference_missing', 'System', 2, 'Component.Name'],
    ['reference_missing', 'Job', 4, 'Resource.Name'], ['reference_list_invalid', 'Package', 2, 'Event.Name'],
  ]);
});

test('Risk pairs reject a missing half and disallowed targets even when a name exists', () => {
  const tables = example();
  Object.assign(tables.Risk[0], { SpatialTable: 'Component', 'SpatialTable.Name': 'U1',
    PhysicalTable: 'n/a', 'ProcessTable.Name': 'n/a' });
  tables.Coordinate.push(link('Location', 'Job', 'Inspect'));
  assert.deepEqual(locations(validateRelations(tables)), [
    ['reference_table_invalid', 'Risk', 2, 'SpatialTable'], ['reference_incomplete', 'Risk', 2, 'PhysicalTable'],
    ['reference_incomplete', 'Risk', 2, 'ProcessTable.Name'], ['reference_table_invalid', 'Coordinate', 4, 'Table'],
  ]);
});

test('Job.Priors uses task numbers, resolving repeated numbers only within the same target', () => {
  const tables = example();
  tables.Job.push({ ...link('Setup', 'Component', 'U1'), TaskNumber: '0' });
  assert.deepEqual(validateRelations(tables), []);
  tables.Job.push({ ...link('Test', 'Component', 'U2'), TaskNumber: '4', Priors: '0, Setup' });
  assert.deepEqual(locations(validateRelations(tables)), [
    ['reference_ambiguous', 'Job', 6, 'Priors'], ['reference_missing', 'Job', 6, 'Priors'],
  ]);
});

test('a lone zero starts step zero without masking missing predecessors or real cycles', () => {
  const tables = example();
  for (const zero of ['0', 0]) {
    tables.Job[0].TaskNumber = zero;
    tables.Job[0].Priors = zero;
    assert.deepEqual(validateRelations(tables), []);
  }
  tables.Job[0].Priors = '0, 1';
  assert.ok(validateRelations(tables).some(i => i.code === 'reference_cycle' && i.row === 2));
  tables.Job[0].Priors = '0';
  tables.Job[1].Priors = '1';
  assert.deepEqual(locations(validateRelations(tables)), [['reference_cycle', 'Job', 3, 'Priors']]);
  tables.Job[0].TaskNumber = '9';
  tables.Job[1].Priors = '0';
  assert.deepEqual(locations(validateRelations(tables)), [2, 3, 4].map(row => ['reference_missing', 'Job', row, 'Priors']));
});

test('malformed task numbers and numeric keys are reported once per field without coercion', () => {
  const tables = {
    Type: [{ Name: '01' }],
    Document: [link('OM', 'Type', 1)],
    Job: [{ ...link('Test', 'Type', '01'), TaskNumber: -1 }],
    Event: [{ ...link('E', 1, 'Test'), 'Job.Name': 1 }],
  };
  assert.deepEqual(locations(validateRelations(tables)), [
    ['task_number_invalid', 'Job', 2, 'TaskNumber'], ['key_type', 'Event', 2, 'Job.Name'],
    ['key_type', 'Document', 2, 'Table.Name'], ['reference_type', 'Event', 2, 'Table'],
  ]);
});

test('cycles mark closing links only, including self references and deep hierarchies', () => {
  const tables = example();
  tables.Level[0].PartOf = 'L1A';
  tables.System[0].PartOf = 'HVAC';
  tables.Job[0].PartOf = 'Service';
  tables.Job[0].Priors = 2;
  tables.Coordinate[0].RelativeTo = 'Point';
  const issues = validateRelations(tables);
  assert.ok(issues.every(issue => issue.code === 'reference_cycle'));
  // Both 2 → 0 and 2 → 1 → 0 return to the first Job.
  assert.deepEqual(issues.map(i => [i.table, i.row, i.field]).sort(), [
    ['Coordinate', 3, 'RelativeTo'], ['Job', 3, 'PartOf'], ['Job', 3, 'Priors'],
    ['Job', 4, 'Priors'], ['Level', 3, 'PartOf'], ['System', 2, 'PartOf'],
  ]);
  const Space = Array.from({ length: 12000 }, (_, i) => ({ Name: 'S' + i, PartOf: 'S' + (i + 1) }));
  Space.at(-1).PartOf = 'S11998';
  assert.deepEqual(locations(validateRelations({ Space })), [['reference_cycle', 'Space', 12001, 'PartOf']]);
});
