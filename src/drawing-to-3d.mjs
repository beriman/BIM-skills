import { hasUnit, mm, wallIntent } from './wall-geometry.mjs';
export { scaleToMm } from './wall-geometry.mjs';

// Reconcile only the facts needed for the requested representation.
// Does not read PDF pixels, choose an authoritative revision or edit a model.
const validText = v => typeof v === 'string' && !!v.trim();
const numeric = v => typeof v === 'number' && Number.isFinite(v);
const pair = p => Array.isArray(p) && p.length===2 && p.every(numeric);
const id = r => JSON.stringify([r?.sheet, r?.revision]);
const block = (reason, issues=[]) => ({ status:'needs_clarification',reason,issues,operations:[] });

function majority(options) {
  const ballots=new Map();
  for(const o of options){
    const source=o.independentSource??o.sheet;
    const group=ballots.get(source)??new Set();
    group.add(JSON.stringify(o.normalized)); ballots.set(source,group);
  }
  if(ballots.size<3||[...ballots.values()].some(v=>v.size!==1)) return undefined;
  const votes=new Map();
  for(const group of ballots.values()){
    const value=[...group][0]; votes.set(value,(votes.get(value)??0)+1);
  }
  for(const [value,support] of votes) if(support*2>ballots.size)
    return {valueMm:JSON.parse(value),support,total:ballots.size,status:'assumption_needs_confirmation'};
}

export function planStraightWall2D(input, host) {
  return plan(input, host, false);
}

export function planStraightWall(input, host) {
  return plan(input, host, true);
}

function plan(input, host, is3D) {
  const { target = 'revit', published, views, wall, decisions } = input ?? {};
  const { canRead, confirmedByUser } = host ?? {};
  if (is3D && !['revit','blender','sketchup'].includes(target)) return block('unsupported_target');
  const current = Array.isArray(published) ? published : [];
  if (!Array.isArray(views) || typeof canRead!=='function' || !validText(wall)) return block('missing_scope');
  if (current.some(r=>!validText(r?.sheet)||!validText(r?.revision)) ||
      new Set(current.map(r=>r.sheet)).size!==current.length) return block('ambiguous_revision_register');
  const allowed = new Set(current.map(id));
  // This pilot's WIP overlays never become official inputs, even when newest.
  const selected = views.filter(v=>allowed.has(id(v)) && canRead({sheet:v.sheet,revision:v.revision}) === true);
  if (!selected.length || selected.some(v=>!validText(v.frame)||v.frame!==selected[0].frame||!hasUnit(v.units))) {
    return block('coordinate_frame_or_units_unverified');
  }
  const facts = selected.flatMap(v=>(Array.isArray(v.observations)?v.observations:[])
    .filter(o=>o?.wall===wall).map(o=>({ ...o,view:v.kind,unit:o.unit??v.units,source:{sheet:v.sheet,revision:v.revision,detail:o.detail,imageRef:o.imageRef,independentSource:validText(v.independentSource)?v.independentSource:v.sheet} })));
  const keys=is3D ? ['start','end','base','top','type','width'] : ['start','end','type','width'];
  const expected={start:'plan',end:'plan',base:'section',top:'section',type:'detail',width:'detail'};
  const normalized={},evidence={},issues=[],resolutions={};
  for(const field of keys) {
    const rows=facts.filter(r=>r.field===field);
    const check=field==='start'||field==='end'?pair:field==='type'?validText:numeric;
    if (!rows.some(r=>r.view===expected[field]) ||
        rows.some(r=>!validText(r.source.detail)||!check(r.value)||(field!=='type'&&!hasUnit(r.unit)))) {
      issues.push({field,kind:'missing_or_unverified',sources:rows.map(r=>r.source)}); continue;
    }
    const opts=rows.map(r=>({value:r.value,unit:field==='type'?null:r.unit,
      normalized:field==='type'?r.value:Array.isArray(r.value)?r.value.map(n=>mm(n,r.unit)):mm(r.value,r.unit),...r.source}));
    normalized[field]=opts[0].normalized;
    if (new Set(opts.map(o=>JSON.stringify(o.normalized))).size!==1) {
      const token=JSON.stringify([wall,selected[0].frame,field,opts.map(o=>JSON.stringify(o)).sort()]);
      const kind=field==='type'?'type_conflict':'conflict';
      const canShow=opts.every(o=>validText(o.imageRef));
      const decision=decisions?.[field];
      let choice;
      if (kind==='conflict' && canShow && decision?.token===token && decision.method==='source') {
        choice=opts.find(o=>o.sheet===decision.sheet&&o.revision===decision.revision&&
          o.detail===decision.detail&&o.imageRef===decision.imageRef&&
          JSON.stringify(o.value)===JSON.stringify(decision.value)&&o.unit===decision.unit)?.normalized;
      } else if(kind==='conflict' && canShow && decision?.token===token && decision.method==='custom' &&
          hasUnit(decision.unit) && check(decision.value) && validText(decision.reason)) {
        choice=Array.isArray(decision.value)?decision.value.map(n=>mm(n,decision.unit)):mm(decision.value,decision.unit);
      }
      if(choice===undefined || typeof confirmedByUser!=='function' || confirmedByUser({wall,field,token,decision})!==true) {
        issues.push({field,kind,values:opts,token,needsImages:!canShow,
          ...(kind==='conflict'?{recommendation:majority(opts)}:{})});continue;
      }
      normalized[field]=choice;
      resolutions[field]={...decision,normalized:choice,unitInput:decision.unit,normalizedUnit:'mm'};
    }
    evidence[field]=rows.map(r=>r.source);
  }
  if (issues.length) return block('drawing_evidence_requires_review',issues);
  const intent = wallIntent({ ...normalized, wall, frame: selected[0].frame, units: 'mm' }, is3D);
  if (!intent) return block('invalid_geometry');
  const proposal = { status: 'proposal_only', intent, evidence, resolutions, operations: [] };
  if (!is3D) return proposal;
  return { ...proposal, target,
    adapter: target === 'revit' ? 'revit.wall.create.preview' : target + '.wall.preview' };
}
