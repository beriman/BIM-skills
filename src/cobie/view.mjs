import { createHash } from 'node:crypto';

// Embedded in the report. The strings in a workbook are data, including document paths.
function mountCobie(report) {
  const { project, context, counts, assets, issues, source, version, release } = report;
  const get = id => document.getElementById(id);
  const put = (id, text) => { get(id).textContent = text; };
  function add(parent, tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  const blank = '—';
  const combine = (...parts) => parts.filter(Boolean).join(' · ') || blank;
  const count = n => n.toLocaleString('id-ID');
  const format = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const validDay = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  const date = value => validDay(value) ? format.format(new Date(value)) : value || blank;
  const asOf = validDay(project?.asOf) ? project.asOf : null;
  const legacy = version === '2.4';
  const ready = report.status === 'ready_for_review';
  const origin = source === 'project' ? 'Proyek BIM' : source?.toUpperCase() || blank;
  const profile = 'COBie ' + version + (release ? ' · Rilis ' + release : '');
  put('profile', combine(profile, project?.synthetic ? 'Latihan' : 'Draf lokal'));
  put('title', project?.id ? combine(project.id, project.area) : 'Register aset COBie');
  document.title = get('title').textContent + ' · ' + profile;
  put('asOf', project?.asOf ? 'Data per ' + date(project.asOf) : origin);
  put('verdict', ready ? 'Siap ditinjau' : 'Perlu klarifikasi');
  get('verdict').className = ready ? 'ok' : 'warning';
  put('nAssets', count(assets.length));
  put('nIssues', count(issues.length));
  if (issues.length) get('nIssues').className = 'alert';
  get('legacy').hidden = !legacy;
  get('review').hidden = ready;

  // Bound the number of live DOM nodes. Search the entire set, including off-page rows.
  function results(key, data, limit, accepts, show) {
    const search = get(key + 'Search');
    const prev = get(key + 'Prev'), next = get(key + 'Next');
    const index = data.map(item => Object.values(item).flat().join(' ').toLowerCase());
    let start, matches;
    function page(offset) {
      start = offset;
      const end = Math.min(start + limit, matches.length);
      put(key + 'Range', (end ? count(start + 1) + '–' : '') + count(end) + ' dari ' + count(matches.length));
      prev.disabled = start === 0;
      next.disabled = end === matches.length;
      get(key + 'Pages').hidden = matches.length <= limit;
      show(matches.slice(start, end));
    }
    function refresh() {
      const terms = search.value.trim().toLowerCase().split(/\s+/);
      matches = data.filter((item, i) => accepts(item) && terms.every(term => index[i].includes(term)));
      page(0);
    }
    search.addEventListener('input', refresh);
    prev.addEventListener('click', () => page(start - limit));
    next.addEventListener('click', () => page(start + limit));
    return refresh;
  }

  const fields = [
    ['Tipe', 'Type', 'type'], ['Sistem', 'System', 'systems'], ['Ruang', 'Space', 'room'],
    ['Lantai', legacy ? 'Floor' : 'Level', 'level'], ['Pekerjaan', 'Job', 'jobs'], ['Dokumen', 'Document', 'documents']
  ];
  function values(asset, field) {
    const value = asset[field];
    if (legacy && (field === 'room' || field === 'level') && typeof value === 'string') {
      return value.split(',').map(name => name.trim());
    }
    return Array.isArray(value) ? value : [value];
  }
  let selected, relation;
  function trace(field, label, value) {
    relation = field ? { field, value } : null;
    get('related').hidden = !relation;
    put('related', relation ? combine(label, value) : '');
    get('assetSearch').value = '';
    refreshAssets();
    get('assetSearch').focus();
  }
  function detail(asset) {
    const box = get('assetDetails');
    box.replaceChildren();
    if (!asset) {
      add(box, 'p', assets.length ? 'Tidak ada aset yang cocok. Ubah pencarian atau hapus filter.' :
        'Tidak ada aset yang bisa ditelusuri. Periksa lembar Component dan daftar temuan.', 'note');
      return;
    }
    add(box, 'p', 'Komponen · Component', 'label');
    add(box, 'h2', asset.id || blank);
    add(box, 'p', 'Elemen ' + (asset.elementId || blank) + '  ·  Nomor seri ' + (asset.serial || blank), 'identity');
    if (asset.assetIdentifier || asset.tagNumber) {
      add(box, 'p', combine(asset.assetIdentifier && 'ID aset ' + asset.assetIdentifier, asset.tagNumber && 'Tag ' + asset.tagNumber), 'identity');
    }
    const dates = add(box, 'dl', null, 'dates');
    for (const [label, value, expired] of [['Terpasang', asset.installedOn], ['Awal garansi', asset.warrantyStart],
      ['Akhir garansi', asset.warrantyEnd, 'Berakhir'], ['Servis berikutnya', asset.nextServiceOn, 'Lewat jadwal']]) {
      const cell = add(dates, 'div');
      add(cell, 'dt', label);
      const day = add(cell, 'dd', date(value));
      if (value) day.title = value;
      // Comparisons use the project's data date, never the computer's clock.
      if (expired && asOf && validDay(value) && value < asOf) add(day, 'small', expired, 'alert');
    }
    add(box, 'h3', 'Relasi aset');
    add(box, 'p', 'Pilih nilai untuk melihat aset lain dengan rujukan yang sama.', 'note');
    const links = add(box, 'dl', null, 'links');
    for (const [label, sheet, field] of fields) {
      const cell = add(links, 'div');
      add(cell, 'dt', combine(label, sheet));
      const refs = values(asset, field).filter(Boolean);
      const target = add(cell, 'dd', refs.length ? '' : blank);
      for (const value of refs) {
        const link = add(target, 'button', value);
        link.setAttribute('aria-label', 'Saring aset berdasarkan ' + label.toLowerCase() + ' ' + value);
        link.addEventListener('click', () => trace(field, sheet, value));
      }
    }
  }
  function assetList(rows) {
    const list = get('assetList');
    list.replaceChildren();
    list.scrollTop = 0;
    const buttons = [];
    function choose(asset) {
      selected = asset;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', rows[i] === asset));
      detail(asset);
    }
    for (const asset of rows) {
      const button = add(list, 'button');
      button.setAttribute('aria-controls', 'assetDetails');
      add(button, 'strong', asset.id || blank);
      add(button, 'span', combine(asset.type, asset.room, asset.level));
      button.addEventListener('click', () => choose(asset));
      buttons.push(button);
    }
    // Compare the records themselves. Duplicate component IDs can occur in a rejected file.
    choose(rows.includes(selected) ? selected : rows[0]);
  }
  const refreshAssets = results('asset', assets, 10, asset =>
    !relation || values(asset, relation.field).includes(relation.value), assetList);
  get('assetClear').addEventListener('click', () => trace());
  refreshAssets();

  const sheets = get('sheetFilter');
  for (const name of [...new Set(issues.map(row => row.table).filter(Boolean))].sort()) {
    add(sheets, 'option', name).value = name;
  }
  const refreshIssues = results('issue', issues, 30, item => !sheets.value || item.table === sheets.value, rows => {
    get('issueRows').replaceChildren();
    get('issueScroll').scrollTop = 0;
    get('issueScroll').hidden = !rows.length;
    get('noIssues').hidden = rows.length > 0;
    put('noIssues', issues.length ? 'Tidak ada temuan yang sesuai dengan filter.' : 'Tidak ada temuan dalam pemeriksaan ini.');
    for (const { table, row, field, message, code } of rows) {
      const tr = add(get('issueRows'), 'tr');
      add(tr, 'td', table || blank);
      add(tr, 'td', row ?? blank);
      add(tr, 'td', field || blank);
      const action = add(tr, 'td', message);
      add(action, 'code', code);
    }
  });
  sheets.addEventListener('change', refreshIssues);
  get('issueClear').addEventListener('click', () => {
    sheets.value = get('issueSearch').value = '';
    refreshIssues();
    get('issueSearch').focus();
  });
  get('issueTools').hidden = !issues.length;
  refreshIssues();

  const info = [['Sumber', origin], ['Profil', profile]];
  if (report.comparison) info.push(['Pemeriksaan', 'Perbandingan dengan proyek 7D']);
  if (report.importCheck) {
    const { expected, received, matched } = report.importCheck;
    info.push(['Hasil impor lokal', count(matched) + ' dari ' + count(expected) + ' aset cocok'],
      ['Baris dari pengelola', count(received)]);
  }
  if (project) info.push(['Penerima', project.recipient], ['Tanggal data', date(project.asOf)]);
  if (context) {
    info.push(['Kontainer', context.containerId], ['TIDP', combine(context.tidpId, context.tidpRevision)],
      ['Baseline MIDP', context.baseline], ['Model', combine(context.modelId, context.modelRevision)], ['AIR', context.air]);
    if (context.profile) info.push(['Sumber profil', context.profile]);
    if (context.format) info.push(['Format penyerahan', context.format]);
    if (context.milestone) info.push(['Milestone', context.milestone]);
    if (context.due) info.push(['Target penyerahan', date(context.due)]);
    if (context.owner) info.push(['Penanggung jawab', context.owner]);
    if (context.reviewer) info.push(['Pemeriksa', context.reviewer]);
    if (context.excludedCount) info.push(['Elemen yang dikecualikan', count(context.excludedCount)]);
  }
  for (const [label, value] of info) {
    const pair = add(get('context'), 'div');
    add(pair, 'dt', label);
    add(pair, 'dd', value || blank);
  }
  for (const [table, n] of Object.entries(counts)) {
    const pair = add(get('counts'), 'div');
    add(pair, 'dt', table);
    add(pair, 'dd', count(n));
  }
  if (!Object.keys(counts).length) put('counts', 'Jumlah baris belum tersedia.');
}

const css = `
:root {
  --ink:#132e47;--blue:#225dc1;--teal:#08756e;--muted:#53697d;--line:#dbe4eb;--soft:#f5f8fb;
  font:15px/1.5 "Segoe UI",Arial,sans-serif;color:var(--ink);background:#f1f5f8;
  font-variant-numeric:tabular-nums;color-scheme:light;overflow-wrap:anywhere;scroll-padding-top:16px
}
* { box-sizing:border-box }
[hidden] { display:none!important }
body,h1,h2,h3,p,dl,dd { margin:0 }
h1,h2,h3 { line-height:1.25;letter-spacing:-.45px }
h1 { font-size:24px }
h2 { font-size:21px }
h3 { font-size:17px }
button,input,select { font:inherit;color:inherit;min-width:0;max-width:100% }
button,select { cursor:pointer }
button { border:0;background:transparent;padding:0;font-weight:600;color:var(--blue);overflow-wrap:anywhere }
button:disabled { opacity:.5;cursor:default }
:focus-visible { outline:3px solid #cd661f;outline-offset:2px }
a { text-decoration:none;color:inherit }
.wrap { max-width:1264px;padding-inline:32px;margin:auto }
header { background:#102c44;color:white }
header .wrap,.brand,.meta,nav .wrap,.controls,.tools,.pages,.pages span,#counts div { display:flex;align-items:center;gap:12px }
header .wrap { min-height:94px;padding-block:16px;justify-content:space-between }
.brand svg { flex:none }
#profile,.label { font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:var(--teal) }
#profile { color:#95ddd9;letter-spacing:1.75px }
.meta { font-size:14px;color:#deedfa;flex:none }
#verdict { padding:5px 11px;border-radius:6px;font-size:13px;font-weight:600 }
#verdict:before { content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;margin-right:7px }
.ok { background:#174e54;color:#b7f7e1 }
.warning { background:#604025;color:#ffdda5 }
nav { background:white;border-bottom:1px solid var(--line) }
nav .wrap { gap:28px }
nav a { padding:16px 0 13px;font-size:14px;font-weight:600;color:var(--muted);border-bottom:3px solid transparent }
nav a:hover,nav a:focus-visible { color:var(--blue);border-color:currentColor }
nav span { display:inline-block;background:#eef2f6;padding:1px 7px;border-radius:6px;font-size:12px;color:var(--ink);margin-left:4px }
.alert,#review,#related { background:#fff2dd;color:#903f11 }
main { padding-top:24px;display:grid;grid-template-columns:minmax(0,1fr);gap:20px }
section,.banner { background:white;border:1px solid var(--line);border-radius:14px;padding:24px }
.banner { padding:13px 20px;font-size:14px }
#review { border-color:#f1d6ae }
#review a { font-weight:bold;text-decoration:underline }
#assets { display:grid;grid-template-columns:minmax(260px,1fr) minmax(0,2.35fr);gap:28px }
.catalog { min-width:0;border-right:1px solid var(--line);padding-right:24px }
input,select { background:white;border:1px solid #b7c9d8;border-radius:7px;padding:8px 10px;font-size:14px }
.controls,.tools { margin-top:14px }
.controls input { width:100% }
.controls button,.tools button { flex:none;font-size:14px }
.controls button:hover,.tools button:hover { text-decoration:underline }
.tools { flex-wrap:wrap }
.tools input { width:360px }
.pages { justify-content:space-between;font-size:13px;color:var(--muted);margin:12px 0;min-height:20px }
.pages button { padding:4px 9px;border-radius:6px;border:1px solid var(--line) }
#related { margin-top:8px;padding:4px 8px;border-radius:6px;font-size:13px }
#assetList { display:grid;gap:8px;max-height:382px;overflow:auto;scrollbar-width:thin }
#assetList button { border:1px solid var(--line);padding:12px 15px;border-radius:9px;text-align:left;color:var(--ink);outline-offset:-3px }
#assetList button:hover,.links button:hover { background:#e1ecfe }
#assetList button[aria-pressed=true] { border-color:#85afe9;background:#edf4ff;box-shadow:inset 4px 0 var(--blue);color:#174f9c }
#assetList span { display:block;color:var(--muted);font-size:13px;font-weight:400;margin-top:2px }
.identity { font-size:14px;margin-top:3px;color:var(--muted) }
.dates,.links,#context,#counts { display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px }
.dates { padding:16px;background:var(--soft);border-radius:10px;margin:20px 0 }
dt,.note,footer { font-size:13px;color:var(--muted) }
dd { font-weight:600;font-size:14px;margin-top:3px }
.dates small { margin-top:5px;display:table;border-radius:5px;padding:1px 7px }
.note { margin-top:5px }
.links { grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 24px;margin-top:13px }
.links div { border-top:1px solid var(--line);padding-top:10px }
.links dd { display:flex;flex-wrap:wrap;gap:6px }
.links button { background:#edf4ff;color:#154f9e;font-size:13px;padding:4px 9px;border-radius:6px;text-align:left }
#issueScroll { overflow:auto;max-height:58vh;border:1px solid var(--line);border-radius:9px }
table { width:100%;border-spacing:0;font-size:14px;table-layout:fixed }
th,td { padding:12px 15px;text-align:left;vertical-align:top }
th { background:#e8eff6;color:#264b67;position:sticky;top:0 }
th:first-child { width:16% }
th:nth-child(2) { width:10% }
th:nth-child(3) { width:22% }
td { border-top:1px solid var(--line) }
td:first-child { font-weight:600 }
tr:nth-child(even) td { background:#f7fafd }
code { display:block;font-size:12px;color:#8d4413;margin-top:3px }
#context { margin:16px 0 22px }
#counts { margin-top:14px;gap:8px }
#counts div { justify-content:space-between;background:var(--soft);padding:7px 12px;border-radius:6px }
#counts dd { margin:0 }
footer.wrap { padding-block:20px 32px }
@media(max-width:980px) {
  .wrap { padding-inline:20px }
  #assets { gap:18px }
  .catalog { padding-right:16px }
  .dates,#context,#counts { grid-template-columns:repeat(2,minmax(0,1fr)) }
}
@media(max-width:760px) {
  .wrap { padding-inline:16px }
  main { gap:14px;padding-top:16px }
  section,.banner { padding:16px }
  header .wrap { flex-direction:column;align-items:flex-start }
  .meta { flex-wrap:wrap;font-size:13px }
  h1,h2 { font-size:20px }
  nav .wrap { gap:16px }
  nav a { font-size:13px;padding-block:12px 9px }
  #assets { grid-template-columns:minmax(0,1fr) }
  .catalog { padding:0 0 12px;border:0;border-bottom:1px solid var(--line) }
  #assetList { max-height:164px }
  .tools input { width:100% }
  .tools select { flex:1 }
  thead { position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden }
  tr { display:grid;grid-template-columns:1fr auto;gap:4px 10px;padding:12px }
  tr+tr { border-top:1px solid var(--line) }
  tr:nth-child(even) { background:#f7fafd }
  td { padding:0;border:0 }
  td:nth-child(2):before { content:"Baris " }
  td:nth-child(3):before { content:"Kolom " }
  td:nth-child(n+3) { grid-column:1/-1 }
  td:nth-child(3) { color:var(--muted);font-size:13px }
}
@media(max-width:410px) {
  nav .wrap { gap:12px }
  nav span { margin:0 }
  .links,#counts { grid-template-columns:minmax(0,1fr) }
}
@media print {
  header { color:var(--ink);background:white }
  #profile,.meta { color:var(--muted) }
  nav,.catalog,.tools,.pages span { display:none }
  #assets { display:block }
  #issueScroll { max-height:none;overflow:visible }
  tr { break-inside:avoid }
}
`.replace(/\r\n?/g, '\n');

const hash = value => createHash('sha256').update(value).digest('base64');
const pager = (id, label) => `<div class="pages"><output id="${id}Range" aria-label="Hasil ${label}"></output>
  <span id="${id}Pages"><button id="${id}Prev" aria-label="Halaman ${label} sebelumnya">Kembali</button>
  <button id="${id}Next" aria-label="Halaman ${label} berikutnya">Lanjut</button></span></div>`;

export function cobieView(report) {
  const script = ('(' + mountCobie + ')(JSON.parse(document.getElementById("data").textContent));').replace(/\r\n?/g, '\n');
  // Leave source registers, internal paths and export logs in the separate machine-readable report.
  const { status, version, release, source, comparison, project, context, counts, assets, issues } = report;
  const visible = { status, version, release, source, comparison, project, counts, assets, issues, importCheck:report.importCheck,
    context: context && { ...context, exclusions: undefined, excludedCount: context.exclusions?.length } };
  const data = JSON.stringify(visible).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
  return `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash(script)}'; style-src 'sha256-${hash(css)}'; base-uri 'none'; form-action 'none'">
<title>Register aset COBie</title>
<style>${css}</style>
</head><body>
<header><div class="wrap">
  <div class="brand">
    <svg viewBox="0 0 44 44" role="img" aria-label="BIM" width="42" height="42">
      <path d="M3 12 22 2l19 10-19 10Z" fill="#70d8cb"/>
      <path d="M3 17 19.5 26v16L3 33Z" fill="#d6eeff"/>
      <path d="M24.5 26 41 17v16l-16.5 9Z" fill="#74a9f4"/>
    </svg>
    <div><p id="profile">COBie</p><h1 id="title">Register aset</h1></div>
  </div>
  <div class="meta"><span id="asOf"></span><span id="verdict"></span></div>
</div></header>
<nav aria-label="Bagian laporan"><div class="wrap">
  <a href="#assets">Aset <span id="nAssets"></span></a>
  <a href="#findings">Temuan <span id="nIssues"></span></a>
  <a href="#package">Isi paket</a>
</div></nav>
<noscript>Aktifkan JavaScript lokal untuk menelusuri data aset dan temuan.</noscript>
<main class="wrap">
  <p class="banner" id="legacy" hidden>Profil COBie 2.4 mencakup pemeriksaan terbatas atas kunci dan relasi antarlembar.</p>
  <p class="banner" id="review" hidden>Data masih perlu diklarifikasi. <a href="#findings">Tinjau temuan</a> sebelum memakai informasi aset.</p>
  <section id="assets" aria-label="Penelusuran aset">
    <div class="catalog">
      <h2>Daftar aset</h2>
      <div class="controls">
        <input id="assetSearch" type="search" aria-label="Cari aset" placeholder="ID, ruang, seri, dokumen…" autocomplete="off">
        <button id="assetClear" aria-label="Hapus filter aset">Atur ulang</button>
      </div>
      <p id="related" hidden></p>
      ${pager('asset', 'aset')}
      <div id="assetList"></div>
    </div>
    <article id="assetDetails" aria-label="Detail aset terpilih" aria-live="polite"></article>
  </section>
  <section id="findings" aria-labelledby="issueTitle">
    <h2 id="issueTitle">Temuan pemeriksaan</h2>
    <div id="issueTools">
      <p class="note">Perbaiki data pada lembar dan baris sumber. Jika baris kosong, periksa kolom atau bagian proyek yang disebutkan. Jalankan kembali pemeriksaan.</p>
      <div class="tools">
        <input id="issueSearch" type="search" aria-label="Cari temuan" placeholder="Lembar, baris, kolom, kode, pesan…" autocomplete="off">
        <select id="sheetFilter" aria-label="Saring temuan per lembar"><option value="">Semua lembar</option></select>
        <button id="issueClear" aria-label="Hapus filter temuan">Atur ulang</button>
      </div>
      ${pager('issue', 'temuan')}
    </div>
    <p id="noIssues" class="note"></p>
    <div id="issueScroll" tabindex="0" role="region" aria-label="Daftar temuan">
      <table id="issues" aria-labelledby="issueTitle">
        <thead><tr><th scope="col">Lembar</th><th scope="col">Baris</th><th scope="col">Kolom</th><th scope="col">Tindakan dan kode</th></tr></thead>
        <tbody id="issueRows"></tbody>
      </table>
    </div>
  </section>
  <section id="package" aria-labelledby="packageTitle">
    <h2 id="packageTitle">Isi paket</h2>
    <dl id="context"></dl>
    <h3>Jumlah baris per lembar</h3>
    <dl id="counts"></dl>
  </section>
</main>
<footer class="wrap">Tanda — berarti informasi tidak tersedia dalam laporan ini. Tinjauan lokal ini tidak memberikan persetujuan serah terima. Verifikasi bukti dan kewenangan CDE mengikuti prosedur proyek dengan acuan ISO 19650.</footer>
<script type="application/json" id="data">${data}</script>
<script>${script}</script>
</body></html>
`;
}
