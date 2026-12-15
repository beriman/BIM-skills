const outlineLayer = 'WALL_OUTLINE';
const axisLayer = 'WALL_AXIS';
const labelLayer = 'WALL_ID';

function labelText(id) {
  // A DXF value occupies one line, and TEXT interprets percent and backslash escapes.
  const characters = id.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
    .replace(/[\\%]/g, '_').trim();
  let text = '';
  for (const character of characters) {
    const ascii = character.length === 1 && character.charCodeAt(0) < 128;
    const encoded = ascii ? character : character.split('').map(unit =>
      '\\U+' + unit.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('');
    if (text.length + encoded.length > 250) return text + '...';
    text += encoded;
  }
  return text || '_';
}

export function renderPlanDxf(walls) {
  const lines = [];
  const add = (...pairs) => lines.push(...pairs);
  add(0, 'SECTION', 2, 'HEADER',
    9, '$ACADVER', 1, 'AC1015',
    9, '$INSUNITS', 70, 4,
    9, '$MEASUREMENT', 70, 1,
    0, 'ENDSEC');

  add(0, 'SECTION', 2, 'TABLES',
    0, 'TABLE', 2, 'LAYER', 5, '1', 330, '0', 100, 'AcDbSymbolTable', 70, 4);
  for (const [handle, name, color] of [['2', '0', 7], ['3', outlineLayer, 7], ['4', axisLayer, 8], ['5', labelLayer, 3]]) {
    add(0, 'LAYER', 5, handle, 330, '1', 100, 'AcDbSymbolTableRecord', 100, 'AcDbLayerTableRecord',
      2, name, 70, 0, 62, color, 6, 'CONTINUOUS');
  }
  add(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');

  // Sanitizing or shortening two different IDs may yield the same label.
  // In that case, number the entire drawing to match the SVG schedule.
  const labels = walls.map(({ wall }) => labelText(wall));
  const numberLabels = new Set(labels).size !== labels.length;
  for (const [index, { wall, start, end, width, footprint }] of walls.entries()) {
    const label = numberLabels ? labelText(String(index + 1).padStart(2, '0') + ' - ' + wall) : labels[index];
    add(0, 'LWPOLYLINE', 100, 'AcDbEntity', 8, outlineLayer, 100, 'AcDbPolyline',
      90, footprint.length, 70, 1);
    for (const [x, y] of footprint) add(10, x, 20, y);

    add(0, 'LINE', 100, 'AcDbEntity', 8, axisLayer, 100, 'AcDbLine',
      10, start[0], 20, start[1], 30, 0,
      11, end[0], 21, end[1], 31, 0);

    const height = Math.max(25, Math.min(150, width / 2));
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const length = Math.hypot(dx, dy);
    const offset = width / 2 + height;
    const x = start[0] / 2 + end[0] / 2 - (dy / length) * offset;
    const y = start[1] / 2 + end[1] / 2 + (dx / length) * offset;
    add(0, 'TEXT', 100, 'AcDbEntity', 8, labelLayer, 100, 'AcDbText',
      10, x, 20, y, 30, 0, 40, height, 1, label,
      72, 1, 11, x, 21, y, 31, 0, 100, 'AcDbText', 73, 0);
  }

  add(0, 'ENDSEC', 0, 'EOF');
  return lines.join('\r\n') + '\r\n';
}
