/* ===================== Parque: cuadrícula, caminos, colas y suelos ===================== */
const PT_NONE = 0, PT_PATH = 1, PT_QUEUE = 2, PT_ENT = 3, PT_EXIT = 4, PT_GATE = 5;
const PATH_STYLES = [
  { name: 'Adoquín', cost: 12, color: '#c9b79a', tex: 'paving' },
  { name: 'Asfalto', cost: 10, color: '#5a5d63', tex: 'asphalt' },
  { name: 'Tierra batida', cost: 6, color: '#a3835a', tex: 'dirt' },
  { name: 'Pasarela de madera', cost: 15, color: '#9b6b3e', tex: 'planks' },
  { name: 'Baldosa roja', cost: 14, color: '#b5523b', tex: 'redtile' }
];
const QUEUE_STYLES = [{ name: 'Cola azul', color: '#3d6fd6' }, { name: 'Cola roja', color: '#d63d4f' }, { name: 'Cola verde', color: '#2f9e57' }];
const FLOORS = [
  { name: 'Hierba', cost: 0, color: '#6e9a45' }, { name: 'Césped cuidado', cost: 3, color: '#3f8a2c', tex: 'lawn' },
  { name: 'Tierra', cost: 3, color: '#8a6a45', tex: 'dirt' }, { name: 'Arena', cost: 3, color: '#e3cf98', tex: 'sand' },
  { name: 'Baldosas', cost: 6, color: '#c9b79a', tex: 'paving' }, { name: 'Mármol', cost: 9, color: '#ece8e1', tex: 'marble' },
  { name: 'Flores', cost: 8, color: '#5f9a3a', tex: 'flowers' }, { name: 'Agua', cost: 12, color: '#2a6f9a', water: true },
  { name: 'Piedra', cost: 5, color: '#8d8d8d', tex: 'stone' }
];

const ParkTex = {
  cache: {},
  get(k) {
    if (this.cache[k]) return this.cache[k];
    const r = rng(k.length * 131 + 7);
    const T = (fn) => Tex.canvas(256, 256, fn);
    let t;
    if (k === 'paving') t = Tex.paving();
    else if (k === 'asphalt') t = T((x, w, h) => { x.fillStyle = '#55585e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const l = 60 + r() * 60 | 0; x.fillStyle = `rgba(${l},${l},${l + 5},.5)`; x.fillRect(r() * w, r() * h, 1.5, 1.5); } });
    else if (k === 'dirt') t = T((x, w, h) => { x.fillStyle = '#9b7b52'; x.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { const l = r(); x.fillStyle = `rgba(${90 + l * 70 | 0},${65 + l * 50 | 0},${40 + l * 30 | 0},.6)`; x.fillRect(r() * w, r() * h, 2, 2); } });
    else if (k === 'sand') t = T((x, w, h) => { x.fillStyle = '#e3cf98'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const l = r(); x.fillStyle = `rgba(${200 + l * 50 | 0},${180 + l * 40 | 0},${120 + l * 40 | 0},.5)`; x.fillRect(r() * w, r() * h, 1.5, 1.5); } });
    else if (k === 'planks') t = T((x, w, h) => { for (let j = 0; j < 8; j++) { const l = 0.85 + r() * 0.2; x.fillStyle = `rgb(${160 * l | 0},${108 * l | 0},${62 * l | 0})`; x.fillRect(0, j * 32, w, 30); x.fillStyle = 'rgba(50,30,10,.8)'; x.fillRect(0, j * 32 + 30, w, 2); for (let k2 = 0; k2 < 30; k2++) { x.fillStyle = `rgba(70,40,15,${r() * .25})`; x.fillRect(r() * w, j * 32 + r() * 30, 30 + r() * 60, 1); } } });
    else if (k === 'redtile') t = T((x, w, h) => { x.fillStyle = '#7a3a2a'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const l = 0.85 + r() * 0.25; x.fillStyle = `rgb(${190 * l | 0},${85 * l | 0},${60 * l | 0})`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); } });
    else if (k === 'lawn') t = T((x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3f8a2c' : '#4b9a35'; x.fillRect(0, i * 32, w, 32); } for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(30,${90 + r() * 70 | 0},20,.35)`; x.fillRect(r() * w, r() * h, 1, 3); } });
    else if (k === 'marble') t = T((x, w, h) => { x.fillStyle = '#ece8e1'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(150,140,130,.35)'; for (let i = 0; i < 25; i++) { x.beginPath(); x.moveTo(r() * w, r() * h); for (let k2 = 0; k2 < 5; k2++) x.lineTo(r() * w, r() * h); x.stroke(); } x.strokeStyle = 'rgba(120,110,100,.5)'; x.lineWidth = 2; x.strokeRect(1, 1, w - 2, h - 2); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); });
    else if (k === 'flowers') t = T((x, w, h) => { x.fillStyle = '#4f8a2e'; x.fillRect(0, 0, w, h); const cs = ['#ff4f7b', '#ffd23f', '#ffffff', '#b84dff', '#ff7a3d', '#4fc3ff']; for (let i = 0; i < 700; i++) { x.fillStyle = cs[r() * cs.length | 0]; x.beginPath(); x.arc(r() * w, r() * h, 2 + r() * 3, 0, TAU); x.fill(); } });
    else if (k === 'stone') t = T((x, w, h) => { x.fillStyle = '#6e6e6e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const l = 110 + r() * 60 | 0; x.fillStyle = `rgb(${l},${l},${l - 5})`; x.beginPath(); x.arc(r() * w, r() * h, 12 + r() * 22, 0, TAU); x.fill(); } });
    this.cache[k] = t; return t;
  }
};

const Park = {
  N: PARK_N, group: null,
  init() {
    const n = this.N * this.N;
    this.path = new Uint8Array(n); this.pstyle = new Uint8Array(n); this.floor = new Uint8Array(n);
    this.occ = new Int32Array(n); this.furn = new Int32Array(n); this.owner = new Int32Array(n);
    this.litter = new Uint8Array(n); this.vomit = new Uint8Array(n); this.qlink = new Uint8Array(n);
    this.objects = new Map(); this.nextId = 1;
    if (this.group) { World.scene.remove(this.group); this.group.traverse(o => o.geometry && o.geometry.dispose()); }
    this.group = new THREE.Group(); World.scene.add(this.group);
    this.pathGroup = new THREE.Group(); this.group.add(this.pathGroup);
    this.floorGroup = new THREE.Group(); this.group.add(this.floorGroup);
    this.objGroup = new THREE.Group(); this.group.add(this.objGroup);
    this.buildFence();
    this.cursor = new THREE.Mesh(new THREE.PlaneGeometry(TS, TS).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x40ffd0).multiplyScalar(1.3), transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }));
    this.cursor.visible = false; this.cursor.renderOrder = 6; this.group.add(this.cursor);
    this.ghostTiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(TS * 0.96, TS * 0.96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }), 1200);
    this.ghostTiles.count = 0; this.ghostTiles.renderOrder = 6; this.ghostTiles.frustumCulled = false; this.group.add(this.ghostTiles);
    this.dirtyPaths = this.dirtyFloors = this.dirtyLitter = true;
  },
  idx(i, j) { return j * this.N + i; },
  inb(i, j) { return i >= 0 && j >= 0 && i < this.N && j < this.N; },
  cx(i) { return (i - this.N / 2 + 0.5) * TS; },
  tileAt(x, z) { return [Math.floor(x / TS + this.N / 2), Math.floor(z / TS + this.N / 2)]; },
  pt(i, j) { return this.inb(i, j) ? this.path[this.idx(i, j)] : PT_NONE; },
  free(i, j, forPath) {
    if (!this.inb(i, j)) return false;
    const k = this.idx(i, j);
    if (this.occ[k] || this.floor[k] === 7) return false;
    if (!forPath && this.path[k]) return false;
    return true;
  },
  // ¿cuántos vecinos de cola/entrada tiene una casilla de cola?
  queueLinks(i, j) {
    let c = 0; const q = this.qlink[this.idx(i, j)];
    DIRS4.forEach(([a, b], d) => { const t = this.pt(i + a, j + b); if (t === PT_ENT || (t === PT_QUEUE && (q >> d & 1))) c++; });
    return c;
  },
  dirOf(i, j, i2, j2) { return DIRS4.findIndex(([a, b]) => a === i2 - i && b === j2 - j); },
  // une dos casillas de cola contiguas (las colas solo se conectan por donde se han dibujado)
  linkQueue(i, j, i2, j2) {
    if (this.pt(i, j) !== PT_QUEUE || this.pt(i2, j2) !== PT_QUEUE) return;
    const d = this.dirOf(i, j, i2, j2); if (d < 0) return;
    this.qlink[this.idx(i, j)] |= 1 << d; this.qlink[this.idx(i2, j2)] |= 1 << ((d + 2) % 4);
    this.dirtyPaths = true; this.graphDirty = true;
  },
  unlinkTile(i, j) {
    this.qlink[this.idx(i, j)] = 0;
    DIRS4.forEach(([a, b], d) => { if (this.inb(i + a, j + b)) this.qlink[this.idx(i + a, j + b)] &= ~(1 << ((d + 2) % 4)); });
  },
  // ¿se puede pasar de (i,j) a (i2,j2)?
  conn(i, j, i2, j2) {
    const a = this.pt(i, j), b = this.pt(i2, j2);
    if (!a || !b) return false;
    const walk = t => t === PT_PATH || t === PT_EXIT || t === PT_GATE;
    if (walk(a) && walk(b)) return true;
    if (a === PT_QUEUE && b === PT_QUEUE) { const d = this.dirOf(i, j, i2, j2); return d >= 0 && (this.qlink[this.idx(i, j)] >> d & 1) === 1; }
    if ((a === PT_QUEUE && b === PT_ENT) || (a === PT_ENT && b === PT_QUEUE)) return true;
    if ((a === PT_PATH && b === PT_ENT) || (a === PT_ENT && b === PT_PATH)) return true;
    if (a === PT_QUEUE && b === PT_PATH) return this.queueLinks(i, j) <= 1;
    if (a === PT_PATH && b === PT_QUEUE) return this.queueLinks(i2, j2) <= 1;
    return false;
  },
  setPath(i, j, type, style) {
    const k = this.idx(i, j);
    if (type !== PT_QUEUE || this.path[k] !== PT_QUEUE) this.unlinkTile(i, j);
    this.path[k] = type; this.pstyle[k] = style || 0;
    this.dirtyPaths = true; this.graphDirty = true;
  },
  buildFence() {
    const N = this.N, h = PARK_HALF;
    const g = new GB();
    for (let k = 0; k <= N; k++) {
      for (const [x, z] of [[-h + k * TS, -h], [-h + k * TS, h], [-h, -h + k * TS], [h, -h + k * TS]]) {
        if (Math.abs(x) < 6 && z > 0) continue; // hueco de la entrada
        g.cyl(new V3(x, 0, z), new V3(x, 1.4, z), 0.07, 6);
      }
    }
    const rail = (a, b) => { g.cyl(new V3(a[0], 1.25, a[1]), new V3(b[0], 1.25, b[1]), 0.04, 5); g.cyl(new V3(a[0], 0.7, a[1]), new V3(b[0], 0.7, b[1]), 0.04, 5); };
    rail([-h, -h], [h, -h]); rail([-h, -h], [-h, h]); rail([h, -h], [h, h]); rail([-h, h], [-6, h]); rail([6, h], [h, h]);
    const m = new THREE.Mesh(g.build(), new THREE.MeshStandardMaterial({ color: 0x2e4a2e, metalness: 0.6, roughness: 0.4 }));
    m.castShadow = true; this.group.add(m);
    // seto exterior
    const hedge = new THREE.InstancedMesh(new THREE.BoxGeometry(TS, 1.6, 1.4), new THREE.MeshStandardMaterial({ color: 0x2f5d22, roughness: 0.95 }), N * 4);
    const mm = new THREE.Matrix4(); let c = 0;
    for (let k = 0; k < N; k++) {
      const x = -h + (k + 0.5) * TS;
      mm.makeTranslation(x, 0.8, -h - 1.2); hedge.setMatrixAt(c++, mm);
      if (Math.abs(x) > 6) { mm.makeTranslation(x, 0.8, h + 1.2); hedge.setMatrixAt(c++, mm); }
      mm.makeRotationY(Math.PI / 2).setPosition(-h - 1.2, 0.8, x); hedge.setMatrixAt(c++, mm);
      mm.makeRotationY(Math.PI / 2).setPosition(h + 1.2, 0.8, x); hedge.setMatrixAt(c++, mm);
    }
    hedge.count = c; hedge.castShadow = hedge.receiveShadow = true; this.group.add(hedge);
    // aparcamiento / explanada exterior de la entrada
    const pz = new THREE.Mesh(new THREE.PlaneGeometry(60, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: (() => { const t = ParkTex.get('asphalt').clone(); t.repeat.set(8, 4); t.needsUpdate = true; return t; })(), roughness: 0.9 }));
    pz.position.set(0, 0.02, h + 14); pz.receiveShadow = true; this.group.add(pz);
  },
  matFor(key, color, texKey, rep) {
    const ck = key + color + texKey;
    if (!this._mats) this._mats = {};
    if (this._mats[ck]) return this._mats[ck];
    let map = null;
    if (texKey) { map = ParkTex.get(texKey).clone(); map.needsUpdate = true; map.repeat.set(rep || 1, rep || 1); }
    return this._mats[ck] = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : color, map, roughness: 0.85 });
  },
  rebuildPaths() {
    this.dirtyPaths = false;
    const g = this.pathGroup;
    g.children.slice().forEach(c => { g.remove(c); c.geometry && c.geometry.dispose(); });
    const N = this.N, m = new THREE.Matrix4();
    const slab = new THREE.BoxGeometry(TS, 0.12, TS); slab.translate(0, 0.06, 0);
    const lists = PATH_STYLES.map(() => []), queues = QUEUE_STYLES.map(() => []), special = [];
    const curbs = [], posts = [], rails = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const t = this.path[this.idx(i, j)]; if (!t) continue;
      const st = this.pstyle[this.idx(i, j)];
      if (t === PT_PATH || t === PT_GATE) lists[st % PATH_STYLES.length].push([i, j]);
      else if (t === PT_QUEUE) queues[st % QUEUE_STYLES.length].push([i, j]);
      else special.push([i, j]);
      const x = this.cx(i), z = this.cx(j);
      DIRS4.forEach(([a, b], d) => {
        if (this.conn(i, j, i + a, j + b)) return;
        if (this.pt(i + a, j + b) && t !== PT_QUEUE && this.pt(i + a, j + b) !== PT_QUEUE) return;
        const ex = x + a * TS * 0.47, ez = z + b * TS * 0.47, rot = a ? Math.PI / 2 : 0;
        if (t === PT_QUEUE) { rails.push([ex, ez, rot]); posts.push([x + a * TS * 0.47 + (b ? TS * 0.47 : 0), z + b * TS * 0.47 + (a ? TS * 0.47 : 0)]); posts.push([x + a * TS * 0.47 - (b ? TS * 0.47 : 0), z + b * TS * 0.47 - (a ? TS * 0.47 : 0)]); }
        else curbs.push([ex, ez, rot]);
      });
    }
    const mk = (geo, mat, list, fn) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((q, k) => { fn(q); im.setMatrixAt(k, m); });
      im.receiveShadow = true; g.add(im); return im;
    };
    PATH_STYLES.forEach((S, k) => mk(slab, this.matFor('p', S.color, S.tex, 1), lists[k], q => m.makeTranslation(this.cx(q[0]), 0, this.cx(q[1]))));
    if (!this._qmats) this._qmats = QUEUE_STYLES.map(S => new THREE.MeshStandardMaterial({ color: S.color, map: ParkTex.get('paving'), roughness: 0.8 }));
    QUEUE_STYLES.forEach((S, k) => mk(slab, this._qmats[k], queues[k], q => m.makeTranslation(this.cx(q[0]), 0, this.cx(q[1]))));
    mk(slab, this.matFor('s', '#d9d2c0', 'marble', 1), special, q => m.makeTranslation(this.cx(q[0]), 0, this.cx(q[1])));
    const curbGeo = new THREE.BoxGeometry(TS, 0.2, 0.22); curbGeo.translate(0, 0.1, 0);
    mk(curbGeo, this.matFor('c', '#b9b4aa'), curbs, q => m.makeRotationY(q[2]).setPosition(q[0], 0, q[1]));
    const railGeo = new GB(); railGeo.box(new V3(0, 0.95, 0), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), TS, 0.07, 0.07); railGeo.box(new V3(0, 0.55, 0), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), TS, 0.05, 0.05);
    mk(railGeo.build(), this.matFor('r', '#e8e8e8'), rails, q => m.makeRotationY(q[2]).setPosition(q[0], 0, q[1]));
    const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 1.05, 6); postGeo.translate(0, 0.52, 0);
    mk(postGeo, this.matFor('po', '#8a8f96'), posts, q => m.makeTranslation(q[0], 0, q[1]));
  },
  rebuildFloors() {
    this.dirtyFloors = false;
    const g = this.floorGroup;
    g.children.slice().forEach(c => { g.remove(c); c.geometry && c.geometry.dispose(); });
    const N = this.N, m = new THREE.Matrix4();
    const plane = new THREE.PlaneGeometry(TS, TS).rotateX(-Math.PI / 2);
    FLOORS.forEach((F, f) => {
      if (f === 0) return;
      const L = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (this.floor[this.idx(i, j)] === f) L.push([i, j]);
      if (!L.length) return;
      const mat = F.water ? World.waterMat : this.matFor('f', F.color, F.tex, 1);
      const im = new THREE.InstancedMesh(F.water ? new THREE.BoxGeometry(TS, 0.04, TS) : plane, mat, L.length);
      L.forEach((q, k) => { m.makeTranslation(this.cx(q[0]), F.water ? 0.0 : 0.025, this.cx(q[1])); im.setMatrixAt(k, m); });
      im.receiveShadow = true; g.add(im);
      if (F.water) { // borde de piedra del estanque
        const edges = [];
        for (const [i, j] of L) DIRS4.forEach(([a, b]) => { if (!this.inb(i + a, j + b) || this.floor[this.idx(i + a, j + b)] !== 7) edges.push([this.cx(i) + a * TS * 0.5, this.cx(j) + b * TS * 0.5, a ? Math.PI / 2 : 0]); });
        if (edges.length) {
          const eg = new THREE.BoxGeometry(TS + 0.3, 0.35, 0.3); eg.translate(0, 0.17, 0);
          const em = new THREE.InstancedMesh(eg, this.matFor('wb', '#a7a39a', 'stone', 1), edges.length);
          edges.forEach((q, k) => { m.makeRotationY(q[2]).setPosition(q[0], 0, q[1]); em.setMatrixAt(k, m); });
          em.castShadow = em.receiveShadow = true; g.add(em);
        }
      }
    });
  },
  rebuildLitter() {
    this.dirtyLitter = false;
    if (!this.litterMesh) {
      this.litterMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.03, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 3000);
      this.vomitMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.45, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9bb83a, roughness: 0.4, transparent: true, opacity: 0.85 }), 600);
      this.group.add(this.litterMesh); this.group.add(this.vomitMesh);
      this.litterMesh.frustumCulled = this.vomitMesh.frustumCulled = false;
    }
    const m = new THREE.Matrix4(), c = new THREE.Color(), cols = [0xffffff, 0xff5252, 0xffeb3b, 0x42a5f5, 0x8d6e63];
    let a = 0, b = 0;
    for (let k = 0; k < this.litter.length && a < 3000; k++) {
      const n = this.litter[k]; if (!n) continue;
      const i = k % this.N, j = (k / this.N) | 0;
      for (let q = 0; q < Math.min(n, 6) && a < 3000; q++) {
        const h = hash2(k, q);
        m.makeRotationY(h * 6).setPosition(this.cx(i) + (h - 0.5) * 3, 0.135, this.cx(j) + (hash2(q, k) - 0.5) * 3);
        this.litterMesh.setMatrixAt(a, m); this.litterMesh.setColorAt(a, c.set(cols[(h * 97 | 0) % 5])); a++;
      }
    }
    for (let k = 0; k < this.vomit.length && b < 600; k++) {
      if (!this.vomit[k]) continue;
      const i = k % this.N, j = (k / this.N) | 0, h = hash2(k, 3);
      m.makeTranslation(this.cx(i) + (h - 0.5) * 2, 0.13, this.cx(j) + (hash2(3, k) - 0.5) * 2); this.vomitMesh.setMatrixAt(b++, m);
    }
    this.litterMesh.count = a; this.vomitMesh.count = b;
    this.litterMesh.instanceMatrix.needsUpdate = true; if (this.litterMesh.instanceColor) this.litterMesh.instanceColor.needsUpdate = true;
    this.vomitMesh.instanceMatrix.needsUpdate = true;
  },
  showGhost(tiles) {
    const m = new THREE.Matrix4(), c = new THREE.Color(), G = this.ghostTiles;
    let k = 0;
    for (const t of tiles) {
      if (k >= 1200) break;
      m.makeTranslation(this.cx(t[0]), 0.2, this.cx(t[1])); G.setMatrixAt(k, m);
      G.setColorAt(k, c.set(t[2] || 0x40ff90).multiplyScalar(1.2)); k++;
    }
    G.count = k; G.instanceMatrix.needsUpdate = true; if (G.instanceColor) G.instanceColor.needsUpdate = true;
  },
  update() {
    if (this.dirtyPaths) this.rebuildPaths();
    if (this.dirtyFloors) this.rebuildFloors();
    if (this.dirtyLitter) this.rebuildLitter();
  }
};
const DIRS4 = [[0, 1], [1, 0], [0, -1], [-1, 0]];
