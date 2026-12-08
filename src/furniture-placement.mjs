// Decide the next Revit deliverable without performing a native action.
const text=x=>typeof x==='string'&&!!x.trim();
const num=x=>typeof x==='number'&&Number.isFinite(x);
const point=x=>Array.isArray(x)&&x.length===3&&x.every(num);
const ref=x=>text(x?.sheet)&&text(x?.revision)&&text(x?.detail);
const key=p=>JSON.stringify([p.floor,p.frame,p.axisX,p.axisY,p.offsetXmm,p.offsetYmm,p.elevationOffsetMm,p.rotationDeg]);

export function planFurniture({projectId,item,dimensions,detail,placements=[],existingFamily}, {canRead,resolveLocation}) {
  if(!text(projectId)||!text(item)||typeof canRead!=='function') throw new TypeError('Project, item and trusted host are required');
  const readable=r=>ref(r)&&canRead({projectId,sheet:r.sheet,revision:r.revision,detail:r.detail})===true;
  if(!readable(detail)||!['lengthMm','widthMm','heightMm'].every(n=>num(dimensions?.[n])&&dimensions[n]>0)){
    return {status:'needs_clarification',reason:'unverified_furniture_shape_or_dimensions',operations:[]};
  }
  const specification={item,dimensions:{lengthMm:dimensions.lengthMm,widthMm:dimensions.widthMm,heightMm:dimensions.heightMm},source:detail};
  const familyOnly=(reason)=>({status:'family_only',reason,specification,
    proposedDeliverable:'new_standalone_revit_family',next:'Confirm floor, grid axes, offsets and orientation before placing',operations:[]});
  if(!Array.isArray(placements)||!placements.length) return familyOnly('no_plan_location');
  if(placements.some(p=>!readable(p?.source)||p.item!==item||!text(p.floor)||!text(p.frame)||
    !text(p.axisX)||!text(p.axisY)||p.axisX===p.axisY||!num(p.offsetXmm)||!num(p.offsetYmm)||
    !num(p.elevationOffsetMm)||!num(p.rotationDeg))) return familyOnly('incomplete_or_unreadable_plan_location');
  if(new Set(placements.map(key)).size!==1) return familyOnly('conflicting_plan_locations');
  const candidate=placements[0];
  const location=typeof resolveLocation==='function'?resolveLocation({projectId,item,placement:candidate}):null;
  if(location?.projectId!==projectId||location?.frame!==candidate.frame||!text(location?.modelId)||
      !text(location?.modelRevision)||!text(location?.levelId)||!point(location?.pointMm)||
      !text(location?.gridXId)||!text(location?.gridYId)||location.gridXId===location.gridYId) {
    return familyOnly('floor_or_grid_not_matched_in_target_model');
  }
  const reuse=existingFamily?.verifiedMatch===true&&existingFamily?.modelId===location.modelId&&
    existingFamily?.modelRevision===location.modelRevision&&text(existingFamily?.symbolId);
  return {status:'placement_proposal',specification,listedLocation:candidate,
    target:{modelId:location.modelId,modelRevision:location.modelRevision,levelId:location.levelId,
      gridXId:location.gridXId,gridYId:location.gridYId,pointMm:location.pointMm,rotationDeg:candidate.rotationDeg},
    proposedDeliverable:reuse?'reuse_verified_family_and_place':'create_family_then_place',
    ...(reuse?{symbolId:existingFamily.symbolId}:{}),operations:[]};
}
