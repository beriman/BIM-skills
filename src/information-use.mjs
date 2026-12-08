/** A project-policy example, not an ISO conformance checker. */
const string = x => typeof x === 'string' && x.trim().length > 0;
const states = new Set(['WIP','Shared','Published','Archive']);
const blocked=reason=>({status:'blocked',reason,operations:[]});

export async function evaluateInformationUse(profile,request,host) {
  const {projectId,purpose,source}=request??{};
  if(!string(projectId)||!string(purpose)||!string(source?.id)||!string(source?.revision)) return blocked('incomplete_request');
  if(!host||['isApprovedProfile','readAuthorizedMetadata','isCurrentForPurpose'].some(k=>typeof host[k]!=='function'))
    return blocked('missing_project_controls');
  if(profile?.projectId!==projectId||!string(profile?.id)||!string(profile?.revision)||
     (await host.isApprovedProfile({projectId,id:profile.id,revision:profile.revision}))!==true) return blocked('unapproved_profile');
  const rules=profile.purposes;
  const rule=rules&&Object.hasOwn(rules,purpose)?rules[purpose]:null;
  if(!rule||!Array.isArray(rule.states)||!Array.isArray(rule.suitabilityCodes)||!string(rule.policyRef)) return blocked('purpose_not_defined');
  // Host is responsible for not exposing metadata for inaccessible objects.
  const metadata=await host.readAuthorizedMetadata({projectId,id:source.id,revision:source.revision,purpose});
  if(!metadata||metadata.projectId!==projectId||metadata.id!==source.id||metadata.revision!==source.revision)
    return blocked('source_unavailable_or_mismatched');
  if(!states.has(metadata.state)||!rule.states.includes(metadata.state)||
     !string(metadata.suitabilityCode)||!rule.suitabilityCodes.includes(metadata.suitabilityCode))
    return blocked('state_or_suitability_not_permitted');
  if((await host.isCurrentForPurpose({projectId,id:source.id,revision:source.revision,purpose,profileRevision:profile.revision}))!==true)
    return blocked('revision_not_authoritative_for_purpose');
  return {status:'source_eligible',purpose,source:{id:source.id,revision:source.revision},policyRef:rule.policyRef,operations:[]};
}
