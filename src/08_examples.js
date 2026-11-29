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
