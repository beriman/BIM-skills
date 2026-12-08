import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFixture} from './vector-pdf-fixture.mjs';
import {readVectorDimension} from '../src/pdf-dimension-evidence.mjs';
import {planStraightWall} from '../src/drawing-to-3d.mjs';

export function demoPdfConflict(dir) {
  mkdirSync(dir,{recursive:true});
  const basics=(sheet,kind,observations)=>({sheet,kind,revision:'02',frame:'GRID-A',units:'mm',
    observations:observations.map(([field,value])=>({wall:'P1',detail:'P1',field,value}))});
  const sheets=[basics('A-101','plan',[['start',[0,0]],['end',[3200,0]]]),
    basics('A-301','detail',[['width',100],['type','P1-100']])];
  const records=[];
  for(const [id,kind,label] of [['A-201','section','P1 TOP +6.10 m'],['A-202','elevation','P1 TOP +620 cm']]){
    const file=join(dir,id+'.pdf');writeFixture(file,{title:id+' '+kind.toUpperCase()+' REV 02',labels:[label]});
    const source={id,revision:'02',projectId:'SYNTH'};
    const r=readVectorDimension({file,source,page:1,region:[48,45,360,193],tag:'P1 TOP',decimal:'.'},
      {allowedRoot:dir,verifyAuthorizedSource:()=>true}); // Generated in this demo only.
    if(r.status!=='candidate_for_review') throw new Error(id+': '+r.reason);
    const {cropPng,...receipt}=r;writeFileSync(join(dir,id+'-crop.png'),cropPng);records.push(receipt);
    const sheet=basics(id,kind,kind==='section'?[['base',3400]]:[]);
    sheet.observations.push({wall:'P1',field:'top',value:r.value,unit:r.unit,detail:'P1 TOP',
      imageRef:'sha256:'+r.evidence.cropHash});sheets.push(sheet);
  }
  // Demonstrate the conflict UI input after the two known synthetic labels are manually checked.
  const result=planStraightWall({wall:'P1',views:sheets,published:sheets.map(({sheet,revision})=>({sheet,revision}))},{canRead:()=>true});
  if(result.status!=='needs_clarification'||result.issues[0]?.field!=='top') throw new Error('Expected unresolved top conflict');
  writeFileSync(join(dir,'hasil.json'),JSON.stringify({records,result},null,2)+'\n');
  return result;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=resolve(process.argv[2]??'./bim-pdf-preview');
  const r=demoPdfConflict(dir);
  console.log(r.status+': '+r.issues[0].values.map(v=>v.sheet+' '+v.value+' '+v.unit).join(' vs '));
}
