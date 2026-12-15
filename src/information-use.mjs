// Project rules come from the trusted host, never a tool call or a proposed deliverable.
const text = value => typeof value === 'string' && value.trim().length > 0;
const eligibleState = state => state === 'Shared' || state === 'Published';

// A project approves pairs. Separate lists would also allow unintended combinations.
export function informationRule(profile, { projectId, purpose }) {
  if (!text(projectId) || !text(purpose) || profile?.projectId !== projectId ||
      !text(profile.id) || !text(profile.revision) || !Object.hasOwn(profile.purposes ?? {}, purpose)) return null;
  const rule = profile.purposes[purpose];
  if (!text(rule?.policyRef) || !Array.isArray(rule.allowed) || !rule.allowed.length ||
      !rule.allowed.every(pair => eligibleState(pair?.informationState) && text(pair.suitabilityCode))) return null;
  return rule;
}

export function informationUseIssue(rule, metadata) {
  if (!rule) return 'information_profile_or_purpose_unavailable';
  if (metadata?.currentForPurpose !== true) return 'revision_or_status_not_applicable';
  if (!text(metadata.classification)) return 'classification_missing';
  if (!rule.allowed.some(pair => pair.informationState === metadata.informationState &&
      pair.suitabilityCode === metadata.suitabilityCode)) return 'state_or_suitability_not_permitted';
  return null;
}

export function informationSummary(profile, rule) {
  if (!rule) return { mode: 'legacy' };
  return { mode: 'profiled', profile: { id: profile.id, revision: profile.revision }, policyRef: rule.policyRef };
}

// Check a single reference without reading its contents, editing or distributing it.
export async function evaluateInformationUse(request, host) {
  const { projectId, scopeId, purpose, source } = request ?? {};
  const context = { projectId, scopeId, purpose };
  const block = reason => ({ status: 'blocked', reason, operations: [] });
  if (![projectId, scopeId, purpose, source?.id, source?.revision].every(text) ||
      (source.projectId !== undefined && source.projectId !== projectId)) return block('incomplete_or_mismatched_request');
  if (typeof host?.authorizeContext !== 'function' || typeof host.readAuthorizedMetadata !== 'function' ||
      await host.authorizeContext(context) !== true) return block('project_context_not_authorized');
  const profile = host.informationProfile;
  const rule = informationRule(profile, context);
  if (!rule) return block('information_profile_or_purpose_unavailable');
  const { id, revision } = source;
  const metadata = await host.readAuthorizedMetadata({ context, id, revision });
  if (metadata?.projectId !== projectId || metadata.id !== id || metadata.revision !== revision) {
    return block('source_unavailable_or_mismatched');
  }
  const issue = informationUseIssue(rule, metadata);
  if (issue) return block(issue);
  const { informationState, suitabilityCode, classification } = metadata;
  return { status: 'source_eligible', context, source: { id, revision, informationState, suitabilityCode, classification },
    informationManagement: informationSummary(profile, rule), operations: [] };
}
