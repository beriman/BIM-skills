// Standalone proposal sheets. Input walls share a validated frame and millimetre units.
const ink = '#153646', muted = '#506c77', accent = '#b34520', rule = '#c6d7d9';
const xml = value => String(value).replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const short = (s, limit) => [...s].length > limit ? [...s].slice(0, limit - 1).join('') + '…' : s;
const round = n => Number(n.toFixed(3));
const mm = n => String(Math.abs(n) < 0.001 ? Number(n.toPrecision(3)) : round(n)).replace('.', ',');
const number = i => String(i + 1).padStart(2, '0');
const point = p => p.map(round).join(',');
const line = (a, b, color = rule, weight = 1) =>
  `<path d="M${point(a)}L${point(b)}" stroke="${color}" stroke-width="${weight}"/>`;
const face = (points, fill) =>
  `<polygon points="${points.map(point).join(' ')}" fill="${fill}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>`;
const text = (x, y, value, size = 16, color = ink, weight = 400, align = 'start') =>
  `<text x="${round(x)}" y="${round(y)}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${align}">${xml(value)}</text>`;
const tag = (x,y,i) => `<circle cx="${round(x)}" cy="${round(y)}" r="16" fill="${accent}" stroke="white" stroke-width="2"/>` +
  text(x, y + 5, number(i), i < 99 ? 14 : 11, 'white', 700, 'middle');

// Select a view from +Y. Avoid looking straight down the length of a wall.
function camera(walls) {
  let best, score = -1;
  for (const angle of [27, -27, 60, -60, 10]) {
    const u = Math.sin(angle*Math.PI/180), v = Math.cos(angle*Math.PI/180);
    const visible = walls.reduce((min,w) => Math.min(min,
      Math.abs((w.end[0]-w.start[0])*v - (w.end[1]-w.start[1])*u) / w.length), 1);
    if (visible > score) {
      best = [u,v];
      score = visible;
    }
    if (score >= 0.45) break;
  }
  return best;
}

function viewport(walls, model) {
  const [u,v] = model ? camera(walls) : [0,-1];
  const [x0,y0] = walls[0].start, z0 = model ? walls[0].base : 0;
  const depth = ([x,y]) => (x-x0)*u + (y-y0)*v;
  function project([x,y],z) {
    const right = (y-y0)*u - (x-x0)*v;
    return [right, model ? depth([x,y])*0.6 - (z-z0)*0.8 : depth([x,y])];
  }
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const wall of walls) for (const p of wall.footprint) {
    const [x,y] = project(p,wall.base);
    left = Math.min(left,x);
    right = Math.max(right,x);
    top = Math.min(top,model ? project(p,wall.top)[1] : y);
    bottom = Math.max(bottom,y);
  }
  const scale = Math.min(714/(right-left), (model ? 458 : 398)/(bottom-top));
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError('Koordinat di luar jangkauan gambar.');
  function map(p,z) {
    const [x,y] = project(p,z);
    return [490 + (x-(left+right)/2)*scale, (model ? 471 : 435) + (y-(top+bottom)/2)*scale];
  }
  return {map,depth,scale,u,v};
}

// Local horizontal dimension, rotated with the segment and kept upright.
function dimension(a,b,offset,value) {
  if (b[0] < a[0] || (b[0] === a[0] && b[1] > a[1])) [a,b] = [b,a];
  const dx = b[0]-a[0], dy = b[1]-a[1], span = Math.hypot(dx,dy);
  const angle = Math.atan2(dy,dx)*180/Math.PI;
  const sign = ((a[1]-435)*dx - (a[0]-490)*dy) >= 0 ? 1 : -1;
  const y = sign * (offset+48);
  const marks = [0,span].map(x => line([x,sign*(offset+6)], [x,y+sign*9], muted) +
    line([x-5,y+5], [x+5,y-5], ink, 2.5)).join('');
  return `<g transform="translate(${point(a)}) rotate(${round(angle)})">` +
    line([-8,y],[span+8,y], muted) + marks +
    text(span/2, y + (sign > 0 ? 25 : -10), value, 18, ink, 700, 'middle') + '</g>';
}

function plan(walls,{map,scale}) {
  const outlines = [], labels = [];
  walls.forEach((w,i) => {
    const a = map(w.start), b = map(w.end);
    outlines.push(face(w.footprint.map(p => map(p)), 'url(#cut)'));
    labels.push(dimension(a,b,w.width*scale/2,mm(w.length)),
      tag((a[0]+b[0])/2,(a[1]+b[1])/2,i));
  });
  const max = 160/scale, unit = 10**Math.floor(Math.log10(max));
  const size = [5,2,1].find(n => n*unit <= max)*unit, end = 64+size*scale;
  return outlines.join('') + labels.join('') + line([64,757],[end,757],ink,4) +
    line([64,749],[64,763],ink,2) + line([end,749],[end,763],ink,2) +
    text(64,741,'0',14) + text(end+12,762,mm(size)+' mm',14);
}

function modelView(walls,{map,depth}) {
  const solids = [], labels = [], corners = [];
  walls.forEach((w,i) => {
    const base = w.footprint.map(p => map(p,w.base)), top = w.footprint.map(p => map(p,w.top));
    let sides = '';
    top.forEach(([x,y],j) => {
      const k = (j+1)%4;
      // Footprints run counterclockwise in XY. Only left-to-right edges face the viewer.
      if (top[k][0] > x) sides += face([base[j],base[k],top[k],top[j]], top[k][1] > y ? '#5f91a0' : '#97bdc4');
      corners.push({x,y,foot:base[j],height:w.height});
    });
    solids.push({depth:(depth(w.start)+depth(w.end))/2, svg:sides+face(top,'#def0ef')});
    const [x,y] = map([(w.start[0]+w.end[0])/2,(w.start[1]+w.end[1])/2],w.top);
    labels.push(line([x,y],[x,y-40],accent,1.5) + tag(x,y-44,i));
  });
  const {x,y,foot,height} = corners.reduce((a,b) => a.x > b.x ? a : b);
  return solids.sort((a,b) => a.depth-b.depth).map(s => s.svg).join('') +
    dimension([x,y],foot,0,mm(height)) + labels.join('');
}

function axes({u,v},model) {
  const y = model ? 730 : 761;
  const axis = (dx,dy,label) => line([860,y],[860+dx*35,y+dy*35],ink,2) +
    text(860+dx*54,y+5+dy*54,label,14,ink,700,'middle');
  return axis(-v,model ? u*0.6 : 0,'X') + axis(u,model ? v*0.6 : -1,'Y') + (model ? axis(0,-1,'Z') : '');
}

function row(w,i,model) {
  const y = 243+i*(model ? 139 : 110);
  return `<g><title>${xml(w.wall)} · ${xml(w.type)}</title>` + tag(1020,y-6,i) +
    text(1050,y,short(w.wall,21),20,ink,700) + text(1050,y+24,short(w.type,29),16,muted) +
    text(1005,y+56,'Panjang '+mm(w.length),16,ink,700) + text(1348,y+56,'Tebal '+mm(w.width),16,ink,700,'end') +
    (model ? text(1005,y+83,'Tinggi '+mm(w.height),16,ink,700) +
      text(1348,y+83,mm(w.base)+' → '+mm(w.top),16,muted,400,'end') : '') +
    line([1005,y+(model?106:77)],[1348,y+(model?106:77)]) + '</g>';
}

function sheet(walls,model) {
  const view = viewport(walls,model);
  const title = model ? 'Aksonometri dinding' : 'Denah dinding';
  const bottom = Math.max(810,233+walls.length*(model?139:110));
  const height = bottom+92;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${height}" viewBox="0 0 1400 ${height}" font-family="Arial, sans-serif" xml:lang="id">`,
    `<title>${title} · ${xml(walls[0].frame)}</title>`,
    '<defs><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.95" fill="#d1dfe1"/></pattern>',
    '<pattern id="cut" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#30576a"/><path d="M0 8L8 0" stroke="#7899a4" stroke-width="1.6"/></pattern></defs>',
    '<rect width="100%" height="100%" fill="white"/>',
    text(44,48,'BIM  /  SKILLS',16,accent,700), text(42,104,title,43,ink,700),
    text(1348,48,model?'USULAN  /  3D':'USULAN  /  2D',16,accent,700,'end'),
    text(1348,101,'Acuan  /  '+short(walls[0].frame,38),20,ink,700,'end'),
    line([44,133],[1348,133],ink,2),
    '<rect x="44" y="155" width="900" height="632" fill="#f5f9f9"/><rect x="44" y="155" width="900" height="632" fill="url(#dots)"/>',
    model ? modelView(walls,view) : plan(walls,view), axes(view,model),
    text(1005,186,'Daftar dinding',23,ink,700), text(1348,185,'mm',17,muted,700,'end'),
    line([1005,207],[1348,207],ink,1.5), ...walls.map((w,i) => row(w,i,model)),
    line([44,bottom],[1348,bottom],ink,2),
    text(44,bottom+46,model?'Elevasi dasar → puncak dalam mm':'Panjang diukur pada sumbu dinding dalam mm',16,ink,700),
    text(1348,bottom+46,'Bukaan dan sambungan belum dimodelkan.',16,muted,400,'end'),
    '</svg>\n'
  ].join('\n');
}

export const renderPlanSvg = walls => sheet(walls,false);
export const renderModelSvg = walls => sheet(walls,true);
