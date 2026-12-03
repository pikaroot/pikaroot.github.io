import React, {useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

// A floating element stone that follows the daily accent colour: nature (green), sun (orange),
// water (blue) and shadow (violet). All four are rendered and CSS shows the one matching
// html[data-accent], so there is no flash and nothing depends on the date at build time.
// Click (or press Enter on) the stone and it spins and releases its element.

const STONES = [
  {
    key: 'nature',
    name: 'Nature stone',
    colors: {light: '#d4f7c5', base: '#4fb06a', dark: '#1f6b45', deep: '#123f2c', glow: '#7be495'},
    // a rounded, weathered boulder with a leaf
    outline: '60,22 88,34 98,66 88,100 62,114 34,104 22,74 30,40',
    facets: [
      ['60,22 88,34 62,56', 'light'], ['60,22 62,56 30,40', 'base'], ['88,34 98,66 62,56', 'base'],
      ['30,40 62,56 22,74', 'dark'], ['98,66 88,100 62,56', 'dark'], ['22,74 62,56 34,104', 'base'],
      ['62,56 88,100 62,114', 'deep'], ['62,56 62,114 34,104', 'dark'],
    ],
    glyph: 'M46 84 C44 60 60 48 78 48 C78 68 66 84 46 84 Z M44 90 C52 78 60 70 70 60',
    // little leaves circling the stone
    particle: 'M0 0 C2 -6 9 -7 12 -6 C11 0 6 4 0 0 Z',
  },
  {
    key: 'sun',
    name: 'Sun stone',
    colors: {light: '#ffe9b0', base: '#f59e3b', dark: '#c4560f', deep: '#7a2e08', glow: '#ffb347'},
    // a sharp, flame-cut gem
    outline: '60,14 80,40 100,62 86,100 60,116 34,100 20,62 44,42',
    facets: [
      ['60,14 80,40 60,60', 'light'], ['60,14 60,60 44,42', 'base'], ['80,40 100,62 60,60', 'base'],
      ['44,42 60,60 20,62', 'dark'], ['100,62 86,100 60,60', 'dark'], ['20,62 60,60 34,100', 'base'],
      ['60,60 86,100 60,116', 'deep'], ['60,60 60,116 34,100', 'dark'],
    ],
    glyph: 'M60 57 a13 13 0 1 0 0.01 0 Z M60 44 V49 M60 91 V96 M34 70 H39 M81 70 H86 M42 52 L45.5 55.5 M74.5 84.5 L78 88 M78 52 L74.5 55.5 M45.5 84.5 L42 88',
    particle: 'M0 -4 L2 0 L0 4 L-2 0 Z', // embers
  },
  {
    key: 'water',
    name: 'Water stone',
    colors: {light: '#d9f3ff', base: '#4aa8ee', dark: '#1d63b8', deep: '#0e3566', glow: '#6fd0ff'},
    // a teardrop crystal
    outline: '60,12 78,42 94,70 86,100 60,116 34,100 26,70 42,42',
    facets: [
      ['60,12 78,42 60,66', 'light'], ['60,12 60,66 42,42', 'base'], ['78,42 94,70 60,66', 'base'],
      ['42,42 60,66 26,70', 'light'], ['94,70 86,100 60,66', 'dark'], ['26,70 60,66 34,100', 'base'],
      ['60,66 86,100 60,116', 'deep'], ['60,66 60,116 34,100', 'dark'],
    ],
    glyph: 'M42 72 q9 -9 18 0 t18 0 M42 86 q9 -9 18 0 t18 0',
    particle: 'M0 -5 C3 -1 4 1 4 2 a4 4 0 0 1 -8 0 C-4 1 -3 -1 0 -5 Z', // droplets
  },
  {
    key: 'shadow',
    name: 'Shadow stone',
    colors: {light: '#cdb4ff', base: '#6d3fc4', dark: '#3b1f78', deep: '#170b33', glow: '#a77bff'},
    // a rounded obsidian orb: a flat hexagonal face (for the moon) inside a ring of facets
    outline: '60,23 81.5,28.8 97.2,44.5 103,66 97.2,87.5 81.5,103.2 60,109 38.5,103.2 22.8,87.5 17,66 22.8,44.5 38.5,28.8',
    facets: [
      ['60,36 60,23 81.5,28.8', 'base'], ['60,36 81.5,28.8 86,51', 'dark'], ['86,51 81.5,28.8 97.2,44.5', 'base'],
      ['86,51 97.2,44.5 103,66', 'dark'], ['86,51 103,66 86,81', 'deep'], ['86,81 103,66 97.2,87.5', 'dark'],
      ['86,81 97.2,87.5 81.5,103.2', 'deep'], ['86,81 81.5,103.2 60,96', 'dark'], ['60,96 81.5,103.2 60,109', 'deep'],
      ['60,96 60,109 38.5,103.2', 'dark'], ['60,96 38.5,103.2 34,81', 'deep'], ['34,81 38.5,103.2 22.8,87.5', 'dark'],
      ['34,81 22.8,87.5 17,66', 'base'], ['34,81 17,66 34,51', 'dark'], ['34,51 17,66 22.8,44.5', 'base'],
      ['34,51 22.8,44.5 38.5,28.8', 'light'], ['34,51 38.5,28.8 60,36', 'base'], ['60,36 38.5,28.8 60,23', 'light'],
      ['60,36 86,51 86,81 60,96 34,81 34,51', 'dark'],
    ],
    // crescent whose bounding box is centred on the orb (60, 66)
    glyph: 'M63.8 44.3 A22 22 0 1 0 81.7 69.8 A17 17 0 0 1 63.8 44.3 Z',
    particle: 'M-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z', // wisps
  },
];

// where the five particles hover: x, y, scale, delay (s)
const SPOTS = [
  [14, 38, 1, 0],
  [106, 30, 0.75, -1.3],
  [110, 88, 1.05, -2.6],
  [12, 96, 0.7, -3.4],
  [92, 12, 0.55, -4.1],
];

const around = (n) => Array.from({length: n}, (_, i) => (360 / n) * i);

// A flat spiral arm for the whirlpool (drawn in a squashed group, so it reads as lying on water).
const spiral = (turn) =>
  Array.from({length: 40}, (_, i) => {
    const t = i / 39;
    const a = turn + t * Math.PI * 2.2;
    const r = 16 + t * 66;
    return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
const ARMS = [0, 1, 2, 3].map((i) => spiral((Math.PI / 2) * i));

/** Particles thrown out (or pulled in) around the stone. */
function Swarm({count, d, fill, className}) {
  return (
    <g transform="translate(60 66)">
      <g className={styles.swirl}>
        {around(count).map((angle, i) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path className={className} d={d} fill={fill} style={{animationDelay: `${(i % 4) * 0.09}s`}} />
          </g>
        ))}
      </g>
    </g>
  );
}

// What each element releases. `back` is drawn behind the stone, `front` over it.
function power(stone) {
  const {key, colors, particle} = stone;
  const {glow, light, base, deep} = colors;
  if (key === 'water') {
    return {
      back: (
        <g transform="translate(60 80) scale(1 0.42)">
          <g className={styles.whirl}>
            {ARMS.map((d, i) => (
              <path key={d} d={d} fill="none" stroke={i % 2 ? glow : base} strokeWidth={i % 2 ? 4 : 7} strokeLinecap="round" />
            ))}
          </g>
        </g>
      ),
      front: (
        <>
          <g transform="translate(60 88) scale(1 0.34)">
            {[48, 66].map((r, i) => (
              <path key={r} className={styles.current} d={`M${-r} 0 A${r} ${r} 0 0 0 ${r} 0`} fill="none" stroke={i ? glow : light} strokeWidth={i ? 5 : 7} strokeLinecap="round" pathLength="1" style={{animationDelay: `${i * 0.15}s`}} />
            ))}
          </g>
          <Swarm count={12} d={particle} fill={glow} className={styles.fling} />
        </>
      ),
    };
  }
  if (key === 'sun') {
    return {
      back: (
        <g transform="translate(60 66)">
          <g className={styles.flare}>
            {around(16).map((a, i) => (
              <path key={a} transform={`rotate(${a})`} d={i % 2 ? 'M46 -2.5 L70 0 L46 2.5 Z' : 'M46 -4.5 L94 0 L46 4.5 Z'} fill={i % 2 ? light : glow} />
            ))}
          </g>
        </g>
      ),
      front: <Swarm count={18} d="M0 -3.5 L5 0 L0 3.5 L-5 0 Z" fill={light} className={styles.fling} />,
    };
  }
  if (key === 'nature') {
    return {
      back: (
        <g transform="translate(60 66)">
          <g className={styles.vines}>
            {[58, 74].map((r, i) => (
              <circle key={r} r={r} fill="none" stroke={i ? base : glow} strokeWidth={i ? 2 : 3.5} strokeLinecap="round" strokeDasharray={i ? '26 20' : '60 31'} />
            ))}
          </g>
        </g>
      ),
      front: (
        <>
          <Swarm count={14} d={particle} fill={glow} className={styles.fling} />
          <Swarm count={9} d={particle} fill={base} className={styles.flingSlow} />
        </>
      ),
    };
  }
  return {
    back: (
      <g transform="translate(60 66)">
        <circle className={styles.voidDisc} r="74" fill={`url(#pk-void-${key})`} />
        <g className={styles.vortex}>
          {[54, 66, 80].map((r, i) => (
            <circle key={r} r={r} fill="none" stroke={[glow, base, deep][i]} strokeWidth={5 - i} strokeLinecap="round" strokeDasharray={`${r * 1.4} ${r * 0.7}`} transform={`rotate(${i * 110})`} />
          ))}
        </g>
      </g>
    ),
    front: <Swarm count={16} d={particle} fill={glow} className={styles.pull} />,
  };
}

function Stone({stone, burst, casting}) {
  const {key, colors, outline, facets, glyph, particle} = stone;
  const fx = casting ? power(stone) : null;
  return (
    <svg className={clsx(styles.stone, styles[key], casting && styles.casting)} viewBox="0 0 120 150" style={{'--glow': colors.glow}} aria-hidden="true">
      <defs>
        <radialGradient id={`pk-halo-${key}`}>
          <stop offset="0%" stopColor={colors.glow} stopOpacity="0.55" />
          <stop offset="60%" stopColor={colors.glow} stopOpacity="0.16" />
          <stop offset="100%" stopColor={colors.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`pk-void-${key}`}>
          <stop offset="0%" stopColor={colors.deep} stopOpacity="0.95" />
          <stop offset="65%" stopColor={colors.dark} stopOpacity="0.55" />
          <stop offset="100%" stopColor={colors.dark} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className={styles.halo} cx="60" cy="66" r="60" fill={`url(#pk-halo-${key})`} />
      <ellipse className={styles.shadowDisc} cx="60" cy="141" rx="28" ry="4.5" />
      {fx && <g key={`back-${burst}`}>{fx.back}</g>}
      <g className={styles.float}>
        {/* re-keyed on every cast so the spin restarts */}
        <g key={burst} className={clsx(casting && styles.spin)}>
        <polygon points={outline} fill={colors.dark} />
        {facets.map(([points, tone]) => (
          <polygon key={points} points={points} fill={colors[tone]} stroke={colors.light} strokeOpacity="0.28" strokeWidth="0.6" />
        ))}
        <polygon points={outline} fill="none" stroke={colors.light} strokeOpacity="0.65" strokeWidth="1.2" strokeLinejoin="round" />
        <path className={styles.glyph} d={glyph} />
        </g>
      </g>
      {SPOTS.map(([x, y, scale, delay]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${scale})`}>
          <path className={styles.particle} d={particle} fill={colors.glow} style={{animationDelay: `${delay}s`}} />
        </g>
      ))}
      {fx && (
        <g key={`front-${burst}`}>
          {[0, 0.22].map((delay) => (
            <circle key={delay} className={styles.shock} cx="60" cy="66" r="44" fill="none" stroke={colors.glow} style={{animationDelay: `${delay}s`}} />
          ))}
          {fx.front}
        </g>
      )}
    </svg>
  );
}

const CAST_MS = 2200;

export default function ElementStone({className}) {
  const [burst, setBurst] = useState(0);
  const [casting, setCasting] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const cast = () => {
    setBurst((n) => n + 1);
    setCasting(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCasting(false), CAST_MS);
  };

  return (
    <button type="button" className={clsx(styles.wrap, className)} onClick={cast} aria-label="Release the element stone's power" title="Click me">
      {STONES.map((s) => (
        <Stone key={s.key} stone={s} burst={burst} casting={casting} />
      ))}
    </button>
  );
}
