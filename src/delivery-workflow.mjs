/** Read-only decision rules. Run over normalized evidence from the trusted host, not the LLM. */
const text = x => typeof x === 'string' && x.trim().length > 0;
const key = ref => JSON.stringify([ref?.id, ref?.revision]);
const blocked = (stage, reason) => ({ stage, status: 'blocked', reason });
const review = (stage, reason, extra = {}) => ({ stage, status: 'needs_human_review', reason, ...extra });
const item = (index, keys) => index.get(key(keys ?? {}));
const list = x => Array.isArray(x) ? x : [];
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);

export function evaluateDelivery(input, { canRead, independentlyReviewed }) {
  if (!record(input) || !text(input.projectId) || typeof canRead !== 'function' ||
      typeof independentlyReviewed !== 'function') throw new TypeError('Project and trusted host callbacks are required');
  const { projectId, plan, models, coordination, quantity, handoff } = input;
  const evidence = new Map();
  for (const source of list(input.sources)) {
    if (!record(source) || !text(source.id) || !text(source.revision) || evidence.has(key(source))) {
      return blocked('evidence', 'invalid_or_duplicate_source');
    }
    evidence.set(key(source), source);
  }
  // Gate on exact approved revisions. WIP is never treated as a substitute.
  const readable = ref => {
    const source = item(evidence, ref);
    return source?.projectId === projectId && source.status === 'Published' &&
      canRead({ projectId, id: source.id, revision: source.revision }) === true;
  };
  const signed = (kind, refs) => independentlyReviewed({ kind, projectId, refs }) === true;
  const unique = refs => refs.length === new Set(refs.map(key)).size;
  const same = (a, b) => a.length === b.length && unique(a) && unique(b) &&
    a.every(ref => b.some(other => key(ref) === key(other)));
  if (!readable(plan?.requirements)) return blocked('plan', 'requirements_unavailable');
  const team = list(plan?.tidp), master = list(plan?.midp);
  if (!team.length || team.some(r=>!record(r)||!text(r.id)||!text(r.owner)||!text(r.due)||!text(r.acceptance)) ||
      master.some(r=>!record(r)||!text(r.id)||!text(r.owner)||!text(r.due)||!text(r.acceptance))) {
    return blocked('plan','incomplete_delivery_plan');
  }
  const comparable = rows => rows.map(r=>[r.id,r.owner,r.due,r.acceptance]).map(JSON.stringify).sort();
  if (new Set(team.map(r=>r.id)).size!==team.length ||
      JSON.stringify(comparable(team))!==JSON.stringify(comparable(master))) {
    return blocked('plan','midp_does_not_match_tidp');
  }
  const refs = list(models);
  if (refs.length < 2 || refs.some(ref=>!record(ref)||!readable(ref)) || !unique(refs) ||
      new Set(refs.map(r=>r.id)).size!==refs.length) return blocked('model','exact_model_revision_unavailable');
  if (refs.some(r=>!text(r.frame)||!text(r.units)||r.frame!==refs[0].frame||r.units!==refs[0].units)) {
    return blocked('model','coordinate_frame_or_units_mismatch');
  }
  const modelRefs = refs.map(({ id, revision })=>({ id, revision }));
  if (!readable(input.qa?.report) || !same(modelRefs, list(input.qa?.models)) ||
      !signed('model-qa',[...modelRefs,input.qa.report])) return review('model','qa_evidence_or_review_missing');
  if (input.qa.openBlocking !== 0) return blocked('model','blocking_model_defects');
  if (!readable(coordination?.report) || !same(modelRefs,list(coordination?.models))) {
    return blocked('coordinate','stale_or_missing_clash_report');
  }
  const issues = list(coordination?.issues);
  if (!Array.isArray(coordination?.issues) || new Set(issues.map(i=>i?.id)).size!==issues.length ||
      issues.some(i=>!text(i?.id)||!['open','needs_rfi','resolved','accepted_exception'].includes(i?.status))) {
    return blocked('coordinate','invalid_issue_register');
  }
  const rfi = issues.filter(i=>i.status==='needs_rfi').map(i=>i.id);
  if (rfi.length) return review('coordinate','rfi_draft_needed',{ issueIds:rfi, nextSkill:'bim-clash-rfi-draft' });
  const pending = issues.filter(i=>!['resolved','accepted_exception'].includes(i.status) ||
    !text(i.decisionBasis) || !signed('issue-decision',[coordination.report,{issueId:i.id}]));
  if (pending.length) return review('coordinate','clashes_need_disposition',{issueIds:pending.map(i=>i.id)});
  if (!signed('clash-review',[...modelRefs,coordination.report])) return review('coordinate','clash_review_missing');
  if (!readable(quantity?.report) || !same(modelRefs,list(quantity?.models)) ||
      !text(quantity.measurementRule) || !Array.isArray(quantity.exclusions) ||
      !text(quantity.spotCheck)) return blocked('quantity','takeoff_untraceable_or_stale');
  if (!signed('quantity-review',[...modelRefs,quantity.report])) return review('quantity','quantity_review_missing');
  const packageRefs = [plan.requirements,...modelRefs,input.qa.report,coordination.report,quantity.report];
  if (!same(packageRefs,list(handoff?.sources)) || !signed('handoff',packageRefs)) {
    return review('handoff','handoff_package_or_approval_missing');
  }
  return { stage:'handoff',status:'ready_for_handoff',sources:packageRefs,actions:[] };
}
