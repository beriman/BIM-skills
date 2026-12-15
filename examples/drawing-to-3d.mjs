import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wallMesh } from '../src/wall-obj.mjs';
import { renderModelSvg } from '../src/wall-svg.mjs';
import { planStraightWall } from '../src/drawing-to-3d.mjs';

function sheet(code,kind,detail,fields) {
  return {sheet:code,revision:'02',kind,frame:'GRID-A',units:'mm',
    observations:Object.entries(fields).map(([field,value])=>({wall:'P1',field,value,detail}))};
}
export function trial(conflict=false) {
  const views = [
    sheet('A-101','plan','2/A-101',{start:[0,0],end:[3200,0]}),
    sheet('A-201','section','A/A-201',{base:3400,top:6100}),
    sheet('A-301','detail','5/A-301',{type:'P1-100',width:100}),
    sheet('A-202','elevation','1/A-202',{top:conflict?6200:6100}),
  ];
  return planStraightWall({wall:'P1',views,published:views.map(({sheet,revision})=>({sheet,revision}))},
    {canRead:()=>true}); // Synthetic fixture only; real hosts verify source access.
}
export function neutralMesh(proposal) {
  if (proposal?.status!=='proposal_only' || !proposal.intent?.height) throw new Error('No valid drawing conclusion');
  return wallMesh([proposal.intent]);
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const out=resolve(process.argv[2]??'./bim-preview');
  const good=trial(), conflict=trial(true), mesh=neutralMesh(good);
  if(conflict.status!=='needs_clarification') throw new Error('Conflict gate failed');
  mkdirSync(out,{recursive:true});
  writeFileSync(resolve(out,'Partisi-P1.obj'),mesh.obj);
  writeFileSync(resolve(out,'Partisi-P1.svg'),renderModelSvg([good.intent]));
  writeFileSync(resolve(out,'hasil-pilot.json'),JSON.stringify({valid:good,conflicting:conflict},null,2)+'\n');
  console.log('Pilot:',good.status,'|',mesh.vertices.length,'vertices /',mesh.faces.length,'faces | conflict:',conflict.status);
}
