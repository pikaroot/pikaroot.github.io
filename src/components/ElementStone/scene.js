// Draws one frame of a floating stone on a 2D canvas: a small software renderer with
// perspective, per-facet lighting, and effects that pass behind and in front of the stone.
import {unit} from './mesh';
import {drawVines} from './vines';

export const VIEW = 240; // the canvas covers VIEW x VIEW units, centred on the stone
export const CAST = 1.9; // seconds a released power lasts
export const SHADER_CAST = 2.7; // shader water and fire get a little longer
const VINE_CAST = 3.5; // vines need time to grow, bloom and draw back
const ECLIPSE_CAST = 3.4; // the shadow plays in three acts

/** how long a release lasts, in seconds */
export const castLength = (key, shader) => {
  if (key === 'nature') return VINE_CAST;
  if (!shader) return CAST;
  return key === 'shadow' ? ECLIPSE_CAST : SHADER_CAST;
};

const TAU = Math.PI * 2;
const CAMERA = 420;
const TILT = 0.22; // we look slightly down on the stone
const LIGHT = unit([-0.55, 0.65, 0.55]);
const HALF = unit([LIGHT[0], LIGHT[1], LIGHT[2] + 1]); // for the glint

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ease = (t) => 1 - (1 - t) ** 3;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${clamp(a)})`;
const mix = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);

function rotateY([x, y, z], c, s) {
  return [x * c + z * s, y, z * c - x * s];
}
function rotateX([x, y, z], a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x, y * c - z * s, y * s + z * c];
}
function rotateZ([x, y, z], a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c, z];
}
/** model space to canvas units (y down), with perspective */
function project([x, y, z], lift = 0) {
  const k = CAMERA / (CAMERA - z);
  return [x * k, -(y * k) - lift, k];
}
/** a point on an orbit of radius r at angle a, height y, leaning by `roll` */
function orbit(r, a, y = 0, roll = 0, pitch = 0.3) {
  return rotateX(rotateZ([Math.cos(a) * r, y, Math.sin(a) * r], roll), pitch);
}

/** Everything that floats around the stone, sorted into behind and in front by depth. */
function layers() {
  const back = [];
  const front = [];
  const add = (z, draw) => (z < 0 ? back : front).push(draw);
  return {
    back,
    front,
    add,
    particle(ctx, path, at, {size = 1, spin = 0, color, alpha = 1}, lift) {
      add(at[2], () => {
        const [x, y, k] = project(at, lift);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(spin);
        ctx.scale(size * k, size * k);
        ctx.fillStyle = rgba(color, alpha * (at[2] < 0 ? 0.7 : 1));
        ctx.fill(path);
        ctx.restore();
      });
    },
    ribbon(ctx, points, {color, width, alpha = 1}, lift) {
      for (let i = 1; i < points.length; i += 1) {
        const a = points[i - 1];
        const b = points[i];
        const taper = Math.sin((i / points.length) * Math.PI);
        add((a[2] + b[2]) / 2, () => {
          const p = project(a, lift);
          const q = project(b, lift);
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
          ctx.lineCap = 'round';
          ctx.lineWidth = width * (0.35 + 0.65 * taper) * p[2];
          ctx.strokeStyle = rgba(color, alpha * (0.35 + 0.65 * taper) * (a[2] < 0 ? 0.65 : 1));
          ctx.stroke();
        });
      }
    },
  };
}

// helpers lent to vines.js
const KIT = {
  unit,
  light: LIGHT,
  project,
  rgba,
  lean: (v) => rotateX(v, 0.3),
  tone: (from, to, t, a) => `rgba(${mix(rgb(from), rgb(to), t).map(Math.round).join(',')},${clamp(a)})`,
};

const range = (n) => Array.from({length: n}, (_, i) => i);
const curve = (n, at) => range(n + 1).map((i) => at(i / n));

// What each element releases; p runs 0 -> 1, fade is its envelope.
const POWERS = {
  water(ctx, L, s, p, fade, lift, path, shader) {
    if (shader) return;
    const {glow, light, base} = s.colors;
    const turn = -ease(p) * 13;
    // a whirlpool lying flat under the stone's middle
    range(4).forEach((arm) => {
      L.ribbon(ctx, curve(28, (t) => orbit(20 + t * 74 * (0.35 + 0.65 * ease(p)), turn + arm * (TAU / 4) + t * 3.6, -20 + t * 8, 0, 0.36)),
        {color: arm % 2 ? glow : base, width: arm % 2 ? 4 : 7, alpha: fade}, lift);
    });
    // two currents winding up around it
    range(2).forEach((n) => {
      L.ribbon(ctx, curve(34, (t) => orbit(54 - t * 14, turn * 0.8 + n * Math.PI + t * 5, -50 + t * 100 * ease(clamp(p * 1.5)))),
        {color: n ? light : glow, width: 5, alpha: fade}, lift);
    });
    range(18).forEach((i) => {
      const r = 38 + ease(p) * (45 + (i % 4) * 9);
      L.particle(ctx, path, orbit(r, turn * 0.6 + (i / 18) * TAU, -30 + (i % 5) * 15, 0, 0.36),
        {color: i % 3 ? glow : light, size: 0.9 + (i % 3) * 0.3, alpha: fade}, lift);
    });
  },
  sun(ctx, L, s, p, fade, lift, path, shader) {
    const {glow, light, base} = s.colors;
    // embers spiralling upwards: kept alongside the shader's flames
    range(shader ? 20 : 28).forEach((i) => {
      const t = (p * (shader ? 2.2 : 1.6) + i / (shader ? 20 : 28)) % 1;
      L.particle(ctx, path, orbit(34 + t * 42 + (i % 3) * 8, i * 2.4 + p * 9, -55 + t * 130),
        {color: i % 2 ? light : glow, size: 1.7 * (1 - t) + 0.4, spin: i + p * 8, alpha: fade * (1 - t * 0.6)}, lift);
    });
    if (shader) return;
    const reach = 0.35 + 0.65 * ease(clamp(p * 4)) + 0.1 * Math.sin(p * 30);
    L.back.unshift(() => {
      ctx.save();
      ctx.translate(0, -lift);
      ctx.rotate(p * 3);
      range(16).forEach((i) => {
        const long = (i % 2 ? 78 : 106) * reach;
        ctx.beginPath();
        ctx.moveTo(40, -(i % 2 ? 2.5 : 4.5));
        ctx.lineTo(long, 0);
        ctx.lineTo(40, i % 2 ? 2.5 : 4.5);
        ctx.fillStyle = rgba(i % 2 ? light : glow, fade);
        ctx.fill();
        ctx.rotate(TAU / 16);
      });
      ctx.restore();
    });
    // a ring of fire circling the gem
    range(2).forEach((n) => {
      L.ribbon(ctx, curve(40, (t) => orbit(60 + n * 12 + 4 * Math.sin(t * 30 + p * 40), p * (n ? -11 : 14) + t * 5.2, 0, n ? -0.5 : 0.35)),
        {color: n ? base : glow, width: 6 - n, alpha: fade}, lift);
    });
  },
  nature(ctx, L, s, p, fade, lift, path) {
    const {glow, base, light} = s.colors;
    drawVines(ctx, KIT, L, p, lift);
    // loose leaves thrown off as the vines burst out
    range(12).forEach((i) => {
      const r = 40 + ease(p) * (42 + (i % 4) * 11);
      L.particle(ctx, path, orbit(r, (i / 12) * TAU + ease(p) * 4, -34 + (i % 6) * 13 - p * p * 30, 0.2),
        {color: [glow, base, light][i % 3], size: 0.8 + (i % 3) * 0.2, spin: i + p * 9, alpha: fade * clamp(1 - p * 1.4)}, lift);
    });
  },
  shadow(ctx, L, s, p, fade, lift, path, shader) {
    const {glow, base, deep, dark} = s.colors;
    // motes dragged inwards: kept alongside the shader's dark flames
    range(shader ? 16 : 22).forEach((i) => {
      const t = (p * (shader ? 2.4 : 1.5) + i / (shader ? 16 : 22)) % 1;
      L.particle(ctx, path, orbit(104 - 74 * t * t, i * 2.4 - t * 6, ((i % 7) - 3) * 16 * (1 - t)),
        {color: i % 3 ? glow : base, size: (shader ? 1 : 1.5) * (1 - t) + 0.3, alpha: fade * clamp(t * 4)}, lift);
    });
    if (shader) return;
    L.back.unshift(() => {
      const r = 96 * (0.3 + 0.7 * Math.sin(Math.PI * clamp(p)) ** 0.5);
      const g = ctx.createRadialGradient(0, -lift, 0, 0, -lift, r);
      g.addColorStop(0, rgba(deep, 0.95 * fade));
      g.addColorStop(0.62, rgba(dark, 0.55 * fade));
      g.addColorStop(1, rgba(dark, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-VIEW / 2, -VIEW / 2, VIEW, VIEW);
    });
    // three orbits on different planes, closing in on the orb
    [[-0.75, glow], [0.1, base], [0.85, glow]].forEach(([roll, color], n) => {
      const r = 92 - ease(p) * 34 - n * 4;
      L.ribbon(ctx, curve(44, (t) => orbit(r, -p * (12 + n * 3) + t * 4.6 + n * 2, 0, roll)), {color, width: 4.5 - n * 0.6, alpha: fade}, lift);
    });
  },
};

function drawSolid(ctx, solid, stone, yaw, nod, lift, flash) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const turn = (v) => rotateX(rotateY(v, c, s), nod);
  const ramp = ['deep', 'dark', 'base', 'light'].map((k) => rgb(stone.colors[k]));
  const glow = rgb(stone.colors.glow);

  const faces = solid.tris
    .map((t) => ({t, n: turn(t.normal), p: [turn(t.a), turn(t.b), turn(t.c)]}))
    // keep the facets that look towards the camera
    .filter(({n, p}) => n[2] * (CAMERA - p[0][2]) - n[0] * p[0][0] - n[1] * p[0][1] > 0)
    .map((f) => ({...f, depth: f.p[0][2] + f.p[1][2] + f.p[2][2]}))
    .sort((a, b) => a.depth - b.depth);

  for (const {t, n, p} of faces) {
    const lambert = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    const level = clamp(0.4 + 0.6 * lambert + t.grain) * 2.9; // position on the ramp
    const i = Math.min(2, Math.floor(level));
    let color = mix(ramp[i], ramp[i + 1], clamp(level - i));
    // a coloured rim where the surface turns away, and a sharp white glint
    color = mix(color, glow, 0.5 * (1 - clamp(n[2])) ** 2);
    const glint = clamp(n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2]) ** 24;
    color = mix(color, [255, 255, 255], clamp(0.75 * glint + 0.25 * flash));
    const fill = `rgb(${color.map(Math.round).join(',')})`;
    ctx.beginPath();
    p.forEach((v, k) => {
      const [x, y] = project(v, lift);
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.7; // closes hairline gaps and catches the edges
    ctx.strokeStyle = rgba(stone.colors.light, 0.22);
    ctx.stroke();
  }

  // the carved symbol follows the surface and fades as it turns out of sight
  ctx.lineCap = 'round';
  for (const line of solid.strokes) {
    for (let i = 1; i < line.length; i += 1) {
      const a = line[i - 1];
      const b = line[i];
      if (!a || !b) continue;
      // which way this side of the stone faces
      const facing = turn([0, 0, a.side])[2];
      if (facing <= 0.08) continue;
      const p = project(turn(a.at), lift);
      const q = project(turn(b.at), lift);
      for (const [width, color, alpha, dy] of [[4.6, stone.colors.deep, 0.35, 1.1], [2.5, '#ffffff', 0.95, 0]]) {
        ctx.beginPath();
        ctx.moveTo(p[0], p[1] + dy);
        ctx.lineTo(q[0], q[1] + dy);
        ctx.lineWidth = width * p[2];
        ctx.strokeStyle = rgba(color, alpha * clamp((facing - 0.08) * 1.8));
        ctx.stroke();
      }
    }
  }
}

/**
 * state: {time (s), yaw, cast (seconds since release, or null), dark, still, shader}
 * With `shader` the element itself is drawn by the WebGL layer (gl.js); the values it needs
 * are returned while it is running.
 * The context must already be scaled so that one unit is canvas-width / VIEW.
 */
export function draw(ctx, stone, solid, particlePath, state) {
  const {time, yaw, cast, dark, still, shader} = state;
  const length = castLength(stone.key, shader);
  const casting = cast !== null && cast < length;
  const p = casting ? cast / length : 0;
  const fade = casting ? clamp(p / 0.12) * clamp((1 - p) / 0.3) : 0;
  const wave = still ? 0 : Math.sin(time * 1.37);
  const lift = wave * 6 + 3;
  const {glow} = stone.colors;

  ctx.clearRect(-VIEW / 2, -VIEW / 2, VIEW, VIEW);

  // glow behind the stone
  const breath = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 1.57);
  const radius = 58 + breath * 12 + (still && casting ? 26 : fade * 40);
  const halo = ctx.createRadialGradient(0, -lift, 0, 0, -lift, radius);
  halo.addColorStop(0, rgba(glow, 0.55 + 0.25 * fade));
  halo.addColorStop(0.55, rgba(glow, 0.2 + 0.08 * breath));
  halo.addColorStop(1, rgba(glow, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(-VIEW / 2, -VIEW / 2, VIEW, VIEW);

  // shadow on the ground, smaller as the stone rises
  ctx.beginPath();
  ctx.ellipse(0, 75, 28 - wave * 5, 4.8 - wave * 0.8, 0, 0, TAU);
  ctx.fillStyle = `rgba(0,0,0,${(dark ? 0.5 : 0.17) - wave * 0.03})`;
  ctx.fill();

  const L = layers();
  // five small things in a slow orbit while idle
  range(5).forEach((i) => {
    const a = (still ? 0 : time * 0.55) + (i / 5) * TAU;
    L.particle(ctx, particlePath, orbit(60 + (i % 3) * 6, a, ((i % 3) - 1) * 22 + (still ? 0 : 5 * Math.sin(time * 1.3 + i * 2)), -0.18),
      {color: glow, size: 0.75 + (i % 3) * 0.2, spin: still ? i : time * 0.7 + i * 1.7, alpha: 0.92}, lift);
  });
  if (casting && !still) POWERS[stone.key](ctx, L, stone, p, fade, lift, particlePath, shader);

  L.back.forEach((f) => f());

  // aura hugging the silhouette
  ctx.save();
  ctx.shadowColor = rgba(glow, 0.95);
  ctx.shadowBlur = (9 + breath * 12 + fade * 18) * ctx.getTransform().a;
  const nod = TILT + (still ? 0 : 0.07 * Math.sin(time * 0.8));
  ctx.beginPath();
  ctx.ellipse(0, -lift, 27, 33, 0, 0, TAU);
  ctx.fillStyle = rgba(stone.colors.dark, 0.9);
  ctx.fill();
  ctx.restore();

  const flash = casting ? (still ? 0.6 : clamp(1 - cast * 3)) : 0;
  drawSolid(ctx, solid, stone, yaw, nod, lift, flash);

  L.front.forEach((f) => f());

  // shockwaves as the power is let go
  if (casting && !still && !shader && stone.key !== 'nature') {
    for (const delay of [0, 0.22]) {
      const t = (cast - delay) / 1.1;
      if (t <= 0 || t >= 1) continue;
      ctx.beginPath();
      ctx.arc(0, -lift, 22 + ease(t) * 90, 0, TAU);
      ctx.lineWidth = 7 * (1 - t) + 0.5;
      ctx.strokeStyle = rgba(glow, 1 - t);
      ctx.stroke();
    }
  }
  return casting && shader && !still ? {time: cast, progress: p, fade, lift} : null;
}
