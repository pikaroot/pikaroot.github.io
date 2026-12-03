// Real-looking vines for the nature stone's release: woody stems grow up around the stone in
// 3D, unfurl veined leaves, curl tendrils and open a few blossoms, then draw back down.
// `kit` holds the renderer's helpers, so this file only decides what grows where.

const TAU = Math.PI * 2;
const STEPS = 72;

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (t) => t * t * (3 - 2 * t);
/** 0 -> 1 with a small overshoot, for things that spring open */
const spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const VINES = [
  {phase: 0.5, turns: 1.35, dir: 1, radius: 52, top: 56, thick: 6.8, delay: 0},
  {phase: 2.7, turns: 1.15, dir: -1, radius: 55, top: 38, thick: 5.6, delay: 0.05},
  {phase: 4.6, turns: 1.55, dir: 1, radius: 47, top: 66, thick: 4.8, delay: 0.1},
];

/** a point on a vine's course, t from its root (0) to its full-grown tip (1) */
function course(v, t, sway) {
  const angle = v.phase + v.dir * t * v.turns * TAU + 0.12 * Math.sin(sway + t * 5 + v.phase);
  // wide at the root, hugging the stone in the middle, reaching out again at the tip
  const out = smooth(clamp(t / 0.2));
  const full = v.radius * (1 - 0.3 * Math.sin(t * Math.PI) - 0.2 * t) + 3.5 * Math.sin(t * 17 + v.phase);
  const r = 5 + (full - 5) * out;
  const y = -72 + t * (v.top + 72) + 4 * out * Math.sin(t * 11 + v.phase * 3);
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
}

function leaf(ctx, kit, at, along, out, size, hue, lift, alpha) {
  const normal = kit.unit(cross(along, out));
  const across = kit.unit(cross(normal, along));
  const face = normal[2] < 0 ? -1 : 1; // light whichever side we see
  const lit = clamp(0.5 + 0.55 * face * dot(normal, kit.light));
  // u runs stem -> tip, v across; the blade folds along its midrib and droops at the end
  const point = (u, v) => {
    let p = add(at, along, u * size);
    p = add(p, across, v * size);
    p = add(p, normal, (Math.abs(v) * 0.34 - u * u * 0.22) * size);
    return kit.project(kit.lean(p), lift);
  };
  const half = (u) => 0.4 * Math.sin(Math.PI * u ** 0.78) ** 0.9 * (1 - 0.2 * u) * (1 + 0.05 * Math.sin(u * 38));
  const line = (points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  const us = Array.from({length: 15}, (_, i) => i / 14);
  const rib = us.map((u) => point(u, 0));
  const base = rib[0];
  const tip = rib[rib.length - 1];
  for (const side of [-1, 1]) {
    const shade = clamp(lit + side * 0.14);
    const gradient = ctx.createLinearGradient(base[0], base[1], tip[0], tip[1]);
    gradient.addColorStop(0, kit.tone(hue.deep, hue.mid, shade, alpha));
    gradient.addColorStop(1, kit.tone(hue.mid, hue.pale, shade, alpha));
    line([...rib, ...us.map((u) => point(u, side * half(u))).reverse()]);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = kit.rgba(hue.edge, 0.85 * alpha);
    ctx.stroke();
  }
  ctx.strokeStyle = kit.rgba(hue.vein, 0.8 * alpha);
  line([point(-0.18, 0), ...rib.slice(0, -1)]); // stalk and midrib
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.lineWidth = 0.45;
  for (const u of [0.18, 0.35, 0.52, 0.68]) {
    for (const side of [-1, 1]) {
      line([point(u, 0), point(u + 0.1, side * half(u + 0.1) * 0.5), point(u + 0.2, side * half(u + 0.2) * 0.82)]);
      ctx.stroke();
    }
  }
}

function blossom(ctx, kit, at, size, spin, lift, alpha) {
  const [x, y, k] = kit.project(kit.lean(at), lift);
  const r = size * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  for (let i = 0; i < 5; i += 1) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, kit.rgba('#f3a8c4', alpha));
    g.addColorStop(0.6, kit.rgba('#ffe3ee', alpha));
    g.addColorStop(1, kit.rgba('#ffffff', alpha));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.35, -r * 0.65, r * 1.1, -r * 0.5, r * 0.95, 0);
    ctx.bezierCurveTo(r * 1.1, r * 0.5, r * 0.35, r * 0.65, 0, 0);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 0.4;
    ctx.strokeStyle = kit.rgba('#c9668c', 0.6 * alpha);
    ctx.stroke();
    ctx.rotate(TAU / 5);
  }
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.arc(Math.cos(i * 1.05) * r * 0.2, Math.sin(i * 1.05) * r * 0.2, r * 0.11, 0, TAU);
    ctx.fillStyle = kit.rgba(i % 2 ? '#ffd23f' : '#e89a12', alpha);
    ctx.fill();
  }
  ctx.restore();
}

/** a stretch of stem drawn as one solid, tapering shape with bark, shadow and shine */
function stem(ctx, kit, run, lift, alpha) {
  const pts = run.map((n) => {
    const [x, y, k] = kit.project(kit.lean(n.at), lift);
    return {x, y, w: (n.width * k) / 2, t: n.t};
  });
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.nx = -(b.y - a.y) / l;
    p.ny = (b.x - a.x) / l;
    if (p.nx * -0.55 + p.ny * -0.8 < 0) {
      p.nx = -p.nx; // always the side facing the light
      p.ny = -p.ny;
    }
  });
  const edge = (offset) => pts.map((p) => [p.x + p.nx * p.w * offset, p.y + p.ny * p.w * offset]);
  const trace = (points) => points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  const band = (from, to, style) => {
    ctx.beginPath();
    trace(edge(from));
    edge(to).reverse().forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fillStyle = style;
    ctx.fill();
  };
  // woody brown at the root, fresh green towards the tip
  const first = pts[0];
  const end = pts[pts.length - 1];
  const along = (young, old) => {
    const g = ctx.createLinearGradient(first.x, first.y, end.x + 0.01, end.y);
    g.addColorStop(0, kit.tone(old, young, clamp(first.t * 1.7), alpha));
    g.addColorStop(1, kit.tone(old, young, clamp(end.t * 1.7), alpha));
    return g;
  };
  band(1.22, -1.22, kit.rgba('#102408', 0.9 * alpha));
  band(1, -1, along('#4f8f2c', '#654624'));
  band(-0.25, -1, along('#2c5c1b', '#3a2812'));
  band(0.72, 0.3, along('#b6e472', '#a98552'));
  ctx.lineWidth = 0.55;
  ctx.strokeStyle = kit.rgba('#1c3010', 0.55 * alpha);
  for (let i = 1; i < pts.length; i += 2) {
    const a = pts[i - 1];
    const b = pts[i];
    ctx.beginPath();
    ctx.moveTo(a.x + a.nx * a.w * 0.5, a.y + a.ny * a.w * 0.5);
    ctx.lineTo(b.x - b.nx * b.w * 0.8, b.y - b.ny * b.w * 0.8);
    ctx.stroke();
  }
}

/** Grow the vines at progress p (0..1) into the renderer's behind / in-front layers. */
export function drawVines(ctx, kit, L, p, lift) {
  const alpha = clamp(p / 0.05) * clamp((1 - p) / 0.14);
  const sway = p * 7;
  const things = []; // [depth, draw]: sorted so nearer growth covers farther

  VINES.forEach((v, n) => {
    const growth = smooth(clamp((p - v.delay) / 0.46)) * (1 - 0.75 * smooth(clamp((p - 0.8) / 0.2)));
    if (growth < 0.02) return;
    const node = (t) => ({at: course(v, t, sway), t, width: v.thick * (0.22 + 0.78 * clamp((growth - t) * 2.6)) * (1 - 0.45 * t) * (0.45 + 0.55 * clamp(t * 7))});
    const nodes = Array.from({length: STEPS + 1}, (_, i) => node((growth * i) / STEPS));

    // cut the stem into short runs so each can pass behind or in front of the stone
    let run = [nodes[0]];
    for (let i = 1; i < nodes.length; i += 1) {
      run.push(nodes[i]);
      const behind = nodes[i].at[2] < 0;
      const turns = i + 1 < nodes.length && nodes[i + 1].at[2] < 0 !== behind;
      if (run.length >= 9 || turns || i === nodes.length - 1) {
        const piece = run;
        const z = piece[Math.floor(piece.length / 2)].at[2];
        things.push([z, () => stem(ctx, kit, piece, lift, alpha)]);
        run = [nodes[i - 1], nodes[i]];
      }
    }

    // leaves unfurl a little after the stem has passed
    for (let i = 0; i < 8; i += 1) {
      const t = 0.15 + i * 0.11 + 0.025 * Math.sin(i * 5 + n);
      const open = spring(clamp((growth - t) * 5));
      if (open <= 0.03) continue;
      const at = course(v, t, sway);
      const next = course(v, t + 0.02, sway);
      const tangent = kit.unit(add(next, at, -1));
      const away = kit.unit([at[0], 0, at[2]]);
      const side = i % 2 ? 1 : -1;
      const flutter = 0.18 * Math.sin(p * 22 + i * 2 + n);
      const reach = add(add(away, tangent, 0.5), [0, side * 0.8 + flutter, 0], 1);
      const along = kit.unit([reach[0], reach[1], reach[2] * 0.4]); // spread wide, not at the viewer
      const outward = kit.unit(add(away, [0.12 * side, -side * 0.4, 1.5], 1));
      const size = (23 + 8 * Math.abs(Math.sin(i * 3.7 + n * 2))) * open * (1 - 0.28 * t);
      const hue = (i + n) % 3
        ? {deep: '#143d12', mid: '#3d8f2b', pale: '#9bdc55', edge: '#12320d', vein: '#d2f2a0'}
        : {deep: '#1d4a1c', mid: '#5aa832', pale: '#c4ee6c', edge: '#1a3f12', vein: '#eaffc0'};
      things.push([at[2] + along[2] * size * 0.5, () => leaf(ctx, kit, at, along, outward, size, hue, lift, alpha)]);
    }

    // curling tendrils
    [0.34, 0.68, 0.97].forEach((t, i) => {
      const reach = clamp((growth - t * 0.93) * 6);
      if (reach <= 0) return;
      const root = course(v, t * 0.97, sway);
      const away = kit.unit([root[0], 0, root[2]]);
      const hand = (i + n) % 2 ? 1 : -1;
      let at = root;
      const curl = [root];
      for (let k = 1; k < 34; k += 1) {
        const u = (k / 33) * reach;
        const turn = hand * (0.5 + 8.5 * u * u); // bends ever faster, so the end winds into a coil
        const step = 1.75 * reach * (1 - 0.72 * u);
        at = add(add(at, away, Math.cos(turn) * step), [0, 1, 0], Math.sin(turn) * step);
        curl.push(at);
      }
      things.push([curl[17][2], () => {
        for (const [width, color] of [[2.1, '#173a0c'], [1.1, '#8fd154']]) {
          ctx.beginPath();
          curl.forEach((q, k) => {
            const [x, y] = kit.project(kit.lean(q), lift);
            if (k) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          });
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.strokeStyle = kit.rgba(color, alpha);
          ctx.stroke();
        }
      }]);
    });

    // blossoms open once the vine is nearly grown
    [0.46, 0.83].forEach((t, i) => {
      if ((n + i) % 2 && n !== 0) return;
      const open = spring(clamp((p - 0.42 - n * 0.05 - i * 0.06) * 6)) * clamp((growth - t) * 8);
      if (open <= 0.03) return;
      const at = course(v, t, sway);
      const out = add(at, kit.unit([at[0], 0.25, at[2]]), 6);
      things.push([out[2] + 4, () => blossom(ctx, kit, out, 8.5 * open, n * 1.3 + i + p * 1.2, lift, alpha)]);
    });
  });

  things.sort((a, b) => a[0] - b[0]).forEach(([z, draw]) => L.add(z, draw));
}
