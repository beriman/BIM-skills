import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { readProjectContext } from '../src/project-reading.mjs';

export function createReadingFixture({ conflict = false } = {}) {
  const context = { projectId: 'SINT-PARTISI', scopeId: 'LT02-ZONA-A', purpose: 'usulan partisi P1' };
  const observed = (topic, value) => ({ topic, value, basis: 'observed' });
  const regions = [
    { id: 'KON-01', revision: '01', locator: 'Lampiran lingkup butir 2',
      facts: [observed('work_scope', 'Paket partisi P1 Zona A')] },
    { id: 'TR-01', revision: '02', locator: 'Register ARS baris 1–4',
      facts: [observed('applicable_revision', 'Paket gambar ARS revisi 02')] },
    { id: 'ARS-201', revision: '02', locator: 'Potongan A/ARS-201',
      facts: [observed('location_and_levels', 'Lantai 02 Zona A'),
        observed('grid_and_frame', 'GRID-A'), observed('units', 'mm')] },
    { id: 'BEP-01', revision: '01', locator: 'Matriks penerimaan baris P1',
      facts: [observed('acceptance_criteria', 'Cek tipe dan dimensi partisi')] },
  ];
  function addGridConflict() {
    regions.push({ id: 'ARS-101', revision: '02', locator: 'Denah 2/ARS-101',
      facts: [observed('grid_and_frame', 'GRID-B')] });
  }
  if (conflict) addGridConflict();
  let privateDraft;
  const trace = { reads: [], lookups: [] };
  const inScope = candidate => ['projectId', 'scopeId', 'purpose'].every(key => candidate?.[key] === context[key]);
  const matching = source => source.projectId === context.projectId && regions.find(region =>
    region.id === source.id && region.revision === source.revision && region.locator === source.locator);
  const host = {
    authorizeContext: inScope,
    loadPrivateDraft: candidate => inScope(candidate) ? structuredClone(privateDraft) : null,
    appendPrivateDraft({ context: candidate, draft }) {
      if (!inScope(candidate)) return false;
      privateDraft = structuredClone(draft);
      return true;
    },
    findTopicSources({ context: candidate, topic, limit }) {
      if (!inScope(candidate)) return null;
      trace.lookups.push(topic);
      const matchingRegions = regions.filter(({ facts }) => facts.some(row => row.topic === topic));
      const sources = matchingRegions.slice(0, limit).map(({ id, revision, locator }) =>
        ({ projectId: candidate.projectId, id, revision, locator }));
      return { complete: matchingRegions.length <= limit, sources };
    },
    readTopicEvidence({ context: candidate, source, topics }) {
      if (!inScope(candidate)) return null;
      trace.reads.push(source);
      return matching(source)?.facts.filter(row => topics.includes(row.topic)) ?? null;
    },
    canReuseTopic({ context: candidate, topic, sources }) {
      if (!inScope(candidate)) return false;
      const current = regions.filter(region => region.facts.some(row => row.topic === topic));
      return sources.every(source => matching(source)) && current.every(region => sources.some(source =>
        source.id === region.id && source.revision === region.revision && source.locator === region.locator));
    },
    evidenceSupports({ context: candidate, topic, value, basis, source }) {
      if (!inScope(candidate)) return false;
      return matching(source)?.facts.some(row => row.topic === topic && row.value === value && row.basis === basis);
    },
  };

  return {
    input: { context },
    host,
    trace,
    addGridConflict,
    reviseAcceptance() {
      const region = regions.find(row => row.id === 'BEP-01');
      region.revision = '02';
      region.facts = [observed('acceptance_criteria', 'Cek tipe, dimensi dan batas bukaan partisi')];
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: { budget: { type: 'string' }, conflict: { type: 'boolean' } } });
  const fixture = createReadingFixture(values);
  const { input, host } = fixture;
  if (values.budget !== undefined || values.conflict) {
    const result = await readProjectContext({ ...input, maxReads: values.budget === undefined
      ? undefined : Number(values.budget) }, host);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === 'ready_to_plan' ? 0 : 1;
  } else {
    const initial = await readProjectContext(input, host);
    const resumed = await readProjectContext(input, host);
    fixture.reviseAcceptance();
    const revised = await readProjectContext(input, host);
    console.log(JSON.stringify({ initial, resumed, revised }, null, 2));
    process.exitCode = [initial, resumed, revised].every(result => result.status === 'ready_to_plan') ? 0 : 1;
  }
}
