// Dependency-free synthetic PDF generator. No project data.
import {writeFileSync} from 'node:fs';
export function writeFixture(file,{title='A-201 SECTION REV 02',labels=['P1 TOP +6.10 m'],blank=false,
  footer='GRID B-4  LEVEL 02'}={}){
  const escape=s=>s.replace(/[\\()]/g,'\\$&');
  const text=(s,x,y,size)=>'BT /F1 '+size+' Tf '+x+' '+y+' Td ('+escape(s)+') Tj ET\n';
  const stream='0.13 0.28 0.36 RG 0.88 0.94 0.95 rg 65 70 270 142 re B\n'+
    '65 70 m 400 70 l 65 210 m 400 210 l S\n0 0 0 rg\n'+
    (blank?'':text(title,52,246,13)+labels.map((s,i)=>text(s,82,190-i*25,15)).join('')+
      (footer?text(footer,80,83,14):''));
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 480 300] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'endstream'];
  let pdf='%PDF-1.4\n';const offsets=[];
  for(const [i,obj] of objects.entries()){offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';}
  const xref=Buffer.byteLength(pdf);
  pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  writeFileSync(file,pdf);
}
