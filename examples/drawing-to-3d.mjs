import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  if (proposal?.status!=='proposal_only') throw new Error('No valid drawing conclusion');
  const {start:[x0,y0],end:[x1,y1],base,top,width}=proposal.intent;
  const length=Math.hypot(x1-x0,y1-y0), nx=(y0-y1)*width/(2*length), ny=(x1-x0)*width/(2*length);
  const footprint=[[x0-nx,y0-ny],[x1-nx,y1-ny],[x1+nx,y1+ny],[x0+nx,y0+ny]];
  const vertices=[base,top].flatMap(z=>footprint.map(([x,y])=>[x,y,z]));
  const faces=[[4,3,2,1],[5,6,7,8],[1,2,6,5],[2,3,7,6],[3,4,8,7],[4,1,5,8]];
  const obj=['# Geometry only. Units: mm, Z up. Source: BIM-skills synthetic P1, GRID-A.',
    'o P1',...vertices.map(v=>'v '+v.join(' ')),...faces.map(f=>'f '+f.join(' '))].join('\n')+'\n';
  return {vertices,faces,obj};
}
function preview(proposal,mesh) {
  const pt=([x,y,z])=>[210+x*.142+y*.65,545-x*.022+y*.32-(z-proposal.intent.base)*.108];
  const polygon=(face,fill)=>'<polygon points="'+face.map(i=>pt(mesh.vertices[i-1]).join(',')).join(' ')+'" fill="'+fill+'" stroke="#9cc4dc" stroke-width="2"/>';
  const t=(x,y,s,v,color='#e7f2f7')=>'<text x="'+x+'" y="'+y+'" font-family="DejaVu Sans" font-size="'+s+'" fill="'+color+'">'+v+'</text>';
  const {height,width,end,start}=proposal.intent, length=Math.hypot(end[0]-start[0],end[1]-start[1]);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="940" height="680"><rect width="100%" height="100%" fill="#10232f"/>'+
    t(42,55,18,'BIM SKILLS  /  UJI SINTETIS','#91cce8')+t(42,100,36,'Gambar kerja ke 3D: Partisi P1')+
    t(42,135,17,'Grid A  ·  Level 02  ·  Geometri netral, bukan model Revit native','#adc6d3')+
    polygon([1,2,6,5],'#427388')+polygon([2,3,7,6],'#315564')+polygon([5,6,7,8],'#8abac9')+
    '<path d="M122 167v371 M115 167h14 M115 538h14 M211 576l453 -70 M207 569l4 14 M660 499l4 14" stroke="#edb45d" fill="none" stroke-width="2"/>'+
    t(33,359,17,height+' mm','#ffcc83')+t(398,576,19,length+' mm','#ffcc83')+
    t(709,226,18,'Tebal '+width+' mm')+t(709,258,15,'Tipe P1-100','#adc6d3')+
    t(709,392,15,'Top +6.100 mm','#adc6d3')+t(709,424,15,'Base +3.400 mm','#adc6d3')+
    '<path d="M42 601H898" stroke="#41617a"/>'+t(42,638,15,'Sumber: A-101 denah  ·  A-201 potongan  ·  A-202 tampak  ·  A-301 detail (Rev.02)','#adc6d3')+'</svg>';
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const out=resolve(process.argv[2]??'./bim-preview');
  const good=trial(), conflict=trial(true), mesh=neutralMesh(good);
  if(conflict.status!=='needs_clarification') throw new Error('Conflict gate failed');
  mkdirSync(out,{recursive:true});
  writeFileSync(resolve(out,'Partisi-P1.obj'),mesh.obj);
  writeFileSync(resolve(out,'Partisi-P1.svg'),preview(good,mesh));
  writeFileSync(resolve(out,'hasil-pilot.json'),JSON.stringify({valid:good,conflicting:conflict},null,2)+'\n');
  console.log('Pilot:',good.status,'|',mesh.vertices.length,'vertices /',mesh.faces.length,'faces | conflict:',conflict.status);
}
