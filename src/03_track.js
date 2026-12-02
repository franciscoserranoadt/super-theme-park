/* ===================== Motor de trazado ===================== */
const F_CHAIN = 1, F_LAUNCH = 2, F_BRAKE = 4, F_STATION = 8, F_BOOST = 16, F_TUNNEL = 32, F_END = 64;
const STEP = 0.5;

const COASTER_TYPES = {
  acero: {
    name: 'Acero con loopings', short: 'Acero', tag: 'Clásica de inversiones',
    desc: 'Vía tubular de acero con espina central. Ideal para loopings, sacacorchos y toneles.',
    h: 1.15, hang: false, prone: false, friction: 0.0045, track: 'acero', supports: 'tubo',
    cars: 7, carLen: 2.55, rows: 2, seats: 2, train: 'looping', restraint: 'otsr', mode: 'circuito',
    colors: { track: '#e3263f', spine: '#e3263f', sup: '#eef1f4', train: '#1f6fe5' }, chain: 4.2, grad: ['#ff3d5a', '#6a1b9a']
  },
  madera: {
    name: 'Montaña rusa de madera', short: 'Madera', tag: 'Traqueteo y airtime',
    desc: 'Estructura de madera en celosía, colinas con airtime y mucho traqueteo. La de toda la vida.',
    h: 1.05, hang: false, prone: false, friction: 0.004, track: 'madera', supports: 'madera',
    cars: 6, carLen: 2.85, rows: 2, seats: 2, train: 'madera', restraint: 'lap', mode: 'circuito',
    colors: { track: '#7a5534', spine: '#9b6b3e', sup: '#efe6d2', train: '#c4161c' }, chain: 3.6, grad: ['#c98a4b', '#5d3a1a']
  },
  invertida: {
    name: 'Invertida (colgada)', short: 'Colgada', tag: 'Pies colgando',
    desc: 'El tren va colgado por debajo de la vía y los pies cuelgan en el aire. Inversiones brutales.',
    h: 1.6, hang: true, prone: false, friction: 0.005, track: 'invertida', supports: 'colgada',
    cars: 8, carLen: 2.35, rows: 1, seats: 4, train: 'invertida', restraint: 'otsr', mode: 'circuito',
    colors: { track: '#1e88e5', spine: '#ffcc33', sup: '#ffcc33', train: '#263238' }, chain: 4.0, grad: ['#29b6f6', '#0d2a6b']
  },
  voladora: {
    name: 'Voladora (tumbada)', short: 'Tumbada', tag: 'Vuelas como Superman',
    desc: 'Los pasajeros van tumbados boca abajo bajo la vía, como si volaran.',
    h: 1.35, hang: true, prone: true, friction: 0.005, track: 'invertida', supports: 'colgada',
    cars: 7, carLen: 2.5, rows: 1, seats: 4, train: 'voladora', restraint: 'vest', mode: 'circuito',
    colors: { track: '#8e24aa', spine: '#cfd8dc', sup: '#cfd8dc', train: '#ff6d00' }, chain: 3.8, grad: ['#ba68c8', '#311b92']
  },
  hiper: {
    name: 'Hiper / Giga coaster', short: 'Hiper', tag: 'Altura y velocidad',
    desc: 'Subidas gigantes, caídas de vértigo y colinas largas con mucho tiempo en el aire.',
    h: 1.05, hang: false, prone: false, friction: 0.004, track: 'hiper', supports: 'tubo',
    cars: 7, carLen: 2.75, rows: 2, seats: 2, train: 'hiper', restraint: 'lap', mode: 'circuito',
    colors: { track: '#ff9800', spine: '#ff9800', sup: '#e0e0e0', train: '#00a86b' }, chain: 5.0, grad: ['#ffb74d', '#bf360c']
  },
  lanzada: {
    name: 'Lanzada (catapulta)', short: 'Lanzada', tag: 'De 0 a 200 en segundos',
    desc: 'Motores lineales que disparan el tren a toda velocidad. Perfecta para top hats.',
    h: 1.0, hang: false, prone: false, friction: 0.004, track: 'lanzada', supports: 'tubo',
    cars: 5, carLen: 2.7, rows: 2, seats: 2, train: 'lanzada', restraint: 'lap', mode: 'circuito',
    colors: { track: '#00c2d1', spine: '#263238', sup: '#37474f', train: '#e91e63' }, chain: 4.5, grad: ['#26c6da', '#1a237e']
  },
  lanzadera: {
    name: 'Lanzadera (ida y vuelta)', short: 'Ida y vuelta', tag: 'Hacia delante y marcha atrás',
    desc: 'Vía abierta: el tren sale, sube al final y vuelve marcha atrás por todo el recorrido. Puedes repetir pasadas.',
    h: 1.15, hang: false, prone: false, friction: 0.0045, track: 'acero', supports: 'tubo',
    cars: 6, carLen: 2.55, rows: 2, seats: 2, train: 'looping', restraint: 'otsr', mode: 'lanzadera',
    colors: { track: '#43a047', spine: '#43a047', sup: '#f5f5f5', train: '#fdd835' }, chain: 4.2, grad: ['#66bb6a', '#1b5e20']
  }
};

/* ---------- Parámetros de piezas ---------- */
const P = (k, label, min, max, step, unit, def) => ({ k, kind: 'num', label, min, max, step, unit, def });
const OPT = (k, label, opts, def) => ({ k, kind: 'opt', label, opts, def });
const TG = (k, label, def) => ({ k, kind: 'tog', label, def: !!def });
const DIR = OPT('dir', 'Dirección', [['izq', 'Izquierda'], ['der', 'Derecha']], 'izq');

function dirSign(p) { return p.dir === 'der' ? -1 : 1; }  // yaw + = izquierda

// subida obtenida por una transición de inclinación p0→p1 con longitud L
function riseOf(p0, p1, L) {
  let h = 0; const n = 60;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; h += Math.sin(p0 + (p1 - p0) * easeP(t)) * L / n; }
  return h;
}
function transLen(p0, p1, R) { return Math.max(3, Math.abs(p1 - p0) * R / 0.65); }
const easeP = t => rampInt(t, 0.35);

const PIECES = {
  recta: {
    name: 'Recta', cat: 'basicas', desc: 'Tramo recto (mantiene la inclinación).',
    params: [P('len', 'Longitud', 3, 100, 1, 'm', 12)],
    gen(g, p) { g.phase(p.len, (t, s) => ({ bank: s.bank * (1 - smoother(Math.min(1, t * p.len / 8))) }), (p.chain ? F_CHAIN : 0) | (p.tunnel ? F_TUNNEL : 0)); }
  },
  curva: {
    name: 'Curva', cat: 'basicas', desc: 'Giro con peralte. Puede subir o bajar.',
    params: [DIR, P('ang', 'Ángulo', 15, 360, 15, '°', 90), P('rad', 'Radio', 5, 70, 1, 'm', 16), TG('auto', 'Peralte automático', true), Object.assign(P('per', 'Peralte', 0, 90, 5, '°', 40), { autoHide: 1 }),
      P('pend', 'Pendiente', -35, 35, 1, '°', 0)],
    gen(g, p) {
      const A = p.ang * DEG * dirSign(p), L = p.rad * Math.abs(A) * 1.15, pt = p.pend * DEG;
      const per = p.auto ? autoBank(g.vel(), Math.abs(A) / (L * 0.75)) : p.per;
      g.phase(L, (t, s) => ({
        yaw: s.yaw + A * rampInt(t, 0.25),
        pitch: s.pitch + (pt - s.pitch) * smoother(t / 0.3) * (pt === 0 ? 1 : 1),
        bank: s.bank * (1 - smoother(t / 0.3)) - dirSign(p) * per * DEG * rampShape(t, 0.3)
      }), (p.chain ? F_CHAIN : 0) | (p.tunnel ? F_TUNNEL : 0));
    }
  },
  inclinar: {
    name: 'Subir / bajar', cat: 'basicas', desc: 'Cambia la inclinación de la vía (+ sube, − baja).',
    params: [P('ang', 'Inclinación', -120, 120, 5, '°', 30), P('rad', 'Suavidad (radio)', 4, 60, 1, 'm', 15)],
    gen(g, p) {
      const pt = p.ang * DEG, L = transLen(g.pitch, pt, p.rad);
      g.phase(L, (t, s) => ({ pitch: s.pitch + (pt - s.pitch) * easeP(t), bank: s.bank * (1 - smoother(t)) }), p.chain ? F_CHAIN : 0);
    }
  },
  nivelar: {
    name: 'Nivelar', cat: 'basicas', desc: 'Vuelve la vía a horizontal y sin peralte.',
    params: [P('rad', 'Suavidad (radio)', 4, 60, 1, 'm', 16)],
    gen(g, p) {
      const L = Math.max(4, transLen(g.pitch, 0, p.rad), Math.abs(g.bank) * 8);
      g.phase(L, (t, s) => ({ pitch: s.pitch * (1 - easeP(t)), bank: s.bank * (1 - smoother(t)) }));
    }
  },
  /* ---------- colinas ---------- */
  cadena: {
    name: 'Subida de cadena', cat: 'colinas', desc: 'Cuesta arriba con cadena (clac-clac-clac).',
    params: [P('alt', 'Altura a subir', 8, 140, 1, 'm', 40), P('ang', 'Ángulo', 20, 90, 1, '°', 45)],
    gen(g, p) {
      const a = p.ang * DEG, R1 = 14, R2 = 12;
      const L1 = transLen(0, a, R1), L3 = transLen(a, 0, R2);
      const h1 = riseOf(0, a, L1), h3 = riseOf(a, 0, L3);
      const L2 = Math.max(0, (p.alt - h1 - h3) / Math.sin(a));
      g.phase(L1, (t, s) => ({ pitch: s.pitch + (a - s.pitch) * easeP(t), bank: s.bank * (1 - smoother(t)) }), F_CHAIN);
      if (L2 > 0.2) g.phase(L2, () => ({}), F_CHAIN);
      g.phase(L3, (t, s) => ({ pitch: s.pitch * (1 - easeP(t)) }), F_CHAIN);
      g.phase(3, () => ({}), F_CHAIN);
    }
  },
  caida: {
    name: 'Caída', cat: 'colinas', desc: 'Bajada en picado. Más de 90° = caída "más allá de la vertical".',
    params: [TG('suelo', 'Hasta el suelo', true), P('alt', 'Altura de caída', 5, 140, 1, 'm', 30), P('ang', 'Ángulo', 30, 120, 1, '°', 60)],
    gen(g, p) {
      const a = -p.ang * DEG;
      let H = p.suelo ? g.pos.y - g.groundY : p.alt;
      H = Math.max(3, H);
      const vTop = g.vel(), vBot = g.vel(-H);
      let R1 = Math.max(8, vTop * vTop / (1.5 * G)), R2 = Math.max(14, vBot * vBot / (3.2 * G));
      let L1, L3, h1, h3;
      for (let k = 0; k < 12; k++) {
        L1 = transLen(0, a, R1); L3 = transLen(a, 0, R2);
        h1 = -riseOf(0, a, L1); h3 = -riseOf(a, 0, L3);
        if (h1 + h3 <= H) break;
        R1 *= 0.8; R2 *= 0.8;
      }
      const L2 = Math.max(0, (H - h1 - h3) / Math.max(0.2, -Math.sin(Math.max(a, -Math.PI / 2))));
      g.phase(L1, (t, s) => ({ pitch: s.pitch + (a - s.pitch) * easeP(t), bank: s.bank * (1 - smoother(t)) }));
      if (L2 > 0.2) g.phase(L2, () => ({}));
      g.phase(L3, (t, s) => ({ pitch: s.pitch * (1 - easeP(t)) }));
    }
  },
  colina: {
    name: 'Colina de airtime', cat: 'colinas', desc: 'Joroba que te despega del asiento. Altura negativa = valle.',
    params: [P('alt', 'Altura', -30, 70, 1, 'm', 14), TG('auto', 'Airtime automático', true), Object.assign(P('len', 'Longitud', 12, 160, 1, 'm', 40), { autoHide: 1 }), P('n', 'Repeticiones', 1, 6, 1, '', 1)],
    gen(g, p) {
      const H = p.alt;
      let L = p.len;
      if (p.auto) {
        const v = g.vel();
        if (H >= 0) { const vt2 = Math.max(4, v * v - 2 * G * H); L = Math.max(Math.PI * Math.sqrt(2 * Math.max(1, H) * vt2 / (1.25 * G)), Math.PI * Math.sqrt(2 * Math.max(1, H) * v * v / (3.2 * G))); }
        else { const vb2 = v * v + 2 * G * -H; L = Math.PI * Math.sqrt(2 * -H * vb2 / (2.2 * G)); }
        L = clamp(L, 12, 260);
      }
      const hOf = A => { let h = 0; const n = 80; for (let i = 0; i < n / 2; i++) { const t = (i + 0.5) / n; h += Math.sin(Math.atan(A * Math.sin(TAU * t))) * L / n; } return h; };
      let lo = 0, hi = 60, sgn = Math.sign(H) || 1, Ht = Math.abs(H);
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (hOf(m) < Ht) lo = m; else hi = m; }
      const A = sgn * lo;
      for (let k = 0; k < p.n; k++) {
        g.phase(L, (t, s) => ({ pitch: s.pitch * (1 - smoother(t * 3)) + Math.atan(A * Math.sin(TAU * t)), bank: s.bank * (1 - smoother(t * 2)) }));
      }
    }
  },
  tophat: {
    name: 'Top hat', cat: 'colinas', desc: 'Sube en vertical, pasa por arriba y cae en vertical (típica de lanzadas).',
    params: [P('alt', 'Altura', 20, 150, 1, 'm', 60)],
    gen(g, p) {
      const up = Math.PI / 2, v0 = g.vel();
      let R1 = clamp(v0 * v0 / (4.2 * G), 14, 45), L1, h1;
      for (let k = 0; k < 20; k++) { L1 = transLen(0, up, R1); h1 = riseOf(0, up, L1); if (h1 <= p.alt - 0.5) break; R1 *= 0.9; }
      const vt = Math.sqrt(Math.max(9, v0 * v0 - 2 * G * p.alt));
      const R2 = clamp(vt * vt / (2.2 * G), 6, 32);
      const L2t = transLen(up, -up, R2);
      const vb = Math.sqrt(vt * vt + 2 * G * p.alt);
      let R3 = clamp(vb * vb / (4.2 * G), 16, 50), L4, h4;
      for (let k = 0; k < 20; k++) { L4 = transLen(-up, 0, R3); h4 = -riseOf(-up, 0, L4); if (h4 <= p.alt - 0.5) break; R3 *= 0.9; }
      const crest = riseOf(up, -up, L2t) > -1e9 ? (() => { let h = 0; const n = 60; for (let i = 0; i < n / 2; i++) { const t = (i + 0.5) / n; h += Math.sin(up + (-2 * up) * easeP(t)) * L2t / n; } return h; })() : 0;
      const vert = Math.max(0.5, p.alt - h1 - crest);
      const fl = p.chain ? F_CHAIN : 0;
      g.phase(L1, (t, s) => ({ pitch: s.pitch + (up - s.pitch) * easeP(t), bank: s.bank * (1 - smoother(t)) }), fl);
      g.phase(vert, () => ({}), fl);
      g.phase(L2t, (t, s) => ({ pitch: s.pitch + (-up - s.pitch) * easeP(t) }), fl);
      g.phase(Math.max(0.5, vert + h1 - h4), () => ({}));
      g.phase(L4, (t, s) => ({ pitch: s.pitch * (1 - easeP(t)) }));
    }
  },
  /* ---------- inversiones ---------- */
  loop: {
    name: 'Looping', cat: 'inversiones', desc: 'Rizo vertical en forma de lágrima.',
    params: [TG('auto', 'Ajustar a la velocidad', true), Object.assign(P('rad', 'Radio', 5, 30, 1, 'm', 10), { autoHide: 1 }), OPT('lado', 'Desvío lateral', [['izq', 'Izquierda'], ['der', 'Derecha']], 'der')],
    gen(g, p) {
      const v = g.vel(), R = p.auto ? clamp(v * v / (G * (2 * LOOP_C + 1.42)), 5, 30) : p.rad;
      const L = TAU * R, k = 0.55, W = 2.8 * (p.lado === 'der' ? 1 : -1);
      g.phase(L, (t, s) => ({ pitch: s.pitch + TAU * (t - k * Math.sin(TAU * t) / TAU), bank: 0, lat: W * smoother(t) }));
      g.inv++;
    }
  },
  sacacorchos: {
    name: 'Sacacorchos', cat: 'inversiones', desc: 'La vía gira en espiral alrededor de un eje.',
    params: [DIR, P('rad', 'Radio', 1.5, 8, 0.5, 'm', 3.5), TG('auto', 'Ajustar a la velocidad', true), Object.assign(P('len', 'Longitud', 14, 110, 1, 'm', 30), { autoHide: 1 }), P('n', 'Vueltas', 1, 3, 1, '', 1)],
    gen(g, p) {
      let len = p.len;
      if (p.auto) { const v = g.vel(p.rad), km = 3.0 * G / (v * v); len = clamp(TAU * Math.sqrt(Math.max(1, p.rad / km - p.rad * p.rad)) * 1.55, 14, 110); }
      p = Object.assign({}, p, { len });
      const n = p.n, sg = dirSign(p) * -1, a = 0.3, R = p.rad;
      g.phase(p.len * n, (t, s) => {
        const e = smooth(t / a) * smooth((1 - t) / a);
        return { bank: s.bank + sg * TAU * n * rampInt(t, a), d: R * e, rise: R * e, pitch: s.pitch * (1 - smoother(t / a)), w: smooth(t / 0.25) * smooth((1 - t) / 0.25) };
      });
      g.inv += n;
    }
  },
  tonel: {
    name: 'Tonel (cero G)', cat: 'inversiones', desc: 'Giro de 360° sobre el corazón del pasajero, flotando.',
    params: [DIR, TG('auto', 'Ajustar a la velocidad', true), Object.assign(P('len', 'Longitud', 10, 70, 1, 'm', 20), { autoHide: 1 }), P('n', 'Vueltas', 1, 3, 1, '', 1), P('alt', 'Joroba', 0, 12, 1, 'm', 2)],
    gen(g, p) {
      const sg = dirSign(p) * -1, L = (p.auto ? clamp(g.vel() * 1.8, 10, 70) : p.len) * p.n;
      const A = p.alt > 0 ? Math.atan(p.alt * Math.PI / L * 1.0) : 0;
      g.phase(L, (t, s) => ({ bank: s.bank + sg * TAU * p.n * smoother(t), pitch: s.pitch * (1 - smoother(t * 3)) + A * Math.sin(TAU * t) }));
      g.inv += p.n;
    }
  },
  immelmann: {
    name: 'Immelmann', cat: 'inversiones', desc: 'Medio looping hacia arriba y medio tonel: sales al revés y más alto.',
    params: [TG('auto', 'Ajustar a la velocidad', true), Object.assign(P('rad', 'Radio', 6, 30, 1, 'm', 10), { autoHide: 1 }), DIR],
    gen(g, p) {
      const k = 0.35, v = g.vel(), R = p.auto ? clamp(v * v / (5.2 * G), 6, 30) : p.rad;
      g._lastR = R;
      g.phase(Math.PI * R * 1.1, (t, s) => ({ pitch: s.pitch + Math.PI * (t - 0.5 * Math.sin(Math.PI * t) / Math.PI), bank: s.bank * (1 - smoother(t * 3)) }));
      g.flip();
      g.phase(14, (t, s) => ({ bank: s.bank + dirSign(p) * Math.PI * smoother(t) }));
      g.inv++;
    }
  },
  picado: {
    name: 'Vuelta en picado', cat: 'inversiones', desc: 'Medio tonel y medio looping hacia abajo (dive loop).',
    params: [TG('auto', 'Ajustar a la velocidad', true), Object.assign(P('rad', 'Radio', 6, 30, 1, 'm', 10), { autoHide: 1 }), DIR],
    gen(g, p) {
      const k = 0.35, v = g.vel();
      g.phase(14, (t, s) => ({ bank: s.bank + dirSign(p) * Math.PI * smoother(t), pitch: s.pitch * (1 - smoother(t)) }));
      g.flip();
      let R = p.rad;
      if (p.auto) { const vb2 = v * v + 2 * G * 2 * clamp(v * v / (6 * G), 6, 30); R = clamp(1.4 * vb2 / (3.4 * G), 6, 30); }
      g.phase(Math.PI * R * 1.1, (t, s) => ({ pitch: s.pitch + Math.PI * (t + 0.5 * Math.sin(Math.PI * t) / Math.PI) }));
      g.inv++;
    }
  },
  batwing: {
    name: 'Ala de murciélago', cat: 'inversiones', desc: 'Doble inversión: Immelmann seguido de vuelta en picado.',
    params: [TG('auto', 'Ajustar a la velocidad', true), Object.assign(P('rad', 'Radio', 6, 30, 1, 'm', 9), { autoHide: 1 }), DIR],
    gen(g, p) {
      PIECES.immelmann.gen(g, p);
      g.phase(6, (t, s) => ({ pitch: s.pitch * (1 - smoother(t)), bank: s.bank * (1 - smoother(t)) }));
      PIECES.picado.gen(g, { auto: false, rad: g._lastR || p.rad, dir: p.dir === 'izq' ? 'der' : 'izq' });
    }
  },
  helice: {
    name: 'Hélice', cat: 'basicas', desc: 'Espiral muy peraltada que sube o baja dando vueltas.',
    params: [DIR, P('n', 'Vueltas', 0.5, 4, 0.25, '', 1), P('rad', 'Radio', 7, 45, 1, 'm', 15), P('alt', 'Altura (+sube, −baja)', -50, 50, 1, 'm', -10), TG('auto', 'Peralte automático', true), Object.assign(P('per', 'Peralte', 0, 85, 5, '°', 60), { autoHide: 1 })],
    gen(g, p) {
      const A = p.n * TAU * dirSign(p), Lh = p.rad * Math.abs(A);
      const L = Math.sqrt(Lh * Lh + p.alt * p.alt);
      const pt = Math.asin(clamp(p.alt / (L * 0.75), -0.8, 0.8));
      const per = p.auto ? autoBank(g.vel(p.alt / 2), Math.abs(A) / (L * 0.85)) : p.per;
      g.phase(L, (t, s) => ({
        yaw: s.yaw + A * rampInt(t, 0.15),
        pitch: s.pitch * (1 - smoother(t / 0.15)) + pt * rampShape(t, 0.15),
        bank: s.bank * (1 - smoother(t / 0.15)) - dirSign(p) * per * DEG * rampShape(t, 0.15)
      }), p.tunnel ? F_TUNNEL : 0);
    }
  },
  /* ---------- especiales ---------- */
  lanzador: {
    name: 'Lanzador', cat: 'oculto', desc: 'Motores lineales que disparan el tren (adelante o marcha atrás).',
    params: [P('vel', 'Velocidad', 30, 240, 5, 'km/h', 110), P('len', 'Longitud', 15, 90, 1, 'm', 40), OPT('sent', 'Sentido', [['del', 'Adelante'], ['atr', 'Marcha atrás']], 'del')],
    gen(g, p) {
      g.phase(p.len, (t, s) => ({ bank: s.bank * (1 - smoother(t * 3)), pitch: s.pitch * (1 - smoother(t * 3)) }), F_LAUNCH, { sp: p.vel / 3.6, dir: p.sent === 'atr' ? -1 : 1 });
    }
  },
  frenos: {
    name: 'Frenos', cat: 'oculto', desc: 'Frenos magnéticos que bajan la velocidad.',
    params: [P('vel', 'Velocidad final', 0, 80, 5, 'km/h', 20), P('len', 'Longitud', 6, 50, 1, 'm', 24)],
    gen(g, p) { g.phase(p.len, (t, s) => ({ bank: s.bank * (1 - smoother(t * 2)), pitch: s.pitch * (1 - smoother(t * 2)) }), F_BRAKE, { sp: p.vel / 3.6 }); }
  },
  propulsor: {
    name: 'Propulsores', cat: 'oculto', desc: 'Ruedas que empujan el tren a velocidad constante.',
    params: [P('vel', 'Velocidad', 5, 60, 1, 'km/h', 15), P('len', 'Longitud', 6, 60, 1, 'm', 16)],
    gen(g, p) { g.phase(p.len, (t, s) => ({ bank: s.bank * (1 - smoother(t * 2)) }), F_BOOST, { sp: p.vel / 3.6 }); }
  },
  pico: {
    name: 'Pico final', cat: 'especiales', end: true, desc: 'Torre vertical al final: el tren sube y vuelve marcha atrás.',
    params: [P('alt', 'Altura', 10, 120, 1, 'm', 45), P('ang', 'Ángulo', 45, 90, 1, '°', 90)],
    gen(g, p) {
      const a = p.ang * DEG, vv = g.vel(), L1 = transLen(g.pitch, a, Math.max(14, vv * vv / (3.4 * G))), h1 = riseOf(g.pitch, a, L1);
      const fl = p.chain ? F_CHAIN : 0;
      g.phase(L1, (t, s) => ({ pitch: s.pitch + (a - s.pitch) * easeP(t), bank: s.bank * (1 - smoother(t)) }), fl);
      g.phase(Math.max(4, (p.alt - h1) / Math.sin(a)), () => ({}), fl | F_END);
    }
  },
  retorno: {
    name: 'Lanzador de retorno', cat: 'especiales', end: true, noSys: true, desc: 'Final de vía que frena el tren y lo lanza marcha atrás.',
    params: [P('vel', 'Velocidad de retorno', 20, 200, 5, 'km/h', 80), P('len', 'Longitud', 20, 80, 1, 'm', 40)],
    gen(g, p) {
      g.phase(p.len, (t, s) => ({ bank: s.bank * (1 - smoother(t * 3)), pitch: s.pitch * (1 - smoother(t * 3)) }), F_LAUNCH, { sp: p.vel / 3.6, dir: -1 });
      g.phase(6, () => ({}), F_LAUNCH | F_END, { sp: p.vel / 3.6, dir: -1 });
    }
  }
};
const CATS = [['basicas', 'Básicas'], ['colinas', 'Subidas y caídas'], ['inversiones', 'Inversiones'], ['especiales', 'Especiales']];

/* ---------- Equipamiento común a cualquier pieza ---------- */
const SYS_OPTS = [['no', 'Nada'], ['cadena', 'Cadena'], ['prop', 'Propulsor'], ['freno', 'Frenos'], ['lanz', 'Lanzador']];
const COMMON = [
  Object.assign(OPT('sys', 'Qué lleva esta pieza', SYS_OPTS, 'no'), { common: 1 }),
  Object.assign(P('velFreno', 'Frenar hasta', 0, 80, 5, 'km/h', 20), { common: 1, show: p => p.sys === 'freno' }),
  Object.assign(P('velProp', 'Velocidad de empuje', 5, 60, 1, 'km/h', 15), { common: 1, show: p => p.sys === 'prop' }),
  Object.assign(P('velLanz', 'Velocidad de lanzamiento', 30, 240, 5, 'km/h', 110), { common: 1, show: p => p.sys === 'lanz' }),
  Object.assign(OPT('dirLanz', 'Sentido del lanzamiento', [['del', 'Adelante'], ['atr', 'Marcha atrás']], 'del'), { common: 1, show: p => p.sys === 'lanz' }),
  Object.assign(TG('tunnel', 'Túnel'), { common: 1 })
];
function pieceParams(t) { const P_ = PIECES[t]; return P_.noSys ? P_.params : P_.params.concat(COMMON); }
function sysOf(p) {
  let f = 0, info = null;
  const sys = p.sys || (p.chain ? 'cadena' : 'no');
  if (sys === 'cadena') f |= F_CHAIN;
  else if (sys === 'freno') { f |= F_BRAKE; info = { sp: (p.velFreno != null ? p.velFreno : 20) / 3.6 }; }
  else if (sys === 'prop') { f |= F_BOOST; info = { sp: (p.velProp != null ? p.velProp : 15) / 3.6 }; }
  else if (sys === 'lanz') { f |= F_LAUNCH; info = { sp: (p.velLanz != null ? p.velLanz : 110) / 3.6, dir: p.dirLanz === 'atr' ? -1 : 1 }; }
  if (p.tunnel) f |= F_TUNNEL;
  return { f, info };
}
function pieceLabel(p) {
  const P_ = PIECES[p.t]; if (!P_) return '?';
  const sys = p.sys || (p.chain ? 'cadena' : 'no');
  if (p.t === 'recta') { if (sys === 'lanz') return 'Lanzador'; if (sys === 'freno') return 'Frenos'; if (sys === 'prop') return 'Propulsores'; if (sys === 'cadena') return 'Recta con cadena'; if (p.tunnel) return 'Túnel'; }
  return P_.name + (sys === 'cadena' && p.t !== 'cadena' ? ' + cadena' : sys === 'freno' ? ' + frenos' : sys === 'prop' ? ' + propulsor' : sys === 'lanz' ? ' + lanzador' : '');
}

function autoBank(v, kap) { return clamp(Math.atan(v * v * kap / G) / DEG, 0, 85); }
const LOOP_C = (() => { let y = 0, m = 0; const n = 400; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; y += Math.sin(TAU * (t - 0.55 * Math.sin(TAU * t) / TAU)) * TAU / n; m = Math.max(m, y); } return m; })();
function defaultParams(t) { const o = { t }; for (const q of pieceParams(t)) o[q.k] = q.def; return o; }

/* ---------- Generador ---------- */
class Gen {
  constructor(type) {
    this.T = type;
    this.pos = new V3(0, 0, 0); this.yaw = 0; this.pitch = 0; this.bank = 0; this.d = 0;
    this.out = []; this.piece = -1; this.inv = 0;
    this.groundY = 0; this.eh = 0;
  }
  phase(L, fn, flags = 0, info) {
    flags |= this.xf || 0; if (this.xi) info = this.xi;
    const n = Math.max(2, Math.ceil(L / STEP));
    const s0 = { yaw: this.yaw, pitch: this.pitch, bank: this.bank, d: this.d };
    const rh = new V3(-Math.cos(s0.yaw), 0, Math.sin(s0.yaw));
    let prev = { yaw: s0.yaw, pitch: s0.pitch, lat: 0, rise: 0 };
    const ds = L / n;
    for (let i = 1; i <= n; i++) {
      const t = i / n, c = fn(t, s0) || {};
      const yaw = c.yaw != null ? c.yaw : s0.yaw, pitch = c.pitch != null ? c.pitch : s0.pitch;
      const bank = c.bank != null ? c.bank : s0.bank, d = c.d != null ? c.d : 0, lat = c.lat || 0, rise = c.rise || 0;
      const my = (yaw + prev.yaw) / 2, mp = (pitch + prev.pitch) / 2;
      this.pos.x += Math.sin(my) * Math.cos(mp) * ds + rh.x * (lat - prev.lat);
      this.pos.y += Math.sin(mp) * ds + (rise - prev.rise);
      this.pos.z += Math.cos(my) * Math.cos(mp) * ds + rh.z * (lat - prev.lat);
      this.out.push({ p: this.pos.clone(), yaw, pitch, bank, d, flags, piece: this.piece, sp: info ? info.sp : 0, dir: info ? info.dir || 1 : 1, w: c.w || 0, v: c.w ? this.vel() : 0 });
      this.energy(flags, info, ds);
      prev = { yaw, pitch, lat, rise };
      this.yaw = yaw; this.pitch = pitch; this.bank = bank; this.d = d;
    }
  }
  energy(flags, info, ds) {
    const y = this.pos.y, T = this.T;
    let v2 = Math.max(0, 2 * G * (this.eh - y));
    if (flags & F_CHAIN) this.eh = Math.max(this.eh, y + T.chain * T.chain / (2 * G));
    if (flags & F_STATION) this.eh = Math.max(this.eh, y + 2.6 * 2.6 / (2 * G));
    if ((flags & F_LAUNCH) && info && info.dir > 0) this.eh = Math.max(this.eh, y + info.sp * info.sp / (2 * G));
    if ((flags & F_BOOST) && info) this.eh = Math.max(this.eh, y + info.sp * info.sp / (2 * G));
    if ((flags & F_BRAKE) && info) this.eh = Math.min(this.eh, y + info.sp * info.sp / (2 * G));
    this.eh -= (T.friction + 0.00036 * v2 / G) * ds;
    if (this.eh < y + 0.05) this.eh = y + 0.05;
  }
  vel(dy) { return Math.sqrt(Math.max(1, 2 * G * (this.eh - this.pos.y - (dy || 0)))); }
  flip() { this.yaw += Math.PI; this.pitch = Math.PI - this.pitch; this.bank += Math.PI; if (this.bank > Math.PI) this.bank -= TAU; if (this.yaw > Math.PI) this.yaw -= TAU; }
  wrap() {
    const w = a => { a = a % TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };
    this.yaw = w(this.yaw); this.pitch = w(this.pitch); this.bank = w(this.bank);
    if (Math.abs(this.pitch) > Math.PI / 2 + 0.02) { this.yaw += Math.PI; this.pitch = Math.PI - this.pitch; this.bank += Math.PI; this.yaw = w(this.yaw); this.pitch = w(this.pitch); this.bank = w(this.bank); }
    if (Math.abs(this.bank) < 1e-4) this.bank = 0;
    if (Math.abs(this.pitch) < 1e-4) this.pitch = 0;
  }
}

function upFromAngles(yaw, pitch, bank, out) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cb = Math.cos(bank), sb = Math.sin(bank);
  const fx = sy * cp, fy = sp, fz = cy * cp;
  const ux = -sy * sp, uy = cp, uz = -cy * sp;
  // r0 = f × u0
  const rx = fy * uz - fz * uy, ry = fz * ux - fx * uz, rz = fx * uy - fy * ux;
  return out.set(ux * cb + rx * sb, uy * cb + ry * sb, uz * cb + rz * sb);
}

function stationLen(T, cars) { return Math.ceil((cars || T.cars) * T.carLen + 14); }
function riderBaseY(T) { return T.hang ? 3.1 : 1.0 + T.h + 0.15; }

/* Cierra el circuito con una curva de Hermite hasta el inicio de la estación */
function genClose(g, target) {
  {
    const v = g.vel(), L = clamp(v * v / 22, 30, 60);
    g.phase(L, (t, s) => ({ pitch: s.pitch * (1 - smoother(t)), bank: s.bank * (1 - smoother(t)) }), F_BRAKE | F_BOOST, { sp: 8 });
  }
  const P0 = g.pos.clone(), T0 = new V3(Math.sin(g.yaw) * Math.cos(g.pitch), Math.sin(g.pitch), Math.cos(g.yaw) * Math.cos(g.pitch));
  const P1 = target.clone(), T1 = new V3(0, 0, 1);
  const dist = P0.distanceTo(P1);
  const k = Math.max(30, dist * 1.05);
  const N = 600, pts = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    const p = new V3().addScaledVector(P0, h00).addScaledVector(T0, h10 * k).addScaledVector(P1, h01).addScaledVector(T1, h11 * k);
    pts.push(p);
  }
  // remuestreo uniforme
  const acc = [0]; for (let i = 1; i <= N; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = acc[N], n = Math.max(4, Math.ceil(total / STEP));
  const res = []; let j = 0;
  for (let i = 1; i <= n; i++) {
    const sTarget = total * i / n;
    while (j < N - 1 && acc[j + 1] < sTarget) j++;
    const f = (sTarget - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]);
    res.push(pts[j].clone().lerp(pts[j + 1], f));
  }
  const minY = g.groundY;
  for (const p of res) if (p.y < minY) p.y = minY;
  // ángulos a partir de tangentes
  const yaws = [], pitches = [];
  let prevYaw = g.yaw;
  for (let i = 0; i < n; i++) {
    const a = i === 0 ? P0 : res[i - 1], b = res[Math.min(n - 1, i + 1)];
    const d = b.clone().sub(a);
    const hl = Math.hypot(d.x, d.z);
    let yaw = Math.atan2(d.x, d.z);
    while (yaw - prevYaw > Math.PI) yaw -= TAU; while (yaw - prevYaw < -Math.PI) yaw += TAU;
    prevYaw = yaw; yaws.push(yaw); pitches.push(Math.atan2(d.y, hl));
  }
  const bankRaw = [];
  for (let i = 0; i < n; i++) {
    const a = yaws[Math.max(0, i - 4)], b = yaws[Math.min(n - 1, i + 4)];
    const kap = (b - a) / (STEP * (Math.min(n - 1, i + 4) - Math.max(0, i - 4)) || 1);
    bankRaw.push(-clamp(Math.atan(kap * 22), -1.2, 1.2));
  }
  const brakeFrom = total - 26, brakeIn = Math.min(30, total * 0.3);
  for (let i = 0; i < n; i++) {
    let b = 0, c = 0;
    for (let q = -10; q <= 10; q++) { const idx = clamp(i + q, 0, n - 1); b += bankRaw[idx]; c++; }
    b /= c;
    const s = (i + 1) * total / n;
    const blendIn = smoother(s / 15), blendOut = smoother((total - s) / 12);
    const bank = (g.bank * (1 - blendIn) + b * blendIn) * blendOut;
    const fl = F_BOOST | F_BRAKE;
    g.out.push({ p: res[i], yaw: yaws[i], pitch: pitches[i], bank, d: 0, flags: fl, piece: g.piece, sp: s > brakeFrom ? 4.5 : 8, dir: 1 });
  }
  g.pos.copy(P1); g.yaw = 0; g.pitch = 0; g.bank = 0;
}

/* Construye el trazado completo a partir del diseño */
function buildTrack(design) {
  const T = COASTER_TYPES[design.type];
  const g = new Gen(T);
  const baseY = riderBaseY(T);
  g.groundY = T.hang ? baseY + 0.3 : baseY;
  g.pos.set(0, baseY, 0);
  const sLen = stationLen(T, design.cars);
  g.piece = -1;
  g.eh = baseY + 0.4;
  g.phase(sLen, () => ({}), F_STATION);
  const pieceRanges = [];
  let ended = false, error = null;
  const pieces = design.pieces;
  for (let i = 0; i < pieces.length; i++) {
    const pc = pieces[i], def = PIECES[pc.t];
    const a = g.out.length;
    g.piece = i;
    if (!def || ended) { pieceRanges.push([a, a]); continue; }
    const so = def.noSys ? { f: 0, info: null } : sysOf(pc);
    g.xf = so.f; g.xi = so.info;
    try { def.gen(g, pc); } catch (e) { error = e; }
    g.xf = 0; g.xi = null;
    g.wrap();
    pieceRanges.push([a, g.out.length]);
    if (def.end) ended = true;
  }
  const closed = !!design.closed && !ended;
  let canClose = Math.abs(g.bank) < 1.4 && Math.abs(g.pitch) < 1.4;
  let closeRange = null;
  if (closed) {
    g.piece = pieces.length;
    const a = g.out.length;
    if (canClose) genClose(g, new V3(0, baseY, 0));
    closeRange = [a, g.out.length];
  }
  const endState = { pos: g.pos.clone(), yaw: g.yaw, pitch: g.pitch, bank: g.bank };
  const tr = finalizeTrack(g.out, T, closed && canClose);
  tr.pieceRanges = pieceRanges; tr.closeRange = closeRange; tr.ended = ended;
  tr.closed = closed && canClose; tr.closeFailed = closed && !canClose;
  tr.end = endState; tr.T = T; tr.design = design; tr.stationLen = sLen;
  tr.inv = countInversions(tr); tr.error = error;
  computeStatic(tr);
  return tr;
}

function finalizeTrack(raw, T, closed) {
  const n = raw.length;
  const rider = [], up = [], tan = [], right = [], rail = [], s = new Float32Array(n);
  const flags = new Uint8Array(n), sp = new Float32Array(n), dir = new Int8Array(n), piece = new Int16Array(n);
  const tmp = new V3();
  for (let i = 0; i < n; i++) {
    const r = raw[i];
    upFromAngles(r.yaw, r.pitch, r.bank, tmp);
    up.push(tmp.clone());
    rider.push(r.p.clone().addScaledVector(tmp, -r.d));
    flags[i] = r.flags; sp[i] = r.sp; dir[i] = r.dir; piece[i] = r.piece;
  }
  for (let i = 0; i < n; i++) {
    let a = i - 1, b = i + 1;
    if (closed) { a = (a + n) % n; b = b % n; } else { a = Math.max(0, a); b = Math.min(n - 1, b); }
    const t = rider[b].clone().sub(rider[a]);
    if (t.lengthSq() < 1e-9) t.set(0, 0, 1);
    t.normalize(); tan.push(t);
  }
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + rider[i].distanceTo(rider[i - 1]);
  let length = s[n - 1];
  if (closed) length += rider[0].distanceTo(rider[n - 1]);
  const kap = [];
  for (let i = 0; i < n; i++) {
    let a = i - 2, b = i + 2;
    if (closed) { a = (a + n) % n; b = b % n; } else { a = Math.max(0, a); b = Math.min(n - 1, b); }
    let ds = s[b] - s[a]; if (closed && ds <= 0) ds += length;
    kap.push(tan[b].clone().sub(tan[a]).multiplyScalar(1 / Math.max(0.1, ds)));
  }
  const want = new V3();
  for (let i = 0; i < n; i++) {
    const t = tan[i], u = up[i];
    u.addScaledVector(t, -u.dot(t)).normalize();
    const w = raw[i].w;
    if (w > 0) {
      const v2 = raw[i].v * raw[i].v;
      want.copy(kap[i]).multiplyScalar(v2); want.y += G;
      want.addScaledVector(t, -want.dot(t));
      if (want.lengthSq() > 1e-3) { want.normalize(); if (want.dot(u) > 0.2) { u.lerp(want, w).addScaledVector(t, -u.dot(t)).normalize(); } }
    }
    right.push(new V3().crossVectors(t, u));
    rail.push(rider[i].clone().addScaledVector(u, T.hang ? T.h : -T.h));
  }
  const brem = new Float32Array(n);
  for (let i = n - 1; i >= 0; i--) {
    if (!(flags[i] & F_BRAKE)) { brem[i] = 0; continue; }
    const nx = i + 1 < n ? i + 1 : (closed ? 0 : -1);
    brem[i] = (nx >= 0 && nx !== 0 && (flags[nx] & F_BRAKE)) ? brem[nx] + (s[nx] - s[i]) : 0.5;
  }
  return { n, rider, up, tan, right, rail, s, flags, sp, dir, piece, kap, length, closedLoop: closed, brem };
}

function countInversions(tr) {
  let inv = 0, inverted = false;
  for (let i = 0; i < tr.n; i++) {
    const y = tr.up[i].y;
    if (!inverted && y < -0.35) { inverted = true; inv++; }
    else if (inverted && y > 0.2) inverted = false;
  }
  return inv;
}

function computeStatic(tr) {
  const T = tr.T;
  let maxH = 0, minRail = 1e9, under = new Set();
  let drops = 0, maxDrop = 0, peak = tr.rider[0].y, trough = peak;
  for (let i = 0; i < tr.n; i++) {
    const y = tr.rider[i].y;
    maxH = Math.max(maxH, y);
    const low = T.hang ? y - 1.3 : Math.min(tr.rail[i].y - 0.5, y - 0.9);
    if (low < -0.2 && !(tr.flags[i] & F_TUNNEL)) under.add(tr.piece[i]);
    minRail = Math.min(minRail, low);
    if (y > peak) { if (peak - trough > 4) { drops++; maxDrop = Math.max(maxDrop, peak - trough); } peak = y; trough = y; }
    else if (y < trough) trough = y;
    else if (y > trough + 3 && peak - trough > 4) { drops++; maxDrop = Math.max(maxDrop, peak - trough); peak = y; trough = y; }
  }
  if (peak - trough > 4) { drops++; maxDrop = Math.max(maxDrop, peak - trough); }
  tr.maxHeight = maxH; tr.drops = drops; tr.maxDrop = maxDrop; tr.underground = [...under];
  tr.vEst = Math.sqrt(2 * G * Math.max(0, maxDrop)) * 0.93;
}

/* consulta del trazado en una distancia s */
function trackIndex(tr, s) {
  const S = tr.s, n = tr.n;
  if (tr.closedLoop) { s = ((s % tr.length) + tr.length) % tr.length; if (s >= S[n - 1]) return { i: n - 1, j: 0, f: (s - S[n - 1]) / Math.max(1e-6, tr.length - S[n - 1]) }; }
  else { if (s <= 0) return { i: 0, j: 1, f: s / Math.max(1e-6, S[1]) }; if (s >= S[n - 1]) return { i: n - 2, j: n - 1, f: 1 }; }
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
  return { i: lo, j: hi, f: (s - S[lo]) / Math.max(1e-6, S[hi] - S[lo]) };
}
const _fr = { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() };
function trackFrame(tr, s, out) {
  out = out || { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() };
  const q = trackIndex(tr, s), i = q.i, j = q.j, f = clamp(q.f, 0, 1);
  out.rider.lerpVectors(tr.rider[i], tr.rider[j], f);
  out.rail.lerpVectors(tr.rail[i], tr.rail[j], f);
  out.tan.lerpVectors(tr.tan[i], tr.tan[j], f).normalize();
  out.up.lerpVectors(tr.up[i], tr.up[j], f);
  out.up.addScaledVector(out.tan, -out.up.dot(out.tan)).normalize();
  out.right.crossVectors(out.tan, out.up);
  out.kap.lerpVectors(tr.kap[i], tr.kap[j], f);
  out.i = f < 0.5 ? i : j;
  return out;
}

function newDesign(type) {
  const T = COASTER_TYPES[type];
  return {
    id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    name: 'Mi ' + T.short.toLowerCase(), type, pieces: [], closed: false,
    cars: T.cars, passes: 2, backwards: false, colors: Object.assign({}, T.colors), created: Date.now()
  };
}
