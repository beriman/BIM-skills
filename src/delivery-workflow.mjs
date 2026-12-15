import { informationRule, informationSummary, informationUseIssue } from './information-use.mjs';

/** Read-only decision rules. Run over normalized evidence from the trusted host, not the LLM. */
const text = x => typeof x === 'string' && x.trim().length > 0;
const key = ref => JSON.stringify([ref?.id, ref?.revision]);
const blocked = (stage, reason) => ({ stage, status: 'blocked', reason });
const review = (stage, reason, extra = {}) => ({ stage, status: 'needs_human_review', reason, ...extra });
const item = (index, keys) => index.get(key(keys ?? {}));
const list = x => Array.isArray(x) ? x : [];
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const date = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;

export function evaluateDelivery(input, host) {
  const { canRead, independentlyReviewed, informationProfile } = host ?? {};
  if (!record(input) || !text(input.projectId) || typeof canRead !== 'function' ||
      typeof independentlyReviewed !== 'function') throw new TypeError('Project and trusted host callbacks are required');
  const { projectId, purpose, plan, models, qa, coordination, quantity, handoff } = input;
  const context = { projectId, purpose };
  const profiled = 'informationProfile' in host;
  const rule = profiled ? informationRule(informationProfile, context) : null;
  if (profiled && (!rule || typeof host.readAuthorizedMetadata !== 'function')) {
    return blocked('evidence', 'information_management_profile_unavailable');
  }
  const informationManagement = informationSummary(informationProfile, rule);
  const evidence = new Map();
  for (const source of list(input.sources)) {
    if (!record(source) || !text(source.id) || !text(source.revision) || evidence.has(key(source))) {
      return blocked('evidence', 'invalid_or_duplicate_source');
    }
    evidence.set(key(source), source);
  }
  // Profiled evaluation checks the CDE record for the same revision and purpose.
  const readable = ref => {
    if (ref?.projectId !== undefined && ref.projectId !== projectId) return false;
    const source = item(evidence, ref);
    if (source?.projectId !== projectId || source.status !== 'Published' ||
        canRead({ projectId, id: source.id, revision: source.revision }) !== true) return false;
    if (!profiled) return true;
    const metadata = host.readAuthorizedMetadata({ context, id: source.id, revision: source.revision });
    return metadata?.projectId === projectId && key(metadata) === key(source) &&
      metadata.informationState === 'Published' && informationUseIssue(rule, metadata) === null;
  };
  const signed = (kind, refs, candidate) => {
    const request = { kind, projectId, refs };
    if (profiled) Object.assign(request, { purpose, informationManagement, record: candidate });
    return independentlyReviewed(request) === true;
  };
  const unique = refs => refs.length === new Set(refs.map(key)).size;
  const same = (a, b) => a.length === b.length && unique(a) && unique(b) &&
    a.every(ref => b.some(other => key(ref) === key(other)));
  if (!readable(plan?.requirements)) return blocked('plan', 'requirements_unavailable');
  const planningRefs = [plan.requirements];
  if (profiled) {
    const tidpSources = list(plan.tidpSources);
    const planSources = [plan.bep, ...tidpSources, plan.midpSource];
    planningRefs.push(...planSources);
    if (!tidpSources.length || !unique(planningRefs) || !planSources.every(readable)) {
      return blocked('plan', 'planning_evidence_unavailable');
    }
  }
  const team = list(plan?.tidp), master = list(plan?.midp);
  const validRow = row => record(row) && [row.id, row.owner, row.acceptance].every(text) &&
    (profiled ? date(row.due) : text(row.due));
  if (!team.length || !team.every(validRow) || !master.every(validRow)) {
    return blocked('plan','incomplete_delivery_plan');
  }
  const comparable = rows => rows.map(r=>[r.id,r.owner,r.due,r.acceptance]).map(JSON.stringify).sort();
  if (new Set(team.map(r=>r.id)).size!==team.length ||
      JSON.stringify(comparable(team))!==JSON.stringify(comparable(master))) {
    return blocked('plan','midp_does_not_match_tidp');
  }
  if (profiled && !signed('delivery-plan', planningRefs, plan)) {
    return review('plan', 'delivery_plan_review_missing');
  }
  const refs = list(models);
  if (refs.length < 2 || refs.some(ref=>!record(ref)||!readable(ref)) || !unique(refs) ||
      new Set(refs.map(r=>r.id)).size!==refs.length) return blocked('model','exact_model_revision_unavailable');
  if (refs.some(r=>!text(r.frame)||!text(r.units)||r.frame!==refs[0].frame||r.units!==refs[0].units)) {
    return blocked('model','coordinate_frame_or_units_mismatch');
  }
  const modelRefs = refs.map(({ id, revision })=>({ id, revision }));
  if (!readable(qa?.report) || !same(modelRefs, list(qa?.models)) ||
      !signed('model-qa',[...modelRefs,qa.report], { models: refs, qa })) {
    return review('model','qa_evidence_or_review_missing');
  }
  if (qa.openBlocking !== 0) return blocked('model','blocking_model_defects');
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
    !text(i.decisionBasis) || !signed('issue-decision',[coordination.report,{issueId:i.id}], i));
  if (pending.length) return review('coordinate','clashes_need_disposition',{issueIds:pending.map(i=>i.id)});
  if (!signed('clash-review',[...modelRefs,coordination.report], coordination)) {
    return review('coordinate','clash_review_missing');
  }
  if (!readable(quantity?.report) || !same(modelRefs,list(quantity?.models)) ||
      !text(quantity.measurementRule) || !Array.isArray(quantity.exclusions) ||
      !text(quantity.spotCheck)) return blocked('quantity','takeoff_untraceable_or_stale');
  if (!signed('quantity-review',[...modelRefs,quantity.report], quantity)) {
    return review('quantity','quantity_review_missing');
  }
  const packageRefs = [...planningRefs,...modelRefs,qa.report,coordination.report,quantity.report];
  if (profiled && (!text(handoff?.recipient) || !text(handoff.milestone))) {
    return blocked('handoff', 'exchange_recipient_or_milestone_missing');
  }
  if (!same(packageRefs,list(handoff?.sources)) || !signed('handoff',packageRefs, handoff)) {
    return review('handoff','handoff_package_or_approval_missing');
  }
  return { stage:'handoff',status:'ready_for_handoff',sources:packageRefs,actions:[],informationManagement };
}
