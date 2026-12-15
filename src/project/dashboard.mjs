// This function is embedded in the offline HTML. Project strings go through textContent only.
export function mountReport(data, mountScene) {
  const byId = id => document.getElementById(id);
  const { stages, project, issues, sources, model, progressValue, informationManagement: policy } = data;
  const { TIDP, MIDP, '4D': schedule, '5D': cost, '6D': impact, '7D': assets } = stages;
  const ready = stage => stage?.status === 'ready_for_review';
  const status = { ready_for_review: 'Siap ditinjau', needs_clarification: 'Perlu klarifikasi', blocked: 'Tertahan' };
  const badge = {
    submitted_on_time: 'Tepat waktu', submitted_late: 'Terlambat', not_reported: 'Belum dilaporkan',
    past_due_unconfirmed: 'Lewat target', planned: 'Rencana', scheduled: 'Terjadwal', overdue: 'Terlambat',
    due_today: 'Hari ini', active: 'Aktif', expired: 'Berakhir', pending: 'Belum mulai',
    modified: 'Diubah', added: 'Ditambah', removed: 'Dihapus', modelled: 'Simulasi', measured: 'Terukur'
  };
  const tabs = { home: 'Ikhtisar', TIDP: 'TIDP', MIDP: 'MIDP', '4D': '4D Jadwal', '5D': '5D Biaya',
    '6D': '6D Kinerja', '7D': '7D Aset', sources: 'Sumber', issues: 'Temuan' };
  const blank = '—';
  const formatNumber = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 9 });
  const formatDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const day = s => Date.parse(s) / 86400000;
  const date = s => s && Number.isFinite(Date.parse(s)) ? formatDate.format(Date.parse(s)) : blank;
  const calendar = n => new Date(n * 86400000).toISOString().slice(0, 10);
  const num = n => n != null && Number.isFinite(n) ? formatNumber.format(n) : blank;
  const pct = n => n == null ? blank : num(n) + '%';
  const signed = n => n > 0 ? '+' + num(n) : num(n);
  const money = (n, unit = cost?.totals?.currency) => n == null ? blank :
    (n < 0 ? '−' : '') + (unit === 'IDR' ? 'Rp' : unit + ' ') + num(Math.abs(n));
  const asText = x => Array.isArray(x) ? x.map(v => typeof v === 'object' ? v.id + '+' + v.lagDays : v).join(', ') || blank :
    typeof x === 'number' ? num(x) : x == null || x === '' ? blank : String(x);
  function el(parent, tag, cls, content) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content != null) node.textContent = content;
    parent.append(node);
    return node;
  }
  function button(parent, label, click, cls = '') {
    const b = el(parent, 'button', cls, label);
    b.type = 'button';
    b.addEventListener('click', click);
    return b;
  }
  const page = byId('page'), nav = byId('nav');
  const links = data.links ?? [];
  const elements = new Map(model?.elements?.map(e => [e.id, e]));
  const references = new Map(links.map(row => [row.elementId, row]));
  const activities = ready(schedule) ? schedule.rows : [];
  const tasks = new Map(activities.map(a => [a.id, a]));
  const service = new Map(ready(assets) ? assets.rows.map(row => [row.id, row]) : []);
  const selectedAtStart = links.find(row => row.actualPct > 0 && row.actualPct < 100) ?? links[0];
  let current = selectedAtStart?.elementId, angle = 0, plan = false;
  const start = activities.reduce((t, a) => Math.min(t, day(a.start)), Infinity);
  const end = activities.reduce((t, a) => Math.max(t, day(a.finish)), -Infinity);
  const asOf = project ? day(project.asOf) : null;
  let simulated = Math.min(end, Math.max(start, asOf));
  const ms = project ? date(project.asOf) : blank;
  const isReady = ready(data);
  byId('mode').textContent = 'TINJAUAN BIM  /  ' + (project?.synthetic ? 'LATIHAN' : 'DRAF LOKAL');
  byId('project').textContent = project ? project.id + '   ·   ' + project.area : 'Masukan proyek';
  byId('asOf').textContent = project ? 'Data per ' + ms : '';
  byId('verdict').textContent = status[data.status];
  byId('verdict').className = isReady ? 'ok' : 'attention';
  document.title = byId('project').textContent + ' · Tinjauan BIM';

  function section(title, note, cls = 'panel') {
    const box = el(page, 'section', cls);
    el(box, 'h2', '', title);
    if (note) el(box, 'p', 'muted', note);
    return box;
  }
  function cards(entries) {
    const row = el(page, 'div', 'cards');
    for (const [label, number, note, key] of entries) {
      const card = key ? button(row, '', () => open(key), 'card') : el(row, 'div', 'card');
      el(card, 'span', 'eyebrow', label);
      el(card, 'b', '', number);
      if (note) el(card, 'span', 'muted', note);
    }
    if (!entries.length) row.remove();
  }
  function metrics() {
    const items = [];
    const overview = ready(MIDP) ? MIDP : ready(TIDP) ? TIDP : null;
    if (overview) {
      const submitted = overview.rows.filter(r => r.actual).length;
      const late = overview.rows.filter(r => r.delivery === 'submitted_late').length;
      items.push(['Penyerahan informasi', submitted + ' / ' + overview.rows.length + ' dikirim',
        overview.teams.length + ' tim · ' + late + ' terlambat', ready(MIDP) ? 'MIDP' : 'TIDP']);
    } else if (ready(schedule)) {
      items.push(['Aktivitas', activities.length, schedule.baseline, '4D']);
    }
    if (ready(cost)) items.push(['Estimasi biaya', money(cost.totals.estimate), 'Kontrak ' + money(cost.totals.contractValue), '5D']);
    if (ready(impact)) {
      const energy = impact.energy;
      const eui = energy && num(energy.euiKwhM2Year) + ' kWh/m² per tahun';
      if (impact.totalKgCO2e != null) items.push(['Karbon ' + impact.module, num(impact.totalKgCO2e) + ' kgCO₂e',
        eui ? 'EUI ' + eui : impact.rows.length + ' elemen', '6D']);
      else if (energy) items.push(['Intensitas energi', eui, badge[energy.method], '6D']);
    }
    if (ready(assets)) {
      const s = assets.summary;
      items.push(['Pemeliharaan', num(s.assetCount) + ' aset', assets.mode === 'planning' ? 'Dalam perencanaan' :
        s.overdueCount + ' terlambat · ' + s.dueTodayCount + ' hari ini', '7D']);
    }
    cards(items);
  }

  function timeline(parent, choose) {
    const box = el(parent, 'div', 'gantt');
    const heading = el(box, 'div', 'ganttHead');
    el(heading, 'h3', '', 'Jadwal konstruksi');
    el(heading, 'span', 'muted', date(calendar(start)) + ' – ' + date(calendar(end)));
    const bars = el(box, 'div', 'bars');
    const span = end - start + 1;
    const records = activities.map(a => {
      const row = a.elementIds.length ? button(bars, '', () => choose(a.elementIds[0]), 'bar') : el(bars, 'div', 'bar');
      const title = el(row, 'span', 'job');
      el(title, 'strong', '', a.id);
      el(title, 'span', '', a.title);
      row.title = a.title + ' · ' + date(a.start) + ' – ' + date(a.finish) + ' · ' + (a.nonModelReason || a.elementIds.join(', '));
      const rail = el(row, 'span', 'rail');
      const slot = el(rail, 'span', 'slot');
      slot.style.left = 100 * (day(a.start) - start) / span + '%';
      slot.style.width = 100 * a.durationDays / span + '%';
      const fill = el(slot, 'span', 'done');
      const marker = el(rail, 'span', 'marker');
      const result = el(row, 'strong', 'amount');
      return { a, row, fill, marker, result };
    });
    el(box, 'p', 'muted', 'Panjang batang mengikuti durasi rencana. Isian menunjukkan persentase pada tampilan terpilih.');
    return (getPercent, when) => {
      for (const { a, row, fill, marker, result } of records) {
        const value = getPercent(a);
        row.classList.toggle('chosen', a.elementIds.includes(current));
        fill.style.width = (value ?? 0) + '%';
        fill.className = 'done ' + state(value);
        marker.hidden = when < start || when > end;
        marker.style.left = 100 * Math.min(1, Math.max(0, (when - start + 1) / span)) + '%';
        result.textContent = pct(value);
      }
    };
  }
  function state(value) {
    return value == null ? 'unknown' : value === 100 ? 'complete' : value > 0 ? 'active' : 'pending';
  }
  function explorer() {
    if (!links.length) return;
    const panel = el(page, 'section', 'panel explore');
    const head = el(panel, 'div', 'exploreHead');
    const about = el(head, 'div');
    el(about, 'h2', '', activities.length ? 'Urutan pekerjaan' : 'Elemen model');
    el(about, 'p', 'muted', [model.containerId, model.revision, model.frame, ready(schedule) && schedule.baseline].filter(Boolean).join('  ·  '));
    let toggle, actual, planned, when, slider, showPlan, reset, simulate;
    if (activities.length) {
      toggle = el(head, 'div', 'switch');
      actual = button(toggle, 'Aktual', () => { plan = false; update(); });
      planned = button(toggle, 'Rencana', () => { plan = true; update(); });
    }
    const split = el(panel, 'div', 'split');
    const left = el(split, 'div', 'stage');
    const art = el(left, 'div', 'visual');
    const select = id => { current = id; update(); };
    const registry = new Map();
    let render;
    if (model.geometry?.length) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      art.append(svg);
      render = mountScene(svg, model.geometry, select);
      const spin = el(art, 'div', 'spin');
      for (const [symbol, delta, tip] of [['↶', -30, 'Putar kiri 30°'], ['↷', 30, 'Putar kanan 30°']]) {
        const rotate = button(spin, symbol, () => { angle = (angle + delta + 360) % 360; update(); });
        rotate.setAttribute('aria-label', tip);
        rotate.title = tip;
      }
    } else {
      art.className = 'visual registry';
      el(art, 'h3', '', 'Register elemen');
      el(art, 'p', 'muted', 'Kuantitas berasal dari register terukur. Pilih elemen untuk meninjau data terkait.');
      for (const e of elements.values()) {
        const b = button(art, '', () => select(e.id), 'record');
        const marker = el(b, 'span');
        const desc = el(b, 'span');
        el(desc, 'b', '', e.id + '  ·  ' + e.type);
        el(desc, 'span', 'muted', e.locator);
        const value = el(b, 'strong');
        registry.set(e.id, { b, marker, value });
      }
    }
    if (activities.length) {
      const legend = el(left, 'div', 'legend');
      for (const [name, label] of [['complete','Selesai'], ['active','Berjalan'], ['pending','Belum mulai'], ['unknown','Tanpa data']]) {
        const item = el(legend, 'span');
        el(item, 'i', name);
        el(item, 'span', '', label);
      }
      const ctrl = el(left, 'div', 'control');
      when = el(ctrl, 'strong');
      showPlan = button(ctrl, 'Telusuri rencana →', () => { plan = true; update(); slider.focus(); }, 'action');
      simulate = el(ctrl, 'div', 'simulate');
      slider = el(simulate, 'input');
      slider.type = 'range';
      slider.min = String(start);
      slider.max = String(end);
      slider.setAttribute('aria-label', 'Tanggal simulasi rencana');
      slider.addEventListener('input', () => { simulated = Number(slider.value); update(); });
      reset = button(simulate, 'Hari data', () => { simulated = Math.min(end, Math.max(start, asOf)); update(); }, 'action');
      reset.hidden = asOf < start || asOf > end;
    }
    const side = el(split, 'aside');
    const title = el(side, 'div', 'pick');
    const caption = el(title, 'label', 'eyebrow', 'Elemen terpilih');
    caption.htmlFor = 'element';
    const picker = el(title, 'select');
    picker.id = 'element';
    for (const { elementId } of links) el(picker, 'option', '', elementId).value = elementId;
    picker.addEventListener('change', () => select(picker.value));
    const body = el(side, 'div');
    body.setAttribute('aria-live', 'polite');
    const refreshTimeline = activities.length ? timeline(panel, select) : null;
    function update() {
      const ref = references.get(current), e = elements.get(current), task = tasks.get(ref.activityId);
      const clock = plan ? simulated : asOf;
      const percent = a => !a ? null : !plan ? a.actualPct :
        Math.round(1e6 * Math.max(0, Math.min(1, (clock - day(a.start) + 1) / a.durationDays))) / 1e4;
      const fills = new Map();
      for (const row of links) {
        const value = percent(tasks.get(row.activityId));
        fills.set(row.elementId, state(value));
        const entry = registry.get(row.elementId);
        if (entry) {
          entry.b.setAttribute('aria-pressed', current === row.elementId);
          entry.marker.className = 'dot ' + state(value);
          entry.value.textContent = activities.length ? pct(value) : '';
        }
      }
      render?.(fills, current, angle);
      if (activities.length) {
        actual.setAttribute('aria-pressed', !plan);
        planned.setAttribute('aria-pressed', plan);
        when.textContent = (plan ? 'Rencana · ' : 'Aktual · ') + date(calendar(clock));
        showPlan.hidden = plan;
        simulate.hidden = !plan;
        slider.value = String(simulated);
        slider.setAttribute('aria-valuetext', date(calendar(simulated)));
        refreshTimeline(percent, clock);
      }
      picker.value = current;
      body.replaceChildren();
      const dims = [e.length_m, e.width_m, e.height_m];
      el(body, 'h3', '', e.type);
      el(body, 'p', 'muted', model.geometry ? dims.map(num).join(' × ') + ' m  ·  ' + num(e.area_m2) + ' m² bruto' : e.locator);
      function line(label, value, cls = '') {
        const entry = el(body, 'div', 'detail ' + cls);
        el(entry, 'span', '', label);
        el(entry, 'strong', '', value ?? blank);
      }
      if (task) {
        line('4D · ' + task.id, task.title);
        const value = percent(task);
        for (const [label, amount, kind] of [['Rencana', plan ? value : ref.plannedPct, 'pending'], ['Aktual', ref.actualPct, 'active']]) {
          if (plan && label === 'Aktual') continue;
          const line = el(body, 'div', 'meter');
          el(line, 'span', '', label);
          el(el(line, 'span', 'track'), 'span', kind).style.width = (amount ?? 0) + '%';
          el(line, 'strong', '', pct(amount));
        }
        if (!plan && task.variancePctPoints != null) {
          line('Selisih progres', signed(task.variancePctPoints) + ' poin persentase', task.variancePctPoints < 0 ? 'warn' : '');
        } else if (!plan) el(body, 'p', 'muted', 'Progres aktual belum dilaporkan.');
      }
      if (ready(cost)) line('5D · ' + (ref.items.join(', ') || 'Biaya'), money(ref.estimate, ref.currency));
      if (ready(impact) && impact.totalKgCO2e != null) line('6D · ' + impact.module, ref.kgCO2e == null ? blank : num(ref.kgCO2e) + ' kgCO₂e');
      if (ready(assets)) {
        line('7D · ID aset', ref.assetId);
        line(assets.mode === 'planning' ? 'Rencana servis' : 'Servis berikutnya', date(ref.nextServiceOn));
        const detail = service.get(ref.assetId);
        if (detail?.mode === 'installed') {
          line('Pemeliharaan', badge[detail.maintenanceStatus], detail.maintenanceStatus === 'scheduled' ? '' : 'warn');
          if (detail.warrantyStatus) line('Garansi', badge[detail.warrantyStatus], detail.warrantyStatus === 'expired' ? 'warn' : '');
        }
      }
    }
    update();
  }

  const dateKeys = new Set(['start','finish','due','check','actual','milestoneDate','previousDue','actualStart','actualFinish',
    'nextServiceOn','warrantyStart','warrantyEnd','plannedStart','installedOn','commissionedOn','lastServiceOn','rateDate',
    'validFrom','validUntil','end']);
  const translate = new Set(['change','delivery','method','maintenanceStatus','warrantyStatus']);
  function display(row, key) {
    const val = row[key];
    if (val == null) return blank;
    if (dateKeys.has(key)) return date(val);
    if (translate.has(key) && Object.hasOwn(badge, val)) return badge[val];
    if (['actualPct', 'plannedPct'].includes(key)) return pct(val);
    if (['estimate','contractValue','variance','rate'].includes(key)) return money(val, row.currency);
    if (['delta','variancePctPoints','actualVarianceDays','shiftDays'].includes(key)) return signed(val);
    return asText(val);
  }
  // Keep reports readable on a phone and the number of DOM nodes bounded for long registers.
  function table(title, rows, columns, note, allowEmpty = false) {
    if (!rows?.length && !allowEmpty) return;
    const box = section(title, note);
    const fields = Object.entries(columns);
    if (!rows?.length) {
      el(box, 'p', 'empty', 'Tidak ada baris untuk ditampilkan.');
      return;
    }
    const tools = el(box, 'div', 'tools');
    const search = el(tools, 'input');
    search.type = 'search';
    search.placeholder = 'Cari di tabel';
    search.setAttribute('aria-label', 'Cari di ' + title);
    const counter = el(tools, 'span', 'muted');
    counter.setAttribute('aria-live', 'polite');
    const previous = button(tools, '←', () => { part--; draw(); });
    const next = button(tools, '→', () => { part++; draw(); });
    previous.setAttribute('aria-label', 'Halaman sebelumnya');
    next.setAttribute('aria-label', 'Halaman berikutnya');
    const scroll = el(box, 'div', 'scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', title);
    const grid = el(scroll, 'table');
    const headings = el(el(grid, 'thead'), 'tr');
    for (const [, label] of fields) el(headings, 'th', '', label).scope = 'col';
    const body = el(grid, 'tbody');
    let part = 0, filtered = rows;
    const limit = 100;
    function draw() {
      body.replaceChildren();
      scroll.scrollTop = 0;
      previous.hidden = next.hidden = filtered.length <= limit;
      previous.disabled = part === 0;
      next.disabled = (part + 1) * limit >= filtered.length;
      counter.textContent = filtered.length <= limit ? num(filtered.length) + ' baris' :
        num(part * limit + 1) + '–' + num(Math.min(filtered.length, (part + 1) * limit)) + ' dari ' + num(filtered.length);
      for (const row of filtered.slice(part * limit, (part + 1) * limit)) {
        const tr = el(body, 'tr');
        for (const [i, [key]] of fields.entries()) {
          const x = row[key], formatted = display(row, key);
          const cell = el(tr, 'td', typeof x === 'number' ? 'number' : '');
          if (formatted.length <= 22 && (!i ? formatted.length <= 13 : true)) cell.classList.add('short');
          else cell.classList.add('wide');
          if (translate.has(key) && x) {
            const warning = ['submitted_late','past_due_unconfirmed','overdue','expired','due_today'].includes(x);
            el(cell, 'span', 'pill' + (warning ? ' amber' : ''), formatted);
          } else cell.textContent = formatted;
          if (i === 0) cell.classList.add('pinned');
        }
      }
    }
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      filtered = !q ? rows : rows.filter(r => fields.some(([k]) =>
        (display(r, k) + ' ' + asText(r[k])).toLowerCase().includes(q)));
      part = 0;
      draw();
    });
    draw();
  }
  function progress() {
    if (!progressValue) return;
    const { planned, recorded, delta } = progressValue;
    const box = section('Nilai progres per ' + ms, 'Estimasi tiap elemen dikalikan progresnya. Konfirmasi tagihan dan pengeluaran melalui catatan keuangan proyek.');
    const group = el(box, 'div', 'values');
    for (const [label, value] of [['Rencana', planned], ['Progres tercatat', recorded], ['Tercatat − rencana', delta]]) {
      const cell = el(group, 'div');
      el(cell, 'span', 'eyebrow', label);
      el(cell, 'b', value < 0 ? 'warn' : '', value == null ? 'Belum diketahui' : money(value));
    }
  }
  function delivery(key) {
    const stage = stages[key];
    if (key === 'MIDP') {
      table('Perubahan MIDP', stage.changes, { id:'Kontainer', change:'Perubahan', previousDue:'Target lama',
        due:'Target baru', shiftDays:'Geser (hari)', previousTidpRevision:'Revisi lama', tidpRevision:'Revisi baru',
        previousBaseline:'Acuan lama', baseline:'Acuan baru', reason:'Alasan' });
    } else table('Rencana per tim', stage.teams, { team:'Tim', tidpId:'ID TIDP', tidpRevision:'Revisi', source:'Sumber', containers:'Kontainer' });
    table(key === 'TIDP' ? 'Rincian penyerahan tiap tim' : 'Rencana induk · ' + (stage.baseline ?? blank),
      stage.rows, { id:'Kontainer', team:'Tim', stage:'Tahap', title:'Keluaran', due:'Target serah', actual:'Serah aktual',
        delivery:'Status serah', actualVarianceDays:'Selisih (hari)', dependsOn:'Pendahulu', unconfirmedInputs:'Serah pendahulu belum tercatat',
        start:'Mulai', check:'Pemeriksaan', milestone:'Milestone', milestoneDate:'Batas', milestoneBufferDays:'Cadangan (hari)',
        owner:'PIC', reviewer:'Pemeriksa', format:'Format', purpose:'Tujuan', acceptance:'Kriteria penerimaan',
        tidpId:'ID TIDP', tidpRevision:'Revisi', actualSource:'Bukti serah' },
      'Tanggal aktual menunjukkan penyerahan yang dilaporkan. Periksa keputusan penerimaan di CDE.', true);
  }
  function four() {
    if (ready(schedule)) explorer();
    table('Rincian aktivitas', schedule.rows, { id:'Aktivitas', title:'Pekerjaan', wbs:'WBS', elementIds:'Elemen', start:'Mulai',
      finish:'Selesai', durationDays:'Hari', predecessors:'Pendahulu FS', plannedPct:'Rencana', actualPct:'Aktual',
      variancePctPoints:'Selisih (poin)', actualStart:'Mulai aktual', actualFinish:'Selesai aktual', actualSource:'Bukti', nonModelReason:'Tanpa model' },
      'Progres per ' + ms + '. Hari kalender mencakup tanggal mulai dan selesai. Tanda — menunjukkan data kosong.', true);
  }
  function five() {
    if (ready(cost)) {
      const t = cost.totals;
      cards([['Estimasi model', money(t.estimate)], ['Nilai kontrak', money(t.contractValue)], ['Estimasi − kontrak', money(t.variance)]]);
    }
    table('Rekonsiliasi BoQ', cost.rows, { id:'Item', title:'Uraian', unit:'Satuan', modelQuantity:'Model', boqQuantity:'BoQ', delta:'Selisih',
      tolerance:'Toleransi', rate:'Tarif', estimate:'Estimasi', contractValue:'Kontrak', variance:'Selisih biaya', elementIds:'Elemen',
      rule:'Aturan', rateDate:'Tanggal tarif', rateSource:'Sumber tarif', measurementSource:'Dasar ukur', boqSource:'Bukti BoQ' },
      'Kuantitas model dikurangi kuantitas BoQ. Cocokkan perbedaan terhadap toleransi tiap item.', true);
    progress();
    table('Alokasi per elemen', cost.allocations, { elementId:'Elemen', itemId:'Item', quantity:'Kuantitas', unit:'Satuan', estimate:'Estimasi' });
    exclusions(cost);
  }
  function exclusions(stage) {
    table('Pengecualian', stage.exclusions, { elementId:'Elemen', reason:'Alasan', source:'Bukti' });
  }
  function six() {
    const e = impact.energy;
    const figures = [];
    if (ready(impact)) {
      if (impact.totalKgCO2e != null) figures.push(['Karbon ' + impact.module, num(impact.totalKgCO2e) + ' kgCO₂e', impact.purpose]);
      if (e) figures.push(['Energi tahunan', num(e.energyKwh) + ' kWh', badge[e.method]],
        ['Intensitas energi', num(e.euiKwhM2Year) + ' kWh/m² per tahun', 'Luas acuan ' + num(e.areaM2) + ' m²']);
      cards(figures);
    }
    table('Karbon material', impact.rows, { elementId:'Elemen', product:'Produk', module:'Modul', quantity:'Kuantitas',
      unit:'Satuan', kgCO2ePerUnit:'kgCO₂e per unit', kgCO2e:'kgCO₂e', source:'Bukti EPD', validFrom:'Mulai', validUntil:'Akhir',
      densityKgM3:'Massa jenis (kg/m³)', densitySource:'Bukti massa jenis' }, impact.boundary);
    if (e) table('Energi pada area acuan', [e], { method:'Metode', basis:'Basis', start:'Awal', end:'Akhir', energyKwh:'Energi (kWh)',
      areaM2:'Luas (m²)', euiKwhM2Year:'EUI (kWh/m² per tahun)', source:'Bukti energi', areaSource:'Bukti luas' }, e.boundary);
  }
  function seven() {
    const planning = assets.mode === 'planning';
    if (ready(assets)) {
      const s = assets.summary;
      const summary = [[planning ? 'Aset rencana' : 'Aset terpasang', num(s.assetCount), assets.purpose]];
      if (!planning) summary.push(['Servis terlambat', num(s.overdueCount)], ['Jatuh tempo hari ini', num(s.dueTodayCount)], ['Garansi berakhir', num(s.expiredWarrantyCount)]);
      cards(summary);
    }
    table('Jadwal pemeliharaan', assets.rows, { id:'ID aset', elementId:'Elemen', room:'Lokasi', nextServiceOn:'Servis berikutnya',
      maintenanceStatus:'Status', owner:'PIC', task:'Pekerjaan', intervalMonths:'Interval (bulan)', manualSource:'Manual',
      ...(planning ? { plannedStart:'Awal rencana' } : { lastServiceOn:'Servis terakhir', serviceSource:'Bukti servis', warrantyStatus:'Garansi' }) },
      planning ? 'Rencana mengikuti kebutuhan informasi aset. Konfirmasikan pemasangan sebelum menggunakannya untuk operasi.' :
        'Status pemeliharaan pada ' + ms + ' dihitung dari tanggal acuan dan interval setiap aset.', true);
    if (!planning) table('Pemasangan dan garansi', assets.rows, { id:'ID aset', serial:'Nomor seri', installedOn:'Terpasang', siteSource:'Bukti lapangan',
      commissionedOn:'Uji fungsi', commissioningSource:'Bukti uji', warrantyStart:'Mulai garansi', warrantyEnd:'Akhir garansi',
      warrantyStatus:'Status', warrantySource:'Bukti garansi' });
    exclusions(assets);
  }

  function home() {
    metrics();
    if (links.length) explorer();
    progress();
    if (links.length) {
      table('Hubungan antar tahap', links, { elementId:'Elemen', type:'Tipe', activityId:'Aktivitas', plannedPct:'Rencana', actualPct:'Aktual',
        items:'Item BoQ', estimate:'Estimasi', kgCO2e:'kgCO₂e', assetId:'ID aset', nextServiceOn:'Servis berikutnya' },
        'Data per ' + ms + '. Kolom kosong berarti data belum tersedia atau berada di luar cakupan pemeriksaan.');
      table('Ukuran elemen', model.elements, { id:'Elemen', type:'Tipe', frame:'Acuan', length_m:'Panjang (m)', width_m:'Tebal (m)',
        height_m:'Tinggi (m)', area_m2:'Luas (m²)', volume_m3:'Volume (m³)' },
        model.geometry ? 'Dinding diukur bruto pada satu sisi tanpa pengurangan bukaan.' : 'Nilai berasal dari register ukuran proyek.');
    }
    if (!links.length && (ready(MIDP) || ready(TIDP))) delivery(ready(MIDP) ? 'MIDP' : 'TIDP');
    if (!links.length && !ready(MIDP) && !ready(TIDP)) showIssues();
  }
  function showSources() {
    if (project) {
      const box = section('Penggunaan informasi', project.purpose + ' · ' + project.recipient);
      el(box, 'p', '', [policy.policyId, policy.revision, policy.policyRef].join(' · '));
      el(box, 'p', 'muted', 'Pasangan kode yang diizinkan untuk tujuan ini · ' +
        policy.allowed.map(r => r.informationState + ' / ' + r.suitabilityCode).join(' · '));
      if (model?.fingerprint) el(box, 'p', 'hash', 'SHA-256 model · ' + model.fingerprint);
    }
    table('Register sumber yang digunakan', sources, { key:'Kunci', id:'ID sumber', revision:'Revisi', classification:'Klasifikasi',
      informationState:'Keadaan CDE', suitabilityCode:'Kode penggunaan', locator:'Lokasi bukti' },
      'Metadata berasal dari masukan. Pemeriksaan ini tidak membuka berkas rujukan atau mengubah statusnya.', true);
  }
  function showIssues() {
    table('Status pemeriksaan', Object.entries(stages).map(([key, s]) => ({ key, state: status[s.status],
      output: s.containerId ?? s.baseline, count: s.rows.length, total: s.issues.length })),
      { key:'Tahap', state:'Status', output:'Keluaran atau acuan', count:'Baris', total:'Temuan tahap' },
      issues.length ? 'Periksa masalah sumber dan pendahulu sebelum meninjau tahap yang tertahan.' :
        'Tidak ditemukan hambatan pada aturan yang diperiksa. Periksa pula penyerahan terlambat, selisih progres dan jadwal servis.');
    table('Temuan yang perlu ditinjau', issues.map(issue => ({...issue, stage:issue.stage ?? 'Proyek'})),
      { stage:'Tahap', id:'Rujukan', message:'Tindak lanjut', code:'Kode' });
  }
  const views = { home, TIDP:delivery, MIDP:delivery, '4D':four, '5D':five, '6D':six, '7D':seven, sources:showSources, issues:showIssues };
  const buttons = new Map();
  function open(key) {
    page.replaceChildren();
    for (const [k, b] of buttons) {
      if (key === k) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    const held = stages[key] && !ready(stages[key]);
    if (key !== 'issues' && (held || key === 'home' && !isReady)) {
      const notice = el(page, 'div', 'notice');
      el(notice, 'span', '', held ? status[stages[key].status] + '. Gunakan baris yang tersedia untuk menelusuri temuan.' :
        'Hanya tahap yang siap ditinjau ikut dalam rekap.');
      button(notice, 'Lihat temuan', () => open('issues'), 'action');
    }
    views[key](key);
    window.scrollTo(0, 0);
  }
  for (const key of ['home', ...data.selected, 'sources', 'issues']) {
    const b = button(nav, tabs[key], () => open(key));
    b.dataset.page = key;
    if (key === 'issues') el(b, 'span', issues.length ? 'count alert' : 'count', issues.length);
    buttons.set(key, b);
  }
  open(!isReady ? 'issues' : data.selected.length === 1 ? data.selected[0] : 'home');
}
