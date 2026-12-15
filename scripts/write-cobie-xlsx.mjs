// Internal renderer. Run via "bim.mjs cobie ... --out ... --xlsx" on a Codex spreadsheet host.
// No workbook input is executed. Sheets and ranges come from the validated V3 schema.
import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Workbook, SpreadsheetFile, FileBlob } from '@oai/artifact-tool';

const { grids, required, pick, keyFields, dateFields, realFields, synthetic } = JSON.parse(readFileSync(0, 'utf8'));
const wb = Workbook.create();
const sheets = Object.fromEntries(Object.keys(grids).map(name => [name, wb.worksheets.add(name)]));
const navy = '#14324B', teal = '#08655F', slate = '#435F79', ink = '#19334A', light = '#EFF5FA', blue = '#194E94';
const font = (color, bold = false, size = 10) => ({ name:'Arial', color, bold, size });
const column = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
const range = (ws, area) => ws.getRange(area);

function paint(cells, fill, color = '#FFFFFF', bold = true, size = 10) {
  cells.format.fill = fill;
  cells.format.font = font(color, bold, size);
}

function cellValue(field, value, sheet) {
  if (value == null || value === '') return null;
  if (dateFields.includes(field) && /^\d{4}-\d\d-\d\d$/.test(value) && value >= '1900-01-01') {
    return Date.parse(value) / 86400000 + (value < '1900-03-01' ? 25568 : 25569);
  }
  if ((realFields.includes(field) || sheet === 'Instruction' && ['Version','Release'].includes(field)) &&
      Number.isFinite(Number(value))) return Number(value);
  return value;
}

function choices(cells, key) {
  if (!key) return;
  const index = grids.PickList[0].indexOf(key);
  const end = grids.PickList.findLastIndex((row, i) => i && row[index] != null && row[index] !== '') + 1;
  if (index < 0 || end < 2) return;
  const col = column(index);
  cells.dataValidation = { rule:{ type:'list', formula1:'PickList!$' + col + '$2:$' + col + '$' + end }, allowBlank:true };
}

function instruction(ws) {
  const guide = [
    synthetic ? 'Latihan dengan data fiktif' : 'Draf untuk ditinjau pengelola fasilitas',
    'Cocokkan versi dengan templat penerima.',
    'Periksa rilis yang diminta dalam AIR.',
    'Isi versi IFC yang digunakan untuk pertukaran.',
    'Gunakan bahasa dan wilayah proyek.',
    'Cocokkan waktu ekspor dengan revisi sumber.',
    'Gunakan tonggak penyerahan dalam MIDP.',
    'Rujuk nama penyusun pada lembar Company.',
    'Satuan luas ruang', 'Mata uang biaya pembelian', 'Satuan waktu acuan', 'Satuan panjang dan tinggi',
    'Satuan volume', 'Satuan berat', 'Cantumkan acuan pengukuran luas.',
    'Jelaskan sistem koordinat dan datum.', 'Nyatakan titik awal yang disepakati.',
    'Klasifikasi organisasi', 'Klasifikasi fasilitas', 'Klasifikasi jenis ruang',
    'Klasifikasi tipe aset', 'Klasifikasi sistem',
  ];
  const rows = grids.Instruction.map(([field, value], i) => [field, cellValue(field, value, 'Instruction'), guide[i]]);
  const all = range(ws,'A1:C28');
  all.format.font = font(ink);
  all.format.verticalAlignment = 'center';
  all.format.wrapText = true;
  all.format.rowHeight = 23;
  [264,355,390].forEach((width, i) => { ws.getCell(0,i).format.columnWidthPx = width; });
  range(ws,'A1:C22').values = rows;
  for (let i = 1; i < rows.length; i++) {
    const [field, value] = rows[i], n = i+1;
    const v = ws.getCell(i,1);
    paint(ws.getCell(i,0), [1,7,14,17].includes(i) ? navy : '#DDE9F1', [1,7,14,17].includes(i) ? '#FFFFFF' : ink);
    paint(v, i % 2 === 0 ? '#F3F8FC' : '#FFFFFF', blue, false);
    v.format.horizontalAlignment = 'left';
    paint(ws.getCell(i,2), i % 2 === 0 ? '#EFF7F6' : '#F6FAFA', '#345454', false);
    if (typeof value === 'number' && dateFields.includes(field)) v.setNumberFormat('yyyy-mm-dd');
    if (typeof value === 'string') v.setNumberFormat('@');
    choices(v, pick.Instruction[i]);
    range(ws,'A'+n+':C'+n).format.rowHeight = Math.min(156, 7 + 16 * Math.max(1, Math.ceil(String(value).length / 43)));
  }
  paint(range(ws,'A1:C1'), navy, '#FFFFFF', true, 13);
  paint(range(ws,'C1'), teal, '#FFFFFF', true, 11);
  range(ws,'A1:C1').format.rowHeight = 34;
  range(ws,'A23:C23').format.rowHeight = 9;
  range(ws,'A24:C28').values = [
    ['Legend','Cara mengisi tabel','Sebelum penyerahan'],
    ['Kunci','Gunakan kunci unik di setiap tabel.','Pertahankan ejaan dan nol di depan ID.'],
    ['Kolom wajib','Isi berdasarkan bukti yang berlaku.','Periksa daftar nilai pada PickList.'],
    ['Kolom lain','Ikuti persyaratan informasi aset (AIR).','Gunakan n/a jika teks tidak berlaku.'],
    ['Nilai numerik','Angka 0 dapat menandai data yang tidak berlaku.','Pastikan maknanya sebelum menghitung biaya.'],
  ];
  paint(range(ws,'A24:C24'),navy);
  paint(range(ws,'A25'),navy);
  paint(range(ws,'A26'),teal);
  paint(range(ws,'A27'),slate);
  paint(range(ws,'A28'),light,ink);
  paint(range(ws,'B25:C28'),light,ink,false);
  range(ws,'A24:C28').format.rowHeight = 28;
}

function dataSheet(ws, name, grid) {
  const [fields, ...rows] = grid;
  const width = fields.length, height = grid.length, end = column(width-1);
  const used = range(ws, 'A1:' + end + height);
  const values = rows.map(row => fields.map((field,j) => cellValue(field, row[j], name)));
  used.values = [fields, ...values];
  used.format.font = font(ink);
  used.format.wrapText = true;
  used.format.verticalAlignment = 'center';
  const sizes = fields.map((field,j) => {
    let chars = Math.max(14, field.length + 3);
    for (const row of values) chars = Math.max(chars, String(row[j] ?? '').length + 2);
    return Math.min(350, Math.max(122, Math.ceil(chars * 7.9)));
  });
  const header = range(ws,'A1:' + end + '1');
  header.format.rowHeight = 34;
  const styleEnd = Math.max(height, 101);
  for (let j = 0; j < width; j++) {
    const field = fields[j], letter = column(j), top = ws.getCell(0,j);
    top.format.columnWidthPx = sizes[j];
    const key = keyFields[name]?.includes(field);
    paint(top, key ? navy : required[name]?.includes(field) || name === 'PickList' ? teal : slate);
    const cells = range(ws, letter+'2:'+letter+styleEnd);
    if (dateFields.includes(field)) cells.setNumberFormat('yyyy-mm-dd');
    else if (!realFields.includes(field)) cells.setNumberFormat('@');
    if (name !== 'PickList') choices(cells, pick[name][j]);
    if (key && height >= 2) range(ws, letter+'2:'+letter+height).format.font = font(blue,true);
  }
  // Limit formatting work on large exchanges. Never pad the data with fictitious rows.
  if (height >= 2) range(ws,'A2:' + end + height).format.rowHeight = 28;
  for (let i = 0; i < values.length; i++) {
    const lines = Math.max(...values[i].map((value,j) => Math.ceil(String(value ?? '').length * 8.2 / (sizes[j]-8))));
    if (lines < 2 && (i % 2 === 0 || i > 500)) continue;
    const cells = range(ws, 'A' + (i+2) + ':' + end + (i+2));
    if (i % 2 && i <= 500) cells.format.fill = light;
    if (lines > 1) cells.format.rowHeight = Math.min(280, 7 + 17*lines);
  }
}

for (const [name, ws] of Object.entries(sheets)) {
  ws.showGridLines = false;
  ws.tabColor = name === 'Instruction' ? navy : name === 'PickList' ? slate : required[name] ? teal : navy;
  ws.freezePanes.freezeRows(1);
  ws.freezePanes.freezeColumns(1);
  if (name === 'Instruction') instruction(ws);
  else dataSheet(ws, name, grids[name]);
}
wb.recalculate();
const preview = process.argv[2] === '--preview';
const path = join(preview ? process.argv[3] : process.cwd(), 'COBie-V3.xlsx');
await (await SpreadsheetFile.exportXlsx(wb)).save(path);

if (preview) {
  const reopened = await SpreadsheetFile.importXlsx(await FileBlob.load(path));
  const errors = await reopened.inspect({kind:'match', searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',
    options:{useRegex:true,maxResults:6}, maxChars:350});
  console.log(errors.ndjson);
  for (const [name, grid] of Object.entries(grids)) {
    const last = name === 'Instruction' ? 'C28' : column(Math.min(grid[0].length-1,6)) + Math.max(3,Math.min(grid.length,10));
    const img = await reopened.render({sheetName:name, range:'A1:' + last, scale:0.92, format:'png'});
    await writeFile('check-' + name + '.png', new Uint8Array(await img.arrayBuffer()));
  }
  for (const [sheetName,area] of [['Component','G1:N4'],['Type','L1:U3'],['Document','J1:M11'],['Job','L1:Q4']]) {
    const img = await reopened.render({sheetName,range:area,scale:0.94,format:'png'});
    await writeFile('check-' + sheetName + '-end.png',new Uint8Array(await img.arrayBuffer()));
  }
  console.log('Saved and reopened', path);
}
