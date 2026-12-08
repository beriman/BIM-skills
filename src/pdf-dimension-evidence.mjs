// Read one explicitly selected region of a vector PDF. No OCR and no inferred dimensions.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync,statSync} from 'node:fs';
import {isAbsolute,relative,sep} from 'node:path';

const text=x=>typeof x==='string'&&!!x.trim();
const whole=x=>Number.isInteger(x);
const sha=data=>createHash('sha256').update(data).digest('hex');
const blocked=reason=>({status:'needs_review',reason,operations:[]});

export function readVectorDimension(req,{allowedRoot,verifyAuthorizedSource}) {
  const {file,source,page,region,tag,decimal}=req??{};
  if(!text(file)||!text(allowedRoot)||!/^[A-Za-z0-9 -]{2,40}$/.test(tag??'')||
     !text(source?.id)||!text(source?.revision)||!text(source?.projectId)||
     !['.',','].includes(decimal)||!whole(page)||page<1||page>1000||
     !Array.isArray(region)||region.length!==4||region.some(n=>!whole(n)||n<0||n>2400)||
     !region[2]||!region[3]) return blocked('incomplete_crop_binding_or_unit_convention');
  if(typeof verifyAuthorizedSource!=='function') return blocked('source_not_authorized');
  try {
    const full=realpathSync(file), rel=relative(realpathSync(allowedRoot),full);
    if(!rel||rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel)) return blocked('source_outside_workspace');
    const info=statSync(full);
    if(!info.isFile()||info.size>20*1024*1024) return blocked('source_file_not_supported');
    const sourceHash=sha(readFileSync(full));
    if(verifyAuthorizedSource({...source,sourceHash})!==true) return blocked('source_not_authorized');
    const [x,y,w,h]=region.map(String);
    const args=['-f',String(page),'-l',String(page),'-r','72','-x',x,'-y',y,'-W',w,'-H',h,'-cropbox'];
    const options={timeout:5000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','ignore']};
    const cropText=execFileSync('pdftotext',[...args,'-layout',full,'-'],options).toString('utf8').trim();
    if(!cropText) return blocked('no_vector_text_in_crop');
    const escaped=tag.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const mark=decimal==='.'?'\\.':',';
    const label=new RegExp('^'+escaped+'\\s+([+-]?\\d+(?:'+mark+'\\d+)?)\\s+(mm|cm|m)$');
    const lines=cropText.split(/\r?\n/).map(s=>s.trim()).filter(s=>s===tag||s.startsWith(tag+' '));
    if(lines.length!==1) return blocked(lines.length?'multiple_candidate_dimensions':'dimension_label_not_found');
    const match=lines[0].match(label);
    if(!match) return blocked('ambiguous_number_or_missing_unit');
    const value=Number(match[1].replace(decimal,'.'));
    if(!Number.isFinite(value)) return blocked('unsupported_number');
    const cropPng=execFileSync('pdftoppm',[...args,'-singlefile','-png',full],options);
    if(cropPng.subarray(1,4).toString()!=='PNG'||cropPng.readUInt32BE(16)!==region[2]||
       cropPng.readUInt32BE(20)!==region[3]) return blocked('invalid_crop_bounds_or_render');
    if(sha(readFileSync(full))!==sourceHash) return blocked('source_changed_during_read');
    return {status:'candidate_for_review',value,unit:match[2],literal:lines[0],
      evidence:{source,page,region,coordinates:'cropbox top-left at 72 dpi',sourceHash,cropHash:sha(cropPng)},cropPng,operations:[]};
  } catch {
    return blocked('pdf_tool_or_source_unavailable');
  }
}
