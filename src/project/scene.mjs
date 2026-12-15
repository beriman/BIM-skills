// Embedded directly in the offline report. Keep all dependencies inside this function.
export function mountScene(svg, geometry, select) {
  const doc = svg.ownerDocument;
  const node = (parent, tag, attributes, label) => {
    const child = doc.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) child.setAttribute(key, value);
    if (label != null) child.textContent = label;
    parent.appendChild(child);
    return child;
  };
  const states = new Map([
    ['complete', ['#087e77', '#065f5d', '#88c9c4', '#085e5f', 'Selesai']],
    ['active', ['#2964cd', '#214e9e', '#9fbff4', '#20478c', 'Berjalan']],
    ['pending', ['#ced9e2', '#aabfce', '#eef3f7', '#8099ac', 'Belum mulai']],
    ['unknown', ['#9ca6b0', '#818b96', '#dce2e7', '#657584', 'Belum diketahui']],
  ]);
  const accent = '#d26a23';
  const points = vertices => vertices.map(p => p.join(',')).join(' ');
  const mean = vertices => [0, 1].map(i => vertices.reduce((n, p) => n + p[i] / vertices.length, 0));
  svg.setAttribute('viewBox', '0 0 480 320');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', 'Model 4D. Pilih dinding untuk meninjau aktivitasnya.');
  if (!geometry?.length) return () => svg.replaceChildren();

  // Work relative to a local origin, even for walls in large survey coordinates.
  const [x0, y0] = geometry[0].footprint[0];
  const z0 = geometry.reduce((min, wall) => Math.min(min, wall.base), Infinity);
  const tilt = 29 * Math.PI / 180, sin = Math.sin(tilt), cos = Math.cos(tilt);

  return function render(statuses, selectedId, angle = 0) {
    const focus = svg.contains(doc.activeElement) ? doc.activeElement.getAttribute('data-wall') : null;
    svg.replaceChildren();
    node(svg, 'rect', { width: 480, height: 320, fill: '#f6f9fb' });
    const azimuth = (32 + angle) * Math.PI / 180;
    const u = Math.sin(azimuth), v = Math.cos(azimuth);
    const depth = ([x, y]) => (x - x0) * u + (y - y0) * v;
    const project = ([x, y], z) => [(y - y0) * u - (x - x0) * v, depth([x, y]) * sin - (z - z0) * cos];

    let left = Infinity, right = -Infinity, up = Infinity, down = -Infinity;
    const walls = geometry.map(({ id, footprint, base, top }) => {
      const cap = footprint.map(p => project(p, top));
      const foot = footprint.map(p => project(p, base));
      for (const [i, [x, y]] of cap.entries()) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        up = Math.min(up, y);
        down = Math.max(down, foot[i][1]);
      }
      return { id, cap, foot, distance: depth(mean(footprint)) * cos + ((top - z0 + base - z0) / 2) * sin };
    });
    const scale = Math.min(396 / (right - left), 247 / (down - up));
    const fit = ([x, y]) => [240 + (x - (left + right) / 2) * scale, 168 + (y - (up + down) / 2) * scale];

    // Equally spaced grid lines lie on the plane at the lowest base elevation.
    const [gx, gy] = fit([0, 0]);
    const step = 32;
    const grid = node(svg, 'g', { transform: 'matrix(' + [-v, sin * u, u, sin * v, gx, gy].join(' ') + ')' });
    for (let i = -32; i <= 32; i++) {
      const a = i * step;
      node(grid, 'path', { d: 'M' + a + ' -1024v2048 M-1024 ' + a + 'h2048',
        stroke: i % 4 ? '#e3ebf1' : '#d4e1e9', 'stroke-width': 0.75, 'vector-effect': 'non-scaling-stroke' });
    }
    for (const wall of walls) {
      wall.foot = wall.foot.map(fit);
      wall.cap = wall.cap.map(fit);
      node(svg, 'polygon', { points: points(wall.foot), fill: '#284258', stroke: '#284258',
        'stroke-width': 5, 'stroke-linejoin': 'round', opacity: 0.11, transform: 'translate(2 3)' });
    }

    const buttons = new Map();
    for (const { id, foot, cap } of walls.sort((a, b) => a.distance - b.distance)) {
      const [main, end, top, edge, status] = states.get(statuses.get(id)) ?? states.get('unknown');
      const selected = id === selectedId;
      const caption = id + ' · ' + status;
      const group = node(svg, 'g', { 'data-wall': id, role: 'button', tabindex: 0, cursor: 'pointer',
        'aria-pressed': selected, 'aria-label': caption, stroke: selected ? accent : edge,
        'stroke-width': selected ? 2.2 : 0.85, 'stroke-linejoin': 'round' });
      node(group, 'title', {}, caption);
      buttons.set(id, group);
      group.addEventListener('click', () => select(id));
      group.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) select(id);
        }
      });
      // Footprint vertices are CCW in XY. Projected left-to-right edges face the camera.
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        if (cap[next][0] - cap[i][0] > 0.001) {
          node(group, 'polygon', { points: points([foot[i], foot[next], cap[next], cap[i]]),
            fill: i % 2 ? end : main });
        }
      }
      node(group, 'polygon', { points: points(cap), fill: top });
    }

    const axes = node(svg, 'g', { 'font-size': 10, 'font-weight': 650, 'text-anchor': 'middle' });
    for (const [axis, dx, dy, color] of [['X', -v, u * sin, '#aa5d57'], ['Y', u, v * sin, '#387369'], ['Z', 0, -cos, '#426394']]) {
      // At a cardinal view one horizontal axis can project onto the Z line.
      const offset = axis !== 'Z' && dy < 0 && Math.abs(dx) < 0.24 ? (dx < 0 ? -8 : 8) : 0;
      node(axes, 'line', { x1: 40, y1: 278, x2: 40 + dx * 24, y2: 278 + dy * 24, stroke: color, 'stroke-width': 1.5 });
      node(axes, 'text', { x: 40 + dx * 34 + offset, y: 281 + dy * 34, fill: color }, axis);
    }
    // Keep long IDs available to assistive technology without crowding the model.
    const occupied = [];
    const labels = node(svg, 'g', { 'font-family': 'Arial, sans-serif', 'font-size': 13, 'font-weight': 700 });
    for (const { id, cap } of walls.sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId))) {
      const selected = id === selectedId;
      if (walls.length > 12 && !selected) continue;
      const [x, y] = mean(cap);
      const chars = Array.from(id), label = chars.length > 10 ? chars.slice(0, 9).join('') + '…' : id;
      const w = Math.max(17, 7 + Math.min(chars.length, 10) * 4.7);
      const shift = x < 166 ? -44 : x > 314 ? 44 : 0;
      const spot = [[shift, -32], [0, -58], [-60, -18], [60, -18], [0, 32]]
        .map(([dx, dy]) => [Math.max(w + 5, Math.min(475 - w, x + dx)), Math.max(16, y + dy)])
        .find(([a, b]) => b < 303 && occupied.every(([ox, oy, ow]) => Math.abs(ox - a) > w + ow + 4 || Math.abs(oy - b) > 27));
      if (!spot) continue;
      const [a, b] = spot;
      occupied.push([a, b, w]);
      const stroke = selected ? accent : '#60798d';
      const tag = node(labels, 'g', { cursor: 'pointer', 'aria-hidden': true });
      tag.addEventListener('click', () => select(id));
      node(tag, 'line', { x1: x, y1: y, x2: a, y2: b, stroke, 'stroke-width': 1.3 });
      node(tag, 'circle', { cx: x, cy: y, r: 3.1, fill: stroke, stroke: 'white' });
      node(tag, 'rect', { x: a - w, y: b - 11, width: 2 * w, height: 22, rx: 5,
        fill: selected ? '#fff4e8' : 'white', stroke, 'stroke-width': selected ? 1.7 : 1 });
      node(tag, 'text', { x: a, y: b + 4.5, 'text-anchor': 'middle', fill: selected ? '#983e09' : '#203c50' }, label);
    }
    buttons.get(focus)?.focus({ preventScroll: true });
  };
}
