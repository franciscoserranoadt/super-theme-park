/* ===================== Montañas rusas de ejemplo ===================== */
function P_(t, o) { return Object.assign(defaultParams(t), o || {}); }
const EXAMPLES = [
  {
    name: 'Dragón Rojo', type: 'acero', closed: true, pieces: [
      P_('recta', { len: 6 }), P_('curva', { dir: 'der', ang: 180, rad: 13 }), P_('cadena', { alt: 42, ang: 45 }), P_('caida', { ang: 62 }),
      P_('loop', { lado: 'der' }), P_('colina', { alt: 12 }), P_('curva', { dir: 'izq', ang: 120, rad: 24 }), P_('sacacorchos', { dir: 'izq' }),
      P_('helice', { dir: 'der', n: 1, rad: 17, alt: 6 }), P_('tonel', { dir: 'der' }), P_('curva', { dir: 'izq', ang: 150, rad: 18 }), P_('frenos', { vel: 20 })]
  },
  {
    name: 'El Viejo Roble', type: 'madera', closed: true, pieces: [
      P_('recta', { len: 8 }), P_('cadena', { alt: 32, ang: 40 }), P_('caida', { ang: 55 }), P_('colina', { alt: 18 }), P_('colina', { alt: 11, n: 2 }),
      P_('curva', { dir: 'izq', ang: 180, rad: 22 }), P_('colina', { alt: 10 }), P_('colina', { alt: 7, n: 2 }), P_('curva', { dir: 'der', ang: 90, rad: 18 }), P_('frenos', { vel: 20 })]
  },
  {
    name: 'Kraken', type: 'invertida', closed: true, pieces: [
      P_('curva', { dir: 'der', ang: 90, rad: 12 }), P_('cadena', { alt: 40, ang: 45 }), P_('caida', { ang: 60 }), P_('loop', { lado: 'izq' }),
      P_('curva', { dir: 'izq', ang: 150, rad: 22 }), P_('tonel', { dir: 'der' }), P_('immelmann', { dir: 'izq' }), P_('helice', { dir: 'izq', n: 1, rad: 15, alt: -10 }),
      P_('sacacorchos', { dir: 'der' }), P_('frenos', { vel: 20 })]
  },
  {
    name: 'Halcón Peregrino', type: 'voladora', closed: true, pieces: [
      P_('recta', { len: 6 }), P_('cadena', { alt: 36, ang: 40 }), P_('caida', { ang: 55 }), P_('helice', { dir: 'der', n: 0.75, rad: 19, alt: 6 }),
      P_('tonel', { dir: 'izq' }), P_('curva', { dir: 'der', ang: 180, rad: 21 }), P_('colina', { alt: 8 }), P_('sacacorchos', { dir: 'izq' }), P_('frenos', { vel: 20 })]
  },
  {
    name: 'Titán', type: 'hiper', closed: true, pieces: [
      P_('curva', { dir: 'der', ang: 90, rad: 14 }), P_('cadena', { alt: 85, ang: 45 }), P_('caida', { ang: 75 }), P_('colina', { alt: 45 }),
      P_('curva', { dir: 'izq', ang: 180, rad: 38 }), P_('colina', { alt: 28 }), P_('colina', { alt: 16, n: 2 }), P_('helice', { dir: 'der', n: 0.75, rad: 30, alt: 0 }),
      P_('colina', { alt: 10, n: 2 }), P_('frenos', { vel: 20 })]
  },
  {
    name: 'Rayo', type: 'lanzada', closed: true, pieces: [
      P_('recta', { len: 4 }), P_('lanzador', { vel: 150, len: 55 }), P_('tophat', { alt: 75 }), P_('colina', { alt: 30 }),
      P_('curva', { dir: 'der', ang: 180, rad: 42 }), P_('immelmann', { dir: 'der' }), P_('tonel', { dir: 'izq' }), P_('helice', { dir: 'izq', n: 1, rad: 20, alt: -12 }),
      P_('colina', { alt: 6, n: 2 }), P_('frenos', { vel: 20 })]
  },
  {
    name: 'Bumerán', type: 'lanzadera', closed: false, passes: 2, pieces: [
      P_('recta', { len: 6 }), P_('lanzador', { vel: 95, len: 45 }), P_('loop', { lado: 'der' }), P_('colina', { alt: 8 }), P_('pico', { alt: 50, ang: 90 })]
  },
  {
    name: 'Contracorriente', type: 'acero', closed: true, backwards: true, colors: { track: '#00bcd4', spine: '#00bcd4', sup: '#263238', train: '#ff4081' }, pieces: [
      P_('curva', { dir: 'izq', ang: 90, rad: 12 }), P_('cadena', { alt: 34, ang: 45 }), P_('caida', { ang: 58 }), P_('curva', { dir: 'izq', ang: 200, rad: 22, pend: 0 }),
      P_('colina', { alt: 10 }), P_('helice', { dir: 'der', n: 1.25, rad: 16, alt: 4 }), P_('colina', { alt: 6 }), P_('frenos', { vel: 20 })]
  }
];
function exampleDesign(i) {
  const e = EXAMPLES[i], d = newDesign(e.type);
  d.id = 'ej' + i; d.name = e.name; d.pieces = JSON.parse(JSON.stringify(e.pieces)); d.closed = e.closed;
  if (e.passes) d.passes = e.passes; if (e.backwards) d.backwards = true; if (e.colors) d.colors = Object.assign({}, e.colors);
  d.example = true;
  return d;
}

/* ===================== Montañas rusas inspiradas en atracciones reales ===================== */
const FAMOUS = [
  { name: 'Khan del Dragón', type: 'acero', insp: 'Dragon Khan (PortAventura, 1995)', info: '8 inversiones · 45 m · 110 km/h', colors: { track: '#e3263f', spine: '#e3263f', sup: '#f5f5f5', train: '#2e7d32' }, pieces: [
    P_('curva', { dir: 'der', ang: 180, rad: 14 }), P_('cadena', { alt: 44, ang: 45 }), P_('caida', { ang: 58 }), P_('loop', { lado: 'der' }), P_('tonel', { dir: 'izq' }),
    P_('immelmann', { dir: 'der', auto: false, rad: 11 }), P_('curva', { dir: 'der', ang: 120, rad: 26 }), P_('picado', { dir: 'izq', auto: false, rad: 11 }), P_('loop', { lado: 'izq' }), P_('sacacorchos', { dir: 'der' }), P_('sacacorchos', { dir: 'izq' }), P_('tonel', { dir: 'der' }), P_('curva', { dir: 'izq', ang: 90, rad: 18 }), P_('recta', { len: 24, sys: 'freno', velFreno: 20 })] },
  { name: 'Furia de Gotham', type: 'invertida', insp: 'Batman Gotham City Escape (Parque Warner Madrid, 2002)', info: 'Invertida · 7 inversiones · 50 m', colors: { track: '#263238', spine: '#ffd600', sup: '#ffd600', train: '#37474f' }, pieces: [
    P_('curva', { dir: 'der', ang: 90, rad: 12 }), P_('cadena', { alt: 48, ang: 45 }), P_('caida', { ang: 62 }), P_('loop', { lado: 'der' }), P_('tonel', { dir: 'der' }),
    P_('batwing', { dir: 'izq' }), P_('curva', { dir: 'izq', ang: 180, rad: 26 }), P_('sacacorchos', { dir: 'der' }), P_('sacacorchos', { dir: 'der' }), P_('helice', { dir: 'izq', n: 0.75, rad: 18, alt: 0 }), P_('recta', { len: 20, sys: 'freno', velFreno: 20 })] },
  { name: 'Furia Roja 112', type: 'lanzada', insp: 'Red Force (Ferrari Land, 2017)', info: 'Lanzamiento a 180 km/h · 112 m', colors: { track: '#d50000', spine: '#212121', sup: '#9e9e9e', train: '#d50000' }, pieces: [
    P_('recta', { len: 6 }), P_('recta', { len: 90, sys: 'lanz', velLanz: 180 }), P_('tophat', { alt: 108 }), P_('recta', { len: 50, sys: 'freno', velFreno: 50 }), P_('curva', { dir: 'izq', ang: 180, rad: 25 }), P_('recta', { len: 20, sys: 'freno', velFreno: 20 })] },
  { name: 'Shangri-La', type: 'hiper', insp: 'Shambhala (PortAventura, 2012)', info: 'Hiper · 76 m · 134 km/h · airtime', colors: { track: '#ff9800', spine: '#ff9800', sup: '#f5f5f5', train: '#1565c0' }, pieces: [
    P_('curva', { dir: 'der', ang: 90, rad: 14 }), P_('cadena', { alt: 76, ang: 45 }), P_('caida', { ang: 74 }), P_('curva', { dir: 'izq', ang: 180, rad: 45 }), P_('colina', { alt: 34 }),
    P_('curva', { dir: 'izq', ang: 150, rad: 40 }), P_('colina', { alt: 14, n: 2 }), P_('recta', { len: 30, sys: 'freno', velFreno: 20 })] },
  { name: 'Coloso del Cielo', type: 'lanzada', insp: 'Kingda Ka (Six Flags, 2005)', info: '0 a 206 km/h · top hat de 139 m', colors: { track: '#00c853', spine: '#212121', sup: '#455a64', train: '#ffab00' }, pieces: [
    P_('recta', { len: 6 }), P_('recta', { len: 105, sys: 'lanz', velLanz: 206 }), P_('tophat', { alt: 136 }), P_('recta', { len: 55, sys: 'freno', velFreno: 45 }), P_('curva', { dir: 'der', ang: 180, rad: 22 }), P_('recta', { len: 20, sys: 'freno', velFreno: 20 })] },
  { name: 'Bumerán Clásico', type: 'lanzadera', insp: 'Boomerang (Vekoma, 1984)', info: 'Ida y vuelta marcha atrás · 3 inversiones', passes: 2, colors: { track: '#2962ff', spine: '#2962ff', sup: '#ffd600', train: '#ff1744' }, pieces: [
    P_('recta', { len: 6 }), P_('recta', { len: 40, sys: 'lanz', velLanz: 78 }), P_('batwing', { dir: 'izq' }), P_('loop', { lado: 'der' }), P_('pico', { alt: 36, ang: 90 })] },
  { name: 'Tornado de Madera', type: 'madera', insp: 'El Toro (Six Flags Great Adventure, 2006)', info: 'Madera · caída de 76° · 112 km/h', colors: { track: '#6d4c41', spine: '#8d6e63', sup: '#d7c4a3', train: '#ffd600' }, pieces: [
    P_('curva', { dir: 'der', ang: 180, rad: 14 }), P_('cadena', { alt: 54, ang: 45 }), P_('caida', { ang: 76 }), P_('colina', { alt: 26 }), P_('curva', { dir: 'izq', ang: 180, rad: 30 }),
    P_('colina', { alt: 18 }), P_('curva', { dir: 'izq', ang: 120, rad: 28 }), P_('colina', { alt: 8, n: 2 }), P_('recta', { len: 22, sys: 'freno', velFreno: 20 })] },
  { name: 'Vuelo del Halcón', type: 'voladora', insp: 'Tatsu (Six Flags Magic Mountain, 2006)', info: 'Voladora · 52 m · rizo pretzel', colors: { track: '#1b5e20', spine: '#ffd600', sup: '#ffd600', train: '#1b5e20' }, pieces: [
    P_('recta', { len: 6 }), P_('cadena', { alt: 52, ang: 40 }), P_('caida', { ang: 55 }), P_('helice', { dir: 'der', n: 1, rad: 30, alt: 10 }), P_('loop', { lado: 'der' }),
    P_('tonel', { dir: 'izq' }), P_('curva', { dir: 'der', ang: 150, rad: 24 }), P_('helice', { dir: 'izq', n: 1.25, rad: 22, alt: -4 }), P_('recta', { len: 20, sys: 'freno', velFreno: 20 })] },
  { name: 'Gigante del Milenio', type: 'hiper', insp: 'Millennium Force (Cedar Point, 2000)', info: 'Giga · 94 m · caída de 80°', colors: { track: '#1e5bd8', spine: '#1e5bd8', sup: '#eeeeee', train: '#d50000' }, pieces: [
    P_('recta', { len: 6 }), P_('cadena', { alt: 92, ang: 45 }), P_('caida', { ang: 80 }), P_('curva', { dir: 'izq', ang: 180, rad: 50 }), P_('colina', { alt: 40 }),
    P_('helice', { dir: 'izq', n: 0.75, rad: 40, alt: 0 }), P_('recta', { len: 45, sys: 'freno', velFreno: 20 })] },
  { name: 'Tren de la Mina', type: 'acero', insp: 'Big Thunder Mountain (Disneyland)', info: 'Familiar · túneles y hélices', colors: { track: '#8d6e63', spine: '#5d4037', sup: '#6d4c41', train: '#bf360c' }, pieces: [
    P_('curva', { dir: 'izq', ang: 90, rad: 10 }), P_('cadena', { alt: 14, ang: 25 }), P_('caida', { ang: 30 }), P_('helice', { dir: 'der', n: 1, rad: 11, alt: 4, tunnel: true }), P_('curva', { dir: 'izq', ang: 180, rad: 12 }),
    P_('cadena', { alt: 12, ang: 25 }), P_('caida', { ang: 30 }), P_('recta', { len: 20, tunnel: true }), P_('curva', { dir: 'der', ang: 180, rad: 13 }), P_('colina', { alt: 3, n: 2 }), P_('recta', { len: 18, sys: 'freno', velFreno: 15 })] },
  { name: 'Némesis', type: 'invertida', insp: 'Nemesis (Alton Towers, 1994)', info: 'Invertida compacta · 4 inversiones', colors: { track: '#c62828', spine: '#c62828', sup: '#424242', train: '#212121' }, pieces: [
    P_('curva', { dir: 'izq', ang: 90, rad: 12 }), P_('cadena', { alt: 32, ang: 45 }), P_('caida', { ang: 60 }), P_('tonel', { dir: 'der' }), P_('curva', { dir: 'der', ang: 120, rad: 20 }),
    P_('loop', { lado: 'izq' }), P_('sacacorchos', { dir: 'izq' }), P_('sacacorchos', { dir: 'izq' }), P_('helice', { dir: 'der', n: 0.5, rad: 14, alt: 0 }), P_('recta', { len: 18, sys: 'freno', velFreno: 20 })] }
];
function famousDesign(i) {
  const e = FAMOUS[i], d = newDesign(e.type);
  d.id = 'fa' + i; d.name = e.name; d.pieces = JSON.parse(JSON.stringify(e.pieces)); d.closed = e.type !== 'lanzadera';
  if (e.passes) d.passes = e.passes; if (e.colors) d.colors = Object.assign({}, e.colors);
  d.example = true; d.insp = e.insp; d.info = e.info;
  return d;
}
