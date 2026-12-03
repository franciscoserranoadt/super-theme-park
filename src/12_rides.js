/* ===================== Atracciones (modelos 3D animados) ===================== */
const RM = {
  c: {},
  m(c, metal, rough) { const k = 'm' + c + metal + rough; return this.c[k] || (this.c[k] = new THREE.MeshStandardMaterial({ color: c, metalness: metal == null ? 0.5 : metal, roughness: rough == null ? 0.4 : rough })); },
  p(c) { const k = 'p' + c; return this.c[k] || (this.c[k] = new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 })); },
  t(tex, c) { const k = 't' + tex.uuid + (c || ''); return this.c[k] || (this.c[k] = new THREE.MeshStandardMaterial({ map: tex, color: c || 0xffffff, roughness: 0.55, metalness: 0.1 })); },
  glass() { return this.c.glass || (this.c.glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, metalness: 0.1, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.45, envMapIntensity: 2 })); },
  glow(c, k) { const key = 'g' + c + (k || 5); return this.c[key] || (this.c[key] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k || 5), toneMapped: false })); },
  people() { return this.c.ppl || (this.c.ppl = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); }
};
function add(parent, geo, mat, x, y, z, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function gbMesh(parent, gb, mat, shadow = true) { if (!gb.vc) return null; const m = new THREE.Mesh(gb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
// bombillas que se encienden de noche
let BULBS = null; // si no es null, las bombillas creadas se recogen aquí (iluminación configurable)
function bulbs(parent, pts, color, r) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r || 0.16, 6, 4), RM.c.bulbMat || (RM.c.bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), pts.length);
  const mm = new THREE.Matrix4(), c = new THREE.Color(color || 0xffd27a).multiplyScalar(5);
  pts.forEach((p, i) => { mm.makeTranslation(p[0], p[1], p[2]); m.setMatrixAt(i, mm); m.setColorAt(i, c); });
  m.userData.base = new THREE.Color(color || 0xffd27a); m.frustumCulled = false; parent.add(m);
  m.visible = World.night; m.userData.night = true;
  if (BULBS) BULBS.push(m); else World.nightObjs.push(m);
  return m;
}
const LIGHT_FX = [['fija', 'Fija'], ['parpadeo', 'Parpadeo'], ['persecucion', 'Persecución'], ['arcoiris', 'Arcoíris'], ['respirar', 'Respirar'], ['destellos', 'Destellos']];
const LIGHT_MODES = [['auto', '🌙 Solo de noche'], ['siempre', '☀️ Siempre'], ['off', '⚫ Apagadas']];
const LIGHT_COLORS = ['orig', '#ffd27a', '#ffffff', '#ff2d55', '#ff9f0a', '#ffd60a', '#30d158', '#64d2ff', '#0a84ff', '#bf5af2', '#ff4fd8'];
class LightCtl {
  constructor(meshes, cfg) {
    this.meshes = meshes.filter(Boolean);
    this.cfg = Object.assign({ mode: 'auto', color: 'orig', fx: 'fija', speed: 1 }, cfg || {});
    for (const m of this.meshes) { if (!m.userData.base) { const c = new THREE.Color(); m.getColorAt(0, c); m.userData.base = c.multiplyScalar(0.2); } m.userData.orig = Float32Array.from(m.instanceColor.array); }
    this.dirty = true; this.acc = 0;
  }
  set(cfg) { Object.assign(this.cfg, cfg); this.dirty = true; }
  update(dt, t) {
    const c = this.cfg, on = c.mode === 'siempre' || (c.mode === 'auto' && World.night);
    for (const m of this.meshes) m.visible = on;
    if (!on) return;
    this.acc += dt;
    if (!this.dirty && (c.fx === 'fija' || this.acc < 1 / 30)) return;
    this.acc = 0; this.dirty = false;
    const col = new THREE.Color(), fix = c.color !== 'orig' ? new THREE.Color(c.color) : null, sp = c.speed || 1;
    for (const m of this.meshes) {
      const n = m.count, o = m.userData.orig, a = m.instanceColor.array;
      for (let i = 0; i < n; i++) {
        let k = 1;
        if (fix) col.copy(fix).multiplyScalar(5); else col.setRGB(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]);
        const u = i / Math.max(1, n);
        switch (c.fx) {
          case 'parpadeo': k = ((Math.floor(t * 2.5 * sp) + i) % 2) ? 1 : 0.08; break;
          case 'persecucion': k = Math.sin(TAU * (u * 8 - t * 0.8 * sp)) > 0.2 ? 1 : 0.1; break;
          case 'arcoiris': col.setHSL((u * 2 + t * 0.15 * sp) % 1, 1, 0.55).multiplyScalar(5); break;
          case 'respirar': k = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.2 * sp)); break;
          case 'destellos': k = hash2(i, Math.floor(t * 8 * sp)) > 0.75 ? 1.4 : 0.15; break;
        }
        a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k;
      }
      m.instanceColor.needsUpdate = true;
    }
  }
}
// figura de pasajero (sentado) en un GB con colores
function figure(gb, x, y, z, ry, seated = true) {
  const r = Math.random;
  const M = (geo, tx, ty, tz) => { const m = new THREE.Matrix4().makeRotationY(ry || 0); m.setPosition(x, y, z); m.multiply(new THREE.Matrix4().makeTranslation(tx, ty, tz)); gb.geo(geo, m); };
  gb.color(SHIRT[r() * SHIRT.length | 0]); M(new THREE.CylinderGeometry(0.17, 0.19, 0.55, 8), 0, 0.28, 0);
  gb.color(SKIN[r() * SKIN.length | 0]); M(new THREE.SphereGeometry(0.13, 10, 8), 0, 0.72, 0);
  gb.color(HAIR[r() * HAIR.length | 0]); M(new THREE.SphereGeometry(0.14, 10, 5, 0, TAU, 0, Math.PI * 0.5), 0, 0.75, -0.02);
  gb.color(0x283593); if (seated) { M(new THREE.BoxGeometry(0.3, 0.14, 0.42), 0, 0.02, 0.18); M(new THREE.BoxGeometry(0.28, 0.4, 0.12), 0, -0.2, 0.36); }
  else M(new THREE.BoxGeometry(0.3, 0.6, 0.16), 0, -0.3, 0);
}
function ridersMesh(parent, fn) { const g = new GB(true); fn(g); const m = gbMesh(parent, g, RM.people(), false); if (m) m.userData.riders = true; return m; }
function ring(n, r, y, f) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + (f || 0); o.push([Math.cos(a) * r, y, Math.sin(a) * r, a]); } return o; }
function stripesTex(a, b, n, vertical) { return Tex.canvas(256, 256, (x, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? b : a; if (vertical) x.fillRect(0, i * h / n, w, h / n + 1); else x.fillRect(i * w / n, 0, w / n + 1, h); } }); }
function signTex(text, bg, fg, w, h) { return Tex.text([[text, Math.min(110, (w || 512) / Math.max(6, text.length) * 1.5)]], w || 512, h || 128, bg || ['#ff3d7f', '#7a1fa2'], fg || '#fff'); }
function swingAngle(k, t, amp, per) { return amp * k * Math.sin(TAU * t / per); }

/* ---------- Catálogo ---------- */
const RIDES = {
  noria: {
    name: 'Noria clásica', cat: 'suaves', size: [7, 3], cost: 18000, price: 4, cap: 32, cycle: 60, E: 2.6, I: 0.8, N: 0.3,
    desc: 'La rueda de toda la vida, con góndolas que se balancean y miles de bombillas.', insp: 'Wiener Riesenrad (Viena)',
    build(g) {
      const H = 15.5, R = 12.5;
      const legs = new GB();
      for (const z of [-2.4, 2.4]) { legs.cyl(new V3(-8, 0, z * 1.6), new V3(0, H, z * 0.45), 0.35, 8); legs.cyl(new V3(8, 0, z * 1.6), new V3(0, H, z * 0.45), 0.35, 8); legs.cyl(new V3(-5, 6, z * 1.25), new V3(5, 6, z * 1.25), 0.2, 6); }
      legs.cyl(new V3(0, H, -1.6), new V3(0, H, 1.6), 0.55, 12);
      gbMesh(g, legs, RM.m(0xf4f4f4, 0.6, 0.3));
      const wheel = new THREE.Group(); wheel.position.y = H; g.add(wheel);
      const wg = new GB();
      for (const z of [-0.9, 0.9]) {
        const rr = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU; rr.push({ c: new V3(Math.cos(a) * R, Math.sin(a) * R, z), r: new V3(Math.cos(a), Math.sin(a), 0), u: new V3(0, 0, 1), s: i }); }
        wg.tube(rr, 0, 0, 0.22, 6, false);
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 0.5) / 16 * TAU; wg.cyl(new V3(0, 0, z), new V3(Math.cos(a) * R, Math.sin(a) * R, z), 0.08, 4); wg.cyl(new V3(Math.cos(a) * R, Math.sin(a) * R, z), new V3(Math.cos(b) * R * 0.7, Math.sin(b) * R * 0.7, z), 0.05, 4); }
      }
      gbMesh(wheel, wg, RM.m(0xe0283c, 0.5, 0.35));
      const cabs = [];
      const cols = [0xffcc00, 0x29b6f6, 0x66bb6a, 0xab47bc, 0xff7043, 0xef5350, 0x26c6da, 0xffffff];
      const cg = new GB(); cg.geo(new THREE.CylinderGeometry(1.05, 1.15, 1.3, 12, 1, true).translate(0, -2.1, 0)); cg.geo(new THREE.CylinderGeometry(1.15, 1.15, 0.12, 12).translate(0, -2.75, 0)); cg.geo(new THREE.ConeGeometry(1.3, 0.7, 12).translate(0, -0.9, 0)); cg.cyl(new V3(0, -1.2, 0), new V3(0, 0, 0), 0.05, 4);
      const cgeo = cg.build();
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU, c = new THREE.Group(); c.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
        add(c, cgeo, RM.m(cols[i % 8], 0.3, 0.4)).material.side = THREE.DoubleSide;
        ridersMesh(c, gb => { figure(gb, -0.4, -2.65, 0, Math.PI / 2); figure(gb, 0.4, -2.65, 0, -Math.PI / 2); });
        wheel.add(c); cabs.push(c);
      }
      const pts = []; for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; pts.push([Math.cos(a) * R, Math.sin(a) * R, 1.1]); }
      for (let i = 0; i < 16; i++) for (let k = 1; k < 5; k++) { const a = i / 16 * TAU; pts.push([Math.cos(a) * R * k / 5, Math.sin(a) * R * k / 5, 1.0]); }
      bulbs(wheel, pts, 0xffd27a);
      return { anim(dt, k) { wheel.rotation.z += dt * 0.14 * k; for (const c of cabs) c.rotation.z = -wheel.rotation.z; } };
    }
  },
  noria_gigante: {
    name: 'Ojo del Parque', cat: 'suaves', size: [17, 5], cost: 65000, price: 9, cap: 80, cycle: 120, E: 3.8, I: 0.6, N: 0.2,
    desc: 'Noria gigante de 64 m con cápsulas de cristal sujeta por un solo lado.', insp: 'London Eye (Londres)',
    build(g) {
      const R = 30, H = 33.5;
      const st = new GB();
      st.cyl(new V3(-14, 0, -8), new V3(0, H, -2.2), 0.9, 12, 0.6); st.cyl(new V3(14, 0, -8), new V3(0, H, -2.2), 0.9, 12, 0.6);
      st.cyl(new V3(0, H, -2.4), new V3(0, H, 2.4), 1.3, 16);
      for (let k = 1; k < 5; k++) st.cyl(new V3(-14 + k * 2.8, k * H / 5, -8 + k * 1.16), new V3(14 - k * 2.8, k * H / 5, -8 + k * 1.16), 0.15, 5);
      gbMesh(g, st, RM.m(0xf5f7fa, 0.7, 0.25));
      const wheel = new THREE.Group(); wheel.position.y = H; g.add(wheel);
      const wg = new GB();
      const ringT = (rad, z, r) => { const rr = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU; rr.push({ c: new V3(Math.cos(a) * rad, Math.sin(a) * rad, z), r: new V3(Math.cos(a), Math.sin(a), 0), u: new V3(0, 0, 1), s: i }); } wg.tube(rr, 0, 0, r, 6, false); };
      ringT(R, 0, 0.35); ringT(R - 2.2, 1.1, 0.22); ringT(R - 2.2, -1.1, 0.22);
      for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, b = (i + 1) / 64 * TAU; const p = new V3(Math.cos(a) * R, Math.sin(a) * R, 0); for (const z of [-1.1, 1.1]) wg.cyl(p, new V3(Math.cos(b) * (R - 2.2), Math.sin(b) * (R - 2.2), z), 0.07, 4); }
      for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; for (const z of [-1.8, 1.8]) wg.cyl(new V3(0, 0, z), new V3(Math.cos(a) * (R - 2.2), Math.sin(a) * (R - 2.2), z * 0.6), 0.035, 3); }
      gbMesh(wheel, wg, RM.m(0xf5f7fa, 0.7, 0.25));
      const capGeo = new THREE.SphereGeometry(1, 20, 12).scale(1.6, 1.5, 3.6);
      const caps = [];
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * TAU, c = new THREE.Group(); c.position.set(Math.cos(a) * (R + 1.8), Math.sin(a) * (R + 1.8), 0);
        add(c, capGeo, RM.glass(), 0, 0, 0, false);
        add(c, new THREE.CylinderGeometry(1.55, 1.55, 0.15, 16).scale(1, 1, 2.2), RM.m(0xdddddd, 0.6, 0.3), 0, -0.6, 0);
        ridersMesh(c, gb => { for (let q = 0; q < 4; q++) figure(gb, (q % 2 - 0.5) * 1.2, -0.55, (q < 2 ? -1 : 1) * 1.2, q * 1.6, false); });
        wheel.add(c); caps.push(c);
      }
      const pts = []; for (let i = 0; i < 160; i++) { const a = i / 160 * TAU; pts.push([Math.cos(a) * R, Math.sin(a) * R, 0.5]); }
      bulbs(wheel, pts, 0x8fd4ff, 0.2);
      return { anim(dt, k) { wheel.rotation.z += dt * 0.035 * Math.max(0.3, k); for (const c of caps) c.rotation.z = -wheel.rotation.z; } };
    }
  },
  tiovivo: {
    name: 'Tiovivo veneciano', cat: 'infantiles', size: [4, 4], cost: 9000, price: 3, cap: 24, cycle: 45, E: 2.0, I: 0.6, N: 0.4,
    desc: 'Carrusel de caballitos que suben y bajan, con espejos y luces doradas.', insp: 'carruseles venecianos clásicos',
    build(g) {
      add(g, new THREE.CylinderGeometry(7.4, 7.8, 0.9, 40), RM.m(0xf4e2c1, 0.1, 0.6), 0, 0.45, 0);
      const top = new THREE.Group(); g.add(top);
      add(top, new THREE.CylinderGeometry(7.2, 7.2, 0.25, 40), RM.m(0x8d1b2a, 0.2, 0.5), 0, 1.0, 0);
      const roofT = stripesTex('#e53935', '#fff3e0', 16);
      add(top, new THREE.ConeGeometry(8, 3.6, 32, 1, true), RM.t(roofT), 0, 8.3, 0).material.side = THREE.DoubleSide;
      add(top, new THREE.CylinderGeometry(8, 8, 0.9, 32, 1, true), RM.m(0xffd54f, 0.6, 0.3), 0, 6.2, 0).material.side = THREE.DoubleSide;
      add(top, new THREE.CylinderGeometry(1.1, 1.1, 6, 16), RM.t(Tex.stripes('#ffd54f', '#e53935', 12)), 0, 3.6, 0);
      add(top, new THREE.SphereGeometry(0.6, 12, 8), RM.m(0xffd54f, 0.9, 0.2), 0, 10.4, 0);
      const horseG = new GB();
      horseG.box(new V3(0, 0, 0), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.45, 0.55, 1.3);
      horseG.box(new V3(0, 0.45, 0.6), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.3, 0.75, 0.32);
      horseG.box(new V3(0, 0.75, 0.82), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.28, 0.3, 0.45);
      for (const lz of [-0.45, 0.45]) for (const lx of [-0.15, 0.15]) horseG.box(new V3(lx, -0.55, lz), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.09, 0.6, 0.09);
      const hgeo = horseG.build();
      const horses = new THREE.InstancedMesh(hgeo, RM.m(0xffffff, 0.3, 0.35), 24);
      const poles = new GB(), slots = [];
      [5.6, 3.6].forEach((rr, ri) => ring(12, rr, 0, ri * 0.26).forEach(p => { slots.push(p); poles.cyl(new V3(p[0], 1, p[2]), new V3(p[0], 6, p[2]), 0.05, 5); }));
      gbMesh(top, poles, RM.m(0xffd54f, 0.9, 0.2));
      const c = new THREE.Color(), hc = [0xffffff, 0x3e2723, 0xd7ccc8, 0x212121, 0xffe0b2];
      slots.forEach((p, i) => horses.setColorAt(i, c.set(hc[i % 5])));
      horses.castShadow = true; top.add(horses);
      const riders = new THREE.InstancedMesh((() => { const gb = new GB(true); figure(gb, 0, 0, 0, 0); return gb.build(); })(), RM.people(), 24);
      riders.userData.riders = true; top.add(riders);
      const L = []; for (const p of ring(48, 7.9, 6.7)) L.push([p[0], p[1], p[2]]);
      bulbs(top, L, 0xfff0b0, 0.13);
      const m = new THREE.Matrix4();
      return {
        anim(dt, k, t) {
          top.rotation.y += dt * 0.55 * k;
          slots.forEach((p, i) => {
            const y = 2.6 + Math.sin(t * 2.2 + i * 1.3) * 0.45 * k;
            m.makeRotationY(-p[3]).setPosition(p[0], y, p[2]); horses.setMatrixAt(i, m);
            m.makeRotationY(-p[3]).setPosition(p[0], y + 0.15, p[2]); riders.setMatrixAt(i, m);
          });
          horses.instanceMatrix.needsUpdate = true; riders.instanceMatrix.needsUpdate = true;
        }
      };
    }
  },
  torre_caida: {
    name: 'Torre de caída libre', cat: 'intensas', size: [3, 3], cost: 46000, price: 6, cap: 16, cycle: 34, E: 6.4, I: 7.6, N: 3.0,
    desc: 'Te sube a 70 metros… y te deja caer a más de 100 km/h.', insp: 'Hurakan Condor (PortAventura)',
    build(g) {
      const H = 72;
      add(g, new THREE.CylinderGeometry(3.6, 4, 1.2, 24), RM.m(0x37474f, 0.3, 0.7), 0, 0.6, 0);
      const tw = new GB(); tw.cyl(new V3(0, 0, 0), new V3(0, H, 0), 1.5, 16, 1.2);
      gbMesh(g, tw, RM.t(stripesTex('#263238', '#ff5252', 30, true)));
      add(g, new THREE.CylinderGeometry(2.6, 1.6, 4, 16), RM.m(0xff5252, 0.5, 0.35), 0, H + 1.5, 0);
      add(g, new THREE.ConeGeometry(1, 3, 12), RM.m(0xffeb3b, 0.6, 0.3), 0, H + 5, 0);
      const car = new THREE.Group(); g.add(car);
      add(car, new THREE.TorusGeometry(2.6, 0.55, 10, 32).rotateX(Math.PI / 2), RM.m(0xffeb3b, 0.5, 0.35));
      const seats = new GB(); for (const p of ring(16, 3.3, 0)) seats.box(new V3(p[0], 0.2, p[2]), new V3(-Math.sin(p[3]), 0, Math.cos(p[3])), new V3(0, 1, 0), new V3(Math.cos(p[3]), 0, Math.sin(p[3])), 0.55, 1.2, 0.2);
      gbMesh(car, seats, RM.m(0x212121, 0.4, 0.6));
      ridersMesh(car, gb => { for (const p of ring(16, 3.7, -0.6)) figure(gb, p[0], p[1], p[2], -p[3] + Math.PI / 2); });
      const L = []; for (let i = 0; i < 36; i++) L.push([0, 2 + i * 2, 1.45], [0, 2 + i * 2, -1.45]);
      bulbs(g, L, 0xff4081, 0.25);
      return {
        anim(dt, k, t, T) {
          const c = clamp(t / T, 0, 1);
          let y;
          if (c < 0.55) y = 2 + 64 * smooth(c / 0.55);
          else if (c < 0.7) y = 66;
          else if (c < 0.76) y = 66 - 58 * Math.pow((c - 0.7) / 0.06, 2);
          else y = 8 - 6 * smooth((c - 0.76) / 0.24);
          car.position.y = k > 0 ? y : 2;
          car.rotation.y += dt * 0.15 * k;
        }
      };
    }
  },
  barco: {
    name: 'Barco pirata', cat: 'intensas', size: [7, 3], cost: 22000, price: 4, cap: 30, cycle: 45, E: 4.6, I: 5.6, N: 5.0,
    desc: 'Un galeón que se balancea hasta casi ponerse de pie. ¡Al abordaje!', insp: 'el clásico Barco Vikingo',
    build(g) {
      const H = 13.5;
      const fr = new GB();
      for (const z of [-3.2, 3.2]) { fr.cyl(new V3(-6, 0, z), new V3(0, H, z * 0.55), 0.35, 8); fr.cyl(new V3(6, 0, z), new V3(0, H, z * 0.55), 0.35, 8); }
      fr.cyl(new V3(0, H, -2), new V3(0, H, 2), 0.4, 10);
      gbMesh(g, fr, RM.m(0x6d4c41, 0.4, 0.5));
      const sw = new THREE.Group(); sw.position.y = H; g.add(sw);
      const arms = new GB(); for (const z of [-1.2, 1.2]) for (const x of [-3, 3]) arms.cyl(new V3(0, 0, z), new V3(x, -10.2, z * 1.4), 0.18, 6);
      gbMesh(sw, arms, RM.m(0x9e9e9e, 0.6, 0.3));
      const hull = new THREE.Shape(); hull.moveTo(-8, 0.4); hull.quadraticCurveTo(-7, -2.2, 0, -2.6); hull.quadraticCurveTo(7, -2.2, 8, 0.4); hull.lineTo(9.2, 2.2); hull.lineTo(7.6, 1.0); hull.lineTo(-7.6, 1.0); hull.lineTo(-9.2, 2.2); hull.lineTo(-8, 0.4);
      const hg = new THREE.ExtrudeGeometry(hull, { depth: 4.4, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2 }); hg.translate(0, 0, -2.2);
      const ship = new THREE.Group(); ship.position.y = -11; sw.add(ship);
      add(ship, hg, RM.t(Tex.wood(), 0x8d5a3b));
      add(ship, new THREE.BoxGeometry(15, 0.15, 4.2), RM.m(0x5d4037, 0.1, 0.8), 0, 0.9, 0);
      add(ship, new THREE.BoxGeometry(16.5, 0.35, 4.7), RM.m(0xc62828, 0.3, 0.4), 0, -0.3, 0);
      add(ship, new THREE.CylinderGeometry(0.18, 0.22, 8, 8), RM.m(0x4e342e, 0.1, 0.8), 0, 5, 0);
      const sail = add(ship, new THREE.PlaneGeometry(5, 4.5, 8, 4), RM.t(stripesTex('#fafafa', '#e0e0e0', 6), 0xffffff), 0, 5.6, 0.25);
      sail.material.side = THREE.DoubleSide; sail.rotation.y = Math.PI / 2;
      add(ship, new THREE.ConeGeometry(0.7, 2.2, 8), RM.m(0x2e7d32, 0.3, 0.4), 9.6, 2.6, 0).rotation.z = -1.0;
      ridersMesh(ship, gb => { for (let r = 0; r < 6; r++) for (let q = 0; q < 5; q++) figure(gb, -6 + r * 2.4, 1.0, (q - 2) * 0.8, Math.PI / 2 * (r < 3 ? 1 : -1)); });
      const L = []; for (let i = 0; i < 20; i++) L.push([-8 + i * 0.85, -0.25, 2.4], [-8 + i * 0.85, -0.25, -2.4]);
      bulbs(ship, L, 0xffc46b, 0.14);
      return { anim(dt, k, t) { sw.rotation.z = swingAngle(k, t, 1.25, 6.4); } };
    }
  },
  pendulo: {
    name: 'Péndulo gigante', cat: 'intensas', size: [5, 5], cost: 52000, price: 6, cap: 24, cycle: 50, E: 6.6, I: 8.1, N: 6.5,
    desc: 'Un disco giratorio en la punta de un brazo que se columpia a 120°.', insp: 'Giant Frisbee / Gyro Swing',
    build(g) {
      const H = 24;
      const fr = new GB();
      for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) fr.cyl(new V3(x, 0, z), new V3(0, H, z * 0.25), 0.55, 10, 0.4);
      fr.cyl(new V3(0, H, -2.2), new V3(0, H, 2.2), 0.8, 12);
      gbMesh(g, fr, RM.m(0x00acc1, 0.6, 0.3));
      const arm = new THREE.Group(); arm.position.y = H; g.add(arm);
      add(arm, new THREE.CylinderGeometry(0.6, 0.8, 18, 12), RM.m(0xffc107, 0.5, 0.3), 0, -9, 0);
      const disk = new THREE.Group(); disk.position.y = -19; arm.add(disk);
      add(disk, new THREE.CylinderGeometry(4.3, 3.6, 1.0, 32), RM.m(0x37474f, 0.6, 0.3));
      const sg = new GB(); for (const p of ring(24, 4.0, 0.9)) sg.box(new V3(p[0], p[1], p[2]), new V3(-Math.sin(p[3]), 0, Math.cos(p[3])), new V3(0, 1, 0), new V3(Math.cos(p[3]), 0, Math.sin(p[3])), 0.5, 1.3, 0.15);
      gbMesh(disk, sg, RM.m(0x1565c0, 0.4, 0.4));
      ridersMesh(disk, gb => { for (const p of ring(24, 4.3, 0.55)) figure(gb, p[0], p[1], p[2], -p[3] + Math.PI / 2); });
      bulbs(disk, ring(40, 4.35, -0.2).map(p => [p[0], p[1], p[2]]), 0x7cf8ff, 0.12);
      return { anim(dt, k, t) { arm.rotation.z = swingAngle(k, t, 2.0, 7.5) * Math.min(1, t / 20 + 0.2); disk.rotation.y += dt * 1.2 * k; } };
    }
  },
  sillas: {
    name: 'Sillas voladoras', cat: 'suaves', size: [4, 4], cost: 15000, price: 4, cap: 24, cycle: 45, E: 3.9, I: 3.2, N: 3.0,
    desc: 'Sillas colgadas de cadenas que salen volando al girar.', insp: 'Wave Swinger (Zierer)',
    build(g) {
      add(g, new THREE.CylinderGeometry(2.4, 3, 0.6, 24), RM.m(0x455a64, 0.3, 0.6), 0, 0.3, 0);
      add(g, new THREE.CylinderGeometry(0.55, 0.7, 9, 16), RM.t(stripesTex('#fff', '#1e88e5', 14, true)), 0, 4.5, 0);
      const top = new THREE.Group(); top.position.y = 7; g.add(top);
      const tilt = new THREE.Group(); top.add(tilt);
      add(tilt, new THREE.ConeGeometry(6.6, 2.6, 32, 1, true), RM.t(stripesTex('#1e88e5', '#ffeb3b', 16)), 0, 2.4, 0).material.side = THREE.DoubleSide;
      add(tilt, new THREE.CylinderGeometry(6.6, 6.6, 0.8, 32, 1, true), RM.m(0xffeb3b, 0.5, 0.3), 0, 0.8, 0).material.side = THREE.DoubleSide;
      const chairs = [];
      const cg = new GB(); cg.cyl(new V3(-0.25, 0, 0), new V3(-0.25, -4.6, 0), 0.02, 3); cg.cyl(new V3(0.25, 0, 0), new V3(0.25, -4.6, 0), 0.02, 3); cg.box(new V3(0, -4.8, 0), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.6, 0.12, 0.55); cg.box(new V3(0, -4.45, -0.25), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.6, 0.6, 0.08);
      const cgeo = cg.build();
      for (const p of ring(24, 5.8, 0.5)) {
        const ch = new THREE.Group(); ch.position.set(p[0], p[1], p[2]); ch.rotation.y = -p[3] - Math.PI / 2;
        add(ch, cgeo, RM.m(0xcfd8dc, 0.7, 0.3));
        ridersMesh(ch, gb => figure(gb, 0, -4.7, 0, 0));
        tilt.add(ch); chairs.push(ch);
      }
      bulbs(tilt, ring(48, 6.6, 0.5).map(p => [p[0], p[1], p[2]]), 0xfff176, 0.14);
      return {
        anim(dt, k, t) {
          top.rotation.y += dt * 1.35 * k;
          top.position.y = 7 + 2.5 * smooth(k);
          tilt.rotation.x = Math.sin(t * 0.6) * 0.12 * k; tilt.rotation.z = Math.cos(t * 0.6) * 0.12 * k;
          const om = 1.35 * k, a = Math.atan(om * om * 5.8 / G);
          for (const c of chairs) c.rotation.x = a;
        }
      };
    }
  },
  starflyer: {
    name: 'Torre de sillas (StarFlyer)', cat: 'intensas', size: [4, 4], cost: 48000, price: 6, cap: 24, cycle: 60, E: 6.1, I: 5.6, N: 3.5,
    desc: 'Columpios que giran a 60 metros de altura. Vistas de vértigo.', insp: 'Prater Turm (Viena)',
    build(g) {
      const H = 74;
      add(g, new THREE.CylinderGeometry(3, 3.6, 1, 24), RM.m(0x37474f, 0.3, 0.7), 0, 0.5, 0);
      add(g, new THREE.CylinderGeometry(1.1, 1.5, H, 16), RM.m(0xeceff1, 0.7, 0.25), 0, H / 2, 0);
      add(g, new THREE.CylinderGeometry(2.2, 1.2, 3, 16), RM.m(0x7c4dff, 0.5, 0.3), 0, H + 1, 0);
      const car = new THREE.Group(); car.position.y = 4; g.add(car);
      add(car, new THREE.CylinderGeometry(4.6, 4.6, 1.2, 32), RM.m(0x7c4dff, 0.5, 0.3));
      add(car, new THREE.CylinderGeometry(1.8, 1.8, 3, 16), RM.m(0x37474f, 0.6, 0.3), 0, 1, 0);
      const spin = new THREE.Group(); car.add(spin);
      const chairs = [];
      const cg = new GB(); cg.cyl(new V3(-0.25, 0, 0), new V3(-0.25, -6, 0), 0.025, 3); cg.cyl(new V3(0.25, 0, 0), new V3(0.25, -6, 0), 0.025, 3); cg.box(new V3(0, -6.2, 0), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.6, 0.12, 0.55);
      const cgeo = cg.build();
      for (const p of ring(24, 5.6, -0.4)) {
        const ch = new THREE.Group(); ch.position.set(p[0], p[1], p[2]); ch.rotation.y = -p[3] - Math.PI / 2;
        add(ch, cgeo, RM.m(0xffeb3b, 0.5, 0.3)); ridersMesh(ch, gb => figure(gb, 0, -6.1, 0, 0));
        spin.add(ch); chairs.push(ch);
      }
      bulbs(car, ring(40, 4.7, -0.5).map(p => [p[0], p[1], p[2]]), 0xb388ff, 0.15);
      const L = []; for (let i = 0; i < 36; i++) L.push([1.3, 3 + i * 2, 0], [-1.3, 3 + i * 2, 0]); bulbs(g, L, 0xb388ff, 0.22);
      return {
        anim(dt, k, t, T) {
          const c = clamp(t / T, 0, 1), up = smooth(c / 0.25) * smooth((1 - c) / 0.22);
          car.position.y = 4 + 62 * up;
          spin.rotation.y += dt * 1.2 * smooth(k);
          const om = 1.2 * smooth(k), a = Math.atan(om * om * 5.6 / G);
          for (const ch of chairs) ch.rotation.x = a;
        }
      };
    }
  },
  tazas: {
    name: 'Tazas locas', cat: 'infantiles', size: [4, 4], cost: 12000, price: 3, cap: 27, cycle: 50, E: 3.0, I: 3.5, N: 6.5,
    desc: 'Tazas de té que giran sobre plataformas que también giran. ¡Mareo garantizado!', insp: 'Mad Tea Party (Disneyland)',
    build(g) {
      add(g, new THREE.CylinderGeometry(7.6, 7.8, 0.5, 40), RM.m(0x6a1b9a, 0.2, 0.5), 0, 0.25, 0);
      const base = new THREE.Group(); base.position.y = 0.55; g.add(base);
      add(base, new THREE.CylinderGeometry(7.2, 7.2, 0.2, 40), RM.t(stripesTex('#ffcdd2', '#fff8e1', 24)));
      const prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(0.5 + Math.sin(t * Math.PI * 0.5) * 0.9 + t * 0.1, t * 1.2)); }
      const cupG = new THREE.LatheGeometry(prof, 24);
      const cols = [0xff4081, 0x40c4ff, 0xffd740, 0x69f0ae, 0xff6e40, 0xb388ff, 0xffffff, 0xff8a80, 0x80d8ff];
      const subs = [], cups = [];
      ring(3, 4.1, 0.1).forEach((p, si) => {
        const s = new THREE.Group(); s.position.set(p[0], 0.1, p[2]); base.add(s); subs.push(s);
        add(s, new THREE.CylinderGeometry(2.8, 2.8, 0.15, 24), RM.m(0xfff176, 0.3, 0.4));
        ring(3, 1.55, 0.1).forEach((q, ci) => {
          const c = new THREE.Group(); c.position.set(q[0], 0.1, q[2]); s.add(c); cups.push(c);
          const m = add(c, cupG, RM.p(cols[(si * 3 + ci) % 9])); m.material.side = THREE.DoubleSide;
          add(c, new THREE.CylinderGeometry(0.25, 0.3, 0.8, 10), RM.m(0xffffff, 0.6, 0.3), 0, 0.4, 0);
          ridersMesh(c, gb => { figure(gb, 0.75, 0.25, 0, -Math.PI / 2); figure(gb, -0.75, 0.25, 0, Math.PI / 2); });
        });
      });
      add(g, new THREE.ConeGeometry(1.2, 3, 16), RM.m(0xff4081, 0.4, 0.3), 0, 2, 0);
      bulbs(g, ring(36, 7.7, 0.6).map(p => [p[0], p[1], p[2]]), 0xff80ab, 0.12);
      return { anim(dt, k, t) { base.rotation.y += dt * 0.5 * k; subs.forEach((s, i) => s.rotation.y -= dt * 0.9 * k); cups.forEach((c, i) => c.rotation.y += dt * (1.2 + Math.sin(t * 0.3 + i) * 1.5) * k); } };
    }
  },
  choque: {
    name: 'Autos de choque', cat: 'suaves', size: [5, 4], cost: 16000, price: 3, cap: 12, cycle: 60, E: 4.2, I: 3.0, N: 1.0,
    desc: 'Pista cubierta con coches de choque que chisporrotean.', insp: 'los coches de choque de feria',
    build(g) {
      const W = 18, D = 14;
      add(g, new THREE.BoxGeometry(W + 1.5, 0.5, D + 1.5), RM.m(0x263238, 0.2, 0.6), 0, 0.25, 0);
      add(g, new THREE.BoxGeometry(W, 0.06, D), RM.m(0x607d8b, 0.9, 0.35), 0, 0.53, 0);
      const wall = new GB(); for (const [x, z, w, d] of [[0, D / 2, W, 0.4], [0, -D / 2, W, 0.4], [W / 2, 0, 0.4, D], [-W / 2, 0, 0.4, D]]) wall.box(new V3(x, 0.85, z), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), w, 0.6, d);
      gbMesh(g, wall, RM.m(0xffeb3b, 0.2, 0.5));
      const posts = new GB(); for (const x of [-W / 2, 0, W / 2]) for (const z of [-D / 2, D / 2]) posts.cyl(new V3(x, 0, z), new V3(x, 5, z), 0.2, 8);
      gbMesh(g, posts, RM.m(0xb0bec5, 0.8, 0.3));
      add(g, new THREE.BoxGeometry(W + 2, 0.5, D + 2), RM.t(stripesTex('#d50000', '#fafafa', 14)), 0, 5.2, 0);
      add(g, new THREE.BoxGeometry(W, 0.05, D), RM.m(0x90a4ae, 0.9, 0.4), 0, 4.9, 0);
      const sign = add(g, new THREE.PlaneGeometry(10, 1.8), new THREE.MeshStandardMaterial({ map: signTex('AUTOS DE CHOQUE', ['#d50000', '#7f0000']), emissive: 0xffffff, emissiveIntensity: 0.25 }), 0, 6.4, D / 2 + 1.05);
      const cars = [];
      const cols = [0xff1744, 0x2979ff, 0x00e676, 0xffea00, 0xd500f9, 0xff9100, 0x00e5ff, 0xf50057, 0x76ff03, 0xffffff, 0x651fff, 0xff3d00];
      for (let i = 0; i < 12; i++) {
        const c = new THREE.Group();
        add(c, new THREE.CylinderGeometry(1.05, 1.1, 0.45, 16).scale(1, 1, 1.25), RM.m(0x212121, 0.2, 0.8), 0, 0.75, 0);
        add(c, new THREE.BoxGeometry(1.6, 0.6, 2.1), RM.p(cols[i]), 0, 1.15, 0.05);
        add(c, new THREE.CylinderGeometry(0.03, 0.03, 3.5, 4), RM.m(0x9e9e9e, 0.9, 0.3), 0, 3, -0.7);
        ridersMesh(c, gb => figure(gb, 0, 1.0, -0.2, 0));
        c.position.set((Math.random() - 0.5) * (W - 3), 0, (Math.random() - 0.5) * (D - 3));
        c.userData.v = new V3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4);
        g.add(c); cars.push(c);
      }
      const L = []; for (let x = -W / 2; x <= W / 2; x += 1) L.push([x, 5.5, D / 2 + 1], [x, 5.5, -D / 2 - 1]); bulbs(g, L, 0xffeb3b, 0.12);
      return {
        anim(dt, k) {
          if (k <= 0) return;
          for (const c of cars) {
            const v = c.userData.v;
            v.x += (Math.random() - 0.5) * 6 * dt; v.z += (Math.random() - 0.5) * 6 * dt;
            const sp = Math.hypot(v.x, v.z), mx = 3.5 * k; if (sp > mx) v.multiplyScalar(mx / sp);
            c.position.addScaledVector(v, dt);
            if (Math.abs(c.position.x) > W / 2 - 1.3) { v.x = -v.x; c.position.x = Math.sign(c.position.x) * (W / 2 - 1.3); }
            if (Math.abs(c.position.z) > D / 2 - 1.5) { v.z = -v.z; c.position.z = Math.sign(c.position.z) * (D / 2 - 1.5); }
            for (const o of cars) { if (o === c) continue; const dx = c.position.x - o.position.x, dz = c.position.z - o.position.z, d = Math.hypot(dx, dz); if (d < 2.2 && d > 0) { v.x += dx / d * 3; v.z += dz / d * 3; } }
            c.rotation.y = Math.atan2(v.x, v.z);
          }
        }
      };
    }
  },
  topspin: {
    name: 'Top Spin', cat: 'intensas', size: [5, 3], cost: 42000, price: 5, cap: 20, cycle: 55, E: 6.0, I: 7.6, N: 8.0,
    desc: 'Una fila de asientos que voltea por encima y por debajo de un eje. Te pasa por chorros de agua.', insp: 'Top Spin (HUSS)',
    build(g) {
      const H = 9.5;
      for (const x of [-6.4, 6.4]) { const tw = new GB(); tw.cyl(new V3(x, 0, -2.5), new V3(x, H, 0), 0.5, 10); tw.cyl(new V3(x, 0, 2.5), new V3(x, H, 0), 0.5, 10); gbMesh(g, tw, RM.m(0xd50000, 0.6, 0.3)); add(g, new THREE.BoxGeometry(1.4, 1.4, 1.4), RM.m(0x212121, 0.6, 0.3), x, H, 0); }
      add(g, new THREE.BoxGeometry(14, 0.3, 7), RM.m(0x1565c0, 0.1, 0.4), 0, 0.15, 0);
      const arms = new THREE.Group(); arms.position.y = H; g.add(arms);
      for (const x of [-5.6, 5.6]) add(arms, new THREE.BoxGeometry(0.6, 6.5, 0.8), RM.m(0xffd600, 0.5, 0.3), x, -3, 0);
      const gond = new THREE.Group(); gond.position.y = -6; arms.add(gond);
      add(gond, new THREE.BoxGeometry(11.4, 0.5, 1.0), RM.m(0x37474f, 0.6, 0.3));
      const sg = new GB(); for (let i = 0; i < 10; i++) sg.box(new V3(-4.95 + i * 1.1, 0.5, -0.4), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.9, 1.3, 0.18);
      gbMesh(gond, sg, RM.m(0xff6d00, 0.3, 0.4));
      ridersMesh(gond, gb => { for (let i = 0; i < 10; i++) figure(gb, -4.95 + i * 1.1, 0.25, -0.1, 0); });
      bulbs(arms, [-5.6, 5.6].flatMap(x => [0, 1, 2, 3, 4, 5].map(i => [x, -i, 0.45])), 0xff6d00, 0.13);
      return { anim(dt, k, t) { arms.rotation.x = Math.sin(t * 0.45) * 2.4 * k + (t > 20 ? (t - 20) * 1.3 * k : 0); gond.rotation.x = Math.sin(t * 0.9) * 1.6 * k; } };
    }
  },
  pulpo: {
    name: 'El Pulpo', cat: 'suaves', size: [4, 4], cost: 18000, price: 4, cap: 16, cycle: 50, E: 3.8, I: 4.0, N: 5.5,
    desc: 'Ocho brazos que suben y bajan mientras las góndolas giran.', insp: 'Polyp / Octopus de feria',
    build(g) {
      add(g, new THREE.CylinderGeometry(2.2, 3, 2, 16), RM.m(0x00897b, 0.4, 0.5), 0, 1, 0);
      const hub = new THREE.Group(); hub.position.y = 4.2; g.add(hub);
      add(hub, new THREE.SphereGeometry(2, 20, 14), RM.p(0x8e24aa));
      for (const p of ring(6, 1.3, 1.4)) add(hub, new THREE.SphereGeometry(0.35, 10, 8), RM.m(0xffffff, 0.2, 0.2), p[0], p[1], p[2]);
      const arms = [];
      ring(8, 0, 0).forEach((p, i) => {
        const a = new THREE.Group(); a.rotation.y = -p[3]; hub.add(a);
        const pivot = new THREE.Group(); a.add(pivot);
        add(pivot, new THREE.CylinderGeometry(0.3, 0.45, 7, 10).rotateZ(Math.PI / 2), RM.m(0x8e24aa, 0.4, 0.4), 4, 0, 0);
        const tub = new THREE.Group(); tub.position.set(7.4, -2, 0); pivot.add(tub);
        add(tub, new THREE.CylinderGeometry(1.3, 1.1, 1, 16, 1, true), RM.p([0xffeb3b, 0x00e5ff, 0xff4081, 0x76ff03][i % 4])).material.side = THREE.DoubleSide;
        add(tub, new THREE.CylinderGeometry(0.1, 0.1, 2, 6), RM.m(0x9e9e9e, 0.9, 0.3), 0, 1, 0);
        ridersMesh(tub, gb => { figure(gb, 0.5, -0.3, 0, -Math.PI / 2); figure(gb, -0.5, -0.3, 0, Math.PI / 2); });
        arms.push({ pivot, tub, ph: i * 0.8 });
      });
      bulbs(hub, ring(24, 2.05, 0).map(p => [p[0], p[1], p[2]]), 0xea80fc, 0.12);
      return { anim(dt, k, t) { hub.rotation.y += dt * 0.9 * k; for (const a of arms) { a.pivot.rotation.z = Math.sin(t * 1.4 + a.ph) * 0.35 * k + 0.1; a.tub.rotation.y += dt * 2 * k; } } };
    }
  },
  ranger: {
    name: 'Ranger', cat: 'intensas', size: [7, 3], cost: 30000, price: 5, cap: 16, cycle: 45, E: 5.9, I: 7.9, N: 8.0,
    desc: 'Un brazo de 26 m que te columpia hasta dar vueltas completas boca abajo.', insp: 'Ranger (KMG)',
    build(g) {
      const H = 15;
      const tw = new GB(); tw.cyl(new V3(0, 0, -3), new V3(0, H, -1), 0.7, 12); tw.cyl(new V3(0, 0, 1.5), new V3(0, H, -1), 0.4, 8);
      gbMesh(g, tw, RM.m(0x2e7d32, 0.6, 0.3));
      const arm = new THREE.Group(); arm.position.set(0, H, 0.4); g.add(arm);
      add(arm, new THREE.BoxGeometry(1, 26, 0.8), RM.m(0xffc400, 0.5, 0.3));
      add(arm, new THREE.BoxGeometry(2.5, 3, 1.6), RM.m(0x424242, 0.6, 0.3), 0, 12.5, 0);
      const gond = new THREE.Group(); gond.position.y = -12.8; arm.add(gond);
      add(gond, new THREE.BoxGeometry(7, 2.4, 2.2), RM.p(0xd32f2f), 0, 0, 1.3);
      ridersMesh(gond, gb => { for (let i = 0; i < 8; i++) figure(gb, -3 + i * 0.85, 0.2, 2.2, Math.PI); });
      bulbs(arm, Array.from({ length: 24 }, (_, i) => [0.55, -12 + i, 0]), 0xffea00, 0.14);
      return { anim(dt, k, t) { arm.rotation.z = t < 22 ? swingAngle(k, t, Math.min(3.1, t * 0.16), 6) : arm.rotation.z + dt * 1.6 * k; } };
    }
  },
  mirador: {
    name: 'Torre mirador', cat: 'suaves', size: [3, 3], cost: 38000, price: 5, cap: 40, cycle: 90, E: 3.2, I: 1.0, N: 0.5,
    desc: 'Una cabina panorámica giratoria que sube a 80 metros. Se ve todo el parque.', insp: 'Torres panorámicas giratorias (Gyro Tower)',
    build(g) {
      const H = 84;
      add(g, new THREE.CylinderGeometry(3.5, 4, 1.2, 24), RM.m(0x455a64, 0.3, 0.7), 0, 0.6, 0);
      add(g, new THREE.CylinderGeometry(1.3, 1.7, H, 16), RM.m(0xf5f5f5, 0.7, 0.25), 0, H / 2, 0);
      add(g, new THREE.SphereGeometry(2.2, 16, 12), RM.p(0xff3d00), 0, H + 1, 0);
      const cab = new THREE.Group(); cab.position.y = 2.5; g.add(cab);
      add(cab, new THREE.TorusGeometry(3.3, 1.4, 12, 32).rotateX(Math.PI / 2).scale(1, 0.9, 1), RM.glass(), 0, 0, 0, false);
      add(cab, new THREE.CylinderGeometry(4.6, 4.6, 0.3, 32), RM.m(0xff3d00, 0.4, 0.3), 0, -1.2, 0);
      add(cab, new THREE.CylinderGeometry(4.6, 4.6, 0.3, 32), RM.m(0xff3d00, 0.4, 0.3), 0, 1.25, 0);
      ridersMesh(cab, gb => { for (const p of ring(16, 3.6, -1.05)) figure(gb, p[0], p[1], p[2], -p[3] - Math.PI / 2, false); });
      bulbs(cab, ring(32, 4.7, -1.2).map(p => [p[0], p[1], p[2]]), 0xffab40, 0.15);
      return { anim(dt, k, t, T) { const c = clamp(t / T, 0, 1); cab.position.y = 2.5 + 74 * smooth(c / 0.3) * smooth((1 - c) / 0.3); cab.rotation.y += dt * 0.25 * k; } };
    }
  },
  terror: {
    name: 'Casa del terror', cat: 'oscuras', size: [5, 5], cost: 26000, price: 5, cap: 16, cycle: 45, E: 5.0, I: 3.0, N: 0.5,
    desc: 'Una mansión encantada con vagonetas que recorren pasillos llenos de sustos.', insp: 'Haunted Mansion (Disneyland)',
    build(g) {
      const wallT = Tex.canvas(256, 256, (x, w, h) => { x.fillStyle = '#4b4453'; x.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const l = 60 + Math.random() * 25 | 0; x.fillStyle = `rgb(${l},${l - 6},${l + 8})`; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } });
      wallT.repeat.set(3, 2);
      const wm = RM.t(wallT);
      add(g, new THREE.BoxGeometry(15, 9, 11), wm, 0, 4.5, -1);
      add(g, new THREE.ConeGeometry(10.5, 5, 4).rotateY(Math.PI / 4).scale(1, 1, 0.75), RM.m(0x2a2433, 0.2, 0.8), 0, 11.5, -1);
      for (const [x, z, h] of [[-7, 4, 15], [7, 4, 13], [6, -6, 17]]) { add(g, new THREE.CylinderGeometry(1.7, 1.9, h, 10), wm, x, h / 2, z); add(g, new THREE.ConeGeometry(2.3, 4.5, 10), RM.m(0x2a2433, 0.2, 0.8), x, h + 2.2, z); }
      const winM = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffa040, emissiveIntensity: 0.6 });
      for (let i = 0; i < 4; i++) for (let r = 0; r < 2; r++) add(g, new THREE.PlaneGeometry(1.4, 2.2), winM, -5.2 + i * 3.4, 3 + r * 3.6, 4.53, false);
      add(g, new THREE.PlaneGeometry(3, 3.8), RM.m(0x1b1b1b, 0.1, 0.9), 0, 1.9, 4.54, false);
      add(g, new THREE.PlaneGeometry(11, 2.2), new THREE.MeshStandardMaterial({ map: signTex('CASA DEL TERROR', ['#1b0f24', '#000000'], '#9cff57'), emissive: 0xffffff, emissiveIntensity: 0.3 }), 0, 9.9, 4.56, false);
      // árboles secos y lápidas
      const dead = new GB(); for (const [x, z] of [[-8.5, 7.5], [8.5, 7.5]]) { dead.cyl(new V3(x, 0, z), new V3(x, 5, z), 0.25, 6, 0.12); dead.cyl(new V3(x, 3, z), new V3(x + 1.5, 4.8, z + 0.3), 0.1, 5); dead.cyl(new V3(x, 3.8, z), new V3(x - 1.3, 5.2, z), 0.08, 5); }
      for (let i = 0; i < 5; i++) dead.box(new V3(-6 + i * 3, 0.5, 8.6), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.8, 1.1, 0.2);
      gbMesh(g, dead, RM.m(0x3e3a35, 0.1, 0.9));
      const ghost = add(g, new THREE.SphereGeometry(0.8, 12, 10).scale(1, 1.4, 1), new THREE.MeshBasicMaterial({ color: 0xe0ffe0, transparent: true, opacity: 0.55 }), 0, 12, 4, false);
      return { anim(dt, k, t) { winM.emissiveIntensity = 0.5 + (Math.random() < 0.04 ? 1.2 : 0) + (World.night ? 0.8 : 0); ghost.position.set(Math.sin(t * 0.7) * 6, 12 + Math.sin(t * 1.3), 4 + Math.cos(t * 0.7) * 2); } };
    }
  },
  tobogan: {
    name: 'Tobogán gigante', cat: 'infantiles', size: [3, 3], cost: 7000, price: 2, cap: 4, cycle: 22, E: 2.8, I: 2.0, N: 0.6,
    desc: 'Torre de feria con un tobogán en espiral. Te bajas en un saco.', insp: 'Helter Skelter inglés',
    build(g) {
      const H = 14;
      add(g, new THREE.CylinderGeometry(2.4, 2.8, H, 20), RM.t(stripesTex('#ffffff', '#e53935', 14, true)), 0, H / 2, 0);
      add(g, new THREE.ConeGeometry(3.4, 4, 20), RM.t(stripesTex('#1e88e5', '#ffffff', 12)), 0, H + 2, 0);
      add(g, new THREE.CylinderGeometry(0.04, 0.04, 3, 4), RM.m(0x9e9e9e, 0.8, 0.3), 0, H + 5, 0);
      add(g, new THREE.PlaneGeometry(1.4, 0.8), RM.m(0xffeb3b, 0, 0.6), 0.7, H + 6, 0).material.side = THREE.DoubleSide;
      const fr = []; const turns = 3, n = 180;
      for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU; const c = new V3(Math.cos(a) * 3.8, H - 1 - t * (H - 1.6), Math.sin(a) * 3.8); const r = new V3(Math.cos(a), 0, Math.sin(a)); fr.push({ c, r, u: new V3(0, 1, 0), s: i }); }
      const sl = new GB(); sl.rect(fr, 0, 0, 1.5, 0.12, false); sl.rect(fr, 0.75, 0.25, 0.08, 0.5, false); sl.rect(fr, -0.75, 0.25, 0.08, 0.5, false);
      gbMesh(g, sl, RM.m(0xffd600, 0.2, 0.35));
      const kids = []; for (let i = 0; i < 2; i++) { const k = new THREE.Group(); ridersMesh(k, gb => figure(gb, 0, 0.1, 0, 0)); g.add(k); kids.push(k); }
      bulbs(g, Array.from({ length: 30 }, (_, i) => { const a = i / 30 * turns * TAU, t = i / 30; return [Math.cos(a) * 4.6, H - 1 - t * (H - 1.6) + 0.5, Math.sin(a) * 4.6]; }), 0xffffff, 0.1);
      return {
        anim(dt, k, t) {
          kids.forEach((kd, i) => { const u = ((t * 0.12 + i * 0.5) % 1); const a = u * turns * TAU; kd.position.set(Math.cos(a) * 3.8, H - 1 - u * (H - 1.6), Math.sin(a) * 3.8); kd.rotation.y = -a; kd.visible = k > 0; });
        }
      };
    }
  }
};
const RIDE_CATS = [['suaves', 'Suaves'], ['intensas', 'Intensas'], ['infantiles', 'Infantiles'], ['oscuras', 'Oscuras']];

/* ---------- Instancia de atracción en el parque ---------- */
class RideInst {
  constructor(def, key) {
    this.def = def; this.key = key; this.group = new THREE.Group();
    BULBS = []; const b = def.build(this.group); this.anim = b.anim;
    this.lights = new LightCtl(BULBS); BULBS = null;
    this.riderMeshes = []; this.group.traverse(o => { if (o.userData.riders) this.riderMeshes.push(o); });
    this.state = 'espera'; this.timer = 0; this.t = 0; this.k = 0;
    this.queue = []; this.onboard = []; this.open = true; this.price = def.price;
    this.stats = { riders: 0, income: 0 }; this.waitT = 0;
    this.setRiders(false);
  }
  setRiders(v) { for (const m of this.riderMeshes) m.visible = v; }
  update(dt, game) {
    const d = this.def;
    if (this.state === 'espera' || this.state === 'carga') {
      // subir gente
      while (this.open && this.queue.length && this.onboard.length < d.cap) {
        const g = this.queue[0]; if (!g.atFront) break;
        this.queue.shift(); g.board(this); this.onboard.push(g);
        this.state = 'carga';
      }
      if (this.state === 'carga') {
        this.waitT += dt;
        if (this.onboard.length >= d.cap || this.waitT > 9 || (!this.queue.length && this.waitT > 4)) { this.state = 'marcha'; this.t = 0; this.waitT = 0; this.setRiders(true); }
      }
    } else if (this.state === 'marcha') {
      this.t += dt;
      const T = d.cycle;
      this.k = smooth(this.t / 4) * smooth((T - this.t) / 5);
      if (this.t >= T) { this.state = 'espera'; this.k = 0; this.setRiders(false); const out = this.onboard; this.onboard = []; for (const g of out) g.unboard(this, game); }
    }
    this.anim(dt, this.k, this.t, d.cycle);
    this.lights.update(dt, World.t);
  }
}
