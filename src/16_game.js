/* ===================== Juego de gestión del parque ===================== */
const ROT_TH = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
function xfTile(o, li, lj) {
  const w = o.w, d = o.d; let a, b;
  switch (o.rot) { case 1: a = d - 1 - lj; b = li; break; case 2: a = w - 1 - li; b = d - 1 - lj; break; case 3: a = lj; b = w - 1 - li; break; default: a = li; b = lj; }
  return [o.i + a, o.j + b];
}
function xfCenter(o) {
  const W = o.rot % 2 ? o.d : o.w, D = o.rot % 2 ? o.w : o.d;
  return { x: Park.cx(o.i) - TS / 2 + W * TS / 2, z: Park.cx(o.j) - TS / 2 + D * TS / 2 };
}
function fmtMoney(v) { return Game.unlimited ? '∞' : Math.round(v).toLocaleString('es-ES') + ' €'; }
function hhmm(h) { const H = Math.floor(h) % 24, M = Math.floor((h - Math.floor(h)) * 60); return (H < 10 ? '0' : '') + H + ':' + (M < 10 ? '0' : '') + M; }

/* ---------- Montaña rusa colocada en el parque ---------- */
class CoasterInst {
  constructor(design) {
    this.kind = 'ride'; this.coaster = true; this.design = design; this.name = design.name;
    this.tr = buildTrack(design);
    this.group = new THREE.Group();
    this.trackMesh = new TrackMesh(this.group); this.trackMesh.build(this.tr, design);
    if (this.trackMesh.marker) this.trackMesh.marker.visible = false;
    this.train = new TrainMesh(this.group); this.train.build(this.tr, design);
    this.train.place(this.tr.stationLen - 2.5, null, 0.016);
    const test = new Sim(this.tr, Object.assign({}, design, { instant: true })); test.timer = 0;
    let t = 0; while (test.state !== 'fin' && t < 600) { test.step(1 / 60); t += 1 / 60; }
    const R = rateRide(this.tr, test.stats, test.failed); this.rating = R; this.testStats = test.stats; this.failed = test.failed;
    const T = this.tr.T;
    this.def = { name: design.name, cap: (design.cars || T.cars) * T.rows * T.seats, E: R.E, I: R.I, N: R.N, cost: coasterCost(this.tr) };
    this.price = clamp(Math.round(2 + R.E * 0.9), 2, 15);
    this.queue = []; this.onboard = []; this.open = !this.failed; this.stats = { riders: 0, income: 0 }; this.waitT = 0;
    this.lights = new LightCtl([this.trackMesh.nightLights]);
    this.newSim();
  }
  newSim() { this.sim = new Sim(this.tr, Object.assign({}, this.design, { instant: true })); this.sim.timer = 1e9; this.waitT = 0; this.train.setPeople(false); }
  update(dt, game) {
    const sim = this.sim, cap = this.def.cap;
    if (sim.state === 'carga' && sim.timer > 1e8) {
      while (this.open && this.queue.length && this.onboard.length < cap && this.queue[0].atFront) { const g = this.queue.shift(); g.board(this); this.onboard.push(g); }
      this.waitT += dt;
      if (this.onboard.length && (this.onboard.length >= cap || this.waitT > 10 || (!this.queue.length && this.waitT > 4))) { sim.timer = 0.5; this.train.setPeople(true); }
      else if (!this.onboard.length && this.waitT > 30 && this.open) sim.timer = 0.5;
    }
    const sub = Math.ceil(dt / (1 / 120));
    for (let i = 0; i < sub; i++) sim.step(dt / sub);
    sim.events.length = 0;
    if (sim.state === 'fin') { const out = this.onboard; this.onboard = []; for (const g of out) g.unboard(this, game); this.newSim(); }
    this.train.place(sim.s, sim, dt);
    this.trackMesh.update(dt, sim.onChain ? Math.abs(sim.v) : 0);
    this.lights.update(dt, World.t);
  }
}
function coasterCost(tr) { return Math.round((12000 + tr.length * 28 + tr.maxHeight * 160 + tr.inv * 2500) / 100) * 100; }

/* ---------- Puertas de entrada/salida de atracciones ---------- */
function gateModel(label, color) {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.3, 3, 0.3), RM.m(0x37474f, 0.6, 0.4), -1.6, 1.5, 0); add(g, new THREE.BoxGeometry(0.3, 3, 0.3), RM.m(0x37474f, 0.6, 0.4), 1.6, 1.5, 0);
  add(g, new THREE.BoxGeometry(3.6, 0.8, 0.25), RM.m(color, 0.3, 0.5), 0, 3.2, 0);
  const t = signTex(label, [new THREE.Color(color).getStyle(), '#111'], '#fff', 512, 112);
  add(g, new THREE.PlaneGeometry(3.4, 0.72), new THREE.MeshBasicMaterial({ map: t }), 0, 3.2, 0.14, false);
  add(g, new THREE.PlaneGeometry(3.4, 0.72), new THREE.MeshBasicMaterial({ map: t }), 0, 3.2, -0.14, false).rotation.y = Math.PI;
  bulbs(g, [[-1.6, 3.1, 0.2], [1.6, 3.1, 0.2]], 0xffffff, 0.1);
  return g;
}

const Game = {
  active: false, speed: 1, clock: 9 * 60,
  get hour() { return (this.clock / 60) % 24; },
  get day() { return Math.floor(this.clock / 1440) + 1; },
  /* ---------- crear / cargar ---------- */
  start(data) {
    this.active = true; App.mode = 'park';
    TrackView.dispose(); TrainView.dispose();
    Park.init();
    for (const t of TrackMesh.all) if (t !== TrackView) TrackMesh.all.delete(t);
    this.objs = new Map(); this.rides = []; this.shops = []; this.scen = [];
    this.thoughtLog = new Map(); this.news = [];
    this.money = data.money != null ? data.money : 60000; this.unlimited = !!data.unlimited; this.name = data.name || 'Mi parque';
    this.clock = data.clock || 9 * 60; this.fee = data.fee != null ? data.fee : 15; this.staffN = data.staff || 0; this.rating = data.rating || 500;
    this.fw = Object.assign({ hora: 22, dur: 60, rate: 2, types: [], colors: [], auto: true }, data.fw || {});
    this.ledger = { today: { in: 0, out: 0 }, cats: {} };
    this.speed = 1; this.tool = null; this.sel = null; this.lastFwDay = -1;
    if (!Guests.group || !Guests.group.parent) Guests.init(Park.group); else Guests.init(Park.group);
    Fireworks.init(Park.group);
    const N = Park.N, gi = N / 2;
    this.gateTiles = [[gi - 1, N - 1], [gi, N - 1]];
    this.gateObj = { id: -5, kind: 'gate', field: () => Fields.get('gate', this.gateTiles, -9) };
    if (data.tiles) {
      const dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
      Park.path.set(dec(data.tiles.path)); Park.pstyle.set(dec(data.tiles.pstyle)); Park.floor.set(dec(data.tiles.floor));
      Park.path.forEach((v, k) => { if (v === PT_ENT || v === PT_EXIT) Park.path[k] = 0; });
      if (data.tiles.qlink) Park.qlink.set(dec(data.tiles.qlink));
      else for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { Park.linkQueue(i, j, i + 1, j); Park.linkQueue(i, j, i, j + 1); }
      for (const o of data.objs || []) { try { this.restore(o); } catch (e) { console.error(e); } }
    } else {
      for (let j = N - 1; j >= N - 14; j--) { Park.setPath(gi - 1, j, PT_PATH, 0); Park.setPath(gi, j, PT_PATH, 0); }
      for (let i = gi - 8; i < gi + 8; i++) Park.setPath(i, N - 14, PT_PATH, 0);
      const r = rng(5);
      for (let k = 0; k < 140; k++) {
        const i = r() * N | 0, j = r() * N | 0;
        if (Math.abs(i - gi) < 10 && j > N - 18) continue;
        if (Park.free(i, j)) this.placeScen(['pino', 'roble', 'abeto', 'roble', 'cerezo'][r() * 5 | 0], i, j, 0, true);
      }
    }
    for (const [i, j] of this.gateTiles) Park.setPath(i, j, PT_GATE, 0);
    this.buildEntrance();
    Park.graphDirty = true;
    this.cam = { target: new V3(0, 0, PARK_HALF - 40), dist: 90, goalDist: 90, theta: Math.PI / 2 + 0.5, phi: 0.75, mode: 'park' };
    this.bindNight();
    World.setTime(this.hour, true);
    this.buildUI();
    for (let k = 0; k < (data.guests || 0) && k < Guests.MAX; k++) { const g = Guests.add(); if (g) { g.place(Park.N / 2, Park.N - 3 - (k % 8)); } }
    Sound.stopRide();
    if (Settings.music) Sound.startMusic();
  },
  restore(o) {
    const ctr = (w, d) => { const W = o.rot % 2 ? d : w, D = o.rot % 2 ? w : d; return [o.i + (W >> 1), o.j + (D >> 1)]; };
    if (o.kind === 'ride') { const [ci, cj] = ctr(RIDES[o.key].size[0], RIDES[o.key].size[1]); const r = this.placeRide(o.key, ci, cj, o.rot, true); if (r) { r.price = o.price; r.open = o.open !== false; if (o.light) r.lights.set(o.light); } }
    else if (o.kind === 'coaster') { const tr = buildTrack(o.design); const [ci, cj] = ctr(3, Math.ceil((tr.stationLen + 6) / TS)); const c = this.placeCoaster(o.design, ci, cj, o.rot, true); if (c) { c.price = o.price; c.open = o.open !== false; if (o.light) c.lights.set(o.light); } }
    else if (o.kind === 'shop') { const s = this.placeShop(o.key, o.i, o.j, o.rot, true); if (s) s.price = o.price; }
    else if (o.kind === 'scen') { const sz = SCENERY[o.key].size || [1, 1]; const [ci, cj] = SCENERY[o.key].onPath ? [o.i, o.j] : ctr(sz[0], sz[1]); this.placeScen(o.key, ci, cj, o.rot, true); }
  },
  serialize() {
    const enc = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
    const objs = [];
    for (const o of this.objs.values()) {
      if (o.kind === 'ride' && o.coaster) objs.push({ kind: 'coaster', design: o.design, i: o.i, j: o.j, rot: o.rot, price: o.price, open: o.open, light: o.lights.cfg });
      else if (o.kind === 'ride') objs.push({ kind: 'ride', key: o.key, i: o.i, j: o.j, rot: o.rot, price: o.price, open: o.open, light: o.lights.cfg });
      else if (o.kind === 'shop') objs.push({ kind: 'shop', key: o.key, i: o.i, j: o.j, rot: o.rot, price: o.price });
      else if (o.kind === 'scen') objs.push({ kind: 'scen', key: o.key, i: o.i, j: o.j, rot: o.rot });
    }
    return { v: 1, name: this.name, money: this.money, unlimited: this.unlimited, clock: this.clock, fee: this.fee, staff: this.staffN, rating: this.rating, fw: this.fw, guests: Guests.list.filter(g => !g.staff).length, tiles: { path: enc(Park.path), pstyle: enc(Park.pstyle), floor: enc(Park.floor), qlink: enc(Park.qlink) }, objs };
  },
  save(quiet) { try { Store.set('park', this.serialize()); if (!quiet) UI.toast('💾 Parque guardado'); } catch (e) { UI.toast('No se pudo guardar'); } },
  stop() { if (!this.active) return; this.save(true); this.active = false; Park.group.visible = false; },
  buildEntrance() {
    const g = new THREE.Group(); g.position.set(0, 0, PARK_HALF); Park.objGroup.add(g);
    const pm = RM.m(0x7b1fa2, 0.2, 0.4);
    for (const x of [-6.5, 6.5]) { add(g, new THREE.CylinderGeometry(1, 1.3, 11, 14), pm, x, 5.5, 0); add(g, new THREE.SphereGeometry(1.6, 16, 12), RM.m(0xffd54f, 0.7, 0.3), x, 12.2, 0); }
    const t = Tex.text([['SUPER THEME PARK', 66]], 1024, 200, ['#8e24aa', '#4a148c'], '#ffeb3b');
    const sign = add(g, new THREE.BoxGeometry(15, 3.6, 0.8), [pm, pm, pm, pm, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.2 }), new THREE.MeshStandardMaterial({ map: t })], 0, 10.2, 0);
    this.entranceSign = sign;
    for (const x of [-11, 11]) { add(g, new THREE.BoxGeometry(4, 3, 3), RM.m(0xfff8e1, 0.05, 0.6), x, 1.5, 1); add(g, new THREE.BoxGeometry(4.6, 0.4, 3.6), RM.t(stripesTex('#8e24aa', '#ffffff', 10)), x, 3.2, 1); }
    bulbs(g, Array.from({ length: 30 }, (_, i) => [-7 + i * 14 / 29, 12.2, 0.5]), 0xffeb3b, 0.15);
    const flags = new GB(); for (let i = 0; i < 9; i++) flags.cyl(new V3(-16 + i * 4, 0, -2.5), new V3(-16 + i * 4, 7, -2.5), 0.06, 5);
    gbMesh(g, flags, RM.m(0xcfd8dc, 0.8, 0.3));
  },
  bindNight() {
    World.nightListeners.length = 0;
    World.nightListeners.push(n => {
      for (const o of this.scen) if (o.head) o.head.material.emissiveIntensity = n ? 3 : 0;
      if (this.entranceSign) this.entranceSign.material[4].emissiveIntensity = n ? 0.9 : 0.2;
    });
  },
  /* ---------- colocación ---------- */
  footprint(o) { const t = []; for (let lj = 0; lj < o.d; lj++) for (let li = 0; li < o.w; li++) t.push(xfTile(o, li, lj)); return t; },
  isTree(i, j) { if (!Park.inb(i, j)) return false; const id = Park.occ[Park.idx(i, j)] - 1; const o = id >= 0 && this.objs.get(id); return !!(o && o.kind === 'scen' && o.def.cat === 'arboles'); },
  freeT(i, j) { if (Park.free(i, j)) return true; const k = Park.idx(i, j); return this.isTree(i, j) && !Park.path[k]; },
  clearTrees(tiles) { for (const [i, j] of tiles) if (this.isTree(i, j)) this.removeObj(this.objs.get(Park.occ[Park.idx(i, j)] - 1), true); },
  checkRide(o, needEnt) {
    const ok = [], bad = [];
    for (const [i, j] of this.footprint(o)) (this.freeT(i, j) ? ok : bad).push([i, j]);
    if (needEnt) for (const [i, j] of [o.ent, o.ex]) (Park.inb(i, j) && (!Park.occ[Park.idx(i, j)] || this.isTree(i, j)) && Park.path[Park.idx(i, j)] !== PT_QUEUE && Park.floor[Park.idx(i, j)] !== 7 ? ok : bad).push([i, j]);
    return { ok, bad, valid: !bad.length };
  },
  rideFrame(key, ci, cj, rot) {
    const d = RIDES[key], w = d.size[0], dd = d.size[1];
    const o = { w, d: dd, rot };
    const W = rot % 2 ? dd : w, D = rot % 2 ? w : dd;
    o.i = ci - (W >> 1); o.j = cj - (D >> 1);
    const ex = Math.floor(w / 2) - 1;
    o.ent = xfTile(o, Math.max(0, ex), dd); o.ex = xfTile(o, Math.min(w - 1, Math.max(0, ex) + 2), dd);
    return o;
  },
  coasterFrame(design, ci, cj, rot, tr) {
    const sLen = tr.stationLen, d = Math.ceil((sLen + 6) / TS);
    const o = { w: 3, d, rot };
    const W = rot % 2 ? d : 3, D = rot % 2 ? 3 : d;
    o.i = ci - (W >> 1); o.j = cj - (D >> 1);
    const mid = Math.floor(d / 2);
    o.ent = xfTile(o, 3, mid); o.ex = xfTile(o, -1, mid);
    return o;
  },
  objGroupAt(o, model) {
    const c = xfCenter(o); model.position.set(c.x, 0, c.z); model.rotation.y = ROT_TH[o.rot];
  },
  occupy(o, tiles, id) { this.clearTrees(tiles); if (o.ent) this.clearTrees([o.ent, o.ex]); for (const [i, j] of tiles) { const k = Park.idx(i, j); Park.occ[k] = id + 1; Park.path[k] = 0; } },
  setEnt(o) {
    for (const [t, type, lbl, col] of [[o.ent, PT_ENT, 'ENTRADA', 0x1e88e5], [o.ex, PT_EXIT, 'SALIDA', 0x43a047]]) {
      const k = Park.idx(t[0], t[1]); Park.path[k] = type; Park.pstyle[k] = 0; Park.owner[k] = o.id;
      const gm = gateModel(lbl, col);
      let d = DIRS4.find(([a, b]) => Park.inb(t[0] + a, t[1] + b) && Park.occ[Park.idx(t[0] + a, t[1] + b)] === o.id + 1);
      if (!d) { const c = xfCenter(o), dx = c.x - Park.cx(t[0]), dz = c.z - Park.cx(t[1]); d = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)]; }
      gm.position.set(Park.cx(t[0]) + d[0] * (TS * 0.5 - 0.35), 0, Park.cx(t[1]) + d[1] * (TS * 0.5 - 0.35));
      gm.rotation.y = Math.atan2(d[0], d[1]);
      Park.objGroup.add(gm); (o.extra || (o.extra = [])).push(gm);
    }
    o.entTile = o.ent; o.exitTile = o.ex;
    Park.dirtyPaths = true; Park.graphDirty = true;
  },
  newId() { return Park.nextId++; },
  exitOk(o) { const e = o.exitTile; return DIRS4.some(([a, b]) => { const t = Park.pt(e[0] + a, e[1] + b); return (t === PT_PATH || t === PT_GATE) && Park.conn(e[0], e[1], e[0] + a, e[1] + b); }); },
  exitTileFor(o) {
    if (this.exitOk(o)) return o.exitTile;
    if (o.qOut && Park.pt(o.qOut[0], o.qOut[1]) === PT_PATH) return o.qOut;
    // camino más cercano a la salida
    let best = null, bd = 1e9; const [ei, ej] = o.exitTile;
    for (let r = 1; r < 12 && !best; r++) for (let a = -r; a <= r; a++) for (const [i, j] of [[ei + a, ej - r], [ei + a, ej + r], [ei - r, ej + a], [ei + r, ej + a]]) if (Park.pt(i, j) === PT_PATH) { const d = Math.abs(i - ei) + Math.abs(j - ej); if (d < bd) { bd = d; best = [i, j]; } }
    return best || o.exitTile;
  },
  pay(cost, what) {
    if (this.unlimited) return true;
    if (this.money < cost) { UI.toast('💸 No tienes dinero suficiente (' + fmtMoney(cost) + ')', 2200); return false; }
    this.money -= cost; this.ledger.today.out += cost; this.ledger.cats[what] = (this.ledger.cats[what] || 0) - cost; return true;
  },
  earn(v, what) { this.money += v; this.ledger.today.in += v; this.ledger.cats[what] = (this.ledger.cats[what] || 0) + v; },
  placeRide(key, ci, cj, rot, free, preset) {
    const def = RIDES[key]; const o = preset || this.rideFrame(key, ci, cj, rot);
    if (!this.checkRide(o, true).valid) return null;
    if (!free && !this.pay(def.cost, 'construcción')) return null;
    const r = new RideInst(def, key);
    Object.assign(r, { id: this.newId(), kind: 'ride', key, name: def.name, i: o.i, j: o.j, w: o.w, d: o.d, rot: o.rot, ent: o.ent, ex: o.ex, qCap: 8 });
    r.field = () => Fields.get('r' + r.id, [r.entTile], r.id);
    this.objGroupAt(r, r.group); Park.objGroup.add(r.group);
    this.occupy(r, this.footprint(r), r.id); this.setEnt(r);
    this.objs.set(r.id, r); this.rides.push(r);
    return r;
  },
  placeCoaster(design, ci, cj, rot, free) {
    const c = new CoasterInst(JSON.parse(JSON.stringify(design)));
    const o = this.coasterFrame(design, ci, cj, rot, c.tr);
    if (!this.checkRide(o, true).valid || !this.coasterInBounds(c.tr, o)) { c.trackMesh.dispose(true); return null; }
    if (!free && !this.pay(c.def.cost, 'construcción')) { c.trackMesh.dispose(true); return null; }
    Object.assign(c, { id: this.newId(), i: o.i, j: o.j, w: o.w, d: o.d, rot: o.rot, ent: o.ent, ex: o.ex, qCap: 8 });
    c.field = () => Fields.get('r' + c.id, [c.entTile], c.id);
    this.placeCoasterGroup(c, o);
    Park.objGroup.add(c.group);
    this.occupy(c, this.footprint(c), c.id); this.setEnt(c);
    this.objs.set(c.id, c); this.rides.push(c);
    return c;
  },
  placeCoasterGroup(c, o) {
    const ctr = xfCenter(o), th = ROT_TH[o.rot];
    const lx = 1.5 * TS - o.w * TS / 2, lz = 3.4 - o.d * TS / 2;
    c.group.position.set(ctr.x + lx * Math.cos(th) + lz * Math.sin(th), 0, ctr.z - lx * Math.sin(th) + lz * Math.cos(th));
    c.group.rotation.y = th; c.group.updateMatrixWorld(true);
  },
  coasterInBounds(tr, o) {
    const ctr = xfCenter(o), th = ROT_TH[o.rot], cs = Math.cos(th), sn = Math.sin(th);
    const lx = 1.5 * TS - o.w * TS / 2, lz = 3.4 - o.d * TS / 2, ox = ctr.x + lx * cs + lz * sn, oz = ctr.z - lx * sn + lz * cs;
    const lim = PARK_HALF - 3;
    for (let k = 0; k < tr.n; k += 4) { const p = tr.rail[k]; const x = ox + p.x * cs + p.z * sn, z = oz - p.x * sn + p.z * cs; if (Math.abs(x) > lim || Math.abs(z) > lim) return false; }
    return true;
  },
  placeShop(key, ci, cj, rot, free) {
    const def = SHOPS[key]; const o = { w: 1, d: 1, rot, i: ci, j: cj };
    if (!this.freeT(ci, cj)) return null;
    if (!free && !this.pay(def.cost, 'construcción')) return null;
    const g = new THREE.Group(); def.build(g);
    const s = Object.assign(o, { id: this.newId(), kind: 'shop', key, def, name: def.name, price: def.price, group: g, stats: { sold: 0, income: 0 } });
    s.access = xfTile(o, 0, 1);
    s.field = () => Fields.get('s' + s.id, [s.access], -9);
    this.objGroupAt(s, g); Park.objGroup.add(g);
    this.occupy(s, [[ci, cj]], s.id);
    this.objs.set(s.id, s); this.shops.push(s);
    if (!free && Park.pt(s.access[0], s.access[1]) !== PT_PATH) UI.toast('⚠ Pon un camino delante de la tienda para que los visitantes lleguen', 2600);
    Park.graphDirty = true;
    return s;
  },
  placeScen(key, ci, cj, rot, free) {
    const def = SCENERY[key], sz = def.size || [1, 1];
    const o = { w: sz[0], d: sz[1], rot };
    const W = rot % 2 ? o.d : o.w, D = rot % 2 ? o.w : o.d; o.i = ci - (W >> 1); o.j = cj - (D >> 1);
    if (def.onPath) {
      const k = Park.idx(ci, cj);
      if (!Park.inb(ci, cj) || Park.path[k] !== PT_PATH || Park.furn[k]) return null;
      o.i = ci; o.j = cj;
    } else if (def.cat === 'arboles' ? !Park.free(o.i, o.j) : !this.checkRide(o, false).valid) return null;
    if (!free && !this.pay(def.cost, 'decoración')) return null;
    const g = new THREE.Group(); const b = def.build(g) || {};
    const s = Object.assign(o, { id: this.newId(), kind: 'scen', key, def, name: def.name, group: g, anim: b.anim, head: b.head });
    if (def.onPath) {
      // a un lado del camino
      let side = null;
      DIRS4.forEach(([a, bb], d) => { if (side == null && !Park.conn(ci, cj, ci + a, cj + bb)) side = d; });
      const [a, bb] = DIRS4[side == null ? (def.bench ? 0 : 1) : side];
      g.position.set(Park.cx(ci) + a * 1.65, 0.12, Park.cx(cj) + bb * 1.65);
      if (side == null) g.position.set(Park.cx(ci) + 1.65, 0.12, Park.cx(cj) + 1.65);
      g.rotation.y = Math.atan2(-a, -bb);
      Park.furn[Park.idx(ci, cj)] = s.id + 1;
      if (def.bin) this.binsDirty = true;
      if (def.light) { const gl = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: Game.glowTex || (Game.glowTex = Tex.glow()), color: 0xffc070, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(0, 0.1, 0); g.add(gl); gl.visible = World.night; World.nightObjs.push(gl); if (s.head) s.head.material.emissiveIntensity = World.night ? 3 : 0; }
    } else {
      this.objGroupAt(s, g);
      if (!def.fireworks) g.rotation.y += (hash2(ci, cj) - 0.5) * (def.cat === 'arboles' ? 6 : 0);
      this.occupy(s, this.footprint(s), s.id);
    }
    g.traverse(m => { if (m.isMesh && m.castShadow !== false) m.castShadow = true; });
    Park.objGroup.add(g);
    this.objs.set(s.id, s); this.scen.push(s);
    return s;
  },
  demolish(i, j) {
    if (!Park.inb(i, j)) return;
    const k = Park.idx(i, j);
    let id = Park.furn[k] ? Park.furn[k] - 1 : Park.occ[k] ? Park.occ[k] - 1 : (Park.path[k] === PT_ENT || Park.path[k] === PT_EXIT) ? Park.owner[k] : -1;
    if (id >= 0 && this.objs.has(id)) {
      const o = this.objs.get(id);
      if (o.kind === 'ride') { UI.confirm('¿Demoler <b>' + escapeHtml(o.name) + '</b>?', 'Demoler', () => this.removeObj(o)); return; }
      this.removeObj(o); Sound.click(160, 0.15, 0.1, 'square'); return;
    }
    if (Park.path[k] === PT_PATH || Park.path[k] === PT_QUEUE) { Park.setPath(i, j, 0, 0); Sound.click(200, 0.08, 0.06, 'square'); }
  },
  removeObj(o, silent) {
    Park.objGroup.remove(o.group); o.group.traverse(m => m.geometry && m.geometry.dispose());
    if (o.extra) for (const e of o.extra) Park.objGroup.remove(e);
    if (o.trackMesh) o.trackMesh.dispose(true);
    for (let k = 0; k < Park.occ.length; k++) { if (Park.occ[k] === o.id + 1) Park.occ[k] = 0; if (Park.furn[k] === o.id + 1) Park.furn[k] = 0; if ((Park.path[k] === PT_ENT || Park.path[k] === PT_EXIT) && Park.owner[k] === o.id) Park.path[k] = 0; }
    if (o.kind === 'ride') { for (const g of o.queue) { g.state = 'andar'; g.target = null; const t = o.qOut || o.exitTile; g.place(t[0], t[1]); } for (const g of o.onboard) { g.state = 'andar'; g.visible = true; g.target = null; g.place(o.exitTile[0], o.exitTile[1]); } this.rides.splice(this.rides.indexOf(o), 1); }
    if (o.kind === 'shop') this.shops.splice(this.shops.indexOf(o), 1);
    if (o.kind === 'scen') { this.scen.splice(this.scen.indexOf(o), 1); if (o.def.bin) this.binsDirty = true; }
    this.objs.delete(o.id);
    if (!this.unlimited && !silent) { const refund = Math.round((o.def.cost || 0) * 0.5); if (refund) this.earn(refund, 'construcción'); }
    Park.dirtyPaths = true; Park.graphDirty = true;
    if (this.sel === o) this.select(null);
  },
  binNear(i, j) {
    if (this.binsDirty || !this.bins) { this.bins = this.scen.filter(s => s.def.bin).map(s => [s.i, s.j]); this.binsDirty = false; }
    for (const [a, b] of this.bins) if (Math.abs(a - i) <= 3 && Math.abs(b - j) <= 3) return true;
    return false;
  },
  /* ---------- grafo de caminos ---------- */
  refreshGraph() {
    Park.graphDirty = false;
    Park.owner.fill(0);
    for (const o of this.rides) {
      for (const t of [o.entTile, o.exitTile]) Park.owner[Park.idx(t[0], t[1])] = o.id;
      // inundar colas conectadas a la entrada
      const N = Park.N, dist = new Map(), q = [o.entTile]; dist.set(Park.idx(o.entTile[0], o.entTile[1]), 0);
      let tail = o.entTile, td = 0;
      while (q.length) {
        const [i, j] = q.shift(), d = dist.get(Park.idx(i, j));
        for (const [a, b] of DIRS4) {
          const i2 = i + a, j2 = j + b; if (!Park.inb(i2, j2)) continue; const k2 = Park.idx(i2, j2);
          if (Park.path[k2] !== PT_QUEUE || dist.has(k2) || Park.owner[k2]) continue;
          if (!Park.conn(i, j, i2, j2)) continue;
          Park.owner[k2] = o.id; dist.set(k2, d + 1); q.push([i2, j2]); if (d + 1 > td) { td = d + 1; tail = [i2, j2]; }
        }
      }
      // polilínea de la cola desde la entrada hasta el final
      const chain = [tail]; let cur = tail, cd = td;
      while (cd > 0) { let nx = null; for (const [a, b] of DIRS4) { const i2 = cur[0] + a, j2 = cur[1] + b; if (!Park.inb(i2, j2)) continue; if (dist.get(Park.idx(i2, j2)) === cd - 1) { nx = [i2, j2]; break; } } if (!nx) break; chain.push(nx); cur = nx; cd--; }
      chain.reverse();
      o.queuePoly = chain.map(([i, j]) => ({ x: Park.cx(i), z: Park.cx(j) }));
      if (o.queuePoly.length === 1) { const c = xfCenter(o), p = o.queuePoly[0]; o.queuePoly.push({ x: p.x + (p.x - c.x) * 0.01, z: p.z + (p.z - c.z) * 0.01 }); }
      o.qCap = Math.max(6, Math.floor(td * TS / 0.85) + 4);
      o.qOut = o.exitTile;
      for (const [a, b] of DIRS4) { const i2 = tail[0] + a, j2 = tail[1] + b; if (Park.pt(i2, j2) === PT_PATH && Park.conn(tail[0], tail[1], i2, j2)) { o.qOut = [i2, j2]; break; } }
      // el principio de la polilínea mira hacia la atracción
      const c = xfCenter(o), e = o.queuePoly[0];
      o.queuePoly.unshift({ x: e.x + Math.sign(c.x - e.x) * 1.2 * (Math.abs(c.x - e.x) > Math.abs(c.z - e.z) ? 1 : 0), z: e.z + Math.sign(c.z - e.z) * 1.2 * (Math.abs(c.z - e.z) >= Math.abs(c.x - e.x) ? 1 : 0) });
      let L = 0; for (let q = 1; q < o.queuePoly.length; q++) L += Math.hypot(o.queuePoly[q].x - o.queuePoly[q - 1].x, o.queuePoly[q].z - o.queuePoly[q - 1].z); o.queueLen = L;
    }
    Fields.invalidate();
    // visitantes que se quedan fuera de los caminos
    for (const g of Guests.list) if (g.state === 'andar' && !Park.pt(g.ci, g.cj)) { const t = this.gateTiles[0]; g.place(t[0], t[1]); g.target = null; }
  },
  noteThought(t, good) {
    const key = t.replace(/¡|!/g, '');
    const e = this.thoughtLog.get(key) || { t, good, n: 0 }; e.n++; e.at = this.clock; this.thoughtLog.set(key, e);
  },
  guestLeft(g) { this.leftToday = (this.leftToday || 0) + 1; },
  /* ---------- bucle ---------- */
  update(dt) {
    if (!this.active) return;
    if (Park.graphDirty) this.refreshGraph();
    const sp = this.speed, sdt = dt * sp, dtMin = sdt * 3;
    const prevH = this.hour;
    this.clock += dtMin;
    const h = this.hour;
    World.setTime(h);
    if (Math.floor(prevH) !== Math.floor(h)) this.hourly(Math.floor(h));
    // llegada de visitantes
    if (sp > 0) {
      const open = true, nightF = (h >= 0.5 && h < 7) ? 0.35 : 1;
      const nG = Guests.list.length;
      if (open && nG < Guests.MAX) {
        const attract = 0.25 + Math.min(14, this.rides.length) * 0.16 + Math.min(8, this.shops.length) * 0.04 + this.rating / 1400;
        const feeF = clamp(1.35 - this.fee / 45, 0.15, 1.35);
        const rate = attract * feeF * nightF * (nG < 30 ? 1.5 : 0.45);
        if (Math.random() < rate * dtMin * 0.5) { const g = Guests.add(); if (g) { const f = Math.min(this.fee, g.money); g.money -= f; this.earn(f, 'entradas'); this.guestsTotal = (this.guestsTotal || 0) + 1; } }
      }
      // personal de limpieza
      const staff = Guests.list.filter(g => g.staff).length;
      if (staff < this.staffN) Guests.add(true);
      else if (staff > this.staffN) { const s = Guests.list.find(g => g.staff); Guests.list.splice(Guests.list.indexOf(s), 1); }
      // varias subdivisiones para que a x4 la simulación no salte
      const steps = Math.max(1, Math.ceil(sp));
      for (let k = 0; k < steps; k++) {
        Guests.update(sdt / steps, dtMin / steps, this);
        for (const o of this.rides) o.update(sdt / steps, this);
      }
    } else for (const o of this.rides) { if (o.coaster) o.train.place(o.sim.s, o.sim, 0); }
    for (const s of this.scen) if (s.anim) s.anim(dt);
    Fireworks.update(sp > 0 ? dt * Math.min(sp, 2) : 0);
    // fuegos automáticos
    if (this.fw.auto && Math.floor(prevH * 60) < this.fw.hora * 60 && Math.floor(h * 60) >= this.fw.hora * 60 && this.lastFwDay !== this.day) { this.lastFwDay = this.day; this.launchShow(true); }
    Park.update();
    Guests.render(World.t);
    this.updateCamera(dt);
    this.refreshHud();
  },
  hourly(h) {
    if (!this.unlimited) {
      let run = 0; for (const o of this.rides) run += Math.round((o.def.cost || 10000) * 0.0007);
      run += this.staffN * 14; run += this.shops.length * 6;
      this.money -= run; this.ledger.today.out += run; this.ledger.cats['mantenimiento'] = (this.ledger.cats['mantenimiento'] || 0) - run;
    }
    // valoración del parque
    const gs = Guests.list.filter(g => !g.staff);
    const avg = gs.length ? gs.reduce((s, g) => s + g.happy, 0) / gs.length : 0.6;
    let lit = 0, vom = 0; for (let k = 0; k < Park.litter.length; k++) { if (Park.litter[k] > 2) lit++; if (Park.vomit[k]) vom++; }
    const scen = this.scen.reduce((s, o) => s + (o.def.happy || 0), 0);
    const target = clamp(avg * 650 + Math.min(16, this.rides.length) * 14 + Math.min(4, scen) * 25 - lit * 3 - vom * 6, 0, 999);
    this.rating = Math.round(this.rating * 0.6 + target * 0.4);
    if (h === 0) { this.ledger.today = { in: 0, out: 0 }; this.leftToday = 0; }
    if (h % 2 === 0) this.save(true);
  },
  launchShow(auto) {
    const L = this.scen.filter(s => s.def.fireworks).map(s => { const c = xfCenter(s); return { x: c.x, z: c.z }; });
    if (!L.length) { if (!auto) UI.toast('Pon primero un lanzador de fuegos (Decoración → Fuegos)', 2600); return; }
    if (!auto && !this.unlimited && !this.pay(500, 'espectáculos')) return;
    Fireworks.startShow(this.fw, L);
    UI.toast('🎆 ¡Empieza el espectáculo de fuegos artificiales!', 2500);
    for (const g of Guests.list) if (!g.staff) g.happy = Math.min(1, g.happy + 0.08);
  },
  /* ---------- cámara ---------- */
  updateCamera(dt) {
    const c = this.cam, cam = World.camera;
    if (c.mode === 'pov' && c.follow) { this.povCam(dt); return; }
    const k = 1 - Math.exp(-dt * 8);
    c.dist += (c.goalDist - c.dist) * k;
    if (c.mode === 'follow' && c.follow) { const f = c.follow; if (f.coaster) { const fr = trackFrame(f.tr, f.sim.s - 8, Cam.f); const p = fr.rail.clone().applyMatrix4(f.group.matrixWorld); c.target.lerp(p, k); } else { const cc = xfCenter(f); c.target.lerp(new V3(cc.x, 8, cc.z), k); } }
    if (c.mode === 'guest' && c.follow) { const g = c.follow; if (!Guests.list.includes(g)) { c.mode = 'park'; } else c.target.lerp(new V3(g.x, 1.5, g.z), k); }
    c.phi = clamp(c.phi, 0.12, 1.45);
    const lim = PARK_HALF + 30; c.target.x = clamp(c.target.x, -lim, lim); c.target.z = clamp(c.target.z, -lim, lim + 30);
    cam.position.set(c.target.x + Math.cos(c.theta) * Math.cos(c.phi) * c.dist, c.target.y + Math.sin(c.phi) * c.dist, c.target.z + Math.sin(c.theta) * Math.cos(c.phi) * c.dist);
    if (cam.position.y < 1.5) cam.position.y = 1.5;
    cam.up.set(0, 1, 0); cam.lookAt(c.target);
    if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); }
  },
  povCam(dt) {
    const co = this.cam.follow, tr = co.tr, sim = co.sim, f = Cam.f, f2 = Cam.f2, cam = World.camera, M = co.group.matrixWorld;
    const s0 = sim.s - 0.72; trackFrame(tr, s0, f);
    const T = tr.T, eye = f.rider.clone().addScaledVector(f.up, T.prone ? -0.02 : 0.44).addScaledVector(f.right, -(co.train.povX || 0));
    if (T.prone) eye.addScaledVector(f.tan, 0.62);
    const dir = new V3(); for (const a of [1.5, 4, 8]) { trackFrame(tr, s0 + a, f2); dir.add(f2.rider.clone().sub(eye).normalize()); }
    dir.normalize(); if (T.prone) dir.addScaledVector(f.up, -0.38).normalize();
    if (!Cam.look.drag) { Cam.look.yaw *= Math.exp(-dt * 2); Cam.look.pitch *= Math.exp(-dt * 2); }
    dir.applyAxisAngle(f.up, Cam.look.yaw);
    const up = f.up.clone(); const nm = new THREE.Matrix3().getNormalMatrix(M);
    eye.applyMatrix4(M); dir.applyMatrix3(nm).normalize(); up.applyMatrix3(nm).normalize();
    cam.position.copy(eye); cam.up.copy(up); cam.lookAt(eye.clone().add(dir));
    const fov = 78 + Math.min(10, Math.abs(sim.v) * 0.18); if (Math.abs(cam.fov - fov) > 0.2) { cam.fov += (fov - cam.fov) * 0.1; cam.updateProjectionMatrix(); }
    co.train.setPov(true);
    if (this.hudPov) { this.hudPov.innerHTML = `<b>${Math.round(Math.abs(sim.v) * 3.6)}</b> km/h · ${fmt(sim.gV, 1)} G`; }
    Sound.updateRide(sim, dt, false);
  },
  /* ---------- entrada ---------- */
  pick(x, y) {
    const cam = World.camera, ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1), cam);
    const t = -ray.ray.origin.y / ray.ray.direction.y; if (!(t > 0)) return null;
    const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
    return { p, tile: Park.tileAt(p.x, p.z), ray };
  },
  pointer(type, x, y, n) {
    // type: down/move/up/tap ; n = dedos
    const t = this.tool;
    if (type === 'tap') { this.tap(x, y); return true; }
    if (t && (t.kind === 'path' || t.kind === 'queue' || t.kind === 'floor' || t.kind === 'demoler') && n === 1) {
      if (type === 'down' || type === 'move') { const h = this.pick(x, y); if (h) this.paint(h.tile); }
      return true;
    }
    return false;
  },
  paint([i, j]) {
    const t = this.tool; if (!Park.inb(i, j)) return;
    const k = Park.idx(i, j);
    if (t.last && t.last[0] === i && t.last[1] === j) return;
    const prev = t.last;
    // pintar en línea recta entre casillas (al arrastrar rápido)
    if (t.last && (Math.abs(t.last[0] - i) + Math.abs(t.last[1] - j)) > 1 && t.kind !== 'demoler') {
      const [a, b] = t.last; const n = Math.max(Math.abs(i - a), Math.abs(j - b));
      let li = a, lj = b;
      for (let q = 1; q <= n * 2; q++) { const ii = Math.round(a + (i - a) * q / (n * 2)), jj = Math.round(b + (j - b) * q / (n * 2)); if (ii === li && jj === lj) continue; if (ii !== li && jj !== lj) this.paint([ii, lj]); if (ii === i && jj === j) break; this.paint([ii, jj]); li = ii; lj = jj; }
      if (t.last && t.last[0] === i && t.last[1] === j) return;
    }
    t.last = [i, j];
    if (t.kind === 'demoler') { this.demolish(i, j); return; }
    if (t.kind !== 'demoler' && this.isTree(i, j)) this.removeObj(this.objs.get(Park.occ[k] - 1), true);
    if (t.kind === 'floor') {
      if (Park.occ[k] && t.style === 7) return;
      if (Park.floor[k] === t.style) return;
      if (t.style === 7 && Park.path[k]) return;
      if (!this.pay(FLOORS[t.style].cost, 'construcción')) return;
      Park.floor[k] = t.style; Park.dirtyFloors = true; Sound.click(500, 0.03, 0.04); return;
    }
    if (!Park.free(i, j, true) || Park.path[k] === PT_ENT || Park.path[k] === PT_EXIT || Park.path[k] === PT_GATE) return;
    const type = t.kind === 'queue' ? PT_QUEUE : PT_PATH;
    const link = () => {
      if (type !== PT_QUEUE) return;
      if (prev && Math.abs(prev[0] - i) + Math.abs(prev[1] - j) === 1) { Park.linkQueue(prev[0], prev[1], i, j); return; }
      // primer toque: se une a una cola vecina que esté abierta por un extremo
      for (const [a, b] of DIRS4) { const i2 = i + a, j2 = j + b; if (Park.pt(i2, j2) === PT_QUEUE && Park.queueLinks(i2, j2) <= 1 && Park.queueLinks(i, j) === 0) { Park.linkQueue(i, j, i2, j2); break; } }
    };
    if (Park.path[k] === type && Park.pstyle[k] === t.style) { link(); return; }
    if (!this.pay(t.kind === 'queue' ? 14 : PATH_STYLES[t.style].cost, 'construcción')) return;
    Park.setPath(i, j, type, t.style); link(); Sound.click(600, 0.03, 0.04);
  },
  tap(x, y) {
    const t = this.tool;
    const h = this.pick(x, y);
    if (t && (t.kind === 'ride' || t.kind === 'coaster' || t.kind === 'shop' || t.kind === 'scen')) {
      if (!h) return;
      t.at = h.tile; this.updateGhost();
      if (t.kind === 'scen' && (SCENERY[t.key].onPath || t.quick)) this.confirmPlace();
      return;
    }
    if (t) return;
    // seleccionar
    const g = Guests.nearest(x, y, World.camera);
    if (g) { this.select(g); return; }
    if (!h) { this.select(null); return; }
    const [i, j] = h.tile; if (!Park.inb(i, j)) { this.select(null); return; }
    const k = Park.idx(i, j);
    const id = Park.furn[k] ? Park.furn[k] - 1 : Park.occ[k] ? Park.occ[k] - 1 : (Park.path[k] === PT_ENT || Park.path[k] === PT_EXIT) ? Park.owner[k] : -1;
    // montañas rusas: la vía puede estar lejos de la estación
    let o = id >= 0 ? this.objs.get(id) : null;
    if (!o) {
      let best = null, bd = 30 * 30; const v = new V3();
      for (const r of this.rides) if (r.coaster) { const M = r.group.matrixWorld; for (let q = 0; q < r.tr.n; q += 6) { v.copy(r.tr.rail[q]).applyMatrix4(M).project(World.camera); if (v.z > 1) continue; const sx = (v.x + 1) / 2 * window.innerWidth, sy = (1 - v.y) / 2 * window.innerHeight, d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; best = r; } } }
      o = best;
    }
    this.select(o);
  },
  /* ---------- herramientas y fantasma ---------- */
  setTool(t) {
    this.clearGhost();
    this.tool = t; this.select(null);
    if (t && t.kind !== 'demoler') this.tray.classList.add('hide');
    if (t && (t.kind === 'ride' || t.kind === 'coaster' || t.kind === 'shop' || t.kind === 'scen')) {
      t.rot = t.rot || 0;
      const c = this.pick(window.innerWidth / 2, window.innerHeight * 0.45);
      t.at = c ? c.tile : [Park.N / 2, Park.N / 2];
      if (!(t.kind === 'scen' && SCENERY[t.key].onPath)) this.updateGhost();
    }
    this.refreshToolbar();
  },
  clearGhost() {
    const t = this.tool;
    if (t && t.ghost) { Park.group.remove(t.ghost); if (t.ghostTrack) t.ghostTrack.dispose(true); t.ghost = null; }
    Park.ghostTiles.count = 0;
  },
  updateGhost() {
    const t = this.tool; if (!t || !t.at) return;
    const [ci, cj] = t.at; let o, valid = true, tiles = [];
    if (t.kind === 'ride') { o = this.rideFrame(t.key, ci, cj, t.rot); const r = this.checkRide(o, true); valid = r.valid; tiles = r.ok.map(q => [q[0], q[1], 0x40ff90]).concat(r.bad.map(q => [q[0], q[1], 0xff4040])); tiles.push([o.ent[0], o.ent[1], 0x40a0ff], [o.ex[0], o.ex[1], 0x40ff40]); }
    else if (t.kind === 'coaster') {
      if (!t.tr) t.tr = buildTrack(t.design);
      o = this.coasterFrame(t.design, ci, cj, t.rot, t.tr); const r = this.checkRide(o, true);
      const inb = this.coasterInBounds(t.tr, o); valid = r.valid && inb;
      tiles = r.ok.map(q => [q[0], q[1], inb ? 0x40ff90 : 0xffa040]).concat(r.bad.map(q => [q[0], q[1], 0xff4040])); tiles.push([o.ent[0], o.ent[1], 0x40a0ff], [o.ex[0], o.ex[1], 0x40ff40]);
      t.inb = inb;
    }
    else if (t.kind === 'shop') { o = { w: 1, d: 1, rot: t.rot, i: ci, j: cj }; valid = this.freeT(ci, cj); const a = xfTile(o, 0, 1); tiles = [[ci, cj, valid ? 0x40ff90 : 0xff4040], [a[0], a[1], Park.pt(a[0], a[1]) === PT_PATH ? 0x40a0ff : 0xffa040]]; }
    else { const def = SCENERY[t.key], sz = def.size || [1, 1]; o = { w: sz[0], d: sz[1], rot: t.rot }; const W = t.rot % 2 ? o.d : o.w, D = t.rot % 2 ? o.w : o.d; o.i = ci - (W >> 1); o.j = cj - (D >> 1); const r = def.cat === 'arboles' ? { valid: Park.free(ci, cj), ok: Park.free(ci, cj) ? [[ci, cj]] : [], bad: Park.free(ci, cj) ? [] : [[ci, cj]] } : this.checkRide(o, false); valid = r.valid; tiles = r.ok.map(q => [q[0], q[1], 0x40ff90]).concat(r.bad.map(q => [q[0], q[1], 0xff4040])); }
    t.o = o; t.valid = valid;
    Park.showGhost(tiles);
    // modelo fantasma
    if (!t.ghost || t.ghostKey !== t.kind + t.key + (t.design ? t.design.id : '')) {
      if (t.ghost) { Park.group.remove(t.ghost); if (t.ghostTrack) { t.ghostTrack.dispose(true); t.ghostTrack = null; } }
      const g = new THREE.Group();
      if (t.kind === 'ride') RIDES[t.key].build(g);
      else if (t.kind === 'shop') SHOPS[t.key].build(g);
      else if (t.kind === 'scen') SCENERY[t.key].build(g);
      else { const inner = new THREE.Group(); g.add(inner); t.ghostTrack = new TrackMesh(inner); t.ghostTrack.build(t.tr, t.design); t.inner = inner; }
      g.traverse(m => { if (m.userData.riders) m.visible = false; });
      t.ghost = g; t.ghostKey = t.kind + t.key + (t.design ? t.design.id : ''); Park.group.add(g);
    }
    if (t.kind === 'coaster') { const tmp = { group: t.ghost }; this.placeCoasterGroup(tmp, o); }
    else this.objGroupAt(o, t.ghost);
    if (this.toolHint) this.refreshToolbar();
  },
  findSpot() {
    const t = this.tool; if (!t || !t.at) return false;
    if (t.kind === 'coaster' && !t.tr) t.tr = buildTrack(t.design);
    const [ci, cj] = t.at, N = Park.N;
    for (let rad = 0; rad < N; rad += 1) {
      for (let a = -rad; a <= rad; a++) for (const [i, j] of [[ci + a, cj - rad], [ci + a, cj + rad], [ci - rad, cj + a], [ci + rad, cj + a]]) {
        if (!Park.inb(i, j) || (rad && (i + j) % 2)) continue;
        for (let r0 = 0; r0 < 4; r0++) {
          const rot = (t.rot + r0) % 4;
          let ok;
          if (t.kind === 'coaster') { const o = this.coasterFrame(t.design, i, j, rot, t.tr); ok = this.checkRide(o, true).valid && this.coasterInBounds(t.tr, o); }
          else if (t.kind === 'ride') ok = this.checkRide(this.rideFrame(t.key, i, j, rot), true).valid;
          else return false;
          if (ok) { t.at = [i, j]; t.rot = rot; this.updateGhost(); return true; }
        }
      }
    }
    return false;
  },
  rotateTool() { const t = this.tool; if (!t) return; t.rot = ((t.rot || 0) + 1) % 4; this.updateGhost(); },
  confirmPlace() {
    const t = this.tool; if (!t || !t.at) return;
    const [ci, cj] = t.at; let r = null;
    if (t.kind === 'ride') r = this.placeRide(t.key, ci, cj, t.rot);
    else if (t.kind === 'coaster') { if (!t.inb) { UI.toast('La montaña rusa se sale del parque: muévela o gírala', 2500); return; } r = this.placeCoaster(t.design, ci, cj, t.rot); }
    else if (t.kind === 'shop') r = this.placeShop(t.key, ci, cj, t.rot);
    else r = this.placeScen(t.key, ci, cj, t.rot);
    if (!r) { if (t.kind !== 'scen' || !SCENERY[t.key].onPath) UI.toast('No se puede construir aquí', 1500); else UI.toast('Esto va encima de un camino', 1500); return; }
    Sound.ok(); vibrate(25);
    if (t.kind === 'ride' || t.kind === 'coaster') { this.setTool(null); this.select(r); UI.toast('🎉 ¡' + r.name + ' construida! Conecta su ENTRADA (azul) con una cola o camino y la SALIDA (verde) con un camino.', 4200); }
    else this.updateGhost();
  },
  /* ---------- selección y panel ---------- */
  select(o) {
    this.sel = o;
    if (this.cam.mode === 'pov') this.exitPov();
    this.fillInfo();
  },
  exitPov() { const c = this.cam; if (c.follow && c.follow.train) c.follow.train.setPov(false); c.mode = 'park'; c.follow = null; Sound.stopRide(); if (this.hudPov) { this.hudPov.remove(); this.hudPov = null; } this.root.classList.remove('pov'); },
  ridePov(co) {
    this.cam.mode = 'pov'; this.cam.follow = co; Sound.startRide(co.tr.T.track === 'madera');
    this.root.classList.add('pov');
    this.hudPov = el('div', 'glass povhud', '', this.root);
    const b = UI.btn(this.root, '✕ Salir', 'pri povx', () => { b.remove(); this.exitPov(); });
  },
  fillInfo() {
    const p = this.info; if (!p) return;
    const o = this.sel;
    if (!o) { p.classList.add('hide'); return; }
    p.classList.remove('hide'); p.innerHTML = '';
    const hd = el('div', 'ihd', '', p);
    el('h3', '', escapeHtml(o.name), hd);
    UI.btn(hd, '✕', 'ic sm', () => this.select(null));
    if (o instanceof Guest) {
      const g = o, bar = (n, v, c) => el('div', 'rbar sm', `<span>${n}</span><div class="bar"><i style="width:${clamp(v, 0, 1) * 100}%;background:${c}"></i></div>`, p);
      el('div', 'hint', g.staff ? 'Limpiador del parque' : `${g.kid ? 'Niño/a' : 'Adulto/a'} · ${g.money} € en el bolsillo · ${g.rides} atracciones`, p);
      if (!g.staff) {
        bar('Felicidad', g.happy, '#00e09b'); bar('Hambre', g.hunger, '#ff9800'); bar('Sed', g.thirst, '#29b6f6'); bar('Baño', g.toilet, '#ab47bc'); bar('Energía', g.energy, '#ffd600'); bar('Náuseas', g.nausea, '#8bc34a');
        el('div', 'hint', 'Le gustan las atracciones de intensidad ' + rateLabel(g.pref).toLowerCase(), p);
        const th = el('div', 'ths', '', p); for (const t of g.thoughts) el('div', 'th ' + (t.good ? 'ok' : 'ko'), '💭 ' + escapeHtml(t.t), th);
        if (g.target) el('div', 'hint', '➡ Va a: ' + escapeHtml(g.target.name || 'la salida'), p);
      }
      UI.btn(p, '🎥 Seguir', '', () => { this.cam.mode = 'guest'; this.cam.follow = g; this.cam.goalDist = 18; });
      return;
    }
    if (o.kind === 'ride') {
      const R = o.rating || { E: o.def.E, I: o.def.I, N: o.def.N };
      el('div', 'hint', o.coaster ? (o.design.insp ? 'Inspirada en ' + escapeHtml(o.design.insp) : COASTER_TYPES[o.design.type].name) : 'Inspirada en ' + escapeHtml(o.def.insp || ''), p);
      const bar = (n, x, c) => el('div', 'rbar sm', `<span>${n}</span><div class="bar"><i style="width:${x * 10}%;background:${c}"></i></div><b>${fmt(x, 1)}</b>`, p);
      bar('Emoción', R.E, '#36e0ff'); bar('Intensidad', R.I, '#ff9800'); bar('Náuseas', R.N, '#8bc34a');
      const st = el('div', 'grid g3', '', p);
      el('div', '', `En cola<b>${o.queue.length}</b>`, st); el('div', '', `Montados<b>${o.stats.riders}</b>`, st); el('div', '', `Ingresos<b>${Math.round(o.stats.income).toLocaleString('es-ES')} €</b>`, st);
      if (o.coaster) { const ts = o.testStats; el('div', 'hint', `${fmt(o.tr.length)} m · ${fmt(o.tr.maxHeight)} m de altura · ${fmt(ts.maxV * 3.6)} km/h · ${o.tr.inv} inversiones`, p); if (o.failed) el('div', 'wn', '⚠ El tren no completa el recorrido: está cerrada.', p); }
      if (!o.queuePoly || o.queuePoly.length <= 2) { const e = o.entTile, ok = DIRS4.some(([a, b]) => Park.pt(e[0] + a, e[1] + b) === PT_PATH); if (!ok) el('div', 'wn', '⚠ Conecta la ENTRADA (cartel azul) con una fila o un camino.', p); }
      if (!this.exitOk(o)) el('div', 'wn', '⚠ Conecta la SALIDA (cartel verde) directamente a un camino normal (no a una fila).', p);
      UI.param(p, { k: 'p', kind: 'num', label: 'Precio del billete', min: 0, max: 20, step: 1, unit: '€' }, o.price, v => { o.price = v; });
      UI.param(p, { k: 'o', kind: 'tog', label: 'Abierta al público' }, o.open, v => { o.open = v; if (!v) { for (const g of o.queue) { g.state = 'andar'; g.target = null; g.visible = true; const t = o.qOut || o.exitTile; g.place(t[0], t[1]); } o.queue = []; } });
      const L = o.lights.cfg;
      el('div', 'sec', '💡 Iluminación', p);
      UI.param(p, { k: 'lm', kind: 'opt', label: 'Encendido', opts: LIGHT_MODES }, L.mode, v => o.lights.set({ mode: v }));
      UI.param(p, { k: 'lf', kind: 'opt', label: 'Efecto', opts: LIGHT_FX }, L.fx, v => o.lights.set({ fx: v }));
      el('div', 'hint', 'Color de las luces', p);
      const sw = el('div', 'swatches', '', p);
      for (const c of LIGHT_COLORS) { const d = el('div', 'swc' + (L.color === c ? ' sel' : ''), c === 'orig' ? '<span style="font-size:10px;line-height:26px;display:block;text-align:center">ORIG</span>' : '', sw); d.style.background = c === 'orig' ? 'conic-gradient(#ff2d55,#ffd60a,#30d158,#0a84ff,#bf5af2,#ff2d55)' : c; d.addEventListener('click', () => { o.lights.set({ color: c }); sw.querySelectorAll('.swc').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); }); }
      UI.param(p, { k: 'ls', kind: 'num', label: 'Velocidad del efecto', min: 0.25, max: 4, step: 0.25, unit: 'x' }, L.speed || 1, v => o.lights.set({ speed: v }));
      UI.btn(p, '💡 Aplicar a todas las atracciones', '', () => { for (const r of this.rides) if (r !== o) r.lights.set(Object.assign({}, o.lights.cfg)); UI.toast('Iluminación copiada a todas las atracciones'); });
      const r = el('div', 'brow', '', p);
      if (o.coaster) UI.btn(r, '🎢 Montar', 'go', () => { const co = o; this.info.classList.add('hide'); this.ridePov(co); });
      UI.btn(r, '🎥 Ver', '', () => { this.cam.mode = 'follow'; this.cam.follow = o; this.cam.goalDist = o.coaster ? 70 : 40; });
      UI.btn(r, '🗑 Demoler', 'del', () => UI.confirm('¿Demoler <b>' + escapeHtml(o.name) + '</b>?', 'Demoler', () => this.removeObj(o)));
      return;
    }
    if (o.kind === 'shop') {
      el('div', 'hint', `Vendidos: ${o.stats.sold} · Ingresos: ${Math.round(o.stats.income).toLocaleString('es-ES')} €`, p);
      if (o.def.price) UI.param(p, { k: 'p', kind: 'num', label: 'Precio', min: 0, max: 20, step: 1, unit: '€' }, o.price, v => { o.price = v; });
      if (Park.pt(o.access[0], o.access[1]) !== PT_PATH) el('div', 'wn', '⚠ Necesita un camino justo delante.', p);
      UI.btn(p, '🗑 Demoler', 'del', () => this.removeObj(o));
      return;
    }
    if (o.kind === 'scen') {
      if (o.def.fireworks) { UI.btn(p, '🎆 Configurar fuegos', 'pri', () => this.fireworksPanel()); }
      UI.btn(p, '🗑 Quitar', 'del', () => this.removeObj(o));
    }
  },
  /* ---------- interfaz ---------- */
  buildUI() {
    UI.clear();
    const s = this.root = UI.screen('park');
    const top = el('div', 'ptop', '', s);
    this.hud = {
      money: el('div', 'glass pchip', '', top), guests: el('div', 'glass pchip', '', top), rating: el('div', 'glass pchip', '', top), time: el('div', 'glass pchip', '', top)
    };
    this.hud.rating.addEventListener('click', () => this.parkPanel()); this.hud.guests.addEventListener('click', () => this.parkPanel()); this.hud.money.addEventListener('click', () => this.parkPanel());
    el('div', '', '', top).style.flex = '1';
    const spd = el('div', 'glass spdbox', '', top);
    this.spdBtns = [[0, '⏸'], [1, '▶'], [2, '⏩'], [4, '⏭']].map(([v, ic]) => { const b = UI.btn(spd, ic, 'ic sm', () => { this.speed = v; this.refreshSpeed(); }); b.dataset.v = v; return b; });
    UI.btn(top, '☰', 'ic', () => this.menuPanel());
    this.refreshSpeed();
    // cámara
    const cam = el('div', 'pcam', '', s);
    UI.btn(cam, '＋', 'ic sm', () => { this.cam.goalDist = Math.max(8, this.cam.goalDist * 0.7); });
    UI.btn(cam, '－', 'ic sm', () => { this.cam.goalDist = Math.min(420, this.cam.goalDist * 1.4); });
    UI.btn(cam, '⟲', 'ic sm', () => { this.cam.theta -= Math.PI / 4; });
    UI.btn(cam, '⟳', 'ic sm', () => { this.cam.theta += Math.PI / 4; });
    UI.btn(cam, '⇕', 'ic sm', () => { this.cam.phi = this.cam.phi > 0.9 ? 0.35 : this.cam.phi + 0.3; });
    // barra de herramientas
    this.tray = el('div', 'glass tray hide', '', s);
    const bar = el('div', 'glass pbar', '', s);
    const cats = [['caminos', '🛣️', 'Caminos'], ['atracciones', '🎠', 'Atracciones'], ['coasters', '🎢', 'Montañas rusas'], ['tiendas', '🍔', 'Tiendas'], ['deco', '🌳', 'Decoración'], ['suelos', '🟫', 'Suelos'], ['fuegos', '🎆', 'Fuegos'], ['personal', '🧹', 'Personal'], ['demoler', '🗑', 'Demoler']];
    this.catBtns = {};
    for (const [k, ic, name] of cats) this.catBtns[k] = UI.btn(bar, ic + '<small>' + name + '</small>', 'lb3', () => this.openCat(k));
    this.toolHint = el('div', 'glass toolhint hide', '', s);
    this.info = el('div', 'glass pinfo hide', '', s);
    this.lastHud = '';
    this.refreshHud(true);
  },
  refreshSpeed() { for (const b of this.spdBtns) b.classList.toggle('on', +b.dataset.v === this.speed); },
  refreshHud(force) {
    if (!this.hud) return;
    const gs = Guests.list.length - Guests.list.filter(g => g.staff).length;
    const s = fmtMoney(this.money) + '|' + gs + '|' + this.rating + '|' + hhmm(this.hour) + this.day;
    if (s === this.lastHud && !force) return; this.lastHud = s;
    this.hud.money.innerHTML = '💶 <b' + (this.money < 0 && !this.unlimited ? ' style="color:#ff6b6b"' : '') + '>' + fmtMoney(this.money) + '</b>';
    this.hud.guests.innerHTML = '👥 <b>' + gs + '</b>';
    this.hud.rating.innerHTML = '⭐ <b>' + this.rating + '</b>';
    this.hud.time.innerHTML = (World.night ? '🌙' : '☀️') + ' Día ' + this.day + ' · <b>' + hhmm(this.hour) + '</b>';
    if (this.sel && (this.sel instanceof Guest) && Math.random() < 0.1) this.fillInfo();
  },
  refreshToolbar() {
    const t = this.tool, h = this.toolHint;
    for (const k in this.catBtns) this.catBtns[k].classList.toggle('on', this.cat === k && !this.tray.classList.contains('hide'));
    if (!t) { h.classList.add('hide'); return; }
    h.classList.remove('hide'); h.innerHTML = '';
    let txt = '';
    if (t.kind === 'path') txt = '🛣️ Toca o arrastra para poner <b>' + PATH_STYLES[t.style].name + '</b>';
    else if (t.kind === 'queue') txt = '🚧 Arrastra la fila desde la <b>entrada</b> de la atracción hasta un camino';
    else if (t.kind === 'floor') txt = '🟫 Arrastra para pintar <b>' + FLOORS[t.style].name + '</b>';
    else if (t.kind === 'demoler') txt = '🗑 Toca lo que quieras quitar (arrastra para borrar caminos)';
    else if (t.kind === 'scen' && SCENERY[t.key].onPath) txt = 'Toca un <b>camino</b> para poner: ' + SCENERY[t.key].name;
    else { const nm = t.kind === 'ride' ? RIDES[t.key].name : t.kind === 'shop' ? SHOPS[t.key].name : t.kind === 'coaster' ? t.design.name : SCENERY[t.key].name; txt = '<b>' + escapeHtml(nm) + '</b>' + (t.valid === false ? ' · <span style="color:#ff7070">aquí no cabe</span>' : ' · toca el suelo para moverla'); }
    el('span', '', txt, h);
    if (t.o && (t.kind === 'ride' || t.kind === 'coaster' || t.kind === 'shop' || (t.kind === 'scen' && !SCENERY[t.key].onPath))) {
      UI.btn(h, '⟳ Girar', '', () => this.rotateTool());
      if ((t.kind === 'coaster' || t.kind === 'ride') && t.valid === false) UI.btn(h, '📍 Buscar sitio', 'warn', () => { if (!this.findSpot()) UI.toast('No hay sitio libre: quita caminos o atracciones', 2500); else { const c = xfCenter(t.o); this.cam.target.set(c.x, 0, c.z); } });
      UI.btn(h, '✓ Construir', 'go', () => this.confirmPlace());
    }
    if (t.kind !== 'demoler') UI.btn(h, '☰ Cambiar', '', () => { const k = this.cat; this.cat = null; this.setTool(null); this.openCat(k); });
    UI.btn(h, '✕', 'ic sm', () => this.setTool(null));
  },
  openCat(k) {
    const tr = this.tray;
    if (this.cat === k && !tr.classList.contains('hide')) { tr.classList.add('hide'); this.cat = null; this.setTool(null); return; }
    this.cat = k; this.setTool(null);
    if (k === 'demoler') { tr.classList.add('hide'); this.setTool({ kind: 'demoler' }); return; }
    if (k === 'personal') { tr.classList.add('hide'); this.staffPanel(); return; }
    if (k === 'fuegos') { tr.classList.add('hide'); this.fireworksPanel(); return; }
    tr.classList.remove('hide'); tr.innerHTML = '';
    const sub = el('div', 'tsub', '', tr), items = el('div', 'titems', '', tr);
    const card = (icon, name, price, fn, extra) => { const c = el('div', 'tcard', `<div class="ti">${icon}</div><div class="tn">${name}</div><div class="tp">${price}</div>`, items); if (extra) c.title = extra; c.addEventListener('click', e => { e.stopPropagation(); Sound.ui(); items.querySelectorAll('.tcard').forEach(x => x.classList.remove('on')); c.classList.add('on'); fn(); }); return c; };
    const fill = (fn) => { items.innerHTML = ''; fn(); };
    if (k === 'caminos') {
      fill(() => {
        PATH_STYLES.forEach((S, i) => card(`<div class="sw" style="background:${S.color}"></div>`, S.name, fmtMoney(S.cost), () => this.setTool({ kind: 'path', style: i })));
        QUEUE_STYLES.forEach((S, i) => card(`<div class="sw q" style="background:${S.color}"></div>`, 'Fila: ' + S.name.replace('Cola ', ''), fmtMoney(14), () => this.setTool({ kind: 'queue', style: i })));
      });
    } else if (k === 'suelos') {
      fill(() => FLOORS.forEach((F, i) => card(`<div class="sw" style="background:${F.color}"></div>`, F.name, fmtMoney(F.cost), () => this.setTool({ kind: 'floor', style: i }))));
    } else if (k === 'atracciones') {
      const show = c => fill(() => { for (const key in RIDES) { const d = RIDES[key]; if (d.cat !== c) continue; card(RIDE_ICONS[key] || '🎡', d.name, fmtMoney(d.cost), () => this.setTool({ kind: 'ride', key }), d.desc); } });
      RIDE_CATS.forEach(([c, n], i) => { const b = UI.btn(sub, n, i ? '' : 'on', () => { sub.querySelectorAll('.btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); show(c); }); });
      show('suaves');
    } else if (k === 'tiendas') {
      fill(() => { for (const key in SHOPS) { const d = SHOPS[key]; card(SHOP_ICONS[key] || '🏪', d.name, fmtMoney(d.cost), () => this.setTool({ kind: 'shop', key })); } });
    } else if (k === 'deco') {
      const show = c => fill(() => { for (const key in SCENERY) { const d = SCENERY[key]; if (d.cat !== c) continue; card(SCEN_ICONS[key] || '✨', d.name, fmtMoney(d.cost), () => this.setTool({ kind: 'scen', key })); } });
      SCEN_CATS.forEach(([c, n], i) => { const b = UI.btn(sub, n, i ? '' : 'on', () => { sub.querySelectorAll('.btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); show(c); }); });
      show('mobiliario');
    } else if (k === 'coasters') {
      const showF = () => fill(() => FAMOUS.forEach((f, i) => { const d = famousDesign(i); card(typeIconSmall(f.type), f.name, '~' + fmtMoney(coasterCost(buildTrack(d))), () => this.setTool({ kind: 'coaster', design: d }), 'Inspirada en ' + f.insp); }));
      const showMine = () => fill(() => {
        card('✏️', 'Diseñar una nueva', '', () => { this.tray.classList.add('hide'); this.openDesigner(); });
        EXAMPLES.forEach((e, i) => { const d = exampleDesign(i); card(typeIconSmall(e.type), e.name, '', () => this.setTool({ kind: 'coaster', design: d })); });
        for (const d of App.designs) { if (!d.pieces.length) continue; card(typeIconSmall(d.type), escapeHtml(d.name), 'tuya', () => this.setTool({ kind: 'coaster', design: JSON.parse(JSON.stringify(d)) })); }
      });
      const b1 = UI.btn(sub, 'Famosas del mundo', 'on', () => { b1.classList.add('on'); b2.classList.remove('on'); showF(); });
      const b2 = UI.btn(sub, 'Mis diseños y más', '', () => { b2.classList.add('on'); b1.classList.remove('on'); showMine(); });
      showF();
    }
    this.refreshToolbar();
  },
  openDesigner() {
    this.stop();
    App.returnToPark = true;
    App.openEditor(newDesign('acero'), true);
  },
  resume() {
    App.returnToPark = false;
    TrackView.dispose(); TrainView.dispose();
    this.active = true; App.mode = 'park'; Park.group.visible = true;
    this.bindNight(); this.buildUI(); this.openCat('coasters');
  },
  staffPanel() {
    UI.modal('Personal de limpieza', (b, close) => {
      el('div', 'hint', 'Los limpiadores recorren los caminos y recogen la basura y los vómitos. Cada uno cuesta 14 € la hora.', b).style.cssText = 'max-width:420px;margin-bottom:8px';
      UI.param(b, { k: 's', kind: 'num', label: 'Limpiadores contratados', min: 0, max: 30, step: 1, unit: '' }, this.staffN, v => { this.staffN = v; });
      let lit = 0; for (let k = 0; k < Park.litter.length; k++) lit += Park.litter[k] + Park.vomit[k] * 3;
      el('div', 'hint', 'Suciedad actual del parque: ' + (lit < 20 ? 'limpio ✨' : lit < 120 ? 'un poco sucio' : 'muy sucio 🤢'), b);
      UI.btn(el('div', 'brow', '', b), 'Listo', 'pri', close);
    });
  },
  fireworksPanel() {
    const fw = this.fw;
    UI.modal('🎆 Fuegos artificiales', (b, close) => {
      b.style.width = 'min(520px,94vw)';
      const n = this.scen.filter(s => s.def.fireworks).length;
      el('div', 'hint', n ? `Tienes ${n} lanzador(es). Ponlos en Decoración → Fuegos.` : '⚠ No tienes lanzadores: ve a Decoración → Fuegos y pon al menos uno.', b);
      UI.param(b, { k: 'a', kind: 'tog', label: 'Espectáculo automático cada noche' }, fw.auto, v => fw.auto = v);
      UI.param(b, { k: 'h', kind: 'num', label: 'Hora del espectáculo', min: 20, max: 23.5, step: 0.5, unit: 'h' }, fw.hora, v => fw.hora = v);
      UI.param(b, { k: 'd', kind: 'num', label: 'Duración', min: 20, max: 180, step: 10, unit: 's' }, fw.dur, v => fw.dur = v);
      UI.param(b, { k: 'r', kind: 'num', label: 'Intensidad (cohetes por segundo)', min: 0.5, max: 6, step: 0.5, unit: '' }, fw.rate, v => fw.rate = v);
      el('div', 'hint', 'Tipos (si no eliges ninguno, salen todos):', b);
      const tw = el('div', 'chips', '', b);
      FW_TYPES.forEach(([k, name]) => { const c = el('div', 'tc' + (fw.types.includes(k) ? ' sel' : ''), name, tw); c.addEventListener('click', () => { const i = fw.types.indexOf(k); if (i >= 0) fw.types.splice(i, 1); else fw.types.push(k); c.classList.toggle('sel'); }); });
      el('div', 'hint', 'Colores (si no eliges ninguno, todos):', b);
      const cw = el('div', 'swatches', '', b);
      FW_COLORS.forEach(([c, name]) => { const s = el('div', 'swc' + (fw.colors.includes(c) ? ' sel' : ''), '', cw); s.style.background = c; s.title = name; s.addEventListener('click', () => { const i = fw.colors.indexOf(c); if (i >= 0) fw.colors.splice(i, 1); else fw.colors.push(c); s.classList.toggle('sel'); }); });
      const r = el('div', 'brow', '', b);
      UI.btn(r, '🎇 ¡Lanzar ahora!' + (this.unlimited ? '' : ' (500 €)'), 'go', () => { close(); this.launchShow(false); this.cam.goalDist = Math.max(this.cam.goalDist, 160); this.cam.phi = 0.25; });
      UI.btn(r, 'Cerrar', 'pri', close);
    });
  },
  parkPanel() {
    UI.modal('📊 ' + escapeHtml(this.name), (b, close) => {
      b.style.width = 'min(620px,94vw)';
      const gs = Guests.list.filter(g => !g.staff);
      const avg = gs.length ? gs.reduce((s, g) => s + g.happy, 0) / gs.length : 0;
      const g = el('div', 'grid', '', b);
      el('div', '', `Valoración<b>${this.rating}</b>`, g); el('div', '', `Visitantes<b>${gs.length}</b>`, g); el('div', '', `Felicidad media<b>${Math.round(avg * 100)}%</b>`, g); el('div', '', `Atracciones<b>${this.rides.length}</b>`, g);
      el('div', '', `Ingresos hoy<b>${Math.round(this.ledger.today.in).toLocaleString('es-ES')} €</b>`, g); el('div', '', `Gastos hoy<b>${Math.round(this.ledger.today.out).toLocaleString('es-ES')} €</b>`, g); el('div', '', `Tiendas<b>${this.shops.length}</b>`, g); el('div', '', `Han venido<b>${this.guestsTotal || 0}</b>`, g);
      UI.param(b, { k: 'f', kind: 'num', label: 'Precio de la entrada al parque', min: 0, max: 80, step: 1, unit: '€' }, this.fee, v => this.fee = v);
      el('div', 'hint', 'Lo que piensan los visitantes:', b).style.marginTop = '8px';
      const th = [...this.thoughtLog.values()].filter(e => this.clock - e.at < 240).sort((a, b) => b.n - a.n).slice(0, 8);
      const w = el('div', 'ths', '', b);
      if (!th.length) el('div', 'hint', 'Todavía nada…', w);
      for (const e of th) el('div', 'th ' + (e.good ? 'ok' : 'ko'), `💭 ${escapeHtml(e.t)} <span class="hint">(${e.n})</span>`, w);
      UI.btn(el('div', 'brow', '', b), 'Cerrar', 'pri', close);
    });
  },
  menuPanel() {
    UI.modal('Menú', (b, close) => {
      const c = el('div', 'mcol', '', b); c.style.width = 'min(320px,80vw)';
      UI.btn(c, '💾 Guardar parque', '', () => { this.save(); close(); });
      UI.btn(c, '✏️ Cambiar nombre del parque', '', () => { close(); UI.modal('Nombre del parque', (bb, cl) => { const i = el('input', '', null, bb); i.type = 'text'; i.value = this.name; i.maxLength = 30; UI.btn(el('div', 'brow', '', bb), 'Guardar', 'pri', () => { this.name = i.value || 'Mi parque'; cl(); }); }); });
      UI.btn(c, '⚙️ Ajustes', '', () => { close(); App.settings(); });
      UI.btn(c, '❓ Cómo se juega', '', () => { close(); this.help(); });
      UI.btn(c, '🏠 Salir al menú principal', 'pri', () => { close(); this.stop(); App.showMenu(); });
    });
  },
  help() {
    UI.modal('Cómo se juega', b => {
      b.style.width = 'min(600px,94vw)';
      el('div', '', `
      <p>🛣️ <b>Caminos:</b> elige un tipo y toca o arrastra el dedo por el suelo. Los visitantes entran por la puerta de abajo.</p>
      <p>🎠 <b>Atracciones:</b> elige una, toca el suelo donde la quieras, gírala con ⟳ y pulsa ✓ Construir. Tiene una <b>ENTRADA</b> (azul) y una <b>SALIDA</b> (verde).</p>
      <p>🚧 <b>Filas de cola:</b> en Caminos elige una "Fila" y arrástrala desde la entrada de la atracción hasta un camino. La salida conéctala directamente a un camino.</p>
      <p>🎢 <b>Montañas rusas:</b> elige una famosa o una tuya, colócala y conecta su entrada y salida. Desde su ficha puedes <b>montar en primera fila</b>.</p>
      <p>🍔 <b>Tiendas y aseos:</b> ponlas con la parte de delante mirando a un camino.</p>
      <p>🌳 <b>Decoración:</b> farolas, papeleras y bancos van encima de los caminos. Árboles y monumentos, en la hierba.</p>
      <p>🎆 <b>Fuegos:</b> pon lanzadores (Decoración → Fuegos) y configura el espectáculo con su hora, colores y tipos.</p>
      <p>👆 <b>Cámara:</b> arrastra con un dedo para moverte, pellizca para acercar. Toca visitantes y atracciones para ver su información.</p>
      <p>⏩ El tiempo pasa: se hace de noche y se encienden las luces. Usa ⏸ ▶ ⏩ ⏭ para cambiar la velocidad.</p>`, b).style.cssText = 'font-size:13.5px;line-height:1.4';
    });
  }
};
const RIDE_ICONS = { noria: '🎡', noria_gigante: '👁️', tiovivo: '🎠', torre_caida: '🗼', barco: '🏴‍☠️', pendulo: '🌀', sillas: '🪑', starflyer: '🌟', tazas: '☕', choque: '🚗', topspin: '🔄', pulpo: '🐙', ranger: '↻', mirador: '🔭', terror: '👻', tobogan: '🛝' };
const SHOP_ICONS = { hamburguesas: '🍔', pizza: '🍕', helados: '🍦', bebidas: '🥤', algodon: '🍭', globos: '🎈', souvenirs: '🎁', cafe: '☕', aseos: '🚻', cajero: '🏧', info: 'ℹ️' };
const SCEN_ICONS = { farola: '🏮', farola2: '💡', papelera: '🗑️', banco: '🪑', pino: '🌲', roble: '🌳', palmera: '🌴', cerezo: '🌸', abeto: '🎄', seto: '🟩', macizo: '🌷', fuente: '⛲', estatua: '🗿', obelisco: '🗼', globo: '🌍', piruleta: '🍭', arco: '⛩️', castillo: '🏰', templo: '🏛️', faro: '🚨', molino: '🌬️', piramide: '🔺', fuegos: '🎆' };
function typeIconSmall(t) { return { acero: '🎢', madera: '🪵', invertida: '🦇', voladora: '🦅', hiper: '⛰️', lanzada: '🚀', lanzadera: '↩️' }[t] || '🎢'; }
