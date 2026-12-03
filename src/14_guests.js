/* ===================== Visitantes y personal ===================== */
const FIRST = ['Ana', 'Luis', 'Marta', 'Pablo', 'Lucía', 'Javi', 'Sara', 'Hugo', 'Elena', 'Dani', 'Paula', 'Álex', 'Irene', 'Mario', 'Nerea', 'Raúl', 'Carla', 'Iker', 'Noa', 'Adrián', 'Vega', 'Leo', 'Alba', 'Gonzalo', 'Julia', 'Rubén', 'Celia', 'Óscar', 'Aitana', 'Marcos'];
const Fields = {
  ver: 0, cache: new Map(),
  invalidate() { this.ver++; this.cache.clear(); },
  // distancia en casillas hasta los objetivos; owner = atracción cuyas colas se pueden usar
  get(key, targets, owner) {
    const c = this.cache.get(key); if (c) return c;
    const P = Park, N = P.N, F = new Int16Array(N * N).fill(32767), q = new Int32Array(N * N);
    let h = 0, t = 0;
    for (const [i, j] of targets) { if (!P.inb(i, j)) continue; const k = P.idx(i, j); if (F[k] !== 0) { F[k] = 0; q[t++] = k; } }
    while (h < t) {
      const k = q[h++], i = k % N, j = (k / N) | 0, d = F[k] + 1;
      for (const [a, b] of DIRS4) {
        const i2 = i + a, j2 = j + b; if (!P.inb(i2, j2)) continue;
        const k2 = P.idx(i2, j2); if (F[k2] <= d) continue;
        const pt = P.path[k2]; if (!pt) continue;
        if ((pt === PT_QUEUE || pt === PT_ENT) && P.owner[k2] !== owner) continue;
        if (!P.conn(i2, j2, i, j)) continue;
        F[k2] = d; q[t++] = k2;
      }
    }
    this.cache.set(key, F); return F;
  }
};

class Guest {
  constructor(id, staff) {
    const r = Math.random;
    this.id = id; this.staff = !!staff;
    this.name = staff ? 'Limpiador ' + id : FIRST[r() * FIRST.length | 0] + ' ' + String.fromCharCode(65 + (r() * 26 | 0)) + '.';
    this.kid = !staff && r() < 0.22; this.scale = this.kid ? 0.72 + r() * 0.1 : 0.92 + r() * 0.15;
    this.shirt = staff ? 0x43a047 : SHIRT[r() * SHIRT.length | 0]; this.pants = staff ? 0x2e7d32 : [0x1e2a44, 0x3b3b3b, 0x5d4037, 0x283593, 0x6d6d6d, 0xc5a572][r() * 6 | 0];
    this.skin = SKIN[r() * SKIN.length | 0]; this.hair = HAIR[r() * HAIR.length | 0];
    this.money = staff ? 0 : 40 + r() * 110 | 0; this.spent = 0;
    this.happy = 0.75 + r() * 0.2; this.hunger = r() * 0.3; this.thirst = r() * 0.3; this.toilet = r() * 0.2; this.energy = 0.8 + r() * 0.2; this.nausea = 0;
    this.pref = this.kid ? 1 + r() * 4 : 2 + r() * 7.5; // intensidad preferida
    this.tol = 3 + r() * 6; // tolerancia a náuseas
    this.speed = (this.kid ? 1.05 : 1.25) * (0.85 + r() * 0.3);
    this.lane = (r() - 0.5) * 2.4; this.phase = r() * TAU;
    this.state = 'andar'; this.target = null; this.rides = 0; this.history = []; this.thoughts = [];
    this.item = null; this.litterT = -1; this.decideT = r() * 3; this.timeIn = 0;
    this.x = 0; this.z = 0; this.ci = 0; this.cj = 0; this.ni = 0; this.nj = 0; this.pi = -1; this.pj = -1; this.visible = true;
  }
  think(t, good) { this.thoughts.unshift({ t, good, at: Game.clock }); if (this.thoughts.length > 6) this.thoughts.pop(); Game.noteThought(t, good); }
  place(i, j) { this.ci = this.ni = i; this.cj = this.nj = j; this.x = Park.cx(i); this.z = Park.cx(j); }
  board(ride) { this.state = 'montando'; this.visible = false; this.target = null; }
  unboard(obj, game) {
    const d = obj.def, ex = obj.exitTile;
    this.state = 'andar'; this.visible = true; this.place(ex[0], ex[1]); this.pi = -1;
    this.rides++; this.history.unshift(obj.id); if (this.history.length > 4) this.history.pop();
    const E = obj.rating ? obj.rating.E : d.E, I = obj.rating ? obj.rating.I : d.I, N = obj.rating ? obj.rating.N : d.N;
    const fit = 1 - Math.min(1, Math.abs(I - this.pref) / 6);
    this.happy = clamp(this.happy + 0.05 + E * 0.025 * fit - (I > this.pref + 3 ? 0.08 : 0), 0, 1);
    this.nausea = clamp(this.nausea + N / 12, 0, 1.2); this.energy = clamp(this.energy - 0.03, 0, 1);
    if (I > this.pref + 3) this.think('¡' + obj.name + ' ha sido demasiado intensa!', false);
    else if (E > 5.5 && fit > 0.4) this.think('¡' + obj.name + ' es increíble!', true);
    else if (fit > 0.5) this.think('Me ha gustado ' + obj.name, true);
    if (this.nausea > this.tol / 8 && Math.random() < 0.5) { this.think('Me encuentro mal…', false); this.vomitT = 2 + Math.random() * 6; }
  }
  field() {
    const t = this.target; if (!t) return null;
    return t.field ? t.field() : null;
  }
  chooseTarget() {
    const G_ = Game, r = Math.random;
    this.target = null;
    if (this.staff) return;
    const leave = this.happy < 0.2 || this.energy < 0.08 || (this.money < 3 && r() < 0.4) || this.timeIn > 9 * 60 || (G_.hour >= 22.8 || G_.hour < 7) && r() < 0.5;
    if (leave) { this.target = G_.gateObj; if (this.happy < 0.2) this.think('Me voy, este parque no me gusta', false); else if (this.money < 3) this.think('Me he quedado sin dinero', false); return; }
    let want = null;
    if (this.toilet > 0.72) want = s => s.def.eff.toilet;
    else if (this.hunger > 0.6) want = s => s.def.eff.hunger;
    else if (this.thirst > 0.6) want = s => s.def.eff.thirst;
    if (want) {
      let best = null, bd = 1e9;
      for (const s of G_.shops) { if (!want(s) || s.price > this.money) continue; const F = s.field(); const d = F[Park.idx(this.ci, this.cj)]; if (d < bd) { bd = d; best = s; } }
      if (best && bd < 32767) { this.target = best; return; }
      if (this.toilet > 0.72) this.think('¡No encuentro un aseo!', false);
      else if (this.hunger > 0.6) this.think('Tengo hambre y no hay dónde comer', false);
      else this.think('Tengo sed y no hay bebidas', false);
    }
    // atracción
    const k = Park.idx(this.ci, this.cj);
    const cands = [];
    for (const o of G_.rides) {
      if (!o.open || o.price > this.money || o.broken) continue;
      const F = o.field(); const d = F[k]; if (d >= 32767) continue;
      const I = o.rating ? o.rating.I : o.def.I, E = o.rating ? o.rating.E : o.def.E;
      if (I > this.pref + 2.5 || this.nausea > 0.6 && (o.rating ? o.rating.N : o.def.N) > 4) continue;
      if (o.queue.length >= o.qCap) continue;
      let w = 1 + E * (1 - Math.abs(I - this.pref) / 10) - d * 0.015 - o.queue.length * 0.02;
      if (this.history.includes(o.id)) w *= 0.25;
      if (w > 0) cands.push([o, w]);
    }
    if (cands.length && r() < 0.8) {
      let tot = cands.reduce((s, c) => s + c[1], 0), x = r() * tot;
      for (const [o, w] of cands) { x -= w; if (x <= 0) { this.target = o; return; } }
    }
    // tienda sin necesidad (souvenirs, globos)
    if (r() < 0.35 && G_.shops.length) {
      const s = G_.shops[r() * G_.shops.length | 0];
      if (s.price <= this.money && !s.def.eff.toilet && (!s.def.item || !this.item)) { const F = s.field(); if (F[k] < 32767) this.target = s; }
    }
  }
  arrive(game) {
    // ha llegado al centro de la casilla (ci,cj)
    const P = Park, k = P.idx(this.ci, this.cj);
    if (this.staff) { if (P.litter[k] || P.vomit[k]) { P.litter[k] = 0; P.vomit[k] = 0; P.dirtyLitter = true; } }
    else {
      if (P.litter[k] > 2) { this.happy -= 0.004; if (Math.random() < 0.02) this.think('Este parque está muy sucio', false); }
      if (P.vomit[k]) { this.happy -= 0.01; if (Math.random() < 0.05) this.think('¡Qué asco, alguien ha vomitado!', false); }
      if (P.furn[k]) { const f = game.objs.get(P.furn[k] - 1); if (f && f.def.bench && this.energy < 0.5) { this.energy = Math.min(1, this.energy + 0.25); } }
    }
    const t = this.target;
    if (t) {
      const F = t.field(); const d = F[k];
      if (d === 0 || (t.kind === 'ride' && P.path[k] === PT_QUEUE && P.owner[k] === t.id)) { this.reach(t, game); if (this.state !== 'andar') return; }
      if (d >= 32767) { this.target = null; this.think('¡Me he perdido!', false); }
      else {
        let best = [], bd = d;
        for (const [a, b] of DIRS4) { const i2 = this.ci + a, j2 = this.cj + b; if (!P.inb(i2, j2) || !P.conn(this.ci, this.cj, i2, j2)) continue; const v = F[P.idx(i2, j2)]; if (v < bd) { bd = v; best = [[i2, j2]]; } else if (v === bd && v < d) best.push([i2, j2]); }
        if (best.length) { const n = best[Math.random() * best.length | 0]; this.setNext(n[0], n[1]); return; }
      }
    }
    // pasear
    const opts = [];
    for (const [a, b] of DIRS4) {
      const i2 = this.ci + a, j2 = this.cj + b; if (!P.inb(i2, j2) || !P.conn(this.ci, this.cj, i2, j2)) continue;
      const pt = P.pt(i2, j2); if (pt === PT_QUEUE || pt === PT_ENT) continue;
      if (pt === PT_GATE && !this.staff && this.target !== game.gateObj) continue;
      opts.push([i2, j2]);
    }
    let fw = opts.filter(o => o[0] !== this.pi || o[1] !== this.pj);
    if (!fw.length) fw = opts;
    if (fw.length) { const n = fw[Math.random() * fw.length | 0]; this.setNext(n[0], n[1]); }
  }
  setNext(i, j) { this.pi = this.ci; this.pj = this.cj; this.ni = i; this.nj = j; }
  reach(t, game) {
    if (t === game.gateObj) { this.gone = true; return; }
    if (t.kind === 'shop') {
      const d = t.def;
      if (this.money >= t.price) {
        this.money -= t.price; this.spent += t.price; game.earn(t.price, 'tiendas'); t.stats.sold++; t.stats.income += t.price;
        const e = d.eff;
        if (e.hunger) this.hunger = Math.max(0, this.hunger + e.hunger);
        if (e.thirst) this.thirst = Math.max(0, this.thirst + e.thirst);
        if (e.toilet) this.toilet = clamp(this.toilet + e.toilet, 0, 1);
        if (e.happy) this.happy = Math.min(1, this.happy + e.happy);
        if (e.cash) this.money += e.cash;
        if (d.item) this.item = d.item;
        if (d.litter) this.litterT = 20 + Math.random() * 60;
        if (e.hunger) this.think('¡Qué rico!', true); else if (e.thirst) this.think('¡Qué refrescante!', true); else if (e.toilet) this.think('Qué alivio…', true); else if (d.item === 'globo') this.think('¡Mira mi globo!', true);
      }
      this.target = null; return;
    }
    if (t.kind === 'ride') {
      if (!t.open) { this.target = null; this.think(t.name + ' está cerrada', false); return; }
      if (this.money < t.price) { this.target = null; this.think('No me llega para montar en ' + t.name, false); return; }
      this.money -= t.price; this.spent += t.price; game.earn(t.price, 'atracciones'); t.stats.income += t.price; t.stats.riders++;
      this.state = 'cola'; this.atFront = false; this.queueT = 0; this.qd = null; t.queue.push(this);
    }
  }
  needs(dtMin) {
    if (this.staff) return;
    this.hunger = Math.min(1, this.hunger + dtMin * 0.0021);
    this.thirst = Math.min(1, this.thirst + dtMin * 0.0028);
    this.toilet = Math.min(1, this.toilet + dtMin * 0.0016);
    this.energy = Math.max(0, this.energy - dtMin * 0.0009);
    this.nausea = Math.max(0, this.nausea - dtMin * 0.008);
    this.timeIn += dtMin;
    if (this.hunger > 0.85 || this.thirst > 0.85 || this.toilet > 0.9) this.happy -= dtMin * 0.002;
    if (this.state === 'cola') { this.queueT += dtMin; if (this.queueT > 40) this.happy -= dtMin * 0.002; if (this.queueT > 45 && Math.random() < dtMin * 0.002) this.think('¡Llevo muchísimo esperando!', false); }
    this.happy = clamp(this.happy, 0, 1);
  }
}

const Guests = {
  list: [], nextId: 1,
  init(parent) {
    this.list = []; this.byPos = null;
    if (this.group) { this.group.parent && this.group.parent.remove(this.group); }
    const g = this.group = new THREE.Group(); parent.add(g);
    const MAX = this.MAX = Settings.quality === 'baja' ? 350 : 700;
    const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MAX); m.count = 0; m.frustumCulled = false; m.castShadow = Settings.quality !== 'baja'; g.add(m); return m; };
    const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.7 });
    this.torso = mk(new THREE.CylinderGeometry(0.19, 0.22, 0.62, 8).translate(0, 1.13, 0), mat());
    this.head = mk(new THREE.SphereGeometry(0.135, 10, 8).translate(0, 1.6, 0), mat());
    this.hair = mk(new THREE.SphereGeometry(0.145, 10, 5, 0, TAU, 0, Math.PI * 0.55).translate(0, 1.63, -0.02), mat());
    this.legL = mk(new THREE.CylinderGeometry(0.08, 0.07, 0.82, 6).translate(0, -0.41, 0), mat());
    this.legR = mk(new THREE.CylinderGeometry(0.08, 0.07, 0.82, 6).translate(0, -0.41, 0), mat());
    this.armL = mk(new THREE.CylinderGeometry(0.055, 0.045, 0.6, 6).translate(0, -0.3, 0), mat());
    this.armR = mk(new THREE.CylinderGeometry(0.055, 0.045, 0.6, 6).translate(0, -0.3, 0), mat());
    const bg = new GB(); bg.geo(new THREE.SphereGeometry(0.28, 10, 8).scale(1, 1.2, 1).translate(0, 2.5, 0)); bg.cyl(new V3(0, 1.2, 0), new V3(0, 2.2, 0), 0.006, 3);
    this.balloon = mk(bg.build(), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 }));
    this.balloon.castShadow = false;
  },
  add(staff) {
    if (this.list.length >= this.MAX) return null;
    const g = new Guest(this.nextId++, staff);
    const gate = Game.gateTiles[Math.random() * Game.gateTiles.length | 0];
    g.place(gate[0], gate[1]);
    this.list.push(g);
    return g;
  },
  update(dt, dtMin, game) {
    const P = Park;
    for (let n = this.list.length - 1; n >= 0; n--) {
      const g = this.list[n];
      g.needs(dtMin);
      if (g.state === 'andar') {
        g.decideT -= dtMin;
        if (!g.target && g.decideT <= 0) { g.decideT = 4 + Math.random() * 8; g.chooseTarget(); }
        // vomitar / tirar basura
        if (g.vomitT != null) { g.vomitT -= dtMin; if (g.vomitT <= 0) { g.vomitT = null; P.vomit[P.idx(g.ci, g.cj)] = 1; P.dirtyLitter = true; g.nausea *= 0.3; g.happy -= 0.05; } }
        if (g.litterT > 0) { g.litterT -= dtMin; if (g.litterT <= 0) { g.litterT = -1; if (!game.binNear(g.ci, g.cj)) { const k = P.idx(g.ci, g.cj); P.litter[k] = Math.min(250, P.litter[k] + 1); P.dirtyLitter = true; } } }
        // moverse hacia la siguiente casilla
        const tx = P.cx(g.ni), tz = P.cx(g.nj);
        const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
        const step = g.speed * dt;
        if (d <= step || d < 0.01) {
          g.x = tx; g.z = tz; g.ci = g.ni; g.cj = g.nj;
          g.arrive(game);
          if (g.gone) { this.list.splice(n, 1); game.guestLeft(g); continue; }
        } else { g.x += dx / d * step; g.z += dz / d * step; g.dir = Math.atan2(dx, dz); }
        g.moving = d > 0.01;
      } else if (g.state === 'cola') {
        const ride = g.target || null;
        g.moving = false;
      }
    }
    // colas: cada visitante va a su hueco
    for (const o of game.rides) {
      const poly = o.queuePoly; if (!poly) continue;
      const L = o.queueLen || 1;
      o.queue.forEach((g, i) => {
        // avanzan siguiendo el recorrido de la fila, nunca en línea recta
        if (g.qd == null || g.qd > L) g.qd = L;
        const want = Math.min(L, 0.9 + i * 0.85), step = g.speed * 0.8 * dt;
        g.moving = g.qd - want > 0.02;
        if (g.moving) g.qd = Math.max(want, g.qd - step);
        const p = polyAt(poly, g.qd);
        g.x = p.x + p.nx * g.lane * 0.18; g.z = p.z + p.nz * g.lane * 0.18;
        g.dir = Math.atan2(p.tx, p.tz);
        g.atFront = g.qd - want < 0.3 && i < o.def.cap * 1.5;
      });
    }
  },
  render(t) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), p = new V3(), c = new THREE.Color(), e = new THREE.Euler();
    const L = this.list, M = [this.torso, this.head, this.hair, this.legL, this.legR, this.armL, this.armR];
    let k = 0, b = 0;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const g of L) {
      if (!g.visible) continue;
      const sc = g.scale, sw = g.moving ? Math.sin(t * 9 * g.speed + g.phase) * 0.55 : 0;
      q.setFromAxisAngle(V3.UP || (V3.UP = new V3(0, 1, 0)), g.dir || 0); s.set(sc, sc, sc); p.set(g.x, 0.12, g.z);
      m.compose(p, q, s);
      this.torso.setMatrixAt(k, m); this.head.setMatrixAt(k, m); this.hair.setMatrixAt(k, m);
      const leg = (mesh, off, ang) => { const lm = new THREE.Matrix4().makeTranslation(off, 0.84, 0).multiply(new THREE.Matrix4().makeRotationX(ang)); mesh.setMatrixAt(k, m.clone().multiply(lm)); };
      leg(this.legL, 0.1, sw); leg(this.legR, -0.1, -sw);
      const happyArms = g.item === 'globo' ? 2.6 : 0;
      const arm = (mesh, off, ang, side) => { const lm = new THREE.Matrix4().makeTranslation(off, 1.4, 0).multiply(new THREE.Matrix4().makeRotationZ(side * 0.12)).multiply(new THREE.Matrix4().makeRotationX(ang)); mesh.setMatrixAt(k, m.clone().multiply(lm)); };
      arm(this.armL, 0.25, -sw * 0.8 - (happyArms ? 0 : 0), 1); arm(this.armR, -0.25, sw * 0.8 - happyArms, -1);
      if (g._col !== k) {
        this.torso.setColorAt(k, c.set(g.shirt)); this.armL.setColorAt(k, c); this.armR.setColorAt(k, c);
        this.head.setColorAt(k, c.set(g.skin)); this.hair.setColorAt(k, c.set(g.hair));
        this.legL.setColorAt(k, c.set(g.pants)); this.legR.setColorAt(k, c);
        g._col = k; this._colDirty = true;
      }
      if (g.item === 'globo') { m.compose(p.set(g.x - Math.sin((g.dir || 0) + 1.57) * 0.25 * sc, 0.12 + Math.sin(t * 2 + g.phase) * 0.05, g.z - Math.cos((g.dir || 0) + 1.57) * 0.25 * sc), q, s); this.balloon.setMatrixAt(b, m); this.balloon.setColorAt(b, c.set(SHIRT[g.id % SHIRT.length])); b++; }
      k++;
    }
    for (const mesh of M) { mesh.count = k; mesh.instanceMatrix.needsUpdate = true; if (this._colDirty && mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    // si cambia el orden, hay que repintar colores
    this._colDirty = false;
    this.balloon.count = b; this.balloon.instanceMatrix.needsUpdate = true; if (this.balloon.instanceColor) this.balloon.instanceColor.needsUpdate = true;
  },
  nearest(x, y, cam) {
    const v = new V3(), w = window.innerWidth, h = window.innerHeight; let best = null, bd = 34 * 34;
    for (const g of this.list) { if (!g.visible) continue; v.set(g.x, 1.2, g.z).project(cam); if (v.z > 1) continue; const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h, d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; best = g; } }
    return best;
  }
};
// punto a distancia d a lo largo de una polilínea [{x,z}]
function polyAt(poly, d) {
  let acc = 0;
  for (let i = 0; i < poly.length - 1; i++) {
    const a = poly[i], b = poly[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (acc + L >= d || i === poly.length - 2) {
      const f = L > 0 ? clamp((d - acc) / L, 0, 1) : 0, tx = (b.x - a.x) / (L || 1), tz = (b.z - a.z) / (L || 1);
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, nx: -tz, nz: tx, tx: -tx, tz: -tz };
    }
    acc += L;
  }
  const a = poly[0]; return { x: a.x, z: a.z, nx: 1, nz: 0, tx: 0, tz: 1 };
}
