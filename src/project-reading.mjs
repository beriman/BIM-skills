import { buildProjectUnderstanding, requiredProjectTopics } from './project-understanding.mjs';

const hasText = value => typeof value === 'string' && value.trim().length > 0;
const refKey = ({ id, revision, locator }) => JSON.stringify([id, revision, locator]);
const isSource = (ref, projectId) => ref?.projectId === projectId &&
  [ref.id, ref.revision, ref.locator].every(hasText);

const questions = new Map(Object.entries({
  work_scope: 'Bagian pekerjaan dan batas paket mana yang berlaku untuk tugas ini?',
  applicable_revision: 'Dokumen dan revisi mana yang terdaftar berlaku untuk tujuan ini?',
  location_and_levels: 'Lantai, zona dan elevasi mana yang berlaku untuk area kerja?',
  grid_and_frame: 'Grid dan titik acuan koordinat mana yang mengikat area kerja?',
  units: 'Satuan dan konvensi pengukuran mana yang berlaku?',
  acceptance_criteria: 'Apa kriteria penerimaan untuk keluaran yang diminta?',
}));

/**
 * Read only the source regions needed to close gaps in the existing Stage 0 draft.
 * The host owns scope, the authoritative metadata index, extraction and evidence checks.
 */
export async function readProjectContext(input, host) {
  const blocked = reason => ({ status: 'blocked', reason, operations: [] });
  const { context, requiredTopics, maxReads = 12, maxSourcesPerTopic = 4 } = input ?? {};
  if (!Number.isSafeInteger(maxReads) || maxReads < 0 ||
      !Number.isSafeInteger(maxSourcesPerTopic) || maxSourcesPerTopic < 1) return blocked('invalid_read_limits');
  if (!host || ['authorizeContext', 'evidenceSupports', 'findTopicSources', 'readTopicEvidence']
    .some(name => typeof host[name] !== 'function')) return blocked('missing_project_or_host_controls');
  const topicsNeeded = new Set([...requiredProjectTopics, ...(Array.isArray(requiredTopics) ? requiredTopics : [])]);

  // Verification is reused within this authorized reading session only.
  const evidenceChecks = new Map();
  async function verify(request) {
    const key = JSON.stringify([request.topic, request.value, request.basis, refKey(request.source)]);
    if (!evidenceChecks.has(key)) evidenceChecks.set(key, (await host.evidenceSupports(request)) === true);
    return evidenceChecks.get(key);
  }

  const understandingHost = {
    authorizeContext: host.authorizeContext.bind(host),
    evidenceSupports: verify,
  };
  const initial = await buildProjectUnderstanding({ context, requiredTopics }, {
    ...understandingHost,
    async loadPrivateDraft(scope) {
      if (typeof host.loadPrivateDraft !== 'function' || typeof host.canReuseTopic !== 'function') return null;
      const draft = await host.loadPrivateDraft(scope);
      if (draft?.schemaVersion !== 1 || !Object.keys(scope).every(key => draft.context?.[key] === scope[key])) return null;
      const facts = Array.isArray(draft.facts) ? draft.facts : [];
      const open = Array.isArray(draft.open) ? draft.open : [];
      const reusable = new Set();
      const groups = [...facts.map(fact => ({ topic: fact?.topic, options: [fact] })), ...open];
      for (const { topic, options } of groups.filter(Boolean)) {
        if (!topicsNeeded.has(topic) || !Array.isArray(options) || !options.length || options.some(row =>
          row?.topic !== topic || !hasText(row.value) || !['observed', 'decision'].includes(row.basis) ||
          !Array.isArray(row.sources) || !row.sources.length ||
          row.sources.some(ref => !isSource(ref, scope.projectId)))) continue;
        const sources = options.flatMap(row => row.sources);
        if (await host.canReuseTopic({ context: scope, topic, sources }) !== true) continue;
        const checks = [];
        for (const row of options) {
          for (const { id, revision, locator } of row.sources) {
            checks.push(await verify({ context: scope, topic, basis: row.basis, value: row.value.trim(),
              source: { projectId: scope.projectId, id, revision, locator } }));
          }
        }
        if (checks.every(Boolean)) reusable.add(topic);
      }
      return { ...draft, facts: facts.filter(fact => reusable.has(fact?.topic)),
        open: open.filter(issue => reusable.has(issue?.topic)) };
    },
  });
  if (initial.status === 'blocked') return initial;
  const scope = initial.draft.context;
  const reads = new Map();
  const gaps = new Map();
  let topicLookups = 0;

  for (const issue of initial.draft.open) {
    if (issue.reason === 'sources_disagree') continue;
    const { topic } = issue;
    topicLookups += 1;
    const found = await host.findTopicSources({ context: scope, topic, limit: maxSourcesPerTopic });
    if (found?.complete !== true || !Array.isArray(found.sources) ||
        found.sources.some(ref => !isSource(ref, scope.projectId))) {
      gaps.set(topic, 'source_lookup_incomplete');
      continue;
    }

    const sources = new Map(found.sources.map(({ id, revision, locator }) => {
      const ref = { projectId: scope.projectId, id, revision, locator };
      return [refKey(ref), ref];
    }));
    if (!sources.size || sources.size > maxSourcesPerTopic) {
      gaps.set(topic, sources.size ? 'source_lookup_incomplete' : 'no_relevant_source');
      continue;
    }
    const additionalReads = [...sources.keys()].filter(key => !reads.has(key)).length;
    if (reads.size + additionalReads > maxReads) {
      gaps.set(topic, 'read_budget_exhausted');
      continue;
    }
    for (const [key, source] of sources) {
      if (!reads.has(key)) reads.set(key, { source, topics: [] });
      reads.get(key).topics.push(topic);
    }
  }

  const proposals = [];
  for (const { source, topics } of reads.values()) {
    const rows = await host.readTopicEvidence({ context: scope, source, topics });
    if (!Array.isArray(rows)) {
      for (const topic of topics) gaps.set(topic, 'source_region_unavailable');
      continue;
    }
    for (const row of rows) {
      if (!topics.includes(row?.topic)) continue;
      const { topic, basis } = row;
      if (!hasText(row.value) || !['observed', 'decision'].includes(basis) ||
          !await verify({ context: scope, topic, value: row.value.trim(), basis, source })) {
        gaps.set(topic, 'claim_needs_verification');
        continue;
      }
      proposals.push({ topic, value: row.value.trim(), basis, sources: [source] });
    }
  }

  const result = await buildProjectUnderstanding({
    context: scope, requiredTopics,
    proposals: proposals.filter(row => !gaps.has(row.topic)),
  }, {
    ...understandingHost,
    loadPrivateDraft: () => initial.draft,
    appendPrivateDraft: host.appendPrivateDraft?.bind(host),
  });
  if (result.status === 'blocked') return result;

  return {
    ...result,
    reading: {
      reusedTopics: initial.draft.facts.map(fact => fact.topic),
      topicLookups,
      regionsRead: reads.size,
      maxReads,
      followUp: result.draft.open.map(issue => ({
        topic: issue.topic,
        reason: gaps.get(issue.topic) ?? issue.reason,
        question: issue.reason === 'sources_disagree'
          ? 'Mohon konfirmasi ketentuan yang berlaku untuk bukti yang berbeda pada topik ini.'
          : questions.get(issue.topic) ?? `Bukti berlaku mana yang menjawab topik "${issue.topic}"?`,
      })),
    },
  };
}
