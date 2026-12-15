import { randomUUID } from 'node:crypto';

// IFC encodes each 128-bit UUID as 22 digits in its own base-64 alphabet.
// IDs belong to this draft alone. The source identifier stays in IfcWall.Tag.
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
function guid() {
  let value = BigInt('0x' + randomUUID().replaceAll('-', ''));
  let id = '';
  for (let i = 0; i < 22; i++, value >>= 6n) id = alphabet[Number(value & 63n)] + id;
  return "'" + id + "'";
}

// STEP strings are ASCII with explicit escapes for Unicode code points.
function quoted(text) {
  const escaped = text.toWellFormed().replace(/['\\]|[^ -~]/gu, c => {
    if (c === "'" || c === '\\') return c + c;
    const hex = c.codePointAt(0).toString(16).toUpperCase();
    return (hex.length <= 4 ? '\\X2\\' + hex.padStart(4, '0') : '\\X4\\' + hex.padStart(8, '0')) + '\\X0\\';
  });
  return "'" + escaped + "'";
}

// IfcLabel and IfcIdentifier allow 255 characters. Keep longer source values in IfcText.
function names(name, type = '') {
  const label = s => quoted([...s].slice(0, 255).join(''));
  const long = [...name].length > 255 || [...type].length > 255;
  const description = long ? quoted(type ? JSON.stringify({ wall: name, type }) : name) : '$';
  return [label(name), description, type ? label(type) : '$'];
}

function real(value) {
  if (!Number.isFinite(value)) throw new RangeError('Expected finite IFC geometry');
  const [mantissa, exp] = String(value).split('e');
  return mantissa + (mantissa.includes('.') ? '' : '.') + (exp ? 'E' + exp : '');
}

export function renderModelIfc(walls) {
  if (!walls.length || walls.some(w => w.frame !== walls[0].frame || w.units !== 'mm' || !(w.height > 0))) {
    throw new RangeError('Expected 3D walls in millimetres in one frame');
  }
  const entities = [];
  function add(record) {
    const ref = '#' + (entities.length + 1);
    entities.push(ref + '=' + record + ';');
    return ref;
  }
  const origin = add('IFCCARTESIANPOINT((0.,0.,0.))');
  const world = add(`IFCAXIS2PLACEMENT3D(${origin},$,$)`);
  const up = add('IFCDIRECTION((0.,0.,1.))');
  const context = add(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,$,${world},$)`);
  const body = add(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${context},$,.MODEL_VIEW.,$)`);
  const mm = add('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)');
  const units = add(`IFCUNITASSIGNMENT((${mm}))`);
  const project = add(`IFCPROJECT(${guid()},$,'Wall preview',$,$,$,$,(${context}),${units})`);

  // One draft container, without inferring site coordinates or storeys from elevations.
  const placement = add(`IFCLOCALPLACEMENT($,${world})`);
  const building = add(`IFCBUILDING(${guid()},$,${names(walls[0].frame)},${placement},$,$,.ELEMENT.,$,$,$)`);
  add(`IFCRELAGGREGATES(${guid()},$,$,$,${project},(${building}))`);

  const elements = walls.map(({ wall, type, start: [x, y], end: [u, v], base, length, width, height }) => {
    // A rectangular profile is centred at its origin. Rotate local X along the wall.
    const centre = [x + (u - x) / 2, y + (v - y) / 2, base].map(real);
    const direction = [(u - x) / length, (v - y) / length, 0].map(real);
    const point = add(`IFCCARTESIANPOINT((${centre}))`);
    const along = add(`IFCDIRECTION((${direction}))`);
    const axes = add(`IFCAXIS2PLACEMENT3D(${point},${up},${along})`);
    const at = add(`IFCLOCALPLACEMENT(${placement},${axes})`);
    const profile = add(`IFCRECTANGLEPROFILEDEF(.AREA.,$,$,${real(length)},${real(width)})`);
    const solid = add(`IFCEXTRUDEDAREASOLID(${profile},$,${up},${real(height)})`);
    const shape = add(`IFCSHAPEREPRESENTATION(${body},'Body','SweptSolid',(${solid}))`);
    const product = add(`IFCPRODUCTDEFINITIONSHAPE($,$,(${shape}))`);
    const labels = names(wall, type);
    return add(`IFCWALL(${guid()},$,${labels},${at},${product},${labels[0]},.USERDEFINED.)`);
  });
  add(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${guid()},$,$,$,(${elements}),${building})`);

  return [
    'ISO-10303-21;', 'HEADER;', "FILE_DESCRIPTION(('Wall preview'),'2;1');",
    `FILE_NAME('model-3d.ifc','${new Date().toISOString()}',(''),(''),'BIM-skills','BIM-skills','');`,
    "FILE_SCHEMA(('IFC4'));", 'ENDSEC;', 'DATA;', ...entities, 'ENDSEC;', 'END-ISO-10303-21;', ''
  ].join('\n');
}
