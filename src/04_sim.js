/* ===================== Simulación física del tren ===================== */
class Sim {
  constructor(tr, design) {
    this.tr = tr; this.T = tr.T; this.design = design;
    this.N = design.cars || this.T.cars;
    this.spacing = this.T.carLen;
    this.stop = tr.stationLen - 2.5;
    this.s = this.stop; this.v = 0;
    this.state = 'carga'; this.timer = design.instant ? 0.6 : 2.2;
    this.dist = 0; this.left = false; this.time = 0; this.stallT = 0;
    this.passes = tr.closedLoop ? 1 : Math.max(1, design.passes || 1);
    this.passDone = 0;
    this.fr = { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() };
    this.gV = 1; this.gL = 0; this.gLong = 0; this.zone = 0; this.launching = 0; this.braking = 0; this.onChain = false;
    this.stats = { maxV: 0, maxG: 1, minG: 1, maxLat: 0, air: 0, maxH: 0, dur: 0, launchMax: 0 };
    this.failed = null; this.events = [];
  }
  carS(k) { return this.s - k * this.spacing; }
  flagsAt(s) {
    const q = trackIndex(this.tr, s);
    const i = q.f < 0.5 ? q.i : q.j;
    return i;
  }
  step(dt) {
    const tr = this.tr, T = this.T;
    this.time += dt;
    if (this.state === 'fin') { this.v = 0; return; }
    if (this.state === 'carga') {
      this.v = 0; this.timer -= dt;
      if (this.timer <= 0) { this.state = 'salida'; this.events.push('salida'); }
      this._g(dt); return;
    }
    // --- fuerzas ---
    let grav = 0, fChain = 0, fLaunch = 0, launchSp = 0, launchDir = 1, fBrake = 0, brakeSp = 0, fBoost = 0, boostSp = 0, fStation = 0;
    for (let k = 0; k < this.N; k++) {
      const sk = this.carS(k);
      const i = this.flagsAt(sk);
      grav += tr.tan[i].y;
      const fl = tr.flags[i];
      if (fl & F_CHAIN) fChain++;
      if (fl & F_LAUNCH) { fLaunch++; launchSp = tr.sp[i]; launchDir = tr.dir[i]; }
      if (fl & F_BRAKE) { fBrake++; brakeSp = tr.sp[i]; if (k === 0) this._brem = tr.brem[i]; }
      if (fl & F_BOOST) { fBoost++; boostSp = tr.sp[i]; }
      if (fl & F_STATION) fStation++;
    }
    const N = this.N;
    let a = -G * grav / N;
    const mu = T.friction, cd = 0.00036;
    if (Math.abs(this.v) > 0.01) a -= Math.sign(this.v) * (mu * G + cd * this.v * this.v);
    let v = this.v + a * dt;
    // cadena
    this.onChain = fChain > 0;
    const chainSp = T.chain;
    if (fChain > 0 && v > -0.3 && v < chainSp) v = Math.min(chainSp, Math.max(v, this.v) + 3 * dt);
    // lanzador
    this.launching = 0;
    if (fLaunch > 0) {
      const target = launchSp * launchDir;
      const acts = launchDir > 0 ? v > -0.6 : true;
      if (acts) {
        const acc = 15 * (fLaunch / N);
        if (v < target) { v = Math.min(target, v + acc * dt); this.launching = 1; }
        else if (launchDir < 0 && v > target) { v = Math.max(target, v - acc * 1.3 * dt); this.launching = 1; }
      }
    }
    // frenos
    this.braking = 0;
    if (fBrake > 0 && Math.abs(v) > brakeSp) {
      const rem = Math.max(1, (this._brem || 1) + (this.N - 1) * this.spacing * 0.5);
      const need = (v * v - brakeSp * brakeSp) / (2 * rem);
      const dec = clamp(Math.max(9.5 * (fBrake / N), need), 0, 30) * dt;
      v = Math.sign(v) * Math.max(brakeSp, Math.abs(v) - dec); this.braking = 1;
    }
    // ruedas propulsoras
    if (fBoost > 0 && v > -0.3 && v < boostSp) v = Math.min(boostSp, v + 2.5 * dt);
    // estación
    const front = this.s;
    const inStation = fStation > 0;
    if (this.state === 'salida') {
      if (v < 2.6) v = Math.min(2.6, v + 1.6 * dt);
      if (this.dist > tr.stationLen - this.stop + this.N * this.spacing * 0.3 || (!inStation)) { this.state = 'recorrido'; this.left = true; }
    } else if (this.state === 'recorrido') {
      const sfm = ((front % tr.length) + tr.length) % tr.length;
      const returning = tr.closedLoop ? (this.dist > tr.length * 0.6 && sfm < tr.stationLen)
        : (v < 0 && this.dist > 20 && front < tr.stationLen + this.N * this.spacing);
      if (returning) { this.state = 'llegada'; this.events.push('llegada'); }
      else if (inStation && tr.closedLoop && v < 0) v = Math.min(0, v + 3 * dt);
    }
    if (this.state === 'llegada') {
      const sf = tr.closedLoop ? ((front % tr.length) + tr.length) % tr.length : front;
      const rem = tr.closedLoop ? this.stop - sf : sf - this.stop;
      const dirS = tr.closedLoop ? 1 : -1;
      if (rem <= 0.05) {
        v = 0; this.s = tr.closedLoop ? this.s + rem : this.s;
        this.passDone++;
        if (this.passDone >= this.passes) { this.state = 'fin'; this.events.push('fin'); }
        else { this.state = 'carga'; this.timer = 1.2; this.dist = 0; this.events.push('pasada'); }
        this.v = 0; this._g(dt); return;
      }
      const vt = Math.max(1.0, Math.sqrt(2 * 2.2 * rem));
      const sp = Math.abs(v);
      if (sp > vt) v = dirS * Math.max(vt, sp - 6 * dt);
      else if (sp < Math.min(vt, 2.2)) v = dirS * Math.min(Math.min(vt, 2.2), sp + 1.5 * dt);
      if (Math.sign(v) !== dirS && Math.abs(v) > 0.01) v = dirS * 0.5;
    }
    // integrar
    const ds = (this.v + v) / 2 * dt;
    this.v = v;
    this.s += ds; this.dist += Math.abs(ds);
    if (tr.closedLoop) { if (this.s > tr.length * 2) this.s -= tr.length; }
    else {
      const maxS = tr.s[tr.n - 1] - 0.4, minS = (this.N - 1) * this.spacing + 0.4;
      if (this.s > maxS) { this.s = maxS; if (this.v > 0) { this.v = 0; this.events.push('tope'); } }
      if (this.s < minS) { this.s = minS; if (this.v < 0) { this.v = 0; this.events.push('tope'); } }
    }
    // atasco
    if (this.state === 'recorrido' && Math.abs(this.v) < 0.12 && fChain === 0 && fBoost === 0 && fLaunch === 0) {
      this.stallT += dt;
      if (this.stallT > 6) { this.state = 'fin'; this.failed = 'atasco'; this.events.push('atasco'); }
    } else this.stallT = 0;
    this._g(dt);
    const st = this.stats;
    st.dur = this.time;
    st.maxV = Math.max(st.maxV, Math.abs(this.v));
    if (this.launching) st.launchMax = Math.max(st.launchMax, Math.abs(this.v));
  }
  _g(dt) {
    const fr = trackFrame(this.tr, this.s, this.fr);
    const v = this.v;
    // aceleración del pasajero: tangencial + centrípeta
    const at = this._lastV != null ? (v - this._lastV) / Math.max(1e-4, dt) : 0;
    this._lastV = v;
    const ax = fr.tan.x * at + fr.kap.x * v * v, ay = fr.tan.y * at + fr.kap.y * v * v + G, az = fr.tan.z * at + fr.kap.z * v * v;
    const gv = (ax * fr.up.x + ay * fr.up.y + az * fr.up.z) / G;
    const gl = (ax * fr.right.x + ay * fr.right.y + az * fr.right.z) / G;
    const glo = (ax * fr.tan.x + ay * fr.tan.y + az * fr.tan.z) / G;
    const k = 1 - Math.exp(-dt / 0.12);
    this.gV += (gv - this.gV) * k; this.gL += (gl - this.gL) * k; this.gLong += (glo - this.gLong) * k;
    if (this.state === 'recorrido' || this.state === 'llegada') {
      const st = this.stats;
      st.maxG = Math.max(st.maxG, this.gV); st.minG = Math.min(st.minG, this.gV);
      st.maxLat = Math.max(st.maxLat, Math.abs(this.gL));
      if (this.gV < 0.3 && Math.abs(v) > 3) st.air += dt;
      st.maxH = Math.max(st.maxH, fr.rider.y);
    }
  }
}

/* ---------- Valoración (0-10) ---------- */
function rateRide(tr, st, failed) {
  const kmh = st.maxV * 3.6, inv = tr.inv;
  const kinds = new Set(tr.design.pieces.map(p => p.t)).size;
  let I = Math.max(0, st.maxG - 1) * 0.8 + Math.max(0, -st.minG) * 0.9 + st.maxLat * 0.9 + inv * 0.15 + kmh / 80;
  let N = inv * 0.42 + st.maxLat * 1.3 + Math.max(0, -st.minG) * 0.7 + Math.max(0, st.maxG - 4) * 0.6;
  let E = 0.6 + kmh / 38 + Math.min(inv, 10) * 0.42 + Math.min(st.air, 9) * 0.28 + Math.min(tr.drops, 8) * 0.16 + tr.maxDrop / 32 + Math.min(tr.length, 2500) / 900 + Math.min(kinds, 10) * 0.12;
  if (tr.T.track === 'madera') E += 0.4;
  if (I > 9) E *= 0.7; else if (I > 7.5) E *= 0.9;
  if (st.maxG > 6.5 || st.minG < -2.5 || st.maxLat > 3.2) E *= 0.65;
  if (failed) E = Math.min(E, 1.5);
  E = clamp(E, 0, 10); I = clamp(I, 0, 10); N = clamp(N, 0, 10);
  const warn = [];
  if (failed === 'atasco') warn.push('El tren se ha quedado atascado: no tiene velocidad suficiente para superar una subida. Pon una cadena, un lanzador o baja la colina.');
  if (st.maxG > 6.5) warn.push('Fuerza G positiva de ' + fmt(st.maxG, 1) + ' G: los pasajeros podrían desmayarse. Suaviza las curvas de los valles.');
  if (st.minG < -2.5) warn.push('Fuerza G negativa de ' + fmt(st.minG, 1) + ' G: demasiado brusca. Alarga las colinas.');
  if (st.maxLat > 3.2) warn.push('Fuerza lateral de ' + fmt(st.maxLat, 1) + ' G: sube el peralte o abre el radio de las curvas.');
  if (tr.underground.length) warn.push('La vía atraviesa el suelo en ' + tr.underground.length + ' pieza(s). Usa la opción Túnel o sube el trazado.');
  const stars = clamp(Math.round((E / 10) * 5 * 2) / 2, 0.5, 5);
  return { E, I, N, warn, stars };
}
function rateLabel(x) { return x < 2 ? 'Muy baja' : x < 4 ? 'Baja' : x < 6 ? 'Media' : x < 8 ? 'Alta' : x < 9.3 ? 'Muy alta' : 'Extrema'; }
