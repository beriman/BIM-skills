/** Read-only BIM onboarding. AI proposes; the host checks source and private scope. */
const sn=x=>typeof x==='string'&&!!x.trim();
const records=x=>Array.isArray(x)?x:[];
const same=(a,b)=>a?.projectId===b.projectId&&a?.scopeId===b.scopeId&&a?.purpose===b.purpose;
const denied=reason=>({status:'blocked',reason,operations:[]});
export const requiredProjectTopics=Object.freeze([
  'work_scope','applicable_revision','location_and_levels','grid_and_frame','units','acceptance_criteria',
]);
const makeKey=ref=>JSON.stringify([ref.id,ref.revision,ref.locator]);

/**
 * host.evidenceSupports checks current authorized source AND whether it supports the fact.
 * host.appendPrivateDraft, if provided, must implement host-side private versioned storage.
 * A "ready_to_plan" result has no authority to edit, submit, or publish.
 */
export async function buildProjectUnderstanding(input,host) {
  const {projectId,scopeId,purpose}=input?.context??{};
  if(!sn(projectId)||!sn(scopeId)||!sn(purpose)||!host||
     ['authorizeContext','evidenceSupports'].some(k=>typeof host[k]!=='function')){
    return denied('missing_project_or_host_controls');
  }
  const context={projectId,scopeId,purpose};
  if((await host.authorizeContext(context))!==true) return denied('project_context_not_authorized');
  const required=[...new Set([...requiredProjectTopics,...records(input.requiredTopics).filter(sn)])];
  const previous=typeof host.loadPrivateDraft==='function'?await host.loadPrivateDraft(context):null;
  const carry=previous?.schemaVersion===1&&same(previous.context,context)
    ? [...records(previous.facts),...records(previous.open).flatMap(q=>records(q?.options))]
    : [];
  const incoming=records(input.proposals);
  const sourceSet=new Map(), candidates=[...carry,...incoming];
  const findings=new Map(required.map(topic=>[topic,new Map()]));
  for(const row of candidates){
    if(!findings.has(row?.topic)||!sn(row.value)||!['observed','decision'].includes(row.basis)) continue;
    const value=row.value.trim(), refs=records(row.sources);
    if(!refs.length||refs.some(r=>r?.projectId!==projectId||!sn(r.id)||!sn(r.revision)||!sn(r.locator))) continue;
    const verified=[];
    for(const ref of refs){
      // Pass metadata, never the content of restricted records to the model here.
      const safe={projectId,id:ref.id,revision:ref.revision,locator:ref.locator};
      if((await host.evidenceSupports({context,topic:row.topic,value,basis:row.basis,source:safe}))===true) verified.push(safe);
    }
    if(verified.length!==refs.length) continue;
    const choices=findings.get(row.topic), prior=choices.get(value);
    const sources=new Map((prior?.sources??[]).map(s=>[makeKey(s),s]));
    for(const ref of verified)sources.set(makeKey(ref),ref);
    choices.set(value,{topic:row.topic,value,basis:prior?.basis==='decision'?'decision':row.basis,sources:[...sources.values()]});
  }
  const facts=[],open=[];
  for(const [topic,choices] of findings){
    if(choices.size===1){
      const fact=[...choices.values()][0];facts.push(fact);
      for(const r of fact.sources) sourceSet.set(makeKey(r),r);
    }else if(choices.size>1){
      open.push({topic,reason:'sources_disagree',options:[...choices.values()]});
    }else{
      open.push({topic,reason:'needs_current_supported_evidence'});
    }
  }
  const draft={schemaVersion:1,context,requiredTopics:required,facts,open,sources:[...sourceSet.values()]};
  let storage='not_saved';
  if(typeof host.appendPrivateDraft==='function'){
    // A previously loaded draft is never trusted as authorization to save.
    storage=(await host.appendPrivateDraft({context,draft}))===true?'saved_private_draft':'not_saved';
  }
  return {status:open.length?'needs_project_context':'ready_to_plan',draft,storage,operations:[]};
}
