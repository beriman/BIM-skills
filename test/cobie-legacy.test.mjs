import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLegacy } from '../src/cobie/legacy.mjs';

const email = 'tim@example.org';
function sample() {
  return {
    Instruction: [{ Version: '2.4' }],
    Component: [
      { Name: 'D-01', TypeName: 'D', Space: 'R1, R2', CreatedBy: email },
      { Name: 'D-02', TypeName: 'D', Space: 'R2' },
    ],
    Type: [{ Name: 'D', CreatedBy: email }],
    Space: [{ Name: 'R1', FloorName: 'L1' }, {}, { Name: 'R2', FloorName: 'L1' }],
    Floor: [{ Name: 'L1' }],
    Facility: [{ Name: 'Gedung A' }],
    Contact: [{ Email: email, CreatedBy: email }],
    Zone: [{ Name: 'Z1', SpaceNames: 'R1, R2' }],
    System: [{ Name: 'S1', ComponentNames: 'D-01,D-02' }],
    Document: [{ Name: 'Manual', SheetName: 'Type', RowName: 'D' }],
    Attribute: [{ Name: 'Warna', SheetName: 'Component', RowName: 'D-01' }],
    Coordinate: [{ Name: 'Titik', SheetName: 'Space', RowName: 'R2' }],
  };
}

function find(issues, code, table, row, field) {
  const issue = issues.find(item => item.code === code && item.table === table &&
    item.row === row && item.field === field);
  assert.ok(issue, [code, table, row, field].join(' '));
  return issue.message;
}

test('COBie 2.4 menerima rujukan lintas lembar, kontak sendiri dan daftar ruang', () => {
  const tables = sample();
  tables.Instruction = 'diabaikan';
  tables.Document.push({ Name: 'Daftar kontak', SheetName: 'Contact', RowName: email });
  const before = structuredClone(tables);
  assert.deepEqual(validateLegacy(tables), []);
  assert.deepEqual(tables, before);
});

test('enam lembar dasar diperlukan dan lembar tambahan boleh dihilangkan', () => {
  const core = ['Contact', 'Facility', 'Floor', 'Space', 'Type', 'Component'];
  const tables = Object.fromEntries(core.map(name => [name, sample()[name]]));
  assert.deepEqual(validateLegacy(tables), []);
  for (const name of core) {
    const input = { ...tables };
    delete input[name];
    const field = name === 'Contact' ? 'Email' : 'Name';
    assert.match(find(validateLegacy(input), 'invalid_table', name, 1, field), /lembar/);
    input[name] = [{}, { [field]: ' ' }];
    find(validateLegacy(input), 'empty_table', name, 1, field);
  }
});

test('nomor temuan mempertahankan baris kosong dan kunci ganda menunjuk baris pertama', () => {
  const tables = sample();
  tables.Space.push({ Name: ' R2 ', FloorName: 'L1' }, { Name: 'N/A', FloorName: 'L1' });
  tables.Floor.push({ Name: '', Description: 'Lantai tambahan' });
  tables.Contact.push({ Email: email }, { Email: 'alamat-tanpa-domain' });
  const issues = validateLegacy(tables);
  assert.match(find(issues, 'duplicate_key', 'Space', 5, 'Name'), /baris 4/);
  assert.match(find(issues, 'invalid_key', 'Space', 6, 'Name'), /kunci/);
  find(issues, 'invalid_key', 'Floor', 3, 'Name');
  find(issues, 'duplicate_key', 'Contact', 3, 'Email');
  assert.match(find(issues, 'invalid_email', 'Contact', 4, 'Email'), /surel/);
  assert.equal(issues.length, 5);
});

test('ruang, tipe dan pembuat harus merujuk rekaman yang tersedia', () => {
  const tables = sample();
  tables.Space[2].FloorName = 'L2';
  tables.Component[0].TypeName = 'n/a';
  tables.Component[1].Space = 'R3';
  tables.Document[0].CreatedBy = 'hilang@example.org';
  tables.Job = [{ Name: 'Inspeksi', CreatedBy: 'n/a' }];
  const issues = validateLegacy(tables);
  assert.match(find(issues, 'unknown_reference', 'Space', 4, 'FloorName'), /Floor\.Name/);
  find(issues, 'missing_reference', 'Component', 2, 'TypeName');
  find(issues, 'unknown_reference', 'Component', 3, 'Space');
  assert.match(find(issues, 'unknown_reference', 'Document', 2, 'CreatedBy'), /Contact\.Email/);
  find(issues, 'missing_reference', 'Job', 2, 'CreatedBy');
  assert.equal(issues.length, 5);
  assert.doesNotMatch(JSON.stringify(issues), /@example\.org/);
});

test('daftar memeriksa tiap anggota, termasuk nilai kosong dan n/a', () => {
  const tables = sample();
  tables.System[0].ComponentNames = 'D-01, D-03, D-01,';
  tables.Zone[0].SpaceNames = 'n/a,R2';
  tables.Component[0].Space = 'R1, X';
  const issues = validateLegacy(tables);
  assert.match(find(issues, 'unknown_reference', 'System', 2, 'ComponentNames'), /urutan 2/);
  assert.match(find(issues, 'duplicate_reference', 'System', 2, 'ComponentNames'), /urutan 3/);
  assert.match(find(issues, 'missing_reference', 'System', 2, 'ComponentNames'), /urutan 4/);
  find(issues, 'missing_reference', 'Zone', 2, 'SpaceNames');
  find(issues, 'unknown_reference', 'Component', 2, 'Space');
  assert.equal(issues.length, 5);
});

test('nama lembar dan nama baris dokumen harus cocok dengan tabel tujuan', () => {
  const tables = sample();
  tables.Document[0].RowName = 'D-01';
  tables.Document.push({ Name: 'Lampiran', SheetName: 'constructor', RowName: 'D' });
  tables.Document.push({ Name: 'Suku cadang', SheetName: 'Spare', RowName: 'S' });
  tables.Attribute[0].SheetName = 'n/a';
  delete tables.Coordinate[0].RowName;
  const issues = validateLegacy(tables);
  assert.match(find(issues, 'unknown_reference', 'Document', 2, 'RowName'), /Type\.Name/);
  find(issues, 'unknown_sheet', 'Document', 3, 'SheetName');
  find(issues, 'unknown_sheet', 'Document', 4, 'SheetName');
  find(issues, 'unknown_sheet', 'Attribute', 2, 'SheetName');
  find(issues, 'missing_reference', 'Coordinate', 2, 'RowName');
  assert.equal(issues.length, 5);
});

test('nama atribut dan dokumen boleh berulang untuk objek berbeda', () => {
  const tables = sample();
  tables.Document.push({ Name: 'Manual', SheetName: 'Component', RowName: 'D-02' });
  tables.Attribute.push({ Name: 'Warna', SheetName: 'Component', RowName: 'D-02' });
  assert.deepEqual(validateLegacy(tables), []);
  tables.Attribute.push({ ...tables.Attribute[0] });
  tables.System.push({ Name: 'S1', ComponentNames: 'D-02, D-01' });
  const issues = validateLegacy(tables);
  find(issues, 'duplicate_key', 'Attribute', 4, 'Name');
  find(issues, 'duplicate_key', 'System', 3, 'Name');
  assert.equal(issues.length, 2);
});

test('bentuk masukan rusak dilaporkan tanpa mengubah nilai menjadi teks', () => {
  for (const value of [undefined, null, 42, [], false]) {
    find(validateLegacy(value), 'invalid_tables', '', 1, '');
  }
  const tables = sample();
  tables.Contact.push(null, [], 'x');
  tables.Type.push({ Name: { id: 'T' } });
  tables.System = {};
  tables.Component[1].Space = ['R2'];
  const issues = validateLegacy(tables);
  for (const row of [3, 4, 5]) find(issues, 'invalid_row', 'Contact', row, 'Email');
  find(issues, 'invalid_key', 'Type', 3, 'Name');
  find(issues, 'invalid_table', 'System', 1, 'Name');
  find(issues, 'missing_reference', 'Component', 3, 'Space');
  assert.equal(issues.length, 6);
});
