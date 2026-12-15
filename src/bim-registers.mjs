import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import catalog from '../workflows/bim-lifecycle.v1.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
export const skills = catalog.groups.flatMap(group => group.skills);
export const routes = catalog.routes;
const byId = new Map(skills.map(skill => [skill.id, skill]));
const maxBytes = 16 * 1024 * 1024;
const statuses = ['siap_ditinjau', 'perlu_klarifikasi'];

export function selectScope(id) {
  if (id === 'semua') {
    return { id, title: 'Seluruh register BIM', goal: 'Pilih pekerjaan yang berlaku untuk proyek.', steps: [...byId.keys()] };
  }
  const skill = byId.get(id);
  if (skill) return { id, title: skill.title, goal: skill.output, steps: [id] };
  const route = routes.find(item => item.id === id);
  if (!route) throw new Error('ID belum dikenal. Lihat daftar melalui perintah alur atau cari.');
  return route;
}

export function searchSkills(query) {
  const words = query.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  if (!words.length) return skills;
  const keys = [...new Set(words.filter(w => !['bim', 'buat', 'untuk', 'dan', 'atau', 'dari', 'cek'].includes(w)))];
  if (!keys.length) return skills;
  return skills.map(skill => {
    const title = (skill.title + ' ' + skill.id).toLowerCase().match(/[\p{L}\d]+/gu);
    const other = (skill.keywords + ' ' + skill.output).toLowerCase().match(/[\p{L}\d]+/gu);
    const score = keys.reduce((sum, key) => sum + (title.includes(key) ? 3 : other.includes(key) ? 1 : 0), 0);
    return { skill, score };
  }).filter(r => r.score).sort((a, b) => b.score - a.score).map(r => r.skill);
}

function requireDirectory(path) {
  if (!lstatSync(path, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error('Pilih direktori lokal biasa yang sudah ada.');
  }
}

function readLocal(path) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat?.isFile() || stat.size > maxBytes) throw new Error('Berkas harus berupa file lokal biasa berukuran maksimal 16 MiB.');
  return new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path));
}

// Project spreadsheets may save semicolon-delimited CSV in decimal-comma locales. Preserve escaped quotes and line breaks within quoted fields.
export function parseCsv(text, separator = ',') {
  const rows = [];
  let row = [], cell = '', quoted = false, closed = false;
  const fail = () => { throw new Error('Tanda kutip CSV keliru di rekaman ' + (rows.length + 1) + '.'); };
  const field = () => {
    row.push(cell);
    cell = '';
    closed = false;
  };
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === separator) field();
    else if (c === '\r' || c === '\n') {
      field();
      rows.push(row);
      row = [];
      if (c === '\r' && text[i + 1] === '\n') i++;
    } else if (closed) fail();
    else if (c === '"') {
      if (cell) fail();
      quoted = true;
    } else cell += c;
  }
  if (quoted) fail();
  if (cell || row.length || closed) {
    field();
    rows.push(row);
  }
  return rows;
}

function template(id) {
  if (!byId.has(id)) throw new Error('Skill tidak dikenal.');
  return readLocal(join(root, 'skills', id, 'assets', 'register.csv'));
}

function outline(scope) {
  return [
    '# ' + scope.title, '', scope.goal, '',
    '## Data sebelum bekerja', '',
    '- [ ] Tetapkan proyek, area, tujuan, penerima, tenggat, pemeriksa dan persyaratan pertukaran.',
    '- [ ] Periksa hak akses, ID sumber, revisi, klasifikasi dan penggunaan yang berlaku menurut CDE proyek.',
    '- [ ] Konfirmasi lokasi, satuan, kriteria penerimaan dan metode uji sesuai lingkup.', '',
    '## Register teknis', '',
    ...scope.steps.map(id => {
      const { title, output } = byId.get(id);
      return '- [ ] [' + title + '](register/' + id + '.csv) · ' + output + ' · [Contoh](contoh/' + id + '.csv)';
    }), '',
    'Isi hanya register/ dengan CSV UTF-8 berpemisah koma. Pertahankan nama dan urutan kolom. ' +
    'Pakai ID unik dalam satu proyek. SIM-* dan proyek SINT-PARTISI untuk latihan saja.',
    'Gunakan siap_ditinjau untuk baris lengkap dan perlu_klarifikasi bila data teknis masih kurang. ' +
    'Tuliskan pihak yang perlu bertindak dan langkah berikutnya. Catat alasan bila sebuah kolom tidak berlaku.', '',
    'Dari akar BIM-skills, jalankan node scripts/bim.mjs periksa "lokasi-paket" dengan lokasi folder ini. ' +
    'Ikuti panduan teknis pada skills/README.md dan acuan references/iso-19650-workflow.md. ' +
    'Pemeriksaan CSV hanya memeriksa struktur. Keputusan teknis dan status CDE mengikuti prosedur proyek.', ''
  ].join('\n');
}

export function startPackage(id, out) {
  const scope = selectScope(id);
  if (typeof out !== 'string' || !out.trim()) throw new Error('Tentukan folder keluaran.');
  const dir = resolve(out);
  const files = new Map();
  for (const step of scope.steps) {
    const sample = template(step).replace(/\r?\n/g, '\r\n');
    const header = sample.split('\r\n', 1)[0];
    files.set(join('register', step + '.csv'), header + '\r\n');
    files.set(join('contoh', step + '.csv'), sample);
  }
  const metadata = { version: catalog.version, scope: id, skills: scope.steps };
  files.set('paket.json', JSON.stringify(metadata, null, 2) + '\n');
  files.set('MULAI.md', outline(scope));
  if (!lstatSync(dir, { throwIfNoEntry: false })) mkdirSync(dir, { recursive: true });
  requireDirectory(dir);
  if (readdirSync(dir).length) throw new Error('Pilih folder baru atau kosong agar berkas lama tetap utuh.');
  for (const folder of ['register', 'contoh']) mkdirSync(join(dir, folder));
  for (const [name, contents] of files) writeFileSync(join(dir, name), contents, { flag: 'wx' });
  return { dir, scope: id, registers: scope.steps.length };
}

export function unsafeCell(value) {
  value = value.trim();
  return /^[=+\-@＝＋－＠]/u.test(value) && !/^[+-](?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(value);
}

function sameList(a, b) {
  return Array.isArray(a) && a.length === b.length && a.every((item, i) => item === b[i]);
}

export function checkPackage(location) {
  if (typeof location !== 'string' || !location.trim()) throw new Error('Tentukan folder paket.');
  const dir = resolve(location);
  requireDirectory(dir);
  const metadata = JSON.parse(readLocal(join(dir, 'paket.json')));
  const scope = selectScope(metadata?.scope);
  if (metadata.version !== catalog.version || !sameList(metadata.skills, scope.steps)) {
    throw new Error('Versi atau daftar skill di paket.json berbeda dari katalog.');
  }
  const folder = join(dir, 'register');
  requireDirectory(folder);
  let project;
  const seen = new Map();
  const errors = [];
  const counts = { siap_ditinjau: 0, perlu_klarifikasi: 0, invalid: 0 };
  const files = new Set(scope.steps.map(id => id + '.csv'));
  if (readdirSync(folder).some(name => !files.has(name))) errors.push('Ada berkas di luar daftar paket di register/.');
  for (const id of scope.steps) {
    const expected = parseCsv(template(id))[0];
    let data;
    try {
      const csv = readLocal(join(folder, id + '.csv'));
      const header = csv.split(/[\r\n]/, 1)[0];
      data = parseCsv(csv, header.includes(';') ? ';' : ',');
    } catch (e) {
      errors.push(id + ' · ' + e.message);
      continue;
    }
    if (!sameList(data[0], expected)) {
      errors.push(id + ' · Periksa nama, urutan kolom dan pemisah koma atau titik koma.');
      continue;
    }
    if (data.length < 2) errors.push(id + ' · Register masih kosong.');
    for (let i = 1; i < data.length; i++) {
      const label = id + ' #' + (i + 1);
      const row = data[i].map(value => value.trim());
      const reasons = [];
      if (row.length !== expected.length) reasons.push('jumlah kolom tidak sesuai');
      else {
        const [key, projectId] = row;
        const status = row.at(-2);
        if (row.some(unsafeCell)) reasons.push('gunakan nilai teks atau angka tanpa formula');
        if ([key, projectId].some(value => /^SIM-/i.test(value)) || /^SINT-PARTISI$/i.test(projectId)) {
          reasons.push('pisahkan data contoh dari proyek');
        }
        if (!statuses.includes(status)) reasons.push('status harus ' + statuses.join(' atau '));
        if (projectId) {
          project ??= projectId;
          if (projectId !== project) reasons.push('kode proyek tidak sama');
        }
        if (key) {
          if (seen.has(key)) reasons.push('ID sudah dipakai pada ' + seen.get(key));
          else seen.set(key, label);
        }
        const missing = expected.filter((name, j) => {
          if (row[j]) return false;
          if (j < 6 || j >= row.length - 3) return true;
          // Measured progress can be recorded without a proposed change.
          return status === 'siap_ditinjau' && name !== 'kuantitas_usulan';
        });
        if (missing.length) reasons.push('isi ' + missing.join(', '));
        if (!row.slice(6, -3).some(Boolean)) reasons.push('data teknis kosong');
        if (!reasons.length) {
          counts[status]++;
          if (status === 'perlu_klarifikasi') errors.push(label + ' · Tindak lanjuti klarifikasi yang masih terbuka.');
        }
      }
      if (reasons.length) {
        counts.invalid++;
        errors.push(label + ' · ' + reasons.join(' / '));
      }
    }
  }
  return { scope: scope.id, registers: scope.steps.length, counts, ok: !errors.length, errors };
}
