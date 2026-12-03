import React from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

// A floating element stone that follows the daily accent colour: nature (green), sun (orange),
// water (blue) and shadow (violet). All four are rendered and CSS shows the one matching
// html[data-accent], so there is no flash and nothing depends on the date at build time.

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
    // a jagged obsidian shard
    outline: '66,12 78,44 98,56 86,84 94,104 58,116 30,98 36,76 22,52 48,40',
    facets: [
      ['66,12 78,44 60,64', 'base'], ['66,12 60,64 48,40', 'dark'], ['78,44 98,56 60,64', 'light'],
      ['48,40 60,64 22,52', 'base'], ['22,52 60,64 36,76', 'dark'], ['98,56 86,84 60,64', 'dark'],
      ['86,84 94,104 60,64', 'base'], ['36,76 60,64 30,98', 'deep'], ['60,64 94,104 58,116', 'deep'],
      ['60,64 58,116 30,98', 'dark'],
    ],
    glyph: 'M66 52 a22 22 0 1 0 10 34 a17 17 0 1 1 -10 -34 Z',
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

function Stone({stone}) {
  const {key, colors, outline, facets, glyph, particle} = stone;
  return (
    <svg className={clsx(styles.stone, styles[key])} viewBox="0 0 120 150" style={{'--glow': colors.glow}}>
      <defs>
        <radialGradient id={`pk-halo-${key}`}>
          <stop offset="0%" stopColor={colors.glow} stopOpacity="0.55" />
          <stop offset="60%" stopColor={colors.glow} stopOpacity="0.16" />
          <stop offset="100%" stopColor={colors.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className={styles.halo} cx="60" cy="66" r="60" fill={`url(#pk-halo-${key})`} />
      <ellipse className={styles.shadowDisc} cx="60" cy="141" rx="28" ry="4.5" />
      <g className={styles.float}>
        <polygon points={outline} fill={colors.dark} />
        {facets.map(([points, tone]) => (
          <polygon key={points} points={points} fill={colors[tone]} stroke={colors.light} strokeOpacity="0.28" strokeWidth="0.6" />
        ))}
        <polygon points={outline} fill="none" stroke={colors.light} strokeOpacity="0.65" strokeWidth="1.2" strokeLinejoin="round" />
        <path className={styles.glyph} d={glyph} />
      </g>
      {SPOTS.map(([x, y, scale, delay]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${scale})`}>
          <path className={styles.particle} d={particle} fill={colors.glow} style={{animationDelay: `${delay}s`}} />
        </g>
      ))}
    </svg>
  );
}

export default function ElementStone({className}) {
  return (
    <div className={clsx(styles.wrap, className)} aria-hidden="true">
      {STONES.map((s) => (
        <Stone key={s.key} stone={s} />
      ))}
    </div>
  );
}
