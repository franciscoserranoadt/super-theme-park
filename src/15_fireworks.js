/* ===================== Fuegos artificiales ===================== */
const FW_TYPES = [['peonia', 'Peonía'], ['crisantemo', 'Crisantemo'], ['palmera', 'Palmera dorada'], ['anillo', 'Anillo'], ['corazon', 'Corazón'], ['sauce', 'Sauce llorón'], ['estrobo', 'Destellos'], ['cometa', 'Cometas']];
const FW_COLORS = [['#ff2d55', 'Rojo'], ['#ffd60a', 'Oro'], ['#30d158', 'Verde'], ['#0a84ff', 'Azul'], ['#bf5af2', 'Violeta'], ['#ffffff', 'Blanco'], ['#ff9f0a', 'Naranja'], ['#64d2ff', 'Cian']];
const Fireworks = {
  MAX: 9000,
  init(parent) {
    const n = this.MAX;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.drag = new Float32Array(n); this.grav = new Float32Array(n); this.kind = new Uint8Array(n); this.base = new Float32Array(n * 3);
    this.free = []; for (let i = n - 1; i >= 0; i--) this.free.push(i);
    this.shells = [];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
        void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * 300.0 / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d,d)*4.0; if (r > 1.0) discard; float k = exp(-r*6.0); gl_FragColor = vec4(vC * k * vA * 1.6, k * vA); }`
    });
    this.points = new THREE.Points(geo, mat); this.points.frustumCulled = false; this.points.renderOrder = 8;
    parent.add(this.points);
    this.flash = 0; this.show = null;
  },
  spawn(x, y, z, vx, vy, vz, color, life, size, drag, grav, kind) {
    const i = this.free.pop(); if (i == null) return -1;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.base[i * 3] = color.r; this.base[i * 3 + 1] = color.g; this.base[i * 3 + 2] = color.b;
    this.life[i] = life; this.max[i] = life; this.size[i] = size; this.drag[i] = drag; this.grav[i] = grav; this.kind[i] = kind || 0;
    return i;
  },
  launch(x, z, type, colors) {
    const c = colors && colors.length ? colors : FW_COLORS.map(q => q[0]);
    const col = new THREE.Color(c[Math.random() * c.length | 0]), col2 = new THREE.Color(c[Math.random() * c.length | 0]);
    const h = 55 + Math.random() * 45;
    const vy = Math.sqrt(2 * 9.8 * h);
    this.shells.push({ x, y: 1, z, vx: (Math.random() - 0.5) * 4, vy, vz: (Math.random() - 0.5) * 4, type: type || 'peonia', col, col2, t: 0 });
    if (typeof Sound !== 'undefined') Sound.click(220, 0.25, 0.05, 'sawtooth');
  },
  burst(s) {
    const R = Math.random, P = (vx, vy, vz, col, life, size, drag, grav, kind) => this.spawn(s.x, s.y, s.z, vx, vy, vz, col, life, size, drag, grav, kind);
    const sp = 16 + R() * 10;
    const gold = new THREE.Color('#ffc46b');
    const sph = (n, f) => { for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - u * u); f(Math.cos(a) * r, u, Math.sin(a) * r, i); } };
    switch (s.type) {
      case 'peonia': sph(160, (x, y, z, i) => P(x * sp, y * sp, z * sp, i % 2 ? s.col : s.col2, 1.6 + R() * 0.6, 1.0, 1.6, 3)); break;
      case 'crisantemo': sph(130, (x, y, z) => P(x * sp, y * sp, z * sp, s.col, 2.2 + R() * 0.5, 0.9, 1.4, 3, 1)); break;
      case 'palmera': for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; for (let k = 0; k < 14; k++) P(Math.cos(a) * sp * (0.6 + k * 0.03), sp * 0.5 + k * 0.4, Math.sin(a) * sp * (0.6 + k * 0.03), gold, 3.2, 1.3, 0.9, 5, 1); } break;
      case 'anillo': { const ax = new V3(R() - 0.5, R(), R() - 0.5).normalize(), b1 = new V3().crossVectors(ax, new V3(1, 0, 0)).normalize(), b2 = new V3().crossVectors(ax, b1); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; const d = b1.clone().multiplyScalar(Math.cos(a)).addScaledVector(b2, Math.sin(a)); P(d.x * sp, d.y * sp, d.z * sp, s.col, 1.8, 1.0, 1.2, 2.5); } sph(30, (x, y, z) => P(x * 5, y * 5, z * 5, s.col2, 1.2, 0.8, 2, 3)); break; }
      case 'corazon': { const yaw = R() * TAU; for (let i = 0; i < 110; i++) { const t = i / 110 * TAU; const hx = 16 * Math.pow(Math.sin(t), 3) / 16, hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16; P(Math.cos(yaw) * hx * sp, hy * sp, Math.sin(yaw) * hx * sp, new THREE.Color('#ff2d75'), 2.0, 1.1, 1.5, 1.5); } break; }
      case 'sauce': sph(140, (x, y, z) => P(x * sp * 0.8, y * sp * 0.8 + 3, z * sp * 0.8, gold, 4.5 + R(), 0.9, 1.0, 6, 1)); break;
      case 'estrobo': sph(120, (x, y, z) => P(x * sp, y * sp, z * sp, new THREE.Color('#ffffff'), 2.2, 0.8, 1.5, 3, 2)); break;
      case 'cometa': for (let i = 0; i < 14; i++) { const a = R() * TAU, u = R(); P(Math.cos(a) * sp, 4 + u * sp, Math.sin(a) * sp, s.col, 2.8, 1.4, 0.6, 7, 1); } break;
    }
    this.flash = Math.min(0.35, this.flash + 0.12);
    if (typeof Sound !== 'undefined') Sound.boom(Game.cam ? Math.hypot(s.x - World.camera.position.x, s.z - World.camera.position.z) : 200);
  },
  startShow(cfg, launchers) {
    if (!launchers.length) return false;
    this.show = { cfg, launchers, t: 0, next: 0 };
    return true;
  },
  update(dt) {
    // programa
    const sh = this.show;
    if (sh) {
      sh.t += dt; sh.next -= dt;
      const dur = sh.cfg.dur || 60, rate = sh.cfg.rate || 2;
      if (sh.next <= 0 && sh.t < dur) {
        const finale = sh.t > dur - 8 ? 3 : 1;
        sh.next = 1 / (rate * finale) * (0.5 + Math.random());
        const L = sh.launchers[Math.random() * sh.launchers.length | 0];
        const types = sh.cfg.types && sh.cfg.types.length ? sh.cfg.types : FW_TYPES.map(q => q[0]);
        this.launch(L.x + (Math.random() - 0.5) * 3, L.z + (Math.random() - 0.5) * 3, types[Math.random() * types.length | 0], sh.cfg.colors);
      }
      if (sh.t > dur + 6) this.show = null;
    }
    // cohetes subiendo
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += dt; s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (Math.random() < 0.8) this.spawn(s.x, s.y, s.z, (Math.random() - 0.5) * 1.5, -2, (Math.random() - 0.5) * 1.5, new THREE.Color(1, 0.75, 0.45), 0.5, 0.45, 2, 1);
      if (s.vy < 3) { this.burst(s); this.shells.splice(i, 1); }
    }
    // partículas
    const n = this.MAX, P = this.pos, V = this.vel, C = this.col, B = this.base;
    let alive = 0;
    for (let i = 0; i < n; i++) {
      if (this.life[i] <= 0) { if (this.alpha[i] !== 0) { this.alpha[i] = 0; } continue; }
      alive++;
      this.life[i] -= dt;
      const dr = Math.exp(-this.drag[i] * dt);
      V[i * 3] *= dr; V[i * 3 + 1] = V[i * 3 + 1] * dr - this.grav[i] * dt; V[i * 3 + 2] *= dr;
      P[i * 3] += V[i * 3] * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; P[i * 3 + 2] += V[i * 3 + 2] * dt;
      const f = this.life[i] / this.max[i];
      let a = Math.min(1, f * 2.2);
      if (this.kind[i] === 2) a *= Math.random() < 0.5 ? 1 : 0.1;
      if (this.kind[i] === 1 && Math.random() < 0.25 && f > 0.25) this.spawn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], 0, -0.5, 0, new THREE.Color(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]).multiplyScalar(0.6), 0.6, 0.5, 3, 2, 0);
      this.alpha[i] = a;
      const heat = Math.max(0, f - 0.85) * 4;
      C[i * 3] = B[i * 3] + heat * 0.5; C[i * 3 + 1] = B[i * 3 + 1] + heat * 0.5; C[i * 3 + 2] = B[i * 3 + 2] + heat * 0.5;
      if (this.life[i] <= 0) { this.alpha[i] = 0; this.free.push(i); }
    }
    const g = this.points.geometry;
    if (alive || this._wasAlive) { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.attributes.alpha.needsUpdate = true; g.attributes.size.needsUpdate = true; }
    this._wasAlive = alive > 0;
    this.flash *= Math.exp(-dt * 5);
    if (World.post) World.post.comp.uniforms.flash.value = 0;
  }
};
