// Colours, symbol and particle shape of each element. Symbols are SVG path data in a
// 120 x 150 box whose stone centre is (60, 66); mesh.js wraps them onto the 3D surface.
export const STONES = [
  {
    key: 'nature',
    name: 'Nature stone',
    colors: {light: '#d4f7c5', base: '#4fb06a', dark: '#1f6b45', deep: '#123f2c', glow: '#7be495'},
    glyph: 'M46 84 C44 60 60 48 78 48 C78 68 66 84 46 84 Z M44 90 C52 78 60 70 70 60',
    // little leaves circling the stone
    particle: 'M0 0 C2 -6 9 -7 12 -6 C11 0 6 4 0 0 Z',
  },
  {
    key: 'sun',
    name: 'Sun stone',
    colors: {light: '#ffe9b0', base: '#f59e3b', dark: '#c4560f', deep: '#7a2e08', glow: '#ffb347'},
    glyph: 'M60 57 a13 13 0 1 0 0.01 0 Z M60 44 V49 M60 91 V96 M34 70 H39 M81 70 H86 M42 52 L45.5 55.5 M74.5 84.5 L78 88 M78 52 L74.5 55.5 M45.5 84.5 L42 88',
    particle: 'M0 -4 L2 0 L0 4 L-2 0 Z', // embers
  },
  {
    key: 'water',
    name: 'Water stone',
    colors: {light: '#d9f3ff', base: '#4aa8ee', dark: '#1d63b8', deep: '#0e3566', glow: '#6fd0ff'},
    glyph: 'M42 72 q9 -9 18 0 t18 0 M42 86 q9 -9 18 0 t18 0',
    particle: 'M0 -5 C3 -1 4 1 4 2 a4 4 0 0 1 -8 0 C-4 1 -3 -1 0 -5 Z', // droplets
  },
  {
    key: 'shadow',
    name: 'Shadow stone',
    colors: {light: '#cdb4ff', base: '#6d3fc4', dark: '#3b1f78', deep: '#170b33', glow: '#a77bff'},
    // crescent whose bounding box is centred on the orb
    glyph: 'M63.8 44.3 A22 22 0 1 0 81.7 69.8 A17 17 0 0 1 63.8 44.3 Z',
    particle: 'M-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z', // wisps
  },
];

