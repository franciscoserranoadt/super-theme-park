/* ===================== Malla 3D de la vía, soportes y estación ===================== */
const STYLES = {
  acero: { gauge: 0.56, railR: 0.075, spine: { kind: 'tube', oy: -0.46, r: 0.2 }, ties: 'tri' },
  lanzada: { gauge: 0.56, railR: 0.07, spine: { kind: 'rect', oy: -0.48, w: 0.3, h: 0.5 }, ties: 'tri' },
  invertida: { gauge: 0.56, railR: 0.075, spine: { kind: 'rect', oy: 0.55, w: 0.55, h: 0.55 }, ties: 'tri' },
  hiper: { gauge: 0.6, railR: 0.08, spine: { kind: 'tube', oy: -0.95, r: 0.17 }, ties: 'truss' },
  madera: { gauge: 0.55, flat: true, deck: { oy: -0.23, w: 1.95, h: 0.36 }, ties: 'none' }
};

class TrackMesh {
  constructor(parent) { this._parent = parent; this.group = null; this.night = false; TrackMesh.all.add(this); }
  get parent() { return this._parent || World.scene; }
  get mats() { return TrackMesh.mats; }
  get chainTex() { return TrackMesh.chainTex; }
  set chainTex(v) { TrackMesh.chainTex = v; }
  material(key, make) { if (!TrackMesh.mats[key]) TrackMesh.mats[key] = make(); return TrackMesh.mats[key]; }
  dispose(forget) {
    if (forget) TrackMesh.all.delete(this);
    if (!this.group) return;
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.parent.remove(this.group); this.group = null;
  }
  railFrames(tr, a, b) {
    const fr = [], n = tr.n;
    for (let i = a; i < b; i++) {
      const ii = ((i % n) + n) % n;
      const p0 = tr.rail[Math.max(0, ii - 1)], p1 = tr.rail[Math.min(n - 1, ii + 1)];
      const t = new V3().subVectors(p1, p0); if (t.lengthSq() < 1e-8) t.copy(tr.tan[ii]); t.normalize();
      const u = tr.up[ii].clone(); u.addScaledVector(t, -u.dot(t)).normalize();
      const r = new V3().crossVectors(t, u);
      fr.push({ c: tr.rail[ii], r, u, t, s: tr.s[ii], i: ii });
    }
    return fr;
  }
  build(tr, design) {
    this.dispose();
    const T = tr.T, st = STYLES[T.track], col = design.colors;
    const g = this.group = new THREE.Group();
    this.tr = tr;
    const closed = tr.closedLoop;
    const fr = this.railFrames(tr, 0, tr.n);
    if (closed) fr.push(Object.assign({}, fr[0], { s: tr.length }));
    const paint = (c, rough, metal) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: 1.2 });
    const railMat = this.material('rail' + col.track, () => paint(col.track, 0.28, 0.65));
    const spineMat = this.material('spine' + col.spine, () => paint(col.spine, 0.35, 0.55));
    const supMat = this.material('sup' + col.sup + T.supports, () => T.supports === 'madera' ? new THREE.MeshStandardMaterial({ color: col.sup, map: Tex.wood(), roughness: 0.85 }) : paint(col.sup, 0.45, 0.45));
    const steelDark = this.material('dark', () => paint(0x3a3f45, 0.5, 0.7));
    // --- carriles ---
    const rails = new GB(), spine = new GB();
    const seg = Settings.quality === 'baja' ? 5 : 8;
    if (st.flat) {
      rails.rect(fr, st.gauge, 0.02, 0.13, 0.05, false); rails.rect(fr, -st.gauge, 0.02, 0.13, 0.05, false);
    } else {
      rails.tube(fr, st.gauge, 0, st.railR, seg, false); rails.tube(fr, -st.gauge, 0, st.railR, seg, false);
    }
    if (st.spine) {
      if (st.spine.kind === 'tube') spine.tube(fr, 0, st.spine.oy, st.spine.r, seg + 4, false);
      else spine.rect(fr, 0, st.spine.oy, st.spine.w, st.spine.h, false);
    }
    // traviesas
    const ties = new GB();
    let lastS = -9;
    for (let k = 0; k < fr.length; k++) {
      const f = fr[k];
      if (f.s - lastS < (st.ties === 'truss' ? 1.4 : 1.6)) continue;
      lastS = f.s;
      const A = f.c.clone().addScaledVector(f.r, st.gauge), B = f.c.clone().addScaledVector(f.r, -st.gauge);
      if (st.ties === 'tri') {
        const sp = f.c.clone().addScaledVector(f.u, st.spine.oy * 0.92);
        ties.cyl(A, sp, 0.045, 5); ties.cyl(B, sp, 0.045, 5);
        ties.box(sp, f.r, f.u, f.t, 0.26, 0.14, 0.18);
      } else if (st.ties === 'truss') {
        const nk = Math.min(fr.length - 1, k + 3), f2 = fr[nk];
        const ch = f.c.clone().addScaledVector(f.u, st.spine.oy), ch2 = f2.c.clone().addScaledVector(f2.u, st.spine.oy);
        ties.cyl(A, ch, 0.05, 5); ties.cyl(B, ch, 0.05, 5);
        ties.cyl(A, ch2, 0.04, 4); ties.cyl(B, ch2, 0.04, 4);
        ties.cyl(A, B, 0.04, 4);
      }
    }
    if (st.deck) { spine.rect(fr, 0, st.deck.oy, st.deck.w, st.deck.h, false, 0.35); }
    const deckMat = st.deck ? this.material('deck' + col.spine, () => new THREE.MeshStandardMaterial({ color: col.spine, map: Tex.wood(), roughness: 0.9 })) : spineMat;
    const add = (gb, mat, shadow = true) => { const m = new THREE.Mesh(gb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m; };
    add(rails, railMat); add(spine, deckMat); if (ties.vc) add(ties, st.ties === 'truss' ? railMat : spineMat);
    // --- zonas especiales: cadena, aletas, ruedas, túneles ---
    this.buildZones(tr, fr, st, g, steelDark);
    // --- soportes ---
    this.buildSupports(tr, fr, st, g, supMat, steelDark);
    // --- estación ---
    this.buildStation(tr, fr, st, g, design);
    // --- luces nocturnas ---
    this.buildLights(tr, fr, st, g, design);
    // marcador del final
    this.buildMarker(tr, g);
    this.parent.add(g);
    this.setNight(World.night);
  }
  ranges(tr, flag) {
    const out = []; let a = -1;
    for (let i = 0; i < tr.n; i++) { const on = (tr.flags[i] & flag) !== 0; if (on && a < 0) a = i; if (!on && a >= 0) { out.push([a, i]); a = -1; } }
    if (a >= 0) out.push([a, tr.n]);
    return out;
  }
  buildZones(tr, fr, st, g, dark) {
    // cadena
    const ch = new GB();
    for (const [a, b] of this.ranges(tr, F_CHAIN)) ch.rect(fr.slice(a, b + 1), 0, st.spine && st.spine.oy > 0 ? 0.12 : -0.1, 0.22, 0.06, false, 1.2);
    if (ch.vc) {
      if (!this.chainTex) { this.chainTex = Tex.chain(); this.chainTex.repeat.set(1, 1); }
      const m = new THREE.Mesh(ch.build(), this.material('chain', () => new THREE.MeshStandardMaterial({ map: this.chainTex, metalness: 0.8, roughness: 0.4 })));
      g.add(m);
    }
    // aletas LSM y frenos
    const fins = [];
    const finRanges = [[F_LAUNCH, 0x9fb7d6], [F_BRAKE, 0xc8763a]];
    for (const [flag, color] of finRanges) {
      for (const [a, b] of this.ranges(tr, flag)) {
        if (flag === F_BRAKE && tr.piece[a] === tr.pieceRanges.length) continue; // cierre automático: sin aletas visibles a lo largo
        let last = -9;
        for (let i = a; i < b; i++) { const f = fr[i]; if (f.s - last < 0.55) continue; last = f.s; fins.push([f, color]); }
      }
    }
    // frenos del cierre (solo el tramo final)
    if (tr.closeRange) {
      let last = -9; const [a, b] = tr.closeRange;
      for (let i = a; i < b; i++) if (tr.flags[i] & F_BRAKE) { const f = fr[i]; if (f.s - last < 0.55) continue; last = f.s; fins.push([f, 0xc8763a]); }
    }
    if (fins.length) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.32, 0.42), this.material('fin', () => new THREE.MeshStandardMaterial({ metalness: 0.85, roughness: 0.3 })), fins.length);
      const m = new THREE.Matrix4(), c = new THREE.Color();
      const oy = st.spine && st.spine.oy > 0 ? 0.25 : -0.22;
      fins.forEach(([f, color], i) => {
        m.makeBasis(f.r, f.u, f.t); m.setPosition(f.c.x + f.u.x * oy, f.c.y + f.u.y * oy, f.c.z + f.u.z * oy);
        im.setMatrixAt(i, m); im.setColorAt(i, c.set(color));
      });
      im.castShadow = true; g.add(im);
    }
    // ruedas propulsoras (piezas de propulsores y estación)
    const tires = [];
    for (const [a, b] of this.ranges(tr, F_BOOST | F_STATION)) {
      if (tr.piece[a] === tr.pieceRanges.length) continue;
      let last = -9; for (let i = a; i < b; i++) { const f = fr[i]; if (f.s - last < 1.3) continue; last = f.s; tires.push(f); }
    }
    if (tires.length) {
      const tg = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12); tg.rotateZ(Math.PI / 2);
      const im = new THREE.InstancedMesh(tg, this.material('tire', () => new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 })), tires.length * 2);
      const m = new THREE.Matrix4(); let k = 0;
      const oy = st.spine && st.spine.oy > 0 ? 0.22 : -0.24;
      for (const f of tires) for (const sx of [-0.18, 0.18]) {
        m.makeBasis(f.r, f.u, f.t); m.setPosition(f.c.x + f.u.x * oy + f.r.x * sx, f.c.y + f.u.y * oy + f.r.y * sx, f.c.z + f.u.z * oy + f.r.z * sx); im.setMatrixAt(k++, m);
      }
      g.add(im);
    }
    // túneles
    const tu = new GB();
    for (const [a, b] of this.ranges(tr, F_TUNNEL)) {
      const tf = [];
      for (let i = Math.max(0, a - 4); i < Math.min(tr.n, b + 4); i += 2) {
        const r = tr.right[i], u = tr.up[i];
        const c = tr.rider[i].clone().addScaledVector(u, tr.T.hang ? 0.2 : 0.3);
        tf.push({ c, r, u, s: tr.s[i] });
      }
      tu.tube(tf, 0, 0, 3.6, 18, false, 3.3);
    }
    if (tu.vc) {
      const m = new THREE.Mesh(tu.build(), this.material('tunnel', () => new THREE.MeshStandardMaterial({ color: 0x5f6368, roughness: 0.95, side: THREE.DoubleSide, map: Tex.paving() })));
      m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
  }
  buildSupports(tr, fr, st, g, supMat, dark) {
    const T = tr.T;
    // rejilla espacial para comprobar obstáculos
    const C = 4, grid = new Map();
    for (let i = 0; i < tr.n; i += 2) { const p = tr.rail[i]; const k = Math.floor(p.x / C) + ',' + Math.floor(p.z / C); let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(i); }
    const sLen = tr.stationLen;
    const blocked = (x, z, yTop, si, rad) => {
      const gx = Math.floor(x / C), gz = Math.floor(z / C);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const L = grid.get((gx + a) + ',' + (gz + b)); if (!L) continue;
        for (const j of L) {
          const p = tr.rail[j];
          let ds = Math.abs(tr.s[j] - tr.s[si]); if (tr.closedLoop) ds = Math.min(ds, tr.length - ds);
          if (ds < 9) continue;
          if (p.y < yTop - 1.3 && Math.hypot(p.x - x, p.z - z) < (rad || 1.9)) return true;
        }
      }
      return false;
    };
    const cols = new GB(), foot = [], m4 = new THREE.Matrix4();
    const footer = (x, z, r) => foot.push([x, World.heightAt(x, z), z, r]);
    if (T.supports === 'tubo') {
      let last = -99;
      for (let i = 0; i < tr.n; i++) {
        const f = fr[i];
        if (f.s - last < 7.5) continue;
        if (f.u.y < 0.55 || tr.s[i] < sLen + 2) continue;
        const att = f.c.clone().addScaledVector(f.u, st.spine.oy - (st.spine.r || st.spine.h / 2) - 0.05);
        const gy = World.heightAt(att.x, att.z);
        if (att.y - gy < 0.6) { last = f.s; continue; }
        if (blocked(att.x, att.z, att.y, i)) continue;
        last = f.s;
        const H = att.y - gy, r = 0.24 + H * 0.0045;
        if (H > 32) {
          const rh = new V3(f.r.x, 0, f.r.z).normalize().multiplyScalar(H * 0.14);
          const b1 = new V3(att.x + rh.x, gy, att.z + rh.z), b2 = new V3(att.x - rh.x, gy, att.z - rh.z);
          cols.cyl(b1, att, r * 0.85, 10, r * 0.6); cols.cyl(b2, att, r * 0.85, 10, r * 0.6);
          const mid1 = b1.clone().lerp(att, 0.5), mid2 = b2.clone().lerp(att, 0.5); cols.cyl(mid1, mid2, r * 0.4, 6);
          footer(b1.x, b1.z, r * 2); footer(b2.x, b2.z, r * 2);
        } else {
          cols.cyl(new V3(att.x, gy, att.z), att, r, 10, r * 0.85); footer(att.x, att.z, r * 2.1);
        }
        const sp = f.c.clone().addScaledVector(f.u, st.spine.oy);
        cols.cyl(att, sp, r * 0.7, 8);
      }
    } else if (T.supports === 'colgada') {
      let last = -99;
      for (let i = 0; i < tr.n; i++) {
        const f = fr[i];
        if (f.s - last < 8 || f.u.y < 0.55 || tr.s[i] < sLen + 2) continue;
        const top = f.c.clone().addScaledVector(f.u, st.spine.oy + st.spine.h / 2);
        const rh = new V3(f.r.x, 0, f.r.z); if (rh.lengthSq() < 1e-4) continue; rh.normalize();
        let done = false;
        for (const side of [1, -1]) {
          const bx = top.x + rh.x * side * 3.1, bz = top.z + rh.z * side * 3.1;
          if (blocked(bx, bz, top.y + 1.5, i, 1.6)) continue;
          const gy = World.heightAt(bx, bz), H = top.y + 1.1 - gy, r = 0.3 + H * 0.004;
          const ct = new V3(bx, top.y + 1.1, bz);
          cols.cyl(new V3(bx, gy, bz), ct, r, 10, r * 0.85);
          cols.cyl(ct, top.clone().addScaledVector(f.u, 0.15), r * 0.75, 8);
          cols.cyl(new V3(bx, top.y - 1.2, bz), top.clone().addScaledVector(f.u, -0.1).addScaledVector(rh, side * 0.4), r * 0.4, 6);
          footer(bx, bz, r * 2.2); done = true; break;
        }
        if (done) last = f.s;
      }
    } else if (T.supports === 'madera') {
      const beams = [];
      const beam = (a, b, w) => beams.push([a, b, w]);
      let last = -99, prev = null;
      for (let i = 0; i < tr.n; i++) {
        const f = fr[i];
        if (f.s - last < 3.2) continue;
        if (f.u.y < 0.5 || tr.s[i] < sLen) { prev = null; continue; }
        const att = f.c.clone().addScaledVector(f.u, st.deck.oy - st.deck.h / 2);
        const rh = new V3(f.r.x, 0, f.r.z); if (rh.lengthSq() < 1e-4) continue; rh.normalize();
        const pa = att.clone().addScaledVector(rh, 1.15), pb = att.clone().addScaledVector(rh, -1.15);
        const ga = World.heightAt(pa.x, pa.z), gb = World.heightAt(pb.x, pb.z);
        if (att.y - Math.min(ga, gb) < 0.8) { last = f.s; prev = null; continue; }
        if (blocked(att.x, att.z, att.y, i, 2.3)) { prev = null; continue; }
        last = f.s;
        const A0 = new V3(pa.x, ga, pa.z), B0 = new V3(pb.x, gb, pb.z);
        const wid = att.y > 25 ? 1 + (att.y - 25) * 0.05 : 0;
        if (wid > 0) { A0.addScaledVector(rh, wid); B0.addScaledVector(rh, -wid); }
        beam(A0, pa, 0.24); beam(B0, pb, 0.24);
        const H = att.y - Math.min(ga, gb), lv = Math.max(1, Math.round(H / 3.4));
        const levels = [];
        for (let l = 1; l <= lv; l++) {
          const t = l / lv;
          const a = A0.clone().lerp(pa, t), b = B0.clone().lerp(pb, t);
          levels.push([a, b]);
          beam(a, b, 0.16);
          const a0 = l === 1 ? A0 : levels[l - 2][0], b0 = l === 1 ? B0 : levels[l - 2][1];
          if (l % 2) beam(a0, b, 0.12); else beam(b0, a, 0.12);
        }
        if (prev && prev.levels.length) {
          const pl = prev.levels;
          for (let l = 0; l < Math.min(levels.length, pl.length); l += 2) {
            beam(levels[l][0], pl[l][0], 0.12); beam(levels[l][1], pl[l][1], 0.12);
          }
          beam(levels[levels.length - 1][0], pl[pl.length - 1][0], 0.14); beam(levels[levels.length - 1][1], pl[pl.length - 1][1], 0.14);
        }
        prev = { levels };
        footer(A0.x, A0.z, 0.35); footer(B0.x, B0.z, 0.35);
      }
      if (beams.length) {
        const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), supMat, beams.length);
        const up = new V3(0, 1, 0), q = new THREE.Quaternion(), sc = new V3(), mid = new V3(), d = new V3();
        beams.forEach(([a, b, w], k) => {
          d.subVectors(b, a); const L = d.length(); d.divideScalar(L || 1);
          q.setFromUnitVectors(up, d); mid.addVectors(a, b).multiplyScalar(0.5); sc.set(w, L, w);
          m4.compose(mid, q, sc); im.setMatrixAt(k, m4);
        });
        im.castShadow = true; im.receiveShadow = true; g.add(im);
      }
    }
    if (cols.vc) { const m = new THREE.Mesh(cols.build(), supMat); m.castShadow = true; m.receiveShadow = true; g.add(m); }
    if (foot.length) {
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.15, 0.6, 10), this.material('concrete', () => new THREE.MeshStandardMaterial({ color: 0xbdbab3, roughness: 0.9 })), foot.length);
      foot.forEach((f, k) => { m4.makeScale(f[3], 1, f[3]); m4.setPosition(f[0], f[1] + 0.2, f[2]); im.setMatrixAt(k, m4); });
      im.receiveShadow = true; im.castShadow = true; g.add(im);
    }
  }
  buildStation(tr, fr, st, g, design) {
    const T = tr.T;
    const a = fr[0], L = tr.stationLen;
    const railY = a.c.y, hang = T.hang;
    const len = L + 4, zc = L / 2;
    const conc = this.material('concrete', () => new THREE.MeshStandardMaterial({ color: 0xbdbab3, roughness: 0.9 }));
    const floorM = this.material('stfloor', () => { const t = Tex.paving(); t.repeat.set(3, 6); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); });
    const sg = new THREE.Group(); g.add(sg);
    const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; sg.add(b); return b; };
    let floorY;
    if (!hang) {
      floorY = railY + 0.25;
      box(4.2, floorY, len, 3.2, floorY / 2, zc, conc); box(3.6, floorY, len, -3.0, floorY / 2, zc, conc);
      box(4.2, 0.06, len, 3.2, floorY + 0.03, zc, floorM); box(3.6, 0.06, len, -3.0, floorY + 0.03, zc, floorM);
    } else {
      floorY = tr.rider[0].y - 1.55;
      box(10, floorY, len, 0, floorY / 2, zc, conc); box(10, 0.06, len, 0, floorY + 0.03, zc, floorM);
    }
    const roofY = hang ? railY + 1.9 : railY + 3.9;
    const roofTex = Tex.stripes(design.colors.track, '#ffffff', 12); roofTex.repeat.set(1, 1);
    const roofM = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.55, metalness: 0.1 });
    const roof = box(12, 0.5, len + 2, 0, roofY, zc, roofM);
    const colM = this.material('stcol', () => new THREE.MeshStandardMaterial({ color: 0xeceff1, metalness: 0.5, roughness: 0.35 }));
    for (let z = 0; z <= len; z += len / 4) for (const x of [-5.6, 5.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, roofY, 10), colM); c.position.set(x, roofY / 2, z - 2 + 0); c.castShadow = true; sg.add(c); }
    // letrero
    const tex = Tex.text([['SUPER THEME PARK', 34], [design.name.toUpperCase().slice(0, 22), 60]], 1024, 256, [design.colors.track, '#1a1a2e'], '#ffffff');
    const signM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.0 });
    this.signMat = signM;
    for (const z of [-2.95, len - 1.05]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), signM); s.position.set(0, roofY + 1.6, z); if (z < 0) s.rotation.y = Math.PI; sg.add(s); }
    box(10.4, 2.8, 0.2, 0, roofY + 1.6, -2.75, colM); box(10.4, 2.8, 0.2, 0, roofY + 1.6, len - 1.25, colM);
    // barandillas y puertas
    const rail = new GB();
    const side = hang ? 4.9 : 5.2;
    rail.cyl(new V3(side, floorY + 1.05, -1.5), new V3(side, floorY + 1.05, len - 2.5), 0.05, 6);
    for (let z = -1.5; z <= len - 2.5; z += 2) rail.cyl(new V3(side, floorY, z), new V3(side, floorY + 1.05, z), 0.04, 5);
    const gx = hang ? 2.1 : 1.15;
    for (let z = 1; z < L - 1; z += T.carLen / T.rows) { rail.box(new V3(gx, floorY + 0.5, z), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.05, 1.0, 0.7); }
    const rm = new THREE.Mesh(rail.build(), colM); sg.add(rm);
    // luces del techo
    const lg = new GB(); for (let z = 0; z < len - 2; z += 2.5) lg.box(new V3(0, roofY - 0.27, z), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 9, 0.05, 0.25);
    const lm = new THREE.Mesh(lg.build(), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff3d6).multiplyScalar(4), toneMapped: false }));
    sg.add(lm); this.stationLights = lm;
    sg.position.x = a.c.x; // la estación siempre está en el origen y mirando a +Z
  }
  buildLights(tr, fr, st, g, design) {
    const pts = []; let last = -9;
    const oy = st.spine && st.spine.oy > 0 ? st.spine.oy + 0.33 : (st.flat ? -0.05 : 0.02);
    for (const f of fr) { if (f.s - last < 1.8) continue; last = f.s; pts.push(f); }
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length * 2);
    const m = new THREE.Matrix4(), c = new THREE.Color(), base = new THREE.Color(design.colors.track);
    let k = 0;
    pts.forEach((f, i) => {
      for (const sx of [-1, 1]) {
        const off = (st.gauge + 0.13) * sx;
        m.makeTranslation(f.c.x + f.r.x * off + f.u.x * oy, f.c.y + f.r.y * off + f.u.y * oy, f.c.z + f.r.z * off + f.u.z * oy);
        im.setMatrixAt(k, m);
        c.setHSL((i * 0.013) % 1, 0.9, 0.6).lerp(base, 0.35).multiplyScalar(5); im.setColorAt(k, c); k++;
      }
    });
    im.frustumCulled = false; g.add(im); this.nightLights = im;
  }
  buildMarker(tr, g) {
    this.marker = null;
    if (tr.closedLoop || tr.ended) return;
    const n = tr.n - 1, p = tr.rail[n], t = tr.tan[n], u = tr.up[n];
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x40ffb0).multiplyScalar(3), toneMapped: false, transparent: true, opacity: 0.9 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 16), mat); cone.rotation.x = Math.PI / 2; cone.position.z = 1.6; grp.add(cone);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 40), mat); grp.add(ring);
    const m = new THREE.Matrix4().makeBasis(new V3().crossVectors(u, t), u, t); grp.quaternion.setFromRotationMatrix(m);
    grp.position.copy(p); g.add(grp); this.marker = grp;
  }
  highlight(tr, pieceIdx, color) {
    if (this.hl) { this.group && this.group.remove(this.hl); this.hl.geometry.dispose(); this.hl = null; }
    if (pieceIdx == null || !this.group) return;
    let r = pieceIdx === -1 ? [0, Math.min(tr.n, 4 + Math.round(tr.stationLen / STEP))] : pieceIdx >= tr.pieceRanges.length ? tr.closeRange : tr.pieceRanges[pieceIdx];
    if (!r || r[1] - r[0] < 2) return;
    const fr = [];
    for (let i = r[0]; i < r[1]; i++) fr.push({ c: tr.rider[i].clone().addScaledVector(tr.up[i], tr.T.hang ? 0.6 : -0.5), r: tr.right[i], u: tr.up[i], s: tr.s[i] });
    const gb = new GB(); gb.tube(fr, 0, 0, 1.25, 10, false);
    const m = new THREE.Mesh(gb.build(), new THREE.MeshBasicMaterial({ color: new THREE.Color(color || 0x30e0ff).multiplyScalar(1.4), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.renderOrder = 5; this.group.add(m); this.hl = m;
  }
  setNight(n) {
    this.night = n;
    if (this.nightLights) this.nightLights.visible = n;
    if (this.signMat) this.signMat.emissiveIntensity = n ? 0.9 : 0.0;
  }
  update(dt, chainSpeed) {
    if (this.chainTex) this.chainTex.offset.x -= dt * (chainSpeed || 4) * 1.2;
    if (this.marker) { const k = 1 + Math.sin(World.t * 4) * 0.12; this.marker.children[1].scale.set(k, k, k); }
  }
}
TrackMesh.mats = {}; TrackMesh.chainTex = null; TrackMesh.all = new Set();
