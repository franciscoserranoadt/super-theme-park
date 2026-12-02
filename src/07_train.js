/* ===================== Trenes y pasajeros ===================== */
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0xd9a066];
const SHIRT = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00, 0x00acc1, 0xffffff, 0x263238, 0xec407a, 0x7cb342, 0x5c6bc0];
const HAIR = [0x2b1b10, 0x4a2f1b, 0x111111, 0xb5832e, 0x7a4a26, 0xdcc48a];

class TrainMesh {
  constructor(parent) { this._parent = parent; this.group = null; }
  get parent() { return this._parent || World.scene; }
  dispose() {
    if (!this.group) return;
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.parent.remove(this.group); this.group = null;
  }
  build(tr, design) {
    this.dispose();
    const T = tr.T, N = design.cars || T.cars;
    this.T = T; this.N = N; this.tr = tr; this.design = design;
    const g = this.group = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color: design.colors.train, roughness: 0.28, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
    const mats = {
      paint, dark: new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.55, metalness: 0.6 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 1 }),
      seat: new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.7, metalness: 0.1 }),
      restr: new THREE.MeshStandardMaterial({ color: T.track === 'madera' ? 0xd7d7d7 : 0xffc400, roughness: 0.4, metalness: 0.3 }),
      people: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
      glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2c0).multiplyScalar(5), toneMapped: false })
    };
    this.mats = mats;
    this.cars = []; this.riders = [];
    const r = rng(design.id.length * 977 + N);
    for (let k = 0; k < N; k++) {
      const car = this.makeCar(T, mats, k === 0, k === N - 1, design.backwards, r);
      g.add(car.group); this.cars.push(car);
    }
    // brazos instanciados
    const armGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.58, 6).translate(0, -0.29, 0);
    const hand = new THREE.SphereGeometry(0.07, 6, 4).translate(0, -0.6, 0);
    const ag = new GB(); ag.geo(armGeo); ag.geo(hand);
    this.arms = new THREE.InstancedMesh(ag.build(), new THREE.MeshStandardMaterial({ roughness: 0.7 }), Math.max(1, this.riders.length));
    this.arms.frustumCulled = false;
    const c = new THREE.Color();
    this.riders.forEach((rd, i) => { this.arms.setColorAt(i, c.set(rd.shirt)); });
    g.add(this.arms);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    this.parent.add(g);
    this.fr = { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() };
    this.fa = { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() };
    this.fb = { rider: new V3(), up: new V3(), tan: new V3(), right: new V3(), rail: new V3(), kap: new V3() };
  }
  makeCar(T, mats, isFront, isLast, backwards, r) {
    const group = new THREE.Group();
    const L = T.carLen - 0.22, kind = T.train;
    const body = new GB(), dark = new GB(), chrome = new GB(), seat = new GB(), restr = new GB(), ppl0 = new GB(true), povPpl = new GB(true);
    let ppl = ppl0;
    const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
    const seatsX = [];
    const W = T.seats === 4 ? 3.3 : 1.62;
    for (let s = 0; s < T.seats; s++) seatsX.push((s - (T.seats - 1) / 2) * (W / T.seats) * 0.98);
    const rowsZ = []; for (let rw = 0; rw < T.rows; rw++) rowsZ.push(L / 2 - 0.62 - rw * (L / T.rows) + (T.rows === 1 ? -L * 0.1 : 0));
    const h = T.h;
    const shoulders = [];
    const povSeat = T.seats === 4 ? 1 : 0;
    if (isFront) this.povX = seatsX[povSeat];
    const addRider = (x, z, seated, prone, hangLegs, pov) => {
      const skin = SKIN[r() * SKIN.length | 0], shirt = SHIRT[r() * SHIRT.length | 0], hair = HAIR[r() * HAIR.length | 0], pants = [0x1e2a44, 0x3b3b3b, 0x5d4037, 0x283593][r() * 4 | 0];
      const hy = T.hang ? -h : h;
      ppl = pov ? povPpl : ppl0;
      if (!prone) {
        ppl.color(shirt); ppl.geo(new THREE.CylinderGeometry(0.19, 0.21, 0.62, 10), new THREE.Matrix4().makeTranslation(x, hy - 0.02, z - 0.05));
        ppl.color(skin); ppl.geo(new THREE.SphereGeometry(0.135, 12, 10), new THREE.Matrix4().makeTranslation(x, hy + 0.47, z - 0.02));
        ppl.color(hair); ppl.geo(new THREE.SphereGeometry(0.145, 12, 6, 0, TAU, 0, Math.PI * 0.55), new THREE.Matrix4().makeTranslation(x, hy + 0.5, z - 0.05));
        ppl.color(pants);
        if (hangLegs) {
          for (const lx of [-0.09, 0.09]) { ppl.cyl(new V3(x + lx, hy - 0.36, z - 0.02), new V3(x + lx, hy - 0.42, z + 0.4), 0.075, 6); ppl.cyl(new V3(x + lx, hy - 0.42, z + 0.4), new V3(x + lx, hy - 0.95, z + 0.42), 0.065, 6); ppl.color(0xf5f5f5); ppl.geo(new THREE.BoxGeometry(0.11, 0.08, 0.22), new THREE.Matrix4().makeTranslation(x + lx, hy - 0.99, z + 0.48)); ppl.color(pants); }
        } else {
          for (const lx of [-0.09, 0.09]) ppl.cyl(new V3(x + lx, hy - 0.33, z - 0.02), new V3(x + lx, hy - 0.36, z + 0.42), 0.075, 6);
        }
        shoulders.push({ p: new V3(x + 0.23, hy + 0.22, z - 0.03), side: 1, shirt, pov }, { p: new V3(x - 0.23, hy + 0.22, z - 0.03), side: -1, shirt, pov });
      } else {
        // tumbado boca abajo, cabeza hacia delante
        ppl.color(shirt); ppl.geo(new THREE.CylinderGeometry(0.19, 0.21, 0.66, 10).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, hy, z));
        ppl.color(skin); ppl.geo(new THREE.SphereGeometry(0.135, 12, 10), new THREE.Matrix4().makeTranslation(x, hy - 0.02, z + 0.5));
        ppl.color(hair); ppl.geo(new THREE.SphereGeometry(0.145, 12, 6, 0, TAU, 0, Math.PI * 0.55).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, hy + 0.0, z + 0.47));
        ppl.color(pants); for (const lx of [-0.09, 0.09]) ppl.cyl(new V3(x + lx, hy, z - 0.32), new V3(x + lx, hy + 0.02, z - 1.15), 0.075, 6);
        shoulders.push({ p: new V3(x + 0.22, hy - 0.05, z + 0.25), side: 1, prone: true, shirt, pov }, { p: new V3(x - 0.22, hy - 0.05, z + 0.25), side: -1, prone: true, shirt, pov });
      }
    };
    const seatGrp = new THREE.Group();
    if (!T.hang) {
      // chasis y ruedas
      dark.box(new V3(0, 0.26, 0), X, Y, Z, 1.25, 0.16, L * 0.86);
      for (const sz of [-L * 0.33, L * 0.33]) for (const sx of [-0.56, 0.56]) {
        dark.cyl(new V3(sx - 0.07, 0.17, sz), new V3(sx + 0.07, 0.17, sz), 0.13, 10);
        dark.cyl(new V3(sx - 0.05, -0.15, sz), new V3(sx + 0.05, -0.15, sz), 0.08, 8);
        dark.box(new V3(sx + Math.sign(sx) * 0.13, 0.02, sz), X, Y, Z, 0.07, 0.4, 0.22);
      }
      const wall = { looping: 1.0, madera: 0.92, hiper: 0.74, lanzada: 0.8 }[kind] || 0.9;
      const floor = 0.36;
      // laterales con perfil curvo
      const sideShape = new THREE.Shape();
      sideShape.moveTo(-L / 2, floor); sideShape.lineTo(L / 2, floor);
      if (isFront) { sideShape.lineTo(L / 2 + 0.42, floor + 0.08); sideShape.quadraticCurveTo(L / 2 + 0.55, wall * 0.7, L / 2 + 0.05, wall * 0.92); }
      else sideShape.lineTo(L / 2, wall * 0.86);
      const nr = T.rows;
      for (let rw = 0; rw < nr; rw++) {
        const zf = rowsZ[rw] + 0.35, zb = rowsZ[rw] - 0.42;
        sideShape.lineTo(Math.min(L / 2, zf + 0.1), wall);
        sideShape.quadraticCurveTo(zf - 0.1, wall * 0.78, (zf + zb) / 2, wall * 0.74);
        sideShape.lineTo(zb, wall);
      }
      sideShape.lineTo(-L / 2, wall * 0.9);
      sideShape.lineTo(-L / 2, floor);
      const ext = new THREE.ExtrudeGeometry(sideShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 });
      ext.rotateY(-Math.PI / 2);
      body.geo(ext, new THREE.Matrix4().makeTranslation(W / 2 - 0.02, 0, 0));
      body.geo(ext, new THREE.Matrix4().makeTranslation(-W / 2 + 0.09, 0, 0));
      body.box(new V3(0, floor + 0.03, 0), X, Y, Z, W, 0.08, L);
      body.box(new V3(0, (floor + wall * 0.86) / 2, -L / 2 + 0.04), X, Y, Z, W, wall * 0.86 - floor, 0.07);
      if (isFront) {
        const nose = new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(W / 2, (wall - floor) * 0.55, 0.62);
        body.geo(nose, new THREE.Matrix4().makeTranslation(0, floor + (wall - floor) * 0.42, L / 2));
        chrome.box(new V3(0, floor + 0.1, L / 2 + 0.5), X, Y, Z, W * 0.8, 0.06, 0.06);
        for (const sx of [-0.45, 0.45]) chrome.geo(new THREE.SphereGeometry(0.08, 10, 8), new THREE.Matrix4().makeTranslation(sx, floor + 0.32, L / 2 + 0.52));
      } else body.box(new V3(0, (floor + wall * 0.8) / 2, L / 2 - 0.04), X, Y, Z, W, wall * 0.8 - floor, 0.07);
      chrome.box(new V3(W / 2 + 0.02, floor + 0.2, 0), X, Y, Z, 0.02, 0.05, L * 0.9);
      chrome.box(new V3(-W / 2 - 0.02, floor + 0.2, 0), X, Y, Z, 0.02, 0.05, L * 0.9);
      // asientos, sujeciones y pasajeros
      rowsZ.forEach((z, rw) => seatsX.forEach((x, si) => {
        const pov = isFront && rw === 0 && si === povSeat && !backwards;
        seat.box(new V3(x, h - 0.42, z), X, Y, Z, 0.5, 0.12, 0.48);
        seat.box(new V3(x, h + 0.05, z - 0.3), X, Y, Z, 0.5, 0.95, 0.1);
        seat.geo(new THREE.BoxGeometry(0.46, 0.16, 0.14).translate(0, 0, 0), new THREE.Matrix4().makeTranslation(x, h + 0.62, z - 0.28));
        if (T.restraint === 'otsr' && !pov) {
          for (const sx of [-0.17, 0.17]) {
            const c = new THREE.CatmullRomCurve3([new V3(x + sx, h + 0.55, z - 0.24), new V3(x + sx, h + 0.66, z - 0.02), new V3(x + sx, h + 0.3, z + 0.17), new V3(x + sx * 0.4, h - 0.22, z + 0.3)]);
            restr.geo(new THREE.TubeGeometry(c, 10, 0.05, 6));
          }
          restr.box(new V3(x, h - 0.2, z + 0.3), X, Y, Z, 0.24, 0.14, 0.12);
        } else if (T.restraint === 'otsr') {
          for (const sx of [-0.17, 0.17]) restr.cyl(new V3(x + sx * 0.6, h - 0.1, z + 0.32), new V3(x + sx * 0.4, h - 0.24, z + 0.3), 0.05, 6);
          restr.box(new V3(x, h - 0.12, z + 0.33), X, Y, Z, 0.3, 0.1, 0.12);
        } else {
          restr.cyl(new V3(x - 0.24, h - 0.13, z + 0.26), new V3(x + 0.24, h - 0.13, z + 0.26), 0.04, 6);
          restr.cyl(new V3(x, h - 0.13, z + 0.26), new V3(x, h - 0.42, z + 0.14), 0.04, 6);
        }
        addRider(x, z, true, false, false, pov);
      }));
    } else {
      // tren colgado: bogie arriba y asientos debajo
      dark.box(new V3(0, 0.28, 0), X, Y, Z, 1.3, 0.2, L * 0.8);
      for (const sz of [-L * 0.33, L * 0.33]) for (const sx of [-0.56, 0.56]) {
        dark.cyl(new V3(sx - 0.07, 0.17, sz), new V3(sx + 0.07, 0.17, sz), 0.13, 10);
        dark.cyl(new V3(sx - 0.05, -0.15, sz), new V3(sx + 0.05, -0.15, sz), 0.08, 8);
      }
      dark.box(new V3(0, -0.35, 0), X, Y, Z, 0.32, 0.9, 0.5);
      const prone = T.prone;
      const zc = prone ? 0 : rowsZ[0];
      const barY = prone ? -h + 0.42 : -h + 0.72;
      body.box(new V3(0, barY, zc - (prone ? 0 : 0.32)), X, Y, Z, W, 0.22, prone ? 1.5 : 0.42);
      body.box(new V3(0, (barY - 0.2) / 2 - 0.1, zc - (prone ? 0 : 0.2)), X, Y, Z, 0.42, Math.abs(barY) - 0.3, 0.42);
      if (isFront) { const nose = new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(W / 2, 0.16, 0.5); body.geo(nose, new THREE.Matrix4().makeTranslation(0, barY, zc + (prone ? 0.75 : -0.11))); }
      chrome.box(new V3(0, barY + 0.12, zc - (prone ? 0 : 0.32)), X, Y, Z, W * 0.96, 0.03, 0.03);
      seatsX.forEach((x, si) => {
        const pov = isFront && si === povSeat && !backwards;
        if (!prone) {
          seat.box(new V3(x, -h + 0.05, zc - 0.3), X, Y, Z, 0.5, 1.0, 0.1);
          seat.box(new V3(x, -h - 0.43, zc - 0.05), X, Y, Z, 0.46, 0.1, 0.45);
          if (!pov) for (const sx of [-0.17, 0.17]) {
            const c = new THREE.CatmullRomCurve3([new V3(x + sx, -h + 0.55, zc - 0.24), new V3(x + sx, -h + 0.66, zc - 0.02), new V3(x + sx, -h + 0.3, zc + 0.17), new V3(x + sx * 0.4, -h - 0.22, zc + 0.3)]);
            restr.geo(new THREE.TubeGeometry(c, 10, 0.05, 6));
          }
          addRider(x, zc, true, false, true, pov);
        } else {
          seat.box(new V3(x, -h + 0.25, zc), X, Y, Z, 0.5, 0.1, 1.4);
          restr.box(new V3(x, -h + 0.12, zc + 0.1), X, Y, Z, 0.46, 0.16, 0.7);
          addRider(x, zc, false, true, false, pov);
        }
      });
    }
    const mk = (gb, m, parent) => { if (!gb.vc) return; const mesh = new THREE.Mesh(gb.build(), m); (parent || group).add(mesh); return mesh; };
    mk(body, mats.paint); mk(dark, mats.dark); mk(chrome, mats.chrome);
    mk(seat, mats.seat, seatGrp); mk(restr, mats.restr, seatGrp); mk(ppl0, mats.people, seatGrp);
    const povMesh = mk(povPpl, mats.people, seatGrp);
    group.add(seatGrp);
    if (backwards && !T.hang) { seatGrp.rotation.y = Math.PI; }
    if (backwards && T.hang && !T.prone) { seatGrp.rotation.y = Math.PI; }
    for (const s of shoulders) {
      if (seatGrp.rotation.y) { s.p.x = -s.p.x; s.p.z = -s.p.z; s.side = -s.side; s.back = true; }
      s.brave = 0.35 + r() * 0.65; s.a = 0; s.car = this.cars.length;
      this.riders.push(s);
    }
    return { group, seatGrp, L, povMesh };
  }
  setPeople(v) { this.people = v; for (const c of this.cars) c.seatGrp.traverse(o => { if (o.isMesh && o.material === this.mats.people) o.visible = v && !(this.pov && o === c.povMesh); }); if (this.arms) this.arms.visible = v; }
  setPov(on) { this.pov = on; for (const c of this.cars) if (c.povMesh) c.povMesh.visible = !on; }
  place(s, sim, dt) {
    if (!this.group) return;
    const tr = this.tr, sp = this.T.carLen, m = new THREE.Matrix4();
    const fr = this.fr, fa = this.fa, fb = this.fb;
    for (let k = 0; k < this.N; k++) {
      const sc = s - k * sp - sp * 0.5;
      trackFrame(tr, sc, fr); trackFrame(tr, sc + 0.9, fa); trackFrame(tr, sc - 0.9, fb);
      const t = new V3().subVectors(fa.rail, fb.rail); if (t.lengthSq() < 1e-6) t.copy(fr.tan); t.normalize();
      const u = fr.up.clone().addScaledVector(t, -fr.up.dot(t)).normalize();
      const left = new V3().crossVectors(u, t);
      m.makeBasis(left, u, t); m.setPosition(fr.rail);
      const car = this.cars[k].group;
      car.matrixAutoUpdate = false; car.matrix.copy(m); car.matrixWorldNeedsUpdate = true;
      this.cars[k].mat = m.clone();
    }
    // brazos
    const gV = sim ? sim.gV : 1, v = sim ? Math.abs(sim.v) : 0, launch = sim ? sim.launching : 0;
    const am = new THREE.Matrix4(), rx = new THREE.Matrix4(), rz = new THREE.Matrix4(), tm = new THREE.Matrix4();
    this.riders.forEach((rd, i) => {
      const exc = clamp((0.7 - gV) * 1.6, 0, 1) + clamp((v - 14) / 16, 0, 1) * 0.7 + launch * 0.3;
      const target = sim && sim.state !== 'carga' && sim.state !== 'fin' ? smooth(clamp(exc * rd.brave * 1.3 - 0.15, 0, 1)) : 0;
      rd.a += (target - rd.a) * (1 - Math.exp(-(dt || 0.016) * (3 + rd.brave * 4)));
      const rest = rd.prone ? 1.4 : 0.7, up = rd.prone ? 1.9 : 2.75;
      const ang = rest + (up - rest) * rd.a;
      const back = rd.back ? -1 : 1;
      tm.makeTranslation(rd.p.x, rd.p.y, rd.p.z);
      rx.makeRotationX(-ang * back);
      rz.makeRotationZ(rd.side * (0.12 + rd.a * 0.35) * back);
      am.copy(this.cars[rd.car].mat).multiply(tm).multiply(rz).multiply(rx);
      if (rd.pov && this.pov) am.makeScale(0, 0, 0);
      this.arms.setMatrixAt(i, am);
    });
    this.arms.instanceMatrix.needsUpdate = true;
  }
}
