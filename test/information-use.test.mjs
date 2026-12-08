import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {evaluateInformationUse} from '../src/information-use.mjs';

const request={projectId:'DEMO',purpose:'coordination',source:{id:'A-101',revision:'02'}};
const profile={projectId:'DEMO',id:'POLICY',revision:'01',purposes:{coordination:{states:['Shared','Published'],suitabilityCodes:['DEMO-COORD'],policyRef:'BEP-DEMO-02'},construction:{states:['Published'],suitabilityCodes:['DEMO-USE'],policyRef:'BEP-DEMO-03'}}};
const item={projectId:'DEMO',id:'A-101',revision:'02',state:'Shared',suitabilityCode:'DEMO-COORD'};
const host={isApprovedProfile:async()=>true,readAuthorizedMetadata:async()=>item,isCurrentForPurpose:async()=>true};
const run=(req=request,overrides={})=>evaluateInformationUse(profile,req,{...host,...overrides});
test('Shared can support explicitly allowed coordination but not construction',async()=>{
  assert.equal((await run()).status,'source_eligible');
  assert.equal((await run({...request,purpose:'construction'})).reason,'state_or_suitability_not_permitted');
});
test('Published alone does not grant a different purpose or any write',async()=>{
  const readAuthorizedMetadata=async()=>({...item,state:'Published'});
  assert.equal((await run({...request,purpose:'construction'},{readAuthorizedMetadata})).status,'blocked');
  assert.deepEqual((await run(request,{readAuthorizedMetadata})).operations,[]);
});
test('metadata must exactly match the project, revision and container',async()=>{
  for(const patch of [{projectId:'OTHER'},{revision:'03'},{id:'B-1'}]) {
    assert.equal((await run(request,{readAuthorizedMetadata:async()=>({...item,...patch})})).reason,'source_unavailable_or_mismatched');
  }
});
test('profile and exact approved-for-purpose revision are verified by host',async()=>{
  assert.equal((await run(request,{isApprovedProfile:async()=>false})).reason,'unapproved_profile');
  assert.equal((await run(request,{isCurrentForPurpose:async()=>false})).reason,'revision_not_authoritative_for_purpose');
  assert.equal((await run(request,{readAuthorizedMetadata:async()=>null})).status,'blocked');
});
test('seven skills link the same standards foundation and distinguish local choices',()=>{
  const dirs=readdirSync(new URL('../skills/',import.meta.url),{withFileTypes:true}).filter(e=>e.isDirectory());
  assert.equal(dirs.length,7);
  for(const e of dirs) assert.match(readFileSync(new URL('../skills/'+e.name+'/SKILL.md',import.meta.url),'utf8'),
    /references\/iso-19650-workflow\.md/,e.name);
});
