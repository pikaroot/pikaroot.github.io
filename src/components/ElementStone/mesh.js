// The stones as real 3D solids: flat triangular facets in model space (x right, y up,
// z towards the viewer), centred on the origin, roughly 45 units in radius.

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A subdivided icosahedron: 80 near-equal triangles on the unit sphere. */
function icosphere() {
  const p = (1 + Math.sqrt(5)) / 2;
  const verts = [
    [-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p],
    [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1],
  ].map(unit);
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4],
    [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8],
    [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const cache = new Map();
  const mid = (a, b) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (!cache.has(key)) {
      cache.set(key, verts.length);
      verts.push(unit([0, 1, 2].map((i) => verts[a][i] + verts[b][i])));
    }
    return cache.get(key);
  };
  const out = faces.flatMap(([a, b, c]) => {
    const ab = mid(a, b);
    const bc = mid(b, c);
    const ca = mid(c, a);
    return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]];
  });
  return {verts, faces: out};
}

/** A solid turned around the vertical axis. rings: [y, radius, xShift], bottom to top. */
function lathe(rings, segments, ridge = 0, twist = 0.5) {
  const verts = [];
  const rows = rings.map(([y, r, shift = 0], row) => {
    if (r === 0) return [verts.push([shift, y, 0]) - 1];
    return Array.from({length: segments}, (_, i) => {
      const a = ((i + row * twist) / segments) * Math.PI * 2;
      const k = r * (1 + (i % 2 ? -ridge : ridge));
      return verts.push([shift + Math.cos(a) * k, y, Math.sin(a) * k]) - 1;
    });
  });
  const faces = [];
  for (let row = 0; row < rows.length - 1; row += 1) {
    const low = rows[row];
    const high = rows[row + 1];
    for (let i = 0; i < segments; i += 1) {
      const j = (i + 1) % segments;
      if (low.length === 1) faces.push([low[0], high[j], high[i]]);
      else if (high.length === 1) faces.push([low[i], low[j], high[0]]);
      else faces.push([low[i], low[j], high[i]], [low[j], high[j], high[i]]);
    }
  }
  return {verts, faces};
}

const SHAPES = {
  // a weathered boulder: a sphere with every corner pushed in or out by a fixed amount
  nature() {
    const {verts, faces} = icosphere();
    return {
      faces,
      verts: verts.map(([x, y, z], i) => {
        const k = 1 + 0.13 * Math.sin(i * 12.9898) + 0.05 * Math.sin(i * 4.1414);
        return [x * 41 * k, y * 46 * k, z * 36 * k];
      }),
    };
  },
  // a flame-cut gem with ridges and a tip that licks to one side
  sun: () => lathe([[-50, 0], [-36, 27], [-8, 38], [16, 28], [34, 15, 3], [54, 0, 8]], 8, 0.09, 0.5),
  // a teardrop crystal
  water: () => lathe([[-48, 0], [-41, 24], [-22, 36], [0, 32], [20, 21], [38, 10], [56, 0]], 11),
  // an obsidian orb
  shadow() {
    const {verts, faces} = icosphere();
    return {faces, verts: verts.map((v) => v.map((n) => n * 44))};
  },
};

/** Where a line running front-to-back through (x, y) enters and leaves the solid. */
function pierce(tris, x, y) {
  let front = null;
  let back = null;
  for (const {a, b, c, normal} of tris) {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(d) < 1e-6) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
    const w = 1 - u - v;
    if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
    const z = u * a[2] + v * b[2] + w * c[2];
    if (!front || z > front.z) front = {z, normal};
    if (!back || z < back.z) back = {z, normal};
  }
  return {front, back};
}

/** Sample an SVG path into polylines (browser only). */
function sample(d) {
  return d.split(/(?=M)/).map((part) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', part);
    const length = path.getTotalLength();
    const steps = Math.max(2, Math.ceil(length / 2));
    return Array.from({length: steps + 1}, (_, i) => {
      const {x, y} = path.getPointAtLength((length * i) / steps);
      return [x - 60, 66 - y];
    });
  });
}

export function buildStone(key, glyph) {
  const {verts, faces} = SHAPES[key]();
  const tris = faces.map((f, i) => {
    let [a, b, c] = f.map((n) => verts[n]);
    let normal = unit(cross(sub(b, a), sub(c, a)));
    const centre = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3);
    if (dot(normal, centre) < 0) {
      [b, c] = [c, b];
      normal = normal.map((n) => -n);
    }
    // a little fixed variation so neighbouring facets read as separate cuts
    return {a, b, c, normal, grain: 0.05 * Math.sin(i * 7.31)};
  });
  // the symbol is carved on both the front and the back, readable from either side
  const strokes = [];
  for (const line of sample(glyph)) {
    for (const side of ['front', 'back']) {
      const mirror = side === 'front' ? 1 : -1;
      strokes.push(
        line.map(([x, y]) => {
          const hit = pierce(tris, x * mirror, y)[side];
          if (!hit) return null;
          const n = hit.normal;
          return {at: [x * mirror + n[0] * 0.8, y + n[1] * 0.8, hit.z + n[2] * 0.8], side: mirror};
        }),
      );
    }
  }
  return {tris, strokes};
}
