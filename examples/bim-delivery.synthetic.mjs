import { fileURLToPath } from 'node:url';
import { evaluateDelivery } from '../src/delivery-workflow.mjs';

export function fixture() {
  const projectId='DEMO-OFFICE';
  const refs = Object.fromEntries(['REQ','ARS','MEP','QA','CLASH','QTO'].map(id=>[id,{id,revision:'02'}]));
  const models=['ARS','MEP'].map(id=>({...refs[id],frame:'GRID-A',units:'mm'}));
  const tidp=[{id:'L02-FEDERATION',owner:'Coordination team',due:'2027-01-08',acceptance:'Model level 02, shared origin and checked discipline links'}];
  return { projectId,sources:Object.values(refs).map(r=>({...r,projectId,status:'Published'})),
    plan:{requirements:refs.REQ,tidp,midp:structuredClone(tidp)},models,
    qa:{report:refs.QA,models,openBlocking:0},
    coordination:{report:refs.CLASH,models,issues:[{id:'CL-17',status:'resolved',decisionBasis:'Duct revised; rerun on ARS 02 + MEP 02 found clearance'}]},
    quantity:{report:refs.QTO,models,measurementRule:'Net duct centerline length in metres',exclusions:['temporary ductwork'],spotCheck:'Sample run MEP-201: 3.2 m from checked view'},
    handoff:{sources:Object.values(refs)} };
}
export const syntheticHost = {canRead:()=>true,independentlyReviewed:()=>true}; // Fixture only. Never use in real projects.
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const result=evaluateDelivery(fixture(),syntheticHost);
  console.log(JSON.stringify(result,null,2));
  if(result.status!=='ready_for_handoff') process.exitCode=1;
}
