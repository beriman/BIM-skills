import { informationUseIssue } from './information-use.mjs';
import { buildProjectUnderstanding } from './project-understanding.mjs';

export const drawings = ['plan', 'section', 'elevation', 'detail'];
const initial = [...drawings, 'contract', 'boq', 'specification'];
const optional = ['addendum', 'schedule', 'bep', 'eir', 'transmittal', 'decision', 'rfi',
  'rates', 'performance', 'handover'];

export const hasText = value => typeof value === 'string' && value.trim().length > 0;
export const list = value => Array.isArray(value) ? value : [];
export const key = ref => JSON.stringify([ref?.id, ref?.revision]);
export const isDate = value => hasText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export async function inspectContractorPackage(input, context, host, rule) {
  const register = [];
  const sources = new Map();
  const usedIds = new Set();
  for (const category of [...initial, ...optional]) {
    const requested = list(input.documents?.[category]);
    if (!requested.length) {
      register.push({ category, state: 'not_received' });
    }
    for (const ref of requested) {
      const row = { category, state: 'unverified' };
      register.push(row);
      if (ref?.projectId !== context.projectId || !hasText(ref.id) || !hasText(ref.revision)) continue;
      const meta = await host.readAuthorizedMetadata({ context, id: ref.id, revision: ref.revision });
      if (meta?.projectId !== context.projectId || key(meta) !== key(ref)) continue;
      const { id, revision, purpose, informationState, status, issuedOn, receivedOn, origin, authority } = meta;
      Object.assign(row, { id, revision, purpose, informationState, status, issuedOn, origin, authority });
      const issue = rule ? informationUseIssue(rule, meta) : null;
      if (rule) Object.assign(row, { suitabilityCode: meta.suitabilityCode, classification: meta.classification });
      if (isDate(receivedOn)) row.receivedOn = receivedOn;
      if (meta.category !== category || ![purpose, informationState, status, origin, authority].every(hasText) ||
          !isDate(issuedOn) || (receivedOn != null && !isDate(receivedOn))) {
        row.state = 'metadata_incomplete_or_mismatched';
      } else if (meta.currentForPurpose !== true) {
        row.state = 'revision_or_status_not_applicable';
      } else if (issue) {
        row.state = issue;
      } else if (!['Shared', 'Published'].includes(informationState)) {
        row.state = 'state_or_suitability_not_permitted';
      } else if (usedIds.has(id)) {
        row.state = 'duplicate_document';
      } else {
        row.state = 'current';
        usedIds.add(id);
        sources.set(key(ref), row);
      }
    }
  }

  const sourceFor = ref => ref?.projectId === context.projectId && hasText(ref.locator)
    ? sources.get(key(ref)) : undefined;
  const verified = async (kind, record) => {
    const refs = list(record?.sources);
    return refs.length > 0 && refs.every(sourceFor) &&
      (await host.verifyRecord({ context, kind, record })) === true;
  };
  const hasCategory = (refs, category) => list(refs).some(ref => sourceFor(ref)?.category === category);
  const absent = categories => categories.filter(category =>
    register.filter(row => row.category === category).some(row => row.state !== 'current'));
  const draftRfi = (topic, question, refs) => ({
    status: 'draft', topic, question,
    sources: refs.map(({ projectId, id, revision, locator }) => ({ projectId, id, revision, locator })),
    referTo: [...new Set(refs.map(ref => sourceFor(ref).authority))],
  });

  const questions = register.filter(row => row.state !== 'current').map(row => ({
    category: row.category, reason: row.state,
    question: 'Konfirmasi ID, revisi, status, dan pihak yang berwenang untuk tujuan paket ini bila diperlukan.',
  }));
  const rfis = [];
  const precedence = input.precedence;
  let agreement = null;
  if (hasText(precedence?.provision) && hasCategory(precedence.sources, 'contract') &&
      (!list(input.documents?.addendum).length || hasCategory(precedence.sources, 'addendum')) &&
      !absent(['contract']).length &&
      (!list(input.documents?.addendum).length || !absent(['addendum']).length) &&
      await verified('contract-precedence', precedence)) {
    agreement = { provision: precedence.provision, sources: precedence.sources };
  } else {
    const refs = list(precedence?.sources).filter(sourceFor);
    rfis.push(draftRfi('document_precedence',
      'Mohon tunjukkan pasal dalam perjanjian dan addendum yang berlaku serta pihak yang berwenang menangani konflik.', refs));
  }

  const comparisons = [];
  const proposedChecks = list(input.comparisons);
  const comparisonRefs = proposedChecks.flatMap(check => list(check?.sides).map(side => side?.source));
  let comparisonPending = !await verified('specification-review', { checks: proposedChecks, sources: comparisonRefs });
  for (const check of proposedChecks) {
    const sides = list(check?.sides);
    const refs = sides.map(side => side?.source);
    if (sides.length !== 2 || !sides.every(side => hasText(side?.value)) ||
        !hasCategory(refs, 'specification') || !drawings.some(category => hasCategory(refs, category)) ||
        !hasText(check.topic) || !isDate(check.reviewedOn) ||
        !await verified('specification-comparison', { ...check, sources: refs })) {
      comparisonPending = true;
      continue;
    }
    const status = sides[0].value === sides[1].value ? 'match' : 'conflict';
    comparisons.push({ topic: check.topic, reviewedOn: check.reviewedOn, status, sides });
    if (status === 'conflict') {
      rfis.push(draftRfi(check.topic,
        'Mohon pihak berwenang mengonfirmasi persyaratan yang berlaku untuk perbedaan RKS dan gambar ini.', refs));
    }
  }
  if (comparisonPending) {
    questions.push({ category: 'specification', reason: 'comparison_evidence_missing',
      question: 'Lengkapi pemeriksaan silang persyaratan RKS dengan lokasi bukti pada gambar.' });
  }

  const understanding = await buildProjectUnderstanding({ ...input.understanding, context }, {
    authorizeContext: async () => true, // The orchestrator has authorized this exact context.
    evidenceSupports: request => Boolean(sourceFor(request.source)) && host.evidenceSupports(request),
    loadPrivateDraft: host.loadPrivateDraft?.bind(host),
    appendPrivateDraft: host.appendPrivateDraft?.bind(host),
  });
  return {
    intake: { register, questions, rfis, agreement, comparisons, understanding },
    geometryReady: Boolean(agreement) && !comparisonPending && comparisons.every(row => row.status === 'match'),
    sourceFor, verified, hasCategory, absent, draftRfi,
  };
}
