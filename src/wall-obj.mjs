// OBJ indices start at one. The bottom face winds clockwise as seen from above.
const prism = [[4, 3, 2, 1], [5, 6, 7, 8], [1, 2, 6, 5], [2, 3, 7, 6], [3, 4, 8, 7], [4, 1, 5, 8]];

export function wallMesh(walls) {
  const vertices = [], faces = [];
  const lines = ['# BIM-skills draft. Units: mm, Z up. Separate walls without joins or openings.'];
  for (const [index, { wall, footprint, base, top }] of walls.entries()) {
    const offset = vertices.length;
    const points = [base, top].flatMap(z => footprint.map(([x, y]) => [x, y, z]));
    const sides = prism.map(face => face.map(i => i + offset));
    vertices.push(...points);
    faces.push(...sides);
    // Keep object names distinct even when sanitizing two IDs results in the same label.
    lines.push('o ' + (index + 1) + '_' + wall.replace(/[^A-Za-z0-9_-]/g, '_'),
      ...points.map(p => 'v ' + p.join(' ')), ...sides.map(f => 'f ' + f.join(' ')));
  }
  return { vertices, faces, obj: lines.join('\n') + '\n' };
}
