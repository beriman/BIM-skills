import { blank, finding } from './schema.mjs';

// A local projection shared by aset.csv and the mapped receiver export.
// No inference about acceptance, the originating system or the contents of linked files.
export const assetFields = {
  id:'Aset', assetIdentifier:'ID aset', tagNumber:'Tag', elementId:'Elemen', type:'Tipe', room:'Ruang',
  level:'Lantai', systems:'Sistem', serial:'Nomor seri', installedOn:'Terpasang', warrantyStart:'Mulai garansi',
  warrantyEnd:'Akhir garansi', jobs:'Pekerjaan', nextServiceOn:'Servis berikut', documents:'Dokumen',
};

function equal(expected, value) {
  if (!Array.isArray(expected)) return (expected ?? '') === value;
  const items = value === '' ? [] : value.split(' | ');
  return items.length === expected.length && JSON.stringify([...expected].sort()) === JSON.stringify(items.sort());
}

export function checkReceipt(assets, [header = [], ...data]) {
  const issues = [];
  const add = (code, row, field, message) => issues.push(finding(code,'Hasil impor',row,field,message));
  const fields = Object.values(assetFields);
  const summary = { expected:assets.length, received:data.filter(row => row.some(value => !blank(value))).length, matched:0 };
  if (header.length !== fields.length || !fields.every(field => header.includes(field))) {
    add('import_header',1,'','Petakan ekspor sistem penerima ke seluruh kolom aset.csv dengan judul unik yang sama.');
    return { summary, issues };
  }
  const columns = Object.entries(assetFields).map(([key, label]) => [key, label, header.indexOf(label)]);
  const keyColumn = header.indexOf(assetFields.id);
  const index = new Map(assets.map(asset => [asset.id, asset]));
  const seen = new Set(), matched = new Set();
  for (const [i, row] of data.entries()) {
    if (row.every(blank)) continue;
    const n = i+2;
    if (row.length !== header.length) {
      add('import_width',n,'','Samakan jumlah kolom setiap baris dengan judul CSV.');
      continue;
    }
    const id = row[keyColumn];
    if (blank(id)) {
      add('import_key',n,'Aset','Isi ID komponen dari ekspor uji impor.');
      continue;
    }
    if (seen.has(id)) {
      add('import_duplicate',n,'Aset','ID komponen berulang pada hasil impor. Periksa penggabungan data.');
      matched.delete(id);
      continue;
    }
    seen.add(id);
    const asset = index.get(id);
    if (!asset) {
      add('import_extra',n,'Aset','ID komponen dari sistem penerima berada di luar lingkup pertukaran.');
      continue;
    }
    const start = issues.length;
    for (const [key, label, j] of columns) {
      if (!equal(asset[key], row[j] ?? '')) {
        add('import_changed',n,label,'Nilai berbeda dari COBie untuk ' + id + '. Periksa pemetaan kolom dan bukti impor.');
      }
    }
    if (start === issues.length) matched.add(id);
  }
  for (const id of index.keys()) {
    if (!seen.has(id)) add('import_missing',null,'Aset','Komponen ' + id + ' tidak ditemukan pada hasil impor.');
  }
  summary.matched = matched.size;
  return { summary, issues };
}
