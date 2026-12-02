/* ===================== Aplicación ===================== */
const TrackView = new TrackMesh(), TrainView = new TrainMesh();
const Cam = {
  mode: 'orbit', target: new V3(0, 10, 20), goal: new V3(0, 10, 20), dist: 70, goalDist: 70, theta: 2.4, phi: 0.42,
  look: { yaw: 0, pitch: 0, drag: false }, chasePos: null, tv: [], tvIdx: -1, tvTarget: new V3(), fov: 62,
  f: { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() },
  f2: { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() },
  orbitUpdate(dt) {
    const k = 1 - Math.exp(-dt * 6);
    this.target.lerp(this.goal, k); this.dist += (this.goalDist - this.dist) * k;
    this.phi = clamp(this.phi, 0.04, 1.45);
    const c = World.camera;
    c.position.set(this.target.x + Math.cos(this.theta) * Math.cos(this.phi) * this.dist, this.target.y + Math.sin(this.phi) * this.dist, this.target.z + Math.sin(this.theta) * Math.cos(this.phi) * this.dist);
    const gy = World.heightAt(c.position.x, c.position.z) + 1.2; if (c.position.y < gy) c.position.y = gy;
    c.up.set(0, 1, 0); c.lookAt(this.target);
    this.setFov(58, dt);
  },
  setFov(f, dt) { this.fov += (f - this.fov) * (1 - Math.exp(-dt * 5)); if (Math.abs(World.camera.fov - this.fov) > 0.01) { World.camera.fov = this.fov; World.camera.updateProjectionMatrix(); } },
  buildTV(tr) {
    this.tv = []; const r = rng(tr.n * 31 + 7);
    const f = this.f;
    for (let s = 20; s < tr.length - 10; s += 48) {
      trackFrame(tr, s, f);
      const rh = new V3(f.right.x, 0, f.right.z); if (rh.lengthSq() < 0.01) rh.set(1, 0, 0); rh.normalize();
      const side = r() < 0.5 ? -1 : 1, d = 12 + r() * 14;
      const p = f.rail.clone().addScaledVector(rh, side * d); p.y = Math.max(World.heightAt(p.x, p.z) + 1.7, f.rail.y * (0.3 + r() * 0.6) + 2 + r() * 6);
      this.tv.push({ s, p });
    }
    this.tvIdx = -1;
  },
  ride(dt, sim, tr) {
    const c = World.camera, f = this.f, T = tr.T, N = sim.N, sp = sim.spacing;
    const center = sim.s - N * sp * 0.5;
    if (this.mode === 'pov') {
      const back = App.design.backwards;
      const s0 = sim.s - (back ? 0.35 : 0.72);
      trackFrame(tr, s0, f);
      const eye = f.rider.clone().addScaledVector(f.up, T.prone ? -0.02 : 0.44);
      if (T.prone) eye.addScaledVector(f.tan, 0.62);
      if (!back) eye.addScaledVector(f.right, -(TrainView.povX || 0));
      const dir = new V3();
      for (const a of [1.5, 4, 8]) { trackFrame(tr, s0 + (back ? -a : a), this.f2); dir.add(this.f2.rider.clone().sub(eye).normalize()); }
      dir.normalize();
      if (back) { dir.copy(f.tan).negate(); }
      if (T.prone) dir.addScaledVector(f.up, -0.38).normalize();
      // mirar alrededor
      if (!this.look.drag) { this.look.yaw *= Math.exp(-dt * 2); this.look.pitch *= Math.exp(-dt * 2); }
      dir.applyAxisAngle(f.up, this.look.yaw);
      const rr = new V3().crossVectors(dir, f.up).normalize(); dir.applyAxisAngle(rr, this.look.pitch);
      if (T.track === 'madera') { const a = Math.min(1, Math.abs(sim.v) / 25) * 0.012; eye.x += (Math.random() - 0.5) * a; eye.y += (Math.random() - 0.5) * a; }
      c.position.copy(eye); c.up.copy(f.up); c.lookAt(eye.clone().add(dir));
      this.setFov(78 + Math.min(10, Math.abs(sim.v) * 0.18), dt);
    } else if (this.mode === 'chase') {
      trackFrame(tr, sim.s - N * sp - 9, f);
      const want = f.rail.clone().addScaledVector(f.up, 4).add(new V3(0, 3.5, 0));
      trackFrame(tr, sim.s - 2, this.f2);
      if (!this.chasePos) this.chasePos = want.clone();
      this.chasePos.lerp(want, 1 - Math.exp(-dt * 3.5));
      c.position.copy(this.chasePos); c.up.set(0, 1, 0);
      const tg = this.f2.rail.clone(); trackFrame(tr, center, f); tg.lerp(f.rail, 0.5);
      c.lookAt(tg); this.setFov(64, dt);
    } else if (this.mode === 'tv') {
      if (!this.tv.length) this.buildTV(tr);
      trackFrame(tr, center, f);
      const sm = tr.closedLoop ? ((sim.s % tr.length) + tr.length) % tr.length : sim.s;
      let best = 0, bd = 1e9;
      for (let i = 0; i < this.tv.length; i++) { let d = this.tv[i].s - sm; if (tr.closedLoop && d < -tr.length / 2) d += tr.length; const score = d > -25 && d < 60 ? Math.abs(d - 15) : 1e5 + Math.abs(d); if (score < bd) { bd = score; best = i; } }
      if (best !== this.tvIdx) { this.tvIdx = best; this.tvTarget.copy(f.rail); }
      this.tvTarget.lerp(f.rail, 1 - Math.exp(-dt * 6));
      c.position.copy(this.tv[best].p); c.up.set(0, 1, 0); c.lookAt(this.tvTarget);
      const dist = c.position.distanceTo(this.tvTarget);
      this.setFov(clamp(2 * Math.atan(16 / dist) / DEG, 14, 70), dt * 3);
    } else {
      trackFrame(tr, center, f);
      this.goal.copy(f.rail); this.target.copy(f.rail);
      this.orbitUpdate(dt);
    }
  }
};

const App = {
  mode: 'menu', design: null, tr: null, sim: null, sel: null, undoS: [], redoS: [], camModes: ['pov', 'chase', 'tv', 'libre'],
  designs: Store.get('designs', []),
  init() {
    if (this._inited) return; this._inited = true;
    window.STP = { App, Cam, World, TrackView, TrainView, exampleDesign, newDesign, defaultParams, Game, Park, Guests, Fireworks, famousDesign, RIDES };
    const canvas = document.getElementById('gl');
    World.init(canvas); UI.init(); this.bindInput();
    window.addEventListener('resize', () => World.resize());
    this.tab = 'basicas';
    this.showMenu();
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      if (!this.paused) { try { this.update(dt); } catch (e) { console.error(e); } World.render(); this.perf(dt); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    window.onAppPause = () => { this.paused = true; if (Sound.ctx) Sound.ctx.suspend(); };
    window.onAppResume = () => { this.paused = false; if (Sound.ctx) Sound.ctx.resume(); };
    window.onBack = () => this.back();
    window.onUpdateReady = v => this.updateReady(v);
    document.addEventListener('pointerdown', () => Sound.init(), { once: true });
  },
  perf(dt) {
    const P = this._pf || (this._pf = { t: 0, n: 0, acc: 0 });
    P.t += dt; P.n++; P.acc += dt;
    if (P.t > 3) {
      const fps = P.n / P.acc;
      const r = World.renderer, pr = r.getPixelRatio();
      if (fps < 27 && pr > 0.75) { r.setPixelRatio(Math.max(0.75, pr * 0.85)); World.resize(); }
      P.t = 0; P.n = 0; P.acc = 0;
    }
  },
  /* ---------------- entrada táctil ---------------- */
  bindInput() {
    const cv = document.getElementById('gl');
    const P = new Map(); let pinch = null, tap = null;
    let painting = false;
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.mode === 'park') painting = P.size === 1 && Game.cam.mode !== 'pov' && Game.pointer('down', e.clientX, e.clientY, 1);
      if (P.size > 1) painting = false;
      if (P.size === 1) tap = { x: e.clientX, y: e.clientY, t: performance.now() }; else tap = null;
      if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
      Cam.look.drag = true;
    });
    cv.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) tap = null;
      if (this.mode === 'park') {
        const C = Game.cam;
        if (C.mode === 'pov') { if (P.size === 1) { Cam.look.yaw = clamp(Cam.look.yaw - dx * 0.006, -2.6, 2.6); } return; }
        if (painting && P.size === 1) { Game.pointer('move', e.clientX, e.clientY, 1); return; }
        if (P.size === 1) { if (C.mode !== 'park') C.mode = 'park'; const k = C.dist * 0.0021, th = C.theta, fx = -Math.cos(th), fz = -Math.sin(th), rx = Math.sin(th), rz = -Math.cos(th); C.target.x += (fx * dy - rx * dx) * k; C.target.z += (fz * dy - rz * dx) * k; }
        else if (P.size === 2 && pinch) {
          const [a, b] = [...P.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
          C.goalDist = clamp(C.goalDist * pinch.d / Math.max(10, d), 8, 420);
          if (pinch.ang != null) { let da = ang - pinch.ang; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; C.theta += da; }
          const my = (a.y + b.y) / 2; C.phi = clamp(C.phi + (my - pinch.my) * 0.004, 0.12, 1.45);
          pinch.d = d; pinch.ang = ang; pinch.my = my; pinch.mx = (a.x + b.x) / 2;
        }
        return;
      }
      const orbiting = this.mode === 'editor' || (this.mode === 'ride' && Cam.mode === 'libre');
      if (P.size === 1) {
        if (orbiting) { Cam.theta += dx * 0.006; Cam.phi += dy * 0.005; }
        else if (this.mode === 'ride' && Cam.mode === 'pov') { Cam.look.yaw = clamp(Cam.look.yaw - dx * 0.006, -2.6, 2.6); Cam.look.pitch = clamp(Cam.look.pitch - dy * 0.005, -1.1, 1.1); }
      } else if (P.size === 2 && pinch && orbiting) {
        const [a, b] = [...P.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        Cam.goalDist = clamp(Cam.goalDist * pinch.d / Math.max(10, d), 6, 900);
        if (this.mode === 'editor') this.pan(mx - pinch.mx, my - pinch.my);
        pinch.d = d; pinch.mx = mx; pinch.my = my;
      }
    });
    const up = e => {
      P.delete(e.pointerId); if (P.size < 2) pinch = null; if (!P.size) Cam.look.drag = false;
      if (tap && performance.now() - tap.t < 350) { if (this.mode === 'park') { if (!painting || (Game.tool && Game.tool.kind === 'demoler')) Game.pointer('tap', e.clientX, e.clientY, 1); } else this.tap(e.clientX, e.clientY); }
      if (this.mode === 'park' && Game.tool) Game.tool.last = null;
      painting = false;
      tap = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (this.mode === 'park') { Game.cam.goalDist = clamp(Game.cam.goalDist * (e.deltaY > 0 ? 1.12 : 0.89), 8, 420); e.preventDefault(); return; } Cam.goalDist = clamp(Cam.goalDist * (e.deltaY > 0 ? 1.12 : 0.89), 6, 900); e.preventDefault(); }, { passive: false });
  },
  pan(dx, dy) {
    const c = World.camera, k = Cam.dist * 0.0022;
    const right = new V3().setFromMatrixColumn(c.matrixWorld, 0); right.y = 0; right.normalize();
    const fwd = new V3(-right.z, 0, right.x);
    Cam.goal.addScaledVector(right, -dx * k).addScaledVector(fwd, -dy * k);
    Cam.target.copy(Cam.goal);
  },
  tap(x, y) {
    if (this.mode !== 'editor' || !this.tr) return;
    const tr = this.tr, c = World.camera, v = new V3(), w = window.innerWidth, h = window.innerHeight;
    let best = null, bd = 42 * 42;
    for (let i = 0; i < tr.n; i += 2) {
      v.copy(tr.rail[i]).project(c);
      if (v.z > 1) continue;
      const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h, d = (sx - x) ** 2 + (sy - y) ** 2;
      if (d < bd) { bd = d; best = tr.piece[i]; }
    }
    if (best == null) { this.select(null); return; }
    if (best >= this.design.pieces.length) { UI.toast('Tramo de cierre automático: se recalcula solo'); return; }
    this.select(best === this.sel ? null : best);
  },
  back() {
    const m = UI.root.querySelector('.modal'); if (m) { m.remove(); return; }
    if (this.mode === 'park') { if (Game.cam.mode === 'pov') { Game.exitPov(); const x = UI.root.querySelector('.povx'); if (x) x.remove(); } else if (Game.tool) Game.setTool(null); else if (Game.sel) Game.select(null); else Game.menuPanel(); return; }
    if (this.mode === 'ride') this.exitRide();
    else if (this.mode === 'editor' && this.returnToPark) { this.saveNow(); Game.resume(); }
    else if (this.mode === 'editor') this.showMenu();
    else if (window.Android) window.Android.exit();
  },
  updateReady(v) {
    UI.modal('¡Nueva versión lista!', (b, close) => {
      el('div', '', 'Se ha descargado una actualización del juego (v' + v + '). ¿Reiniciar ahora para usarla?', b).style.cssText = 'margin-bottom:12px;max-width:380px';
      const r = el('div', '', '', b); r.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
      UI.btn(r, 'Luego', '', close); UI.btn(r, 'Reiniciar', 'pri', () => { this.saveNow(); window.Android && window.Android.reload(); });
    });
  },
  /* ---------------- guardado ---------------- */
  saveSoon() { clearTimeout(this._sv); this._sv = setTimeout(() => this.saveNow(), 400); },
  saveNow() {
    const d = this.design; if (!d || d.example) return;
    d.updated = Date.now();
    const i = this.designs.findIndex(x => x.id === d.id);
    const copy = JSON.parse(JSON.stringify(d));
    if (i >= 0) this.designs[i] = copy; else this.designs.unshift(copy);
    Store.set('designs', this.designs);
  },
  /* ---------------- escena compartida ---------------- */
  loadDesign(d, trees) {
    this.design = d; this.sel = null;
    this.tr = buildTrack(d);
    TrackView.build(this.tr, d);
    TrainView.build(this.tr, d);
    TrainView.place(this.tr.stationLen - 2.5, null, 0.016);
    if (trees !== false) World.hideTreesNear(this.tr);
  },
  /* ---------------- MENÚ ---------------- */
  showMenu() {
    this.mode = 'menu'; Sound.stopRide(); UI.clear();
    if (typeof Park !== 'undefined' && Park.group) Park.group.visible = false;
    World.setTime(Settings.night ? 22.5 : 13, true);
    this.demoIdx = (this.demoIdx == null ? Math.floor(Math.random() * EXAMPLES.length) : (this.demoIdx + 1) % EXAMPLES.length);
    const d = exampleDesign(this.demoIdx); d.instant = true;
    this.loadDesign(d);
    this.sim = new Sim(this.tr, d); this.sim.timer = 0.5;
    Cam.mode = 'tv'; Cam.buildTV(this.tr);
    const s = UI.screen('menu');
    const col = el('div', 'mcol', '', s);
    el('div', 'logo', 'Super<br>Theme Park', col);
    el('div', 'sub', 'Tu parque de atracciones', col);
    const saved = Store.get('park', null);
    if (saved) UI.btn(col, '▶&nbsp; Continuar: ' + escapeHtml(saved.name || 'Mi parque'), 'go', () => { Sound.ok(); Game.start(saved); });
    UI.btn(col, '🏰&nbsp; Nuevo parque', saved ? '' : 'pri', () => this.newPark(!!saved));
    UI.btn(col, '🎢&nbsp; Diseñador de montañas rusas', '', () => this.designerMenu());
    UI.btn(col, '⭐&nbsp; Montar en las famosas', '', () => this.examples());
    UI.btn(col, '⚙️&nbsp; Ajustes', '', () => this.settings());
    el('div', 'chip', 'Ahora en pantalla: <b>' + d.name + '</b> · ' + COASTER_TYPES[d.type].short, col).style.cssText = 'margin-top:6px;align-self:flex-start';
    el('div', 'ver', 'v' + (window.Android && window.Android.gameVersion ? window.Android.gameVersion() : '1'), s);
    if (Settings.music) Sound.startMusic();
  },
  newPark(overwrite) {
    UI.modal('Nuevo parque', (b, close) => {
      b.style.width = 'min(460px,92vw)';
      el('div', 'hint', 'Nombre del parque', b);
      const inp = el('input', '', null, b); inp.type = 'text'; inp.value = 'Mi parque'; inp.maxLength = 30;
      let unl = false;
      UI.param(b, { k: 'm', kind: 'opt', label: 'Modo de juego', opts: [['dinero', '💶 Con dinero (60.000 €)'], ['libre', '♾ Libre (dinero ilimitado)']] }, 'dinero', v => unl = v === 'libre');
      if (overwrite) el('div', 'wn', '⚠ Se borrará el parque guardado.', b);
      const r = el('div', 'brow', '', b);
      UI.btn(r, 'Cancelar', '', close);
      UI.btn(r, '🏰 ¡Crear!', 'pri', () => { close(); Sound.ok(); Store.set('park', null); Game.start({ name: inp.value || 'Mi parque', unlimited: unl }); if (!Store.get('parkhelp', false)) { Store.set('parkhelp', true); setTimeout(() => Game.help(), 500); } });
    });
  },
  designerMenu() {
    UI.modal('Diseñador de montañas rusas', (b, close) => {
      const c = el('div', 'mcol', '', b); c.style.width = 'min(320px,80vw)';
      UI.btn(c, '🎢 Nueva montaña rusa', 'pri', () => { close(); this.pickType(); });
      UI.btn(c, '📂 Mis montañas rusas (' + this.designs.length + ')', '', () => { close(); this.myList(); });
      el('div', 'hint', 'Lo que diseñes aquí lo podrás colocar en tu parque desde Montañas rusas → Mis diseños.', c);
    });
  },
  pickType() {
    UI.modal('Elige el tipo de montaña rusa', (b, close) => {
      const g = el('div', 'cards', '', b);
      for (const k in COASTER_TYPES) {
        const T = COASTER_TYPES[k];
        const c = el('div', 'card', `<b>${T.name}</b><i>${T.tag}</i><p>${T.desc}</p>${typeIcon(k)}`, g);
        c.style.background = `linear-gradient(140deg,${T.grad[0]},${T.grad[1]})`;
        c.addEventListener('click', () => { Sound.ok(); close(); const d = newDesign(k); this.openEditor(d, true); });
      }
    });
  },
  myList() {
    UI.modal('Mis montañas rusas', (b, close) => {
      const L = el('div', 'list', '', b);
      if (!this.designs.length) el('div', 'hint', 'Todavía no has creado ninguna. ¡Pulsa "Nueva montaña rusa"!', L);
      for (const d of this.designs) {
        const T = COASTER_TYPES[d.type];
        const r = el('div', 'row', `<div class="sw" style="background:linear-gradient(140deg,${d.colors.track},${d.colors.train})"></div><div class="tx"><b>${escapeHtml(d.name)}</b><span>${T.short} · ${d.pieces.length} piezas${d.best ? ' · ★ ' + fmt(d.best, 1) : ''}</span></div>`, L);
        UI.btn(r, '✏️ Editar', '', () => { close(); this.openEditor(JSON.parse(JSON.stringify(d))); });
        UI.btn(r, '▶', 'go', () => { close(); this.openEditor(JSON.parse(JSON.stringify(d))); setTimeout(() => this.tryRide(), 60); });
        UI.btn(r, '⧉', '', () => { const c = JSON.parse(JSON.stringify(d)); c.id = newDesign(d.type).id; c.name = d.name + ' (copia)'; this.designs.unshift(c); Store.set('designs', this.designs); close(); this.myList(); });
        UI.btn(r, '🗑', 'del', () => UI.confirm('¿Borrar "' + escapeHtml(d.name) + '"?', 'Borrar', () => { this.designs = this.designs.filter(x => x.id !== d.id); Store.set('designs', this.designs); close(); this.myList(); }));
      }
    });
  },
  examples() {
    UI.modal('Ejemplos', (b, close) => {
      el('div', 'hint', 'Móntate en ellas o haz una copia para modificarla a tu gusto.', b).style.marginBottom = '8px';
      const L = el('div', 'list', '', b);
      FAMOUS.forEach((e, i) => {
        const T = COASTER_TYPES[e.type];
        const r = el('div', 'row', `<div class="sw" style="background:linear-gradient(140deg,${e.colors.track},${e.colors.train})"></div><div class="tx"><b>${e.name}</b><span>Inspirada en ${e.insp} · ${e.info}</span></div>`, L);
        UI.btn(r, '▶ Montar', 'go', () => { close(); const d = famousDesign(i); this.fromMenu = true; this.loadDesign(d); this.startRide(); });
        UI.btn(r, '✏️ Copia', '', () => { close(); const d = famousDesign(i); d.example = false; d.id = newDesign(d.type).id; this.openEditor(d, true); });
      });
      EXAMPLES.forEach((e, i) => {
        const T = COASTER_TYPES[e.type];
        const r = el('div', 'row', `<div class="sw" style="background:linear-gradient(140deg,${T.grad[0]},${T.grad[1]})"></div><div class="tx"><b>${e.name}</b><span>${T.name}${e.backwards ? ' · asientos al revés' : ''}</span></div>`, L);
        UI.btn(r, '▶ Montar', 'go', () => { close(); const d = exampleDesign(i); this.fromMenu = true; this.loadDesign(d); this.startRide(); });
        UI.btn(r, '✏️ Copia', '', () => { close(); const d = exampleDesign(i); d.example = false; d.id = newDesign(d.type).id; this.openEditor(d, true); });
      });
    });
  },
  settings() {
    UI.modal('Ajustes', (b, close) => {
      const q = { k: 'q', kind: 'opt', label: 'Calidad gráfica (se aplica al reiniciar)', opts: [['ultra', 'Ultra'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']] };
      UI.param(b, q, Settings.quality, v => { Settings.quality = v; saveSettings(); this.needReload = true; });
      UI.param(b, { k: 's', kind: 'tog', label: 'Sonido' }, Settings.sound, v => Sound.setSound(v));
      UI.param(b, { k: 'm', kind: 'tog', label: 'Música de feria' }, Settings.music, v => Sound.setMusic(v));
      if (this.mode !== 'park') UI.param(b, { k: 'n', kind: 'tog', label: 'Modo noche en el diseñador' }, World.night, v => { Settings.night = v; saveSettings(); World.setNight(v); });
      const r = el('div', '', '', b); r.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:10px';
      UI.btn(r, 'Cerrar', 'pri', () => { close(); if (this.needReload) { this.needReload = false; UI.confirm('Para cambiar la calidad hay que reiniciar el juego.', 'Reiniciar', () => location.reload()); } });
    });
  },
  /* ---------------- EDITOR ---------------- */
  openEditor(d, fresh) {
    Sound.stopRide();
    this.fromMenu = false;
    this.undoS = []; this.redoS = [];
    this.loadDesign(d);
    this.sim = null;
    this.mode = 'editor'; Cam.mode = 'orbit';
    this.focusEnd(true); if (fresh) { Cam.dist = Cam.goalDist + 40; }
    this.buildEditorUI();
    if (!d.example) this.saveSoon();
    if (fresh && !Store.get('helped', false)) { Store.set('helped', true); setTimeout(() => this.help(), 400); }
  },
  buildEditorUI() {
    UI.clear();
    const s = UI.screen('editor');
    const top = el('div', '', '', s); top.id = 'topbar';
    UI.btn(top, this.returnToPark ? '← Parque' : '←', this.returnToPark ? 'pri' : 'ic', () => { if (this.returnToPark) { this.saveNow(); Game.resume(); } else this.showMenu(); });
    const nm = el('div', 'glass nm', escapeHtml(this.design.name) + ' <span style="opacity:.6;font-weight:600">· ' + COASTER_TYPES[this.design.type].short + '</span>', top);
    nm.addEventListener('click', () => this.rideSettings());
    el('div', '', '', top).style.flex = '1';
    this.btnUndo = UI.btn(top, '↶<small>Deshacer</small>', 'lb2', () => this.undo());
    this.btnRedo = UI.btn(top, '↷<small>Rehacer</small>', 'lb2', () => this.redo());
    UI.btn(top, '🌙<small>Noche</small>', 'lb2' + (World.night ? ' on' : ''), e => { World.setNight(!World.night); Settings.night = World.night; saveSettings(); e.currentTarget.classList.toggle('on', World.night); });
    UI.btn(top, '🎨<small>Colores</small>', 'lb2', () => this.rideSettings());
    UI.btn(top, '❓<small>Ayuda</small>', 'lb2', () => this.help());
    // recorrido: lista de piezas en orden
    const tl = el('div', 'glass', '', s); tl.id = 'timeline';
    this.tlEl = tl;
    this.statsEl = el('div', '', '', s); this.statsEl.id = 'stats';
    this.hintEl = el('div', 'hintbar', '', s);
    // cámara
    const lt = el('div', '', '', s); lt.id = 'lefttools';
    UI.btn(lt, '＋<small>Acercar</small>', 'lb2', () => { Cam.goalDist = Math.max(6, Cam.goalDist * 0.7); });
    UI.btn(lt, '－<small>Alejar</small>', 'lb2', () => { Cam.goalDist = Math.min(900, Cam.goalDist * 1.4); });
    UI.btn(lt, '⟲<small>Girar</small>', 'lb2', () => { Cam.theta += 0.5; });
    UI.btn(lt, '👁<small>Ver todo</small>', 'lb2', () => this.focusAll());
    UI.btn(lt, '🏁<small>Ir al final</small>', 'lb2', () => { this.select(null); this.focusEnd(); });
    const pal = el('div', 'glass', '', s); pal.id = 'palette';
    const tabs = el('div', '', '', pal); tabs.id = 'tabs';
    this.piecesEl = el('div', '', '', pal); this.piecesEl.id = 'pieces';
    for (const [k, name] of CATS) { const b = UI.btn(tabs, name, this.tab === k ? 'on' : '', () => { this.tab = k; tabs.querySelectorAll('.btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); this.fillPieces(); }); }
    this.whereEl = el('div', 'where', '', tabs);
    const act = el('div', '', '', s); act.id = 'actions';
    this.btnClose = UI.btn(act, '', 'warn', () => this.toggleClose());
    UI.btn(act, '▶ PROBAR', 'go', () => this.tryRide()).style.cssText = 'font-size:16px;padding:12px 18px';
    this.side = el('div', 'glass hide', '', s); this.side.id = 'side';
    this.fillPieces(); this.refreshEditorUI();
    const lay = () => {
      const h = pal.getBoundingClientRect().height;
      lt.style.bottom = act.style.bottom = (h + 12) + 'px';
      this.side.style.maxHeight = (window.innerHeight - h - 150) + 'px';
    };
    requestAnimationFrame(lay);
  },
  fillPieces() {
    this.piecesEl.innerHTML = '';
    const col = { basicas: '#7fe8ff', colinas: '#9dff7a', inversiones: '#ff8ad8', especiales: '#ffd36b' };
    for (const it of PALETTE_ITEMS) {
      if (it.cat !== this.tab) continue;
      const P = PIECES[it.t];
      const icon = it.icon ? `<div class="sp">${it.icon}</div>` : UI.icons[it.t] || '';
      const b = el('div', 'pc', icon + (it.name || P.name), this.piecesEl);
      b.style.borderColor = col[it.cat] + '55';
      b.addEventListener('click', e => { e.stopPropagation(); Sound.ui(); this.addPiece(it.t, it.preset); });
    }
  },
  refreshEditorUI(keepSide) {
    const tr = this.tr, d = this.design;
    if (!this.statsEl) return;
    const vmax = Math.max(tr.vEst, ...tr.sp);
    const chips = [`📏 <b>${fmt(tr.length)} m</b>`, `⛰ <b>${fmt(tr.maxHeight)} m</b>`, `🔄 <b>${tr.inv}</b> inversiones`, `⚡ ~<b>${fmt(vmax * 3.6)}</b> km/h`];
    this.statsEl.innerHTML = chips.map(c => `<div class="chip">${c}</div>`).join('');
    if (tr.underground.length) { const c = el('div', 'chip bad', '⚠ Bajo tierra: ' + tr.underground.length, this.statsEl); c.addEventListener('click', () => this.select(tr.underground[0])); }
    if (tr.closeFailed) el('div', 'chip bad', '⚠ No se puede cerrar: añade "Nivelar"', this.statsEl);
    // recorrido
    const tl = this.tlEl; tl.innerHTML = '';
    el('span', 'tlh', 'RECORRIDO', tl);
    const chip = (txt, idx, cls) => { const c = el('div', 'tc ' + (cls || '') + (this.sel === idx ? ' sel' : ''), txt, tl); c.addEventListener('click', e => { e.stopPropagation(); Sound.ui(); this.select(this.sel === idx ? null : idx); }); return c; };
    chip('🏁 Estación', -1);
    d.pieces.forEach((p, i) => chip(`<i>${i + 1}</i> ${pieceLabel(p)}`, i, tr.underground.includes(i) ? 'bad' : ''));
    if (tr.closedLoop) el('div', 'tc end', '⭘ vuelta a la estación', tl);
    else if (tr.ended) el('div', 'tc end', '⟲ el tren vuelve marcha atrás', tl);
    else el('div', 'tc next', '➕ aquí va la siguiente', tl);
    const selEl = tl.querySelector('.sel'); if (selEl) selEl.scrollIntoView({ inline: 'center', block: 'nearest' }); else tl.scrollLeft = tl.scrollWidth;
    // dónde se añadirá
    const where = this.sel == null ? (tr.ended ? 'Se añadirá antes de la pieza final' : 'Se añadirá al final de la vía')
      : this.sel === -1 ? 'Se añadirá justo después de la estación' : 'Se añadirá después de: ' + (this.sel + 1) + '. ' + pieceLabel(d.pieces[this.sel]);
    this.whereEl.innerHTML = '➕ ' + where;
    // pista de ayuda
    let hint;
    if (!d.pieces.length) hint = '';
    else if (this.sel != null) hint = 'Cambia los valores en el panel de la derecha · toca otra pieza del recorrido para editarla';
    else if (!tr.closedLoop && !tr.ended) hint = 'Toca una pieza de abajo para alargar la vía · cuando acabes pulsa <b>Cerrar circuito</b>';
    else hint = '¡Lista! Pulsa <b>▶ PROBAR</b> para montarte · toca un tramo para editarlo';
    this.hintEl.innerHTML = hint; this.hintEl.style.display = hint ? '' : 'none';
    if (tr.ended) this.btnClose.textContent = '⟲ Ida y vuelta';
    else this.btnClose.textContent = d.closed ? '✂ Abrir circuito' : '⭘ Cerrar circuito';
    this.btnClose.classList.toggle('warn', !d.closed && !tr.ended);
    this.btnUndo.style.opacity = this.undoS.length ? 1 : 0.4; this.btnRedo.style.opacity = this.redoS.length ? 1 : 0.4;
    if (!keepSide) this.fillSide();
    this.emptyState();
  },
  emptyState() {
    const d = this.design;
    if (this.emptyEl) { this.emptyEl.remove(); this.emptyEl = null; }
    if (d.pieces.length || this.mode !== 'editor') return;
    const T = COASTER_TYPES[d.type];
    const launched = d.type === 'lanzada' || d.type === 'lanzadera';
    const e = this.emptyEl = el('div', 'glass empty', '', UI.root.querySelector('#editor'));
    el('h3', '', '¡Empecemos! 🎢', e);
    el('div', '', launched
      ? '1. Ve a <b>Especiales</b> y pon un <b>Lanzador</b> para coger velocidad.<br>2. Añade colinas, curvas e inversiones.<br>3. Pulsa <b>⭘ Cerrar circuito</b> y luego <b>▶ PROBAR</b>.'
      : '1. Ve a <b>Subidas y caídas</b> y pon una <b>Subida de cadena</b>.<br>2. Después una <b>Caída</b>, y luego curvas, colinas e inversiones.<br>3. Pulsa <b>⭘ Cerrar circuito</b> y luego <b>▶ PROBAR</b>.<br><span class="hint">Cualquier pieza puede llevar cadena, frenos, propulsor o lanzador: selecciónala y elige su <b>Equipamiento</b>.</span>', e);
    const r = el('div', '', '', e); r.style.cssText = 'display:flex;gap:8px;margin-top:10px;justify-content:flex-end';
    UI.btn(r, '✨ Ponme un comienzo', 'pri', () => {
      this.pushUndo();
      const P_ = (t, o) => Object.assign(defaultParams(t), o || {});
      d.pieces = launched ? [P_('recta', { len: 45, sys: 'lanz', velLanz: d.type === 'lanzadera' ? 90 : 130 }), P_('colina', { alt: 20 })]
        : [P_('curva', { dir: 'der', ang: 90, rad: 14 }), P_('cadena', { alt: 35 }), P_('caida')];
      this.sel = null; this.rebuild(true); this.focusAll();
    });
  },
  snapshot() { return JSON.stringify({ pieces: this.design.pieces, closed: this.design.closed }); },
  pushUndo() { this.undoS.push(this.snapshot()); if (this.undoS.length > 80) this.undoS.shift(); this.redoS = []; },
  undo() { if (!this.undoS.length) return; this.redoS.push(this.snapshot()); const s = JSON.parse(this.undoS.pop()); Object.assign(this.design, s); this.sel = null; this.rebuild(true); },
  redo() { if (!this.redoS.length) return; this.undoS.push(this.snapshot()); const s = JSON.parse(this.redoS.pop()); Object.assign(this.design, s); this.sel = null; this.rebuild(true); },
  rebuild(final, keepSide) {
    const d = this.design;
    this.tr = buildTrack(d);
    TrackView.build(this.tr, d);
    const key = d.type + d.cars + d.colors.train + d.backwards;
    if (key !== this._trainKey || !TrainView.group) { TrainView.build(this.tr, d); this._trainKey = key; }
    else { TrainView.tr = this.tr; }
    TrainView.place(this.tr.stationLen - 2.5, null, 0.016);
    if (final) World.hideTreesNear(this.tr);
    TrackView.highlight(this.tr, this.sel, this.sel != null && this.tr.underground.includes(this.sel) ? 0xff4040 : null);
    this._lastBuild = performance.now();
    this.refreshEditorUI(keepSide);
    this.saveSoon();
  },
  scheduleRebuild(final) {
    clearTimeout(this._rb);
    const now = performance.now();
    if (final || now - (this._lastBuild || 0) > 110) this.rebuild(final, true);
    else this._rb = setTimeout(() => this.rebuild(false, true), 110);
    if (!final) { clearTimeout(this._rbF); this._rbF = setTimeout(() => World.hideTreesNear(this.tr), 600); }
  },
  addPiece(t, preset) {
    const d = this.design, P = PIECES[t];
    const endIdx = d.pieces.findIndex(p => PIECES[p.t] && PIECES[p.t].end);
    let idx = this.sel != null ? this.sel + 1 : d.pieces.length;
    if (P.end) {
      if (endIdx >= 0) { UI.toast('Ya hay una pieza final. Bórrala para poner otra.'); return; }
      idx = d.pieces.length;
    } else if (endIdx >= 0 && idx > endIdx) idx = endIdx;
    this.pushUndo();
    const p = Object.assign(defaultParams(t), preset || {});
    d.pieces.splice(idx, 0, p);
    if (P.end) d.closed = false;
    this.sel = idx;
    this.rebuild(true);
    this.focusPiece(idx);
    UI.toast('➕ ' + pieceLabel(p), 900);
    if (this.tr.closeFailed && d.closed) UI.toast('Para cerrar el circuito, la vía tiene que acabar sin estar boca abajo', 2200);
  },
  select(i) {
    this.sel = i;
    TrackView.highlight(this.tr, i, i != null && this.tr.underground.includes(i) ? 0xff4040 : null);
    this.refreshEditorUI();
    if (i != null) this.focusPiece(i);
  },
  fillSide() {
    const s = this.side; if (!s) return;
    const i = this.sel, d = this.design;
    const ed = UI.root.querySelector('#editor');
    if (i == null || i >= d.pieces.length) { s.classList.add('hide'); if (ed) ed.classList.remove('ws'); return; }
    s.classList.remove('hide'); s.innerHTML = ''; if (ed) ed.classList.add('ws');
    const hd = el('div', '', '', s); hd.style.cssText = 'display:flex;align-items:center;gap:6px';
    if (i === -1) {
      el('h3', '', '🏁 Estación', hd).style.flex = '1';
      UI.btn(hd, '✕', 'ic', () => this.select(null)).style.cssText = 'width:30px;height:30px;font-size:14px';
      el('div', 'ds', 'Aquí suben y bajan los pasajeros. Mientras la estación esté seleccionada, las piezas nuevas se añaden justo después de ella.', s);
      return;
    }
    const p = d.pieces[i], P = PIECES[p.t];
    el('h3', '', pieceLabel(p), hd).style.flex = '1';
    UI.btn(hd, '✕', 'ic', () => this.select(null)).style.cssText = 'width:30px;height:30px;font-size:14px';
    el('div', 'ds', `Pieza ${i + 1} de ${d.pieces.length}. ${P.desc}`, s);
    let pushed = false, sec = 0;
    const list = pieceParams(p.t), ordered = list.filter(q => q.common).concat(list.filter(q => !q.common));
    for (const q of ordered) {
      if (q.autoHide && p.auto) continue;
      if (q.show && !q.show(p)) continue;
      if (q.common && sec === 0) { sec = 1; el('div', 'sec', '⚙️ Equipamiento', s).style.cssText = 'border:none;margin-top:4px;padding-top:0'; }
      if (!q.common && sec < 2) { sec = 2; el('div', 'sec', '📐 Forma de la pieza', s).style.color = '#7fe8ff'; }
      UI.param(s, q, p[q.k] != null ? p[q.k] : q.def, (v, fin) => {
        if (!pushed) { this.pushUndo(); pushed = true; }
        p[q.k] = v;
        if (q.k === 'sys') delete p.chain;
        if (q.kind !== 'num') { this.rebuild(true); return; }
        this.scheduleRebuild(fin);
      });
    }
    const r = el('div', '', '', s); r.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:10px';
    UI.btn(r, '◀ Anterior', '', () => this.select(Math.max(-1, i - 1)));
    UI.btn(r, 'Siguiente ▶', '', () => this.select(i + 1 < d.pieces.length ? i + 1 : null));
    UI.btn(r, '⧉ Duplicar', '', () => { if (P.end) return; this.pushUndo(); d.pieces.splice(i + 1, 0, JSON.parse(JSON.stringify(p))); this.sel = i + 1; this.rebuild(true); });
    UI.btn(r, '🗑 Borrar', 'del', () => { this.pushUndo(); d.pieces.splice(i, 1); this.sel = d.pieces.length && i > 0 ? i - 1 : null; this.rebuild(true); });
  },
  toggleClose() {
    const d = this.design;
    if (this.tr.ended) { UI.toast('Esta vía termina en una pieza final: el tren irá y volverá marcha atrás. Borra la pieza final para cerrar el circuito.', 3200); return; }
    if (!d.pieces.length) { UI.toast('Añade primero algunas piezas'); return; }
    this.pushUndo(); d.closed = !d.closed; this.rebuild(true);
    if (d.closed && this.tr.closeFailed) UI.toast('No se puede cerrar desde aquí: la vía acaba boca abajo o en vertical. Añade "Nivelar".', 3000);
    else if (d.closed) { UI.toast('Circuito cerrado ✔'); this.focusAll(); }
  },
  focusEnd(instant) {
    const tr = this.tr, p = tr.rider[tr.n - 1];
    Cam.goal.copy(p); Cam.goalDist = 55;
    const t = tr.tan[tr.n - 1]; Cam.theta = Math.atan2(-t.z, -t.x) + 0.9; Cam.phi = 0.42;
    if (instant) { Cam.target.copy(p); Cam.dist = Cam.goalDist; }
  },
  focusPiece(i) {
    const tr = this.tr, r = i === -1 ? [0, 20] : tr.pieceRanges[i]; if (!r || r[1] <= r[0]) return;
    const bb = new THREE.Box3(); for (let k = r[0]; k < r[1]; k++) bb.expandByPoint(tr.rider[k]);
    const c = bb.getCenter(new V3()), sz = bb.getSize(new V3()).length();
    Cam.goal.copy(c); Cam.goalDist = clamp(sz * 1.25 + 22, 25, 400);
  },
  focusAll() {
    const tr = this.tr, bb = new THREE.Box3(); for (let k = 0; k < tr.n; k += 3) bb.expandByPoint(tr.rider[k]);
    Cam.goal.copy(bb.getCenter(new V3())); Cam.goalDist = clamp(bb.getSize(new V3()).length() * 0.95 + 30, 40, 900); Cam.phi = 0.55;
  },
  rideSettings() {
    const d = this.design, T = COASTER_TYPES[d.type];
    UI.modal('Atracción', (b, close) => {
      b.style.width = 'min(460px,92vw)';
      el('div', 'hint', 'Nombre', b);
      const inp = el('input', '', null, b); inp.type = 'text'; inp.value = d.name; inp.maxLength = 28;
      inp.addEventListener('input', () => { d.name = inp.value || 'Sin nombre'; });
      const rb = () => { this._trainKey = null; this.rebuild(true); };
      UI.param(b, { k: 'cars', kind: 'num', label: 'Vagones del tren', min: 1, max: 10, step: 1, unit: '' }, d.cars || T.cars, (v, fin) => { d.cars = v; if (fin) rb(); });
      const sw = (label, key) => {
        el('div', 'hint', label, b).style.marginTop = '6px';
        const w = el('div', 'swatches', '', b);
        for (const c of PALETTE) {
          const s = el('div', 'swc' + (d.colors[key] === c ? ' sel' : ''), '', w); s.style.background = c;
          s.addEventListener('click', () => { Sound.ui(); d.colors[key] = c; w.querySelectorAll('.swc').forEach(x => x.classList.remove('sel')); s.classList.add('sel'); rb(); });
        }
      };
      sw('Color de la vía', 'track'); if (T.track !== 'acero' && T.track !== 'hiper') sw(T.track === 'madera' ? 'Color de la plataforma' : 'Color de la estructura', 'spine');
      sw('Color de los soportes', 'sup'); sw('Color del tren', 'train');
      if (!T.prone) UI.param(b, { k: 'bk', kind: 'tog', label: 'Asientos mirando hacia atrás (marcha atrás)' }, !!d.backwards, v => { d.backwards = v; rb(); });
      if (T.mode === 'lanzadera' || this.tr.ended) UI.param(b, { k: 'ps', kind: 'num', label: 'Pasadas de ida y vuelta', min: 1, max: 5, step: 1, unit: '' }, d.passes || 1, v => { d.passes = v; this.saveSoon(); });
      const r = el('div', '', '', b); r.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:12px';
      UI.btn(r, 'Listo', 'pri', () => { close(); this.rebuild(true); this.buildEditorUI(); });
    }, { sticky: false });
  },
  help() {
    UI.modal('Cómo construir', (b) => {
      b.style.width = 'min(560px,92vw)';
      el('div', '', `
      <p>🧩 <b>Añadir piezas:</b> elige una pestaña abajo (Básicas, Subidas y caídas, Inversiones, Especiales) y toca una pieza. Se pone al final de la vía, o justo detrás de la pieza que tengas seleccionada (lo pone encima de las piezas: "➕ Se añadirá…").</p>
      <p>👆 <b>Editar una pieza:</b> tócala en la barra <b>RECORRIDO</b> de arriba (o directamente en la vía). Se abre un panel a la derecha con sus valores.</p>
      <p>⚙️ <b>Cadena, frenos, propulsor o lanzador:</b> cualquier pieza puede llevarlos. Selecciónala y en <b>Equipamiento</b> elige el que quieras. Ahí también puedes convertirla en <b>túnel</b>.</p>
      <p>🔄 <b>Cámara:</b> arrastra con un dedo para girar y pellizca con dos para acercar y moverte. También tienes los botones de la izquierda.</p>
      <p>⭘ <b>Cerrar circuito:</b> une el final con la estación (con frenos incluidos).</p>
      <p>⟲ <b>Ida y vuelta:</b> en Especiales pon un <i>Pico final</i> o un <i>Lanzador de retorno</i> y el tren volverá marcha atrás.</p>
      <p>▶ <b>Probar:</b> te subes en primera fila. Al terminar ves la emoción, intensidad, náuseas y fuerzas G.</p>`, b).style.cssText = 'font-size:13.5px;line-height:1.4';
    });
  },
  /* ---------------- VIAJE ---------------- */
  tryRide() {
    const tr = this.tr, d = this.design;
    if (!d.pieces.length) { UI.toast('Añade piezas antes de probar'); return; }
    if (!tr.closedLoop && !tr.ended) {
      UI.modal('La vía no está terminada', (b, close) => {
        el('div', '', 'Para montar, cierra el circuito (vuelve a la estación) o termina la vía con una pieza final (Pico final o Lanzador de retorno) para que sea de ida y vuelta.', b).style.cssText = 'max-width:440px;margin-bottom:12px;font-size:14px';
        const r = el('div', '', '', b); r.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap';
        UI.btn(r, 'Cancelar', '', close);
        UI.btn(r, '⟲ Poner pico final', '', () => { close(); this.sel = null; this.addPiece('pico'); });
        UI.btn(r, '⭘ Cerrar y montar', 'pri', () => { close(); this.pushUndo(); d.closed = true; this.rebuild(true); if (this.tr.closedLoop) this.startRide(); else UI.toast('No se puede cerrar: añade "Nivelar" al final', 2500); });
      });
      return;
    }
    this.startRide();
  },
  startRide() {
    this.mode = 'ride'; this.sel = null; TrackView.highlight(this.tr, null);
    if (TrackView.marker) TrackView.marker.visible = false;
    this.sim = new Sim(this.tr, this.design);
    Sound.startRide(this.tr.T.track === 'madera');
    Cam.mode = 'pov'; Cam.chasePos = null; Cam.buildTV(this.tr); Cam.look.yaw = Cam.look.pitch = 0;
    this.endT = null;
    UI.clear();
    const s = UI.screen('ride');
    const hud = el('div', '', '', s); hud.id = 'hud';
    const spd = el('div', 'glass spd', '<div class="v">0</div><div class="u">KM/H</div>', hud);
    const gm = el('div', 'glass gm', '', hud);
    gm.innerHTML = `<div>Fuerza G <b class="gv">1,0</b></div><div class="bar"><i class="gb"></i></div><div>Altura <b class="h">0</b> m · Lateral <b class="gl">0</b></div>`;
    this.hud = { v: spd.querySelector('.v'), gv: gm.querySelector('.gv'), gb: gm.querySelector('.gb'), h: gm.querySelector('.h'), gl: gm.querySelector('.gl') };
    const rb = el('div', '', '', s); rb.id = 'ridebtns';
    const names = { pov: '👀 Primera fila', chase: '🚁 Persecución', tv: '🎥 Cámaras', libre: '🖐 Libre' };
    const cb = UI.btn(rb, names.pov, '', () => { const i = (this.camModes.indexOf(Cam.mode) + 1) % this.camModes.length; Cam.mode = this.camModes[i]; cb.innerHTML = names[Cam.mode]; Cam.chasePos = null; if (Cam.mode === 'libre') { Cam.goalDist = Cam.dist = 40; } });
    UI.btn(rb, World.night ? '☀️' : '🌙', 'ic', e => { World.setNight(!World.night); e.currentTarget.innerHTML = World.night ? '☀️' : '🌙'; });
    UI.btn(rb, '✕', 'ic', () => this.exitRide());
    if (this.design.backwards) UI.toast('¡Asientos mirando hacia atrás!', 2000);
  },
  exitRide() {
    Sound.stopRide();
    if (this.fromMenu) { this.fromMenu = false; this.showMenu(); return; }
    this.mode = 'editor'; Cam.mode = 'orbit'; this.sim = null;
    TrainView.place(this.tr.stationLen - 2.5, null, 0.016);
    if (TrackView.marker) TrackView.marker.visible = true;
    this.buildEditorUI();
  },
  results() {
    const sim = this.sim, tr = this.tr, st = sim.stats, R = rateRide(tr, st, sim.failed), d = this.design;
    if (!d.example && !sim.failed) { d.best = Math.max(d.best || 0, R.E); this.saveNow(); }
    Sound.ok();
    UI.modal('', (b, close) => {
      el('div', '', `<div style="display:flex;align-items:center;gap:12px"><div style="flex:1"><div style="font-size:20px;font-weight:900">${escapeHtml(d.name)}</div><div class="hint">${COASTER_TYPES[d.type].name}</div></div><div class="stars">${starStr(R.stars)}</div></div>`, b);
      const bar = (name, x, col) => el('div', 'rbar', `<span>${name}</span><div class="bar"><i style="width:${x * 10}%;background:${col}"></i></div><b>${fmt(x, 1)} · ${rateLabel(x)}</b>`, b);
      bar('Emoción', R.E, 'linear-gradient(90deg,#00e0a0,#36e0ff)'); bar('Intensidad', R.I, 'linear-gradient(90deg,#ffd000,#ff6a00)'); bar('Náuseas', R.N, 'linear-gradient(90deg,#b4ff6a,#2bd46b)');
      const g = el('div', 'grid', '', b);
      const it = (k, v) => el('div', '', `${k}<b>${v}</b>`, g);
      it('Vel. máxima', fmt(st.maxV * 3.6) + ' km/h'); it('Altura máx.', fmt(tr.maxHeight) + ' m'); it('Mayor caída', fmt(tr.maxDrop) + ' m'); it('Longitud', fmt(tr.length) + ' m');
      it('G máxima', fmt(st.maxG, 1) + ' G'); it('G mínima', fmt(st.minG, 1) + ' G'); it('G lateral', fmt(st.maxLat, 1) + ' G'); it('Inversiones', tr.inv);
      it('Airtime', fmt(st.air, 1) + ' s'); it('Duración', fmt(st.dur) + ' s'); it('Caídas', tr.drops); it('Pasadas', sim.passes);
      for (const w of R.warn) el('div', 'wn', '⚠ ' + w, b);
      if (!R.warn.length) el('div', 'hint', R.E > 7 ? '¡Los pasajeros salen encantados y quieren repetir!' : 'Añade más caídas, airtime o inversiones para subir la emoción.', b);
      const r = el('div', '', '', b); r.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap';
      UI.btn(r, '🔁 Repetir', '', () => { close(); this.startRide(); });
      if (this.fromMenu) UI.btn(r, '🏠 Menú', 'pri', () => { close(); this.fromMenu = false; this.showMenu(); });
      else UI.btn(r, '🛠 Volver al editor', 'pri', () => { close(); this.exitRide(); });
    }, { cls: 'res', sticky: true });
  },
  /* ---------------- bucle ---------------- */
  update(dt) {
    if (this.mode === 'park') { Game.update(dt); World.update(dt, Game.cam.target); return; }
    let focus = null;
    TrainView.setPov(this.mode === 'ride' && Cam.mode === 'pov');
    if (this.mode === 'editor') {
      Cam.orbitUpdate(dt); focus = Cam.target;
      TrackView.update(dt, this.tr.T.chain);
    } else if ((this.mode === 'ride' || this.mode === 'menu') && this.sim) {
      const sim = this.sim, sub = Math.ceil(dt / (1 / 240));
      for (let i = 0; i < sub; i++) sim.step(dt / sub);
      TrainView.place(sim.s, sim, dt);
      Cam.ride(dt, sim, this.tr);
      focus = Cam.mode === 'tv' ? Cam.tvTarget : World.camera.position;
      TrackView.update(dt, sim.onChain ? Math.abs(sim.v) : 0);
      if (this.mode === 'ride') {
        Sound.updateRide(sim, dt, Cam.mode !== 'pov');
        const h = this.hud;
        h.v.textContent = Math.round(Math.abs(sim.v) * 3.6);
        h.gv.textContent = fmt(sim.gV, 1); h.gb.style.width = clamp((sim.gV + 1.5) / 7.5 * 100, 2, 100) + '%';
        h.h.textContent = Math.round(Cam.f.rider.y); h.gl.textContent = fmt(Math.abs(sim.gL), 1);
        for (const ev of sim.events.splice(0)) {
          if (ev === 'atasco') UI.toast('¡El tren se ha quedado atascado! 😱', 2500, true);
          if (ev === 'pasada') UI.toast('¡Otra vez! 🔁', 1500, true);
        }
        if (sim.state === 'fin' && this.endT == null) this.endT = 1.4;
        if (this.endT != null) { this.endT -= dt; if (this.endT <= 0 && this.endT > -1) { this.endT = -9; this.results(); } }
      } else {
        sim.events.length = 0;
        if (sim.state === 'fin') { this.menuWait = (this.menuWait || 0) + dt; if (this.menuWait > 2) { this.menuWait = 0; this.sim = new Sim(this.tr, this.design); this.sim.timer = 0.4; } }
        if (World.t - (this._demoT || 0) > 9 && Cam.mode === 'tv') { this._demoT = World.t; }
      }
    }
    World.update(dt, focus || Cam.target);
  }
};

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function starStr(n) { let s = ''; for (let i = 1; i <= 5; i++) s += n >= i ? '★' : n >= i - 0.5 ? '<span style="position:relative;display:inline-block">☆<span style="position:absolute;left:0;top:0;width:50%;overflow:hidden">★</span></span>' : '☆'; return s; }
function typeIcon(k) {
  const paths = {
    acero: 'M5 70 C25 70 30 20 50 20 C70 20 70 55 55 55 C40 55 45 30 65 30 C85 30 90 70 115 70',
    madera: 'M5 70 L25 70 L40 20 L55 60 L70 35 L85 62 L100 45 L115 70',
    invertida: 'M5 30 C30 30 35 75 55 75 C75 75 75 40 60 40 C45 40 50 70 75 70 C95 70 100 30 115 30',
    voladora: 'M5 25 C30 25 40 70 60 70 C80 70 85 25 115 25',
    hiper: 'M5 75 L20 75 L40 5 L60 75 L80 30 L100 75 L115 75',
    lanzada: 'M5 75 L45 75 C55 75 58 5 65 5 C72 5 75 75 85 75 L115 75',
    lanzadera: 'M5 75 L30 75 C45 75 45 30 60 30 C75 30 75 75 90 75 L105 75 L112 5'
  };
  return `<svg width="120" height="80" viewBox="0 0 120 80"><path d="${paths[k]}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

window.SuperThemePark = App;
if (document.readyState === 'complete') App.init(); else window.addEventListener('load', () => App.init());
