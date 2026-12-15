import { isDeepStrictEqual, parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { evaluateContractorWorkflow } from '../src/contractor-workflow.mjs';

export const scenarios = ['complete', '2d-only', 'wrong-revision', 'wrong-suitability', 'boq-mismatch', 'spec-conflict',
  'incomplete-tidp', 'midp-mismatch', 'missing-prerequisite'];

export function syntheticPackage(scenario = 'complete') {
  if (!scenarios.includes(scenario)) throw new Error('Skenario tidak dikenal');
  const projectId = 'SINT-PARTISI';
  const context = { projectId, scopeId: 'LT02-ZONA-A', purpose: 'review-awal-paket-partisi' };
  const metadata = new Map();
  const documents = {};
  const issuedOn = '2026-10-01';
  function add(category, id, locator, purpose, authority, origin = 'Arsip sintetis proyek') {
    const ref = { projectId, id, revision: '02', locator };
    documents[category] = [...(documents[category] ?? []), ref];
    metadata.set(id, { ...ref, category, purpose, authority, origin, issuedOn, receivedOn: '2026-10-03',
      informationState: 'Published', status: 'Terbit', currentForPurpose: true,
      classification: 'SIM-' + category.toUpperCase(), suitabilityCode: 'SIM-REVIEW' });
    return ref;
  }
  const designer = 'Perencana ARS';
  const owner = 'Wakil pemberi tugas';
  const plan = add('plan', 'ARS-101', '2/ARS-101', 'Posisi partisi', designer);
  const section = add('section', 'ARS-201', 'A/ARS-201', 'Elevasi dasar dan atas', designer);
  const elevation = add('elevation', 'ARS-202', '1/ARS-202', 'Cek tinggi pada tampak', designer);
  const detail = add('detail', 'ARS-301', '5/ARS-301', 'Tipe serta tebal partisi', designer);
  if (scenario === '2d-only') {
    delete documents.section;
    delete documents.elevation;
    metadata.delete(section.id);
    metadata.delete(elevation.id);
  }
  const contract = add('contract', 'KON-01', 'Pasal contoh 4', 'Ruang lingkup dan prosedur klarifikasi', owner);
  const addendum = add('addendum', 'AD-01', 'Butir contoh 2', 'Ketentuan urutan dokumen paket ini', owner);
  const boq = add('boq', 'BQ-01', 'Butir AR-014', 'Kuantitas dan nilai kontrak sintetis', 'QS proyek');
  const spec = add('specification', 'RKS-09', 'Partisi P1 §2', 'Tipe serta aturan ukur P1', designer);
  const schedule = add('schedule', 'SCH-01', 'BL-L2-R02 / A210–A220', 'Urutan dan milestone paket', 'Planner proyek');
  const bep = add('bep', 'BEP-01', 'Paket ARS / Matriks penyerahan', 'Cara koordinasi dan tanggung jawab', 'BIM lead');
  const eir = add('eir', 'EIR-01', 'Matriks kebutuhan P1', 'Kriteria penyerahan dan atribut', owner);
  const transmittal = add('transmittal', 'TR-01', 'Daftar lembar 2–5', 'Revisi dan tanggal distribusi gambar', 'Document controller');
  add('decision', 'DEC-01', 'Butir 1', 'Konfirmasi area paket', owner);
  add('rfi', 'RFI-LOG', 'Entri 1–2', 'Riwayat klarifikasi area', 'Document controller');
  const rates = add('rates', 'RATE-01', 'Baris AR-014', 'Tarif estimasi internal', 'Estimator');
  const performance = add('performance', 'PERF-01', 'P1 §3', 'Bukti nilai kinerja sistem P1', 'Reviewer teknis');
  const handover = add('handover', 'OM-01', 'P1 §4', 'Manual dan data operasi sistem P1', 'Koordinator serah terima');
  const drawingSources = [plan, section, elevation, detail];

  const facts = [
    ['work_scope', 'Partisi lurus P1 di Zona A', [contract]],
    ['applicable_revision', 'Paket ARS Rev.02', [transmittal]],
    ['location_and_levels', 'Lantai 02', [scenario === '2d-only' ? plan : section]],
    ['grid_and_frame', 'GRID-A', [plan]],
    ['units', 'mm', [detail]],
    ['acceptance_criteria', 'Cocokkan sumber, tipe, ukuran dan QA sesuai lingkup P1', [eir]],
  ].map(([topic, value, sources]) => ({ topic, value, sources, basis: 'observed' }));

  const precedence = {
    provision: 'Untuk prosedur administrasi paket sintetis ini, KON-01 pasal 4 merujuk urutan pada AD-01 butir 2: addendum berlaku, perjanjian, lalu lampiran yang disebut dalam perjanjian. Perbedaan teknis diajukan ke wakil pemberi tugas melalui register klarifikasi.',
    sources: [contract, addendum],
  };
  const comparisons = [
    { topic: 'Tebal sistem partisi P1', reviewedOn: issuedOn, sides: [
      { source: spec, value: scenario === 'spec-conflict' ? '125 mm' : '100 mm' },
      { source: detail, value: '100 mm' },
    ] },
  ];
  const profile = { uses: {
    '6D': { purpose: 'Kinerja dan keberlanjutan untuk contoh sintetis', attributes: ['indeks peredaman udara (dB)'], sources: [eir] },
    '7D': { purpose: 'Operasi dan serah terima untuk contoh sintetis', attributes: ['rujukan manual O&M'], sources: [eir] },
  } };

  const row = {
    id: 'ARS-P1-MDL', title: 'Usulan partisi P1', team: 'ARS', owner: 'Koordinator ARS',
    format: 'IFC4', purpose: context.purpose, acceptance: 'Sumber dan ukuran P1 dapat ditelusuri',
    milestone: 'Review model L02', milestoneDate: '2026-10-15', due: '2026-10-10', dependsOn: [],
  };
  const drawingRow = {
    ...row, id: 'ARS-P1-DRW', title: 'Denah partisi P1', format: 'DXF', due: '2026-10-09',
    acceptance: 'Periksa ID, sumbu XY dan tebal P1 dalam mm terhadap denah dan detail.',
  };
  const coordinationRow = {
    ...row, id: 'COORD-L2-LOG', title: 'Register koordinasi P1', team: 'KOORD', owner: 'Koordinator BIM',
    format: 'register', purpose: 'Review isu L02', acceptance: 'Setiap isu memiliki sumber dan pemilik',
    due: '2026-10-12', dependsOn: [drawingRow.id, row.id],
  };
  const planRef = { id: 'TIDP-ARS', revision: '01' };
  const coordinationRef = { id: 'TIDP-KOORD', revision: '01' };
  function view(source, kind, fields) {
    return { sheet: source.id, revision: source.revision, kind, frame: 'GRID-A', level: 'Lantai 02', units: 'mm',
      observations: Object.entries(fields).map(([field, value]) => ({ wall: 'P1', field, value, detail: source.locator })) };
  }
  const planView = view(plan, 'plan', { start: [0, 0], end: [3200, 0] });
  const detailView = view(detail, 'detail', { type: 'P1-100', width: 100 });

  const deliverables = {
    TIDP: { expectedTeams: ['ARS', 'KOORD'],
      plans: [{ ...planRef, team: 'ARS', rows: [drawingRow, { ...row, owner: scenario === 'incomplete-tidp' ? '' : row.owner }] },
        { ...coordinationRef, team: 'KOORD', rows: [coordinationRow] }], sources: [bep, eir, schedule] },
    MIDP: { baseline: 'MIDP-L02-R01', rows: [
      { ...drawingRow, tidp: planRef },
      { ...row, tidp: { ...planRef, revision: scenario === 'midp-mismatch' ? '00' : planRef.revision } },
      { ...coordinationRow, tidp: coordinationRef },
    ], sources: [bep, eir, schedule] },
    '2D': { containerId: drawingRow.id, wall: 'P1', sources: [plan, detail, spec], views: structuredClone([planView, detailView]) },
    '3D': { containerId: row.id, wall: 'P1', sources: [...drawingSources, spec], views: [
      planView,
      view(section, 'section', { base: 3400, top: 6100 }),
      view(elevation, 'elevation', { top: 6100 }),
      detailView,
    ] },
    '4D': { baseline: 'BL-L2-R02', sources: [schedule], activities: [
      { id: 'A210', wbs: 'L02.PARTISI', start: '2026-10-16', finish: '2026-10-16', predecessors: [] },
      { id: 'A220', wbs: 'L02.PARTISI', start: '2026-10-17', finish: '2026-10-19', predecessors: ['A210'] },
    ], links: [{ elementId: 'P1', activityId: 'A220', wbs: 'L02.PARTISI' }] },
    '5D': { elementId: 'P1', sources: [spec, boq, rates],
      measurement: { rule: 'gross_wall_area', exclusions: ['bukaan', 'sambungan'], tolerance: 0, spotCheck: 'Cek ARS-101 dan ARS-201: 3,20 m × 2,70 m' },
      item: { code: 'AR-014', unit: 'm²', quantity: scenario === 'boq-mismatch' ? 10 : 8.64,
        contractValue: 1_900_000, currency: 'IDR', asOf: issuedOn, source: boq },
      rate: { value: 250_000, unit: 'm²', currency: 'IDR', asOf: '2026-10-02', source: rates } },
    '6D': { sources: [performance], attributes: [{ elementId: 'P1', name: 'indeks peredaman udara (dB)', value: 38, source: performance }] },
    '7D': { sources: [handover], attributes: [{ elementId: 'P1', name: 'rujukan manual O&M', value: 'OM-P1/4', source: handover }] },
  };

  const canonical = structuredClone({ ...deliverables, 'contract-precedence': precedence,
    'definition-6D': profile.uses['6D'], 'definition-7D': profile.uses['7D'] });
  const canonicalChecks = comparisons.map(check => structuredClone({ ...check, sources: check.sides.map(side => side.source) }));
  canonical['specification-review'] = structuredClone({ checks: comparisons, sources: canonicalChecks.flatMap(check => check.sources) });
  const canonicalFacts = structuredClone(facts);
  if (scenario === 'wrong-suitability') metadata.get(plan.id).suitabilityCode = 'SIM-KOORD';
  if (scenario === 'wrong-revision') {
    metadata.set(plan.id, { ...metadata.get(plan.id), revision: '01', currentForPurpose: false });
    documents.plan = [{ ...plan, revision: '01' }];
  }
  if (scenario === 'missing-prerequisite') delete deliverables['3D'];

  const memory = [];
  const authorized = candidate => isDeepStrictEqual(candidate, context);
  const host = {
    // These are project-specific example codes, not ISO-defined values.
    informationProfile: { projectId, id: 'SIM-STD', revision: '02', purposes: {
      [context.purpose]: { policyRef: 'BEP-01 Rev.02 / Matriks penyerahan',
        allowed: [{ informationState: 'Published', suitabilityCode: 'SIM-REVIEW' }] },
    } },
    authorizeContext: authorized,
    readAuthorizedMetadata({ context: candidate, id, revision }) {
      const row = metadata.get(id);
      return authorized(candidate) && row?.revision === revision ? structuredClone(row) : null;
    },
    evidenceSupports({ context: candidate, topic, value, basis, source }) {
      return authorized(candidate) && canonicalFacts.some(row => row.topic === topic && row.value === value &&
        row.basis === basis && row.sources.some(ref => isDeepStrictEqual(ref, source)));
    },
    verifyRecord({ context: candidate, kind, record }) {
      if (!authorized(candidate)) return false;
      if (kind === 'specification-comparison') return canonicalChecks.some(check => isDeepStrictEqual(record, check));
      return isDeepStrictEqual(record, canonical[kind]);
    },
    loadPrivateDraft: candidate => authorized(candidate) ? structuredClone(memory.at(-1)) : null,
    appendPrivateDraft({ context: candidate, draft }) {
      if (!authorized(candidate)) return false;
      memory.push(structuredClone(draft));
      return true;
    },
  };
  const input = structuredClone({ context, documents, precedence, comparisons, profile,
    understanding: { proposals: facts },
    deliverables: scenario === '2d-only' ? { '2D': deliverables['2D'] } : deliverables });
  if (scenario === '2d-only') input.requestedStages = ['2D'];
  if (scenario === 'missing-prerequisite') input.requestedStages = ['4D'];
  return { input, host, memory, metadata };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { stage: { type: 'string' }, out: { type: 'string' } },
  });
  if (positionals.length > 1) throw new Error('Masukkan paling banyak satu skenario');
  const { input, host } = syntheticPackage(positionals[0]);
  if (values.stage !== undefined) input.requestedStages = [values.stage];
  const report = await evaluateContractorWorkflow(input, host);
  if (values.out !== undefined && report.status === 'ready_for_review') {
    const plan = report.stages['2D']?.output.proposal.intent;
    const model = report.stages['3D']?.output.proposal.intent;
    try {
      if (!plan && !model) throw new Error('Pilih tahap yang mencakup 2D atau 3D untuk mengekspor gambar.');
      const { writeWallFiles } = await import('./drawing-2d-3d.mjs');
      const wall = model ?? plan;
      const mode = plan && model ? 'both' : plan ? '2D' : '3D';
      const containers = [];
      for (const stage of ['2D', '3D']) {
        const output = report.stages[stage]?.output;
        if (!output) continue;
        const { containerId } = output;
        const sources = output.sources.map(({ id, revision, locator }) => {
          const { informationState, suitabilityCode, classification } = report.intake.register.find(row =>
            row.id === id && row.revision === revision && row.state === 'current');
          return { id, revision, locator, informationState, suitabilityCode, classification };
        });
        const planned = report.stages.MIDP?.output.rows.find(row => row.id === containerId);
        containers.push({ stage, containerId, sources, ...(planned && {
          tidp: planned.tidp, midp: report.stages.MIDP.output.baseline,
          format: planned.format, acceptance: planned.acceptance, due: planned.due, owner: planned.owner,
        }) });
      }
      const trace = { ...report.informationManagement, context: report.context, containers };
      report.export = writeWallFiles(values.out, { frame: wall.frame, units: wall.units, walls: [wall] }, mode, trace);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
  console.log(JSON.stringify(report, null, 2));
  if (report.status !== 'ready_for_review') process.exitCode = 1;
}
