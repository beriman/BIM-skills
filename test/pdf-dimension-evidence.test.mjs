import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {writeFixture} from '../examples/vector-pdf-fixture.mjs';
import {readVectorDimension} from '../src/pdf-dimension-evidence.mjs';
const poppler=['pdftotext','pdftoppm'].every(cmd=>spawnSync(cmd,['-v']).status===0);
const source={projectId:'SYNTH',id:'A-201',revision:'02'};
const options={skip:!poppler?'Install Poppler CLI (pdftotext and pdftoppm) to run real vector-PDF cases.':false};
function run(t, fixture, overrides={}, verifyAuthorizedSource=()=>true){
  const dir=mkdtempSync(join(tmpdir(),'bim-pdf-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'sheet.pdf');writeFixture(file,fixture);
  return readVectorDimension({file,source,page:1,region:[48,45,360,193],tag:'P1 TOP',decimal:'.',...overrides},
    {allowedRoot:dir,verifyAuthorizedSource});
}
test('reads a real synthetic vector PDF and crops the same region with precise provenance',options,t=>{
 const a=run(t,{}),b=run(t,{title:'A-202 ELEVATION REV 02',labels:['P1 TOP +620 cm']});
 assert.equal(a.status,'candidate_for_review');
 assert.deepEqual([a.value,a.unit,b.value,b.unit],[6.1,'m',620,'cm']);
 assert.equal(b.status,'candidate_for_review');
 assert.notEqual(a.evidence.sourceHash,b.evidence.sourceHash);
 assert.notEqual(a.evidence.cropHash,b.evidence.cropHash);
 assert.deepEqual(a.operations,[]);
});
test('missed region, scan-like page, duplicates and omitted units stay unresolved',options,t=>{
 assert.equal(run(t,{blank:true}).reason,'no_vector_text_in_crop');
 assert.equal(run(t,{labels:['P1 TOP 6100 mm','P1 TOP 6200 mm']}).reason,'multiple_candidate_dimensions');
 assert.equal(run(t,{labels:['P1 TOP 6100']}).reason,'ambiguous_number_or_missing_unit');
 assert.equal(run(t,{}, {region:[0,0,15,15]}).status,'needs_review');
});
test('unauthorized PDF content and missing decimal convention are refused',options,t=>{
 assert.equal(run(t,{}, {},()=>false).reason,'source_not_authorized');
 assert.equal(run(t,{}, {decimal:undefined}).reason,'incomplete_crop_binding_or_unit_convention');
});

test('PDF-to-skill trial generates two source crops and stops before modeling',options,async t=>{
  const dir=mkdtempSync(join(tmpdir(),'bim-intake-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const {demoPdfConflict}=await import('../examples/vector-pdf-pilot.mjs');
  const r=demoPdfConflict(dir);
  assert.equal(r.status,'needs_clarification');
  assert.deepEqual(r.issues[0].values.map(x=>[x.sheet,x.normalized]),[['A-201',6100],['A-202',6200]]);
  assert.equal(r.issues[0].needsImages,false);
  assert.deepEqual(r.operations,[]);
});
