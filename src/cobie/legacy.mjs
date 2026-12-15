// Profil lokal COBie 2.4 untuk pemeriksaan terbatas atas kunci dan relasi.
// Pemeriksaan skema lengkap, ketentuan kontrak dan sertifikasi di luar cakupan.
const core = ['Contact', 'Facility', 'Floor', 'Space', 'Type', 'Component'];
const optional = ['Zone', 'System', 'Document', 'Attribute', 'Coordinate',
  'Assembly', 'Connection', 'Spare', 'Resource', 'Job', 'Impact', 'Issue'];
const targets = new Map([
  ['Space', [['FloorName', 'Floor']]],
  ['Component', [['TypeName', 'Type'], ['Space', 'Space', true]]],
  ['Zone', [['SpaceNames', 'Space', true]]],
  ['System', [['ComponentNames', 'Component', true]]],
]);

// Nama yang sama dapat dipakai pada beberapa relasi, tahap atau kategori.
const compound = new Map([
  ['Zone', ['Category', 'SpaceNames']],
  ['System', ['Category', 'ComponentNames']],
  ['Document', ['Stage', 'SheetName', 'RowName']],
  ['Attribute', ['SheetName', 'RowName']],
  ['Coordinate', ['Category', 'SheetName', 'RowName']],
]);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const blank = value => value == null || (typeof value === 'string' && !value.trim());
const text = value => typeof value === 'string' && !/\p{Cc}/u.test(value) ? value.trim() : '';
const missing = value => !value || value.toLowerCase() === 'n/a';
const keyField = table => table === 'Contact' ? 'Email' : 'Name';

function identity(table, key, values) {
  if (!compound.has(table)) return key;
  const parts = compound.get(table).map(field => {
    const value = text(values[field]);
    return field.endsWith('Names') ? value.split(',').map(text).sort() : value;
  });
  return JSON.stringify([key, ...parts]);
}

export function validateLegacy(tables) {
  const issues = [], names = new Map(), rows = [];
  const add = (code, table, row, field, message) => issues.push({ code, table, row, field, message });
  if (!record(tables)) {
    add('invalid_tables', '', 1, '', 'Gunakan kumpulan tabel COBie 2.4 dengan nama lembar sebagai kunci.');
    return issues;
  }

  // Indeks seluruh kunci dahulu agar urutan lembar dan baris bebas.
  for (const table of [...core, ...optional]) {
    const field = keyField(table), required = core.includes(table);
    const index = new Set(), seen = new Map();
    names.set(table, index);
    if (!Object.hasOwn(tables, table) && !required) continue;
    const data = tables[table];
    if (!Array.isArray(data)) {
      add('invalid_table', table, 1, field, 'Sediakan lembar ' + table + ' dalam bentuk daftar baris.');
      continue;
    }
    let count = 0;
    for (const [i, values] of data.entries()) {
      const row = i + 2;
      if (!record(values)) {
        add('invalid_row', table, row, field, 'Periksa bentuk baris dan nama kolom pada lembar ini.');
        continue;
      }
      if (Object.values(values).every(blank)) continue;
      count++;
      rows.push({ table, row, values });
      const key = text(values[field]);
      if (missing(key)) {
        if (required || compound.has(table)) {
          add('invalid_key', table, row, field, 'Isi ' + field + ' dengan kunci teks yang berlaku. Hindari nilai kosong atau n/a.');
        }
        continue;
      }
      if (table === 'Contact' && !/^[^@\s,;<>]+@[^@\s,;<>]+$/.test(key)) {
        add('invalid_email', table, row, field, 'Periksa format alamat surel kontak.');
        continue;
      }
      index.add(key);
      if (!required && !compound.has(table)) continue;
      const id = identity(table, key, values);
      if (seen.has(id)) {
        add('duplicate_key', table, row, field, 'Kunci berulang. Periksa juga baris ' + seen.get(id) + '.');
      } else seen.set(id, row);
    }
    if (required && !count) add('empty_table', table, 1, field, 'Lengkapi data pada lembar ' + table + '.');
  }

  for (const { table, row, values } of rows) {
    function check(field, target, many = false) {
      const label = target + '.' + keyField(target);
      const raw = text(values[field]);
      const entries = many ? raw.split(',').map(text) : [raw];
      const seen = new Set();
      for (const [i, value] of entries.entries()) {
        const at = entries.length > 1 ? ' pada urutan ' + (i + 1) : '';
        if (missing(value)) {
          add('missing_reference', table, row, field, 'Lengkapi rujukan ke ' + label + at + '.');
        } else if (seen.has(value)) {
          add('duplicate_reference', table, row, field, 'Periksa rujukan berulang ke ' + label + at + '.');
        } else if (!names.get(target).has(value)) {
          add('unknown_reference', table, row, field, 'Rujukan ke ' + label + at + ' tidak ditemukan.');
        }
        seen.add(value);
      }
    }
    if (Object.hasOwn(values, 'CreatedBy')) check('CreatedBy', 'Contact');
    for (const link of targets.get(table) ?? []) check(...link);
    if (['Document', 'Attribute', 'Coordinate'].includes(table)) {
      const target = text(values.SheetName);
      if (!names.has(target) || !Array.isArray(tables[target])) {
        add('unknown_sheet', table, row, 'SheetName', 'Pilih lembar tujuan COBie 2.4 yang tersedia dalam paket.');
      } else check('RowName', target);
    }
  }
  return issues;
}
