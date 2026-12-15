import { evaluateInformationUse } from './information-use.mjs';

// The host, not the LLM, supplies context, authorization, and tool handlers.
export async function runBim(options) {
  const { model, request, context, tools, authorize, maxSteps = 4 } = options;
  const evidence = [];
  const requireAuth = async (scope) => {
    if (await authorize({ ...scope, context }) !== true) throw new Error('Akses ditolak');
  };
  await requireAuth({ action: 'start' });
  for (let step = 0; step < maxSteps; step++) {
    const advertised = Object.entries(tools)
      .filter(([, tool]) => tool.mode === 'read')
      .map(([name, tool]) => ({ name, schema: tool.schema }));
    const next = await model.next({
      request,
      evidence: structuredClone(evidence),
      tools: structuredClone(advertised),
    });
    if (next?.type === 'clarify' && typeof next.text === 'string' && next.text.trim()) {
      return { status: 'needs_clarification', text: next.text, evidence };
    }
    if (next?.type === 'draft' && typeof next.text === 'string' && next.text.trim()) {
      if (!evidence.length) return { status: 'needs_evidence', evidence };
      return { status: 'draft', text: next.text, evidence };
    }
    const tool = next?.type === 'tool' && Object.hasOwn(tools, next.name) ? tools[next.name] : null;
    if (!tool || tool.mode !== 'read' || !tool.validate(next.args)) {
      return { status: 'tool_blocked', evidence };
    }
    await requireAuth({ action: next.name, args: next.args });
    const record = await tool.execute(next.args, context);
    if (!record || record.projectId !== context.projectId ||
        record.status !== 'Published' || !record.sourceId || !record.revision) {
      return { status: 'invalid_source', evidence };
    }
    await requireAuth({ action: 'read_source', sourceId: record.sourceId, revision: record.revision });
    if ('informationHost' in options) {
      const check = await evaluateInformationUse({ ...context, source: { id: record.sourceId, revision: record.revision } },
        options.informationHost);
      if (check.status !== 'source_eligible' || check.source.informationState !== 'Published') {
        return { status: 'invalid_source', evidence };
      }
    }
    evidence.push(structuredClone(record));
  }
  return { status: 'step_limit', evidence };
}
