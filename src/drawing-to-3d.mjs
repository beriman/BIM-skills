// Pilot: reconciles explicitly referenced facts for one straight wall.
// Does not read PDF pixels, choose an authoritative revision or edit a model.
const validText = v => typeof v === 'string' && !!v.trim();
const numeric = v => typeof v === 'number' && Number.isFinite(v);
const pair = p => Array.isArray(p) && p.length===2 && p.every(numeric);
const id = r => JSON.stringify([r?.sheet, r?.revision]);
const block = (reason, issues=[]) => ({ status:'needs_clarification',reason,issues,operations:[] });

export function planStraightWall({ target='revit', published, views, wall }, { canRead }) {
  if (!['revit','blender','sketchup'].includes(target)) return block('unsupported_target');
  const current = Array.isArray(published) ? published : [];
  if (!Array.isArray(views) || typeof canRead!=='function' || !validText(wall)) return block('missing_scope');
  if (current.some(r=>!validText(r?.sheet)||!validText(r?.revision)) ||
      new Set(current.map(r=>r.sheet)).size!==current.length) return block('ambiguous_revision_register');
  const allowed = new Set(current.map(id));
  // This pilot's WIP overlays never become official inputs, even when newest.
  const selected = views.filter(v=>allowed.has(id(v)) && canRead({sheet:v.sheet,revision:v.revision}) === true);
  if (!selected.length || selected.some(v=>!validText(v.frame)||v.frame!==selected[0].frame||v.units!=='mm')) {
    return block('coordinate_frame_or_units_unverified');
  }
  const facts = selected.flatMap(v=>(Array.isArray(v.observations)?v.observations:[])
    .filter(o=>o?.wall===wall).map(o=>({ ...o,view:v.kind,source:{sheet:v.sheet,revision:v.revision,detail:o.detail} })));
  const keys=['start','end','base','top','type','width'];
  const expected={start:'plan',end:'plan',base:'section',top:'section',type:'detail',width:'detail'};
  const normalized={},evidence={},issues=[];
  for(const field of keys) {
    const rows=facts.filter(r=>r.field===field);
    const check=field==='start'||field==='end'?pair:field==='type'?validText:numeric;
    if (!rows.some(r=>r.view===expected[field]) ||
        rows.some(r=>!validText(r.source.detail)||!check(r.value))) {
      issues.push({field,kind:'missing_or_unverified',sources:rows.map(r=>r.source)}); continue;
    }
    if (new Set(rows.map(r=>JSON.stringify(r.value))).size!==1) {
      issues.push({field,kind:'conflict',values:rows.map(r=>({value:r.value,...r.source}))}); continue;
    }
    normalized[field]=rows[0].value;
    evidence[field]=rows.map(r=>r.source);
  }
  if (issues.length) return block('drawing_evidence_requires_review',issues);
  const {start,end,base,top,type,width}=normalized;
  if (top<=base || width<=0 || start.every((n,i)=>n===end[i])) return block('invalid_geometry');
  const intent={wall,frame:selected[0].frame,units:'mm',start,end,base,top,
    height:top-base,type,width,exclusions:['openings','joins','other elements']};
  return {status:'proposal_only',target,intent,evidence,
    adapter:target==='revit'?'revit.wall.create.preview':target+'.wall.preview',operations:[]};
}
