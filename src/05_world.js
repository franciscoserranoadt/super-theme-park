/* ===================== Mundo: render, cielo, terreno, parque ===================== */

/* --- Constructor de geometría combinada --- */
class GB {
  constructor(colors) { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = colors ? [] : null; this.c = [1, 1, 1]; }
  get vc() { return this.pos.length / 3; }
  color(hex) { const c = new THREE.Color(hex); this.c = [c.r, c.g, c.b]; return this; }
  v(x, y, z, nx, ny, nz, u, w) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, w); if (this.col) this.col.push(this.c[0], this.c[1], this.c[2]); }
  // tubo a lo largo de marcos {c, r, u, s}
  tube(fr, ox, oy, rad, seg, closed, ry) {
    const base = this.vc, n = fr.length;
    ry = ry || rad;
    for (let i = 0; i < n; i++) {
      const f = fr[i];
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * TAU, ca = Math.cos(a), sa = Math.sin(a);
        const nx = f.r.x * ca + f.u.x * sa, ny = f.r.y * ca + f.u.y * sa, nz = f.r.z * ca + f.u.z * sa;
        this.v(f.c.x + f.r.x * (ox + rad * ca) + f.u.x * (oy + ry * sa), f.c.y + f.r.y * (ox + rad * ca) + f.u.y * (oy + ry * sa), f.c.z + f.r.z * (ox + rad * ca) + f.u.z * (oy + ry * sa), nx, ny, nz, f.s * 0.25, j / seg);
      }
    }
    const rows = closed ? n : n - 1;
    for (let i = 0; i < rows; i++) {
      const a0 = base + i * (seg + 1), b0 = base + ((i + 1) % n) * (seg + 1);
      for (let j = 0; j < seg; j++) { const a = a0 + j, b = b0 + j; this.idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  }
  // perfil rectangular barrido (cuatro caras planas)
  rect(fr, ox, oy, w, h, closed, uScale) {
    const n = fr.length, hw = w / 2, hh = h / 2;
    const faces = [[1, 0, hw, -hh, hw, hh], [0, 1, hw, hh, -hw, hh], [-1, 0, -hw, hh, -hw, -hh], [0, -1, -hw, -hh, hw, -hh]];
    for (const F of faces) {
      const base = this.vc;
      for (let i = 0; i < n; i++) {
        const f = fr[i];
        const nx = f.r.x * F[0] + f.u.x * F[1], ny = f.r.y * F[0] + f.u.y * F[1], nz = f.r.z * F[0] + f.u.z * F[1];
        for (let k = 0; k < 2; k++) {
          const px = ox + F[2 + k * 2], py = oy + F[3 + k * 2];
          this.v(f.c.x + f.r.x * px + f.u.x * py, f.c.y + f.r.y * px + f.u.y * py, f.c.z + f.r.z * px + f.u.z * py, nx, ny, nz, f.s * (uScale || 0.5), k * (Math.abs(F[0]) ? h : w));
        }
      }
      const rows = closed ? n : n - 1;
      for (let i = 0; i < rows; i++) { const a = base + i * 2, b = base + ((i + 1) % n) * 2; this.idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  }
  cyl(a, b, r, seg, r2) {
    const d = new V3().subVectors(b, a), L = d.length(); if (L < 1e-4) return;
    d.divideScalar(L);
    const t = Math.abs(d.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0);
    const x = new V3().crossVectors(d, t).normalize(), y = new V3().crossVectors(d, x);
    const base = this.vc; r2 = r2 == null ? r : r2;
    for (let k = 0; k < 2; k++) {
      const p = k ? b : a, rr = k ? r2 : r;
      for (let j = 0; j <= seg; j++) {
        const an = j / seg * TAU, c = Math.cos(an), s = Math.sin(an);
        const nx = x.x * c + y.x * s, ny = x.y * c + y.y * s, nz = x.z * c + y.z * s;
        this.v(p.x + nx * rr, p.y + ny * rr, p.z + nz * rr, nx, ny, nz, j / seg, k * L);
      }
    }
    for (let j = 0; j < seg; j++) { const i0 = base + j, i1 = base + seg + 1 + j; this.idx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1); }
  }
  // caja orientada: centro, ejes (unitarios) y tamaños
  box(c, ax, ay, az, sx, sy, sz) {
    if (new V3().crossVectors(ax, ay).dot(az) < 0) az = az.clone().negate();
    const h = [sx / 2, sy / 2, sz / 2], A = [ax, ay, az];
    for (let f = 0; f < 6; f++) {
      const k = f >> 1, sg = f & 1 ? -1 : 1;
      const n = A[k], u = A[(k + 1) % 3], w = A[(k + 2) % 3], hu = h[(k + 1) % 3], hw = h[(k + 2) % 3];
      const base = this.vc;
      for (let q = 0; q < 4; q++) {
        const su = (q === 1 || q === 2) ? 1 : -1, sw = q >= 2 ? 1 : -1;
        const px = c.x + n.x * h[k] * sg + u.x * hu * su * sg + w.x * hw * sw;
        const py = c.y + n.y * h[k] * sg + u.y * hu * su * sg + w.y * hw * sw;
        const pz = c.z + n.z * h[k] * sg + u.z * hu * su * sg + w.z * hw * sw;
        this.v(px, py, pz, n.x * sg, n.y * sg, n.z * sg, (su + 1) / 2 * hu * 2, (sw + 1) / 2 * hw * 2);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  geo(geom, matrix) { // añade una BufferGeometry de three
    const g = geom.index ? geom : geom;
    const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
    const base = this.vc, m = matrix, nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
    const tv = new V3(), tn = new V3();
    for (let i = 0; i < p.count; i++) {
      tv.fromBufferAttribute(p, i); tn.fromBufferAttribute(nn, i);
      if (m) { tv.applyMatrix4(m); tn.applyMatrix3(nm).normalize(); }
      this.v(tv.x, tv.y, tv.z, tn.x, tn.y, tn.z, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.vc > 65000 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

/* --- Texturas procedurales --- */
const Tex = {
  canvas(w, h, fn, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); fn(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (repeat) t.repeat.set(repeat, repeat);
    return t;
  },
  grass() {
    return this.canvas(512, 512, (x, w, h) => {
      x.fillStyle = '#5f8f3a'; x.fillRect(0, 0, w, h);
      const r = rng(7);
      for (let i = 0; i < 26000; i++) {
        const g = 90 + r() * 80 | 0, rr = 50 + r() * 50 | 0;
        x.fillStyle = `rgba(${rr},${g},${30 + r() * 30 | 0},${0.25 + r() * 0.5})`;
        const px = r() * w, py = r() * h; x.fillRect(px, py, 1 + r() * 2, 2 + r() * 4);
      }
      for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(40,70,20,${0.06 + r() * 0.08})`; x.beginPath(); x.arc(r() * w, r() * h, 10 + r() * 40, 0, TAU); x.fill(); }
    });
  },
  paving() {
    return this.canvas(256, 256, (x, w, h) => {
      x.fillStyle = '#c9b79a'; x.fillRect(0, 0, w, h);
      const r = rng(3);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const o = j % 2 ? 16 : 0; const l = 180 + r() * 40 | 0;
        x.fillStyle = `rgb(${l},${l - 15},${l - 40})`; x.fillRect(i * 32 + o + 1, j * 32 + 1, 30, 30);
      }
      for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.08})`; x.fillRect(r() * w, r() * h, 1, 1); }
    });
  },
  wood() {
    return this.canvas(256, 256, (x, w, h) => {
      const r = rng(11);
      for (let j = 0; j < 16; j++) {
        const l = 0.8 + r() * 0.25;
        x.fillStyle = `rgb(${150 * l | 0},${100 * l | 0},${60 * l | 0})`; x.fillRect(0, j * 16, w, 15);
        for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(60,35,15,${r() * 0.25})`; x.fillRect(r() * w, j * 16 + r() * 15, 20 + r() * 80, 1); }
        x.fillStyle = 'rgba(40,25,10,0.7)'; x.fillRect(0, j * 16 + 15, w, 1);
      }
    });
  },
  stripes(a, b, n) {
    return this.canvas(256, 64, (x, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * w / n, 0, w / n + 1, h); } });
  },
  chain() {
    return this.canvas(64, 64, (x, w, h) => {
      x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#8a8f96'; x.lineWidth = 5;
      for (let i = 0; i < 2; i++) { x.beginPath(); x.ellipse(32, 16 + i * 32, 10, 15, 0, 0, TAU); x.stroke(); }
      x.fillStyle = '#555'; x.fillRect(29, 0, 6, 64);
    });
  },
  text(lines, w, h, bg, fg) {
    return this.canvas(w, h, (x) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]);
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      lines.forEach((l, i) => { x.font = `900 ${l[1]}px Arial Black, Arial`; x.fillText(l[0], w / 2, h * (i + 1) / (lines.length + 1)); });
    });
  },
  glow() {
    const t = this.canvas(64, 64, (x, w, h) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
};

/* --- Shaders --- */
const NOISE_GLSL = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
`;
const SKY_FRAG = NOISE_GLSL + `
uniform vec3 sunDir; uniform float night; uniform float time;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir); float y = d.y;
  float sd = max(dot(d, sunDir), 0.0);
  vec3 zen = mix(vec3(0.06,0.24,0.66), vec3(0.006,0.012,0.04), night);
  vec3 hor = mix(vec3(0.62,0.76,0.92), vec3(0.05,0.075,0.15), night);
  vec3 col = mix(hor, zen, pow(clamp(y,0.0,1.0), 0.5));
  float lowS = 1.0 - smoothstep(-0.05, 0.45, sunDir.y);
  col += (1.0-night) * vec3(1.0,0.45,0.18) * pow(sd, 6.0) * 0.55 * (1.0 - smoothstep(0.0, 0.5, y)) * (0.4 + lowS);
  col += (1.0-night) * (vec3(1.0,0.92,0.75) * pow(sd, 1600.0) * 60.0 + vec3(1.0,0.75,0.45) * pow(sd, 90.0) * 0.9);
  if (night > 0.5) {
    vec2 sp = d.xz / (abs(y) + 0.25) * 140.0; float st = hash(floor(sp));
    col += vec3(0.9,0.95,1.0) * step(0.9975, st) * smoothstep(0.0, 0.15, y) * (0.6 + 0.4*sin(time*3.0 + st*80.0)) * 3.0;
    col += vec3(0.9,0.93,1.0) * smoothstep(0.99955, 0.9997, sd) * 6.0 + vec3(0.25,0.3,0.45)*pow(sd,30.0)*0.5;
  }
  if (y > 0.0) {
    vec2 uv = d.xz / (y + 0.10) * 0.9 + vec2(time*0.004, time*0.0015);
    float c = fbm(uv * 1.6); c = smoothstep(0.5, 0.82, c) * smoothstep(0.0, 0.2, y);
    vec3 lit = mix(vec3(1.0,0.98,0.95), vec3(0.06,0.07,0.11), night);
    vec3 shade = mix(vec3(0.62,0.67,0.76), vec3(0.03,0.035,0.06), night);
    vec3 cc = mix(shade, lit, clamp(fbm(uv*1.6+vec2(0.15,0.1)) * 1.2, 0.0, 1.0)) + (1.0-night)*vec3(1.0,0.7,0.4)*pow(sd,8.0)*0.5;
    col = mix(col, cc, c * 0.92);
  }
  col = mix(col, mix(vec3(0.44,0.52,0.56), vec3(0.02,0.03,0.05), night), smoothstep(0.0, -0.06, y));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SKY_VERT = `varying vec3 vDir; void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`;

const WATER_VERT = `varying vec3 vW; void main(){ vec4 p = vec4(position,1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  vec4 w = modelMatrix*p; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const WATER_FRAG = NOISE_GLSL + `
uniform float time; uniform vec3 sunDir; uniform float night; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
varying vec3 vW;
void main(){
  vec2 p = vW.xz*0.12;
  float e = 0.08;
  float h0 = fbm(p + time*0.05) + 0.5*fbm(p*2.7 - time*0.07);
  float hx = fbm(p+vec2(e,0.0) + time*0.05) + 0.5*fbm((p+vec2(e,0.0))*2.7 - time*0.07);
  float hz = fbm(p+vec2(0.0,e) + time*0.05) + 0.5*fbm((p+vec2(0.0,e))*2.7 - time*0.07);
  vec3 n = normalize(vec3((h0-hx)*2.2, 1.0, (h0-hz)*2.2));
  vec3 v = normalize(cameraPosition - vW);
  float fr = 0.02 + 0.98*pow(1.0 - max(dot(n,v),0.0), 5.0);
  vec3 r = reflect(-v, n);
  vec3 sky = mix(mix(vec3(0.55,0.7,0.88), vec3(0.12,0.3,0.66), clamp(r.y,0.0,1.0)), vec3(0.02,0.03,0.07), night);
  vec3 deep = mix(vec3(0.02,0.09,0.12), vec3(0.003,0.01,0.02), night);
  vec3 col = mix(deep, sky, fr);
  float spec = pow(max(dot(r, sunDir),0.0), 400.0);
  col += mix(vec3(1.0,0.9,0.7)*spec*14.0, vec3(0.7,0.8,1.0)*spec*3.0, night);
  float d = length(cameraPosition - vW);
  col = mix(col, fogColor, smoothstep(fogNear, fogFar, d));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* --- Postproceso: bloom + tonemapping ACES + viñeta --- */
class Post {
  constructor(renderer, msaa) {
    this.r = renderer;
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true };
    this.rt = new THREE.WebGLRenderTarget(4, 4, Object.assign({ samples: msaa ? 4 : 0 }, opt));
    this.mips = []; for (let i = 0; i < 6; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, Object.assign({}, opt, { depthBuffer: false })));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.sc = new THREE.Scene();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(geo); this.quad.frustumCulled = false; this.sc.add(this.quad);
    const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
    this.down = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, texel: { value: new THREE.Vector2() }, thr: { value: 0 } }, vertexShader: V, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tex; uniform vec2 texel; uniform float thr; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tex, vUv + texel*vec2(-1.,-1.)).rgb + texture2D(tex, vUv + texel*vec2(1.,-1.)).rgb + texture2D(tex, vUv + texel*vec2(-1.,1.)).rgb + texture2D(tex, vUv + texel*vec2(1.,1.)).rgb;
        c *= 0.25; c += texture2D(tex, vUv).rgb; c *= 0.5;
        if (thr > 0.0) { float l = max(c.r, max(c.g, c.b)); float k = clamp((l - thr) / (l + 0.0001), 0.0, 1.0); c = min(c * k, vec3(40.0)); }
        gl_FragColor = vec4(c, 1.0); }`
    });
    this.up = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, texel: { value: new THREE.Vector2() } }, vertexShader: V, depthTest: false, depthWrite: false,
      blending: THREE.AdditiveBlending, transparent: true,
      fragmentShader: `uniform sampler2D tex; uniform vec2 texel; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tex, vUv).rgb*4.0;
        c += (texture2D(tex, vUv+vec2(texel.x,0.)).rgb + texture2D(tex, vUv-vec2(texel.x,0.)).rgb + texture2D(tex, vUv+vec2(0.,texel.y)).rgb + texture2D(tex, vUv-vec2(0.,texel.y)).rgb)*2.0;
        c += texture2D(tex, vUv+texel).rgb + texture2D(tex, vUv-texel).rgb + texture2D(tex, vUv+vec2(texel.x,-texel.y)).rgb + texture2D(tex, vUv+vec2(-texel.x,texel.y)).rgb;
        gl_FragColor = vec4(c/16.0, 1.0); }`
    });
    this.comp = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, bloom: { value: null }, strength: { value: 0.35 }, exposure: { value: 1.0 }, vig: { value: 0.32 }, flash: { value: 0 } }, vertexShader: V, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tex, bloom; uniform float strength, exposure, vig, flash; varying vec2 vUv;
      vec3 aces(vec3 x){ x *= 0.6; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      void main(){ vec3 c = texture2D(tex, vUv).rgb + texture2D(bloom, vUv).rgb * strength;
        c = aces(c * exposure);
        vec2 q = vUv - 0.5; c *= 1.0 - vig * dot(q, q) * 2.2;
        c = mix(c, vec3(1.0), flash);
        c = pow(c, vec3(1.0/2.2));
        gl_FragColor = vec4(c, 1.0); }`
    });
  }
  setSize(w, h) {
    this.rt.setSize(w, h);
    let mw = w >> 1, mh = h >> 1;
    for (const m of this.mips) { m.setSize(Math.max(2, mw), Math.max(2, mh)); mw >>= 1; mh >>= 1; }
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  render(scene, camera) {
    const r = this.r;
    r.setRenderTarget(this.rt); r.render(scene, camera);
    let src = this.rt;
    for (let i = 0; i < this.mips.length; i++) {
      const m = this.mips[i];
      this.down.uniforms.tex.value = src.texture;
      this.down.uniforms.texel.value.set(1 / src.width, 1 / src.height);
      this.down.uniforms.thr.value = i === 0 ? 1.0 : 0;
      this.pass(this.down, m); src = m;
    }
    for (let i = this.mips.length - 1; i > 0; i--) {
      this.up.uniforms.tex.value = this.mips[i].texture;
      this.up.uniforms.texel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      r.autoClear = false; this.pass(this.up, this.mips[i - 1]); r.autoClear = true;
    }
    this.comp.uniforms.tex.value = this.rt.texture; this.comp.uniforms.bloom.value = this.mips[0].texture;
    this.pass(this.comp, null);
  }
}

/* --- El mundo --- */
const World = {
  t: 0, night: false,
  init(canvas) {
    const q = Settings.quality;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q === 'baja', powerPreference: 'high-performance', stencil: false });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'ultra' ? 2.2 : q === 'alta' ? 1.6 : q === 'media' ? 1.25 : 1));
    r.shadowMap.enabled = q !== 'baja';
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.85;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.post = q === 'baja' ? null : new Post(r, q === 'alta' || q === 'ultra');
    const s = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 6000);
    s.fog = new THREE.Fog(0xa8c2dc, 250, 2600);
    // luces
    this.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4d6b35, 0.55); s.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff1dc, 3.0);
    sun.castShadow = q !== 'baja';
    const sz = q === 'ultra' ? 4096 : q === 'alta' ? 2048 : 1024;
    sun.shadow.mapSize.set(sz, sz);
    const sc = sun.shadow.camera; sc.left = -95; sc.right = 95; sc.top = 95; sc.bottom = -95; sc.near = 10; sc.far = 900;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    s.add(sun); s.add(sun.target);
    this.sunDir = new V3(0.45, 0.55, 0.35).normalize();
    // cielo
    this.skyMat = new THREE.ShaderMaterial({ uniforms: { sunDir: { value: this.sunDir }, night: { value: 0 }, time: { value: 0 } }, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), this.skyMat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; s.add(this.sky);
    this.pmrem = new THREE.PMREMGenerator(r);
    this.buildTerrain(); this.buildTrees(); this.buildPark();
    this.setTime(Settings.night ? 22.5 : 13, true);
    this.resize();
  },
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.post) { const pr = this.renderer.getPixelRatio(); this.post.setSize(Math.floor(w * pr), Math.floor(h * pr)); }
  },
  setNight(n) { this.setTime(n ? 22.5 : 13, true); },
  // hora del día continua (0-24): sol, cielo, niebla, exposición y luces
  setTime(h, force) {
    this.hour = h;
    const a = (h - 6.3) / 13.4 * Math.PI;          // de 6:18 a 19:42 hay sol
    const el = Math.sin(a);
    const nf = smooth((0.06 - el) / 0.2);            // 0 día, 1 noche
    const az = -1.2 + (h - 6) / 14 * 2.6;
    if (nf < 0.98) this.sunDir.set(Math.cos(az) * Math.cos(Math.max(el, 0.03) * 1.2), Math.max(0.03, el) * 0.95, Math.sin(az) * 0.8).normalize();
    else this.sunDir.set(-0.35, 0.45, -0.6).normalize();
    const s = this.scene, low = smooth((0.35 - el) / 0.35) * (1 - nf);
    this.skyMat.uniforms.night.value = nf;
    const day = new THREE.Color(0xfff1dc).lerp(new THREE.Color(0xff9a50), low * 0.8);
    this.sun.color.copy(day).lerp(new THREE.Color(0xc4d3ff), nf);
    this.sun.intensity = lerp(3.0 * (1 - low * 0.4), 1.7, nf);
    this.hemi.color.set(0xcfe6ff).lerp(new THREE.Color(0x8fa3d6), nf); this.hemi.groundColor.set(0x4d6b35).lerp(new THREE.Color(0x2b3646), nf); this.hemi.intensity = lerp(0.55, 1.9, nf);
    s.fog.color.set(0xa8c2dc).lerp(new THREE.Color(0xd8a080), low * 0.35).lerp(new THREE.Color(0x0e1628), nf); s.fog.near = lerp(250, 300, nf); s.fog.far = lerp(2600, 2200, nf);
    if (this.waterMat) { this.waterMat.uniforms.night.value = nf; this.waterMat.uniforms.fogColor.value.copy(s.fog.color); }
    if (force || this._envNf == null || Math.abs(nf - this._envNf) > 0.08 || Math.abs(h - this._envH) > 0.75) {
      this._envNf = nf; this._envH = h;
      const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), this.skyMat));
      if (this.envRT) this.envRT.dispose();
      this.envRT = this.pmrem.fromScene(es, 0.02);
      s.environment = this.envRT.texture;
    }
    s.environmentIntensity = lerp(1.0, 0.85, nf);
    if (this.post) { this.post.comp.uniforms.strength.value = lerp(0.3, 0.6, nf); this.post.comp.uniforms.exposure.value = lerp(1.0, 1.75, nf); }
    this.renderer.toneMappingExposure = lerp(0.85, 1.45, nf);
    this.nightF = nf;
    const n = nf > 0.5;
    if (n !== this.night || force) {
      this.night = n;
      for (const o of this.nightObjs) o.visible = n;
      if (typeof TrackMesh !== 'undefined') for (const t of TrackMesh.all) if (t.group) t.setNight(n);
      for (const f of this.nightListeners) f(n);
    }
  },
  heightAt(x, z) {
    const r = Math.hypot(x, z);
    let h = 0;
    const k = smooth((r - 520) / 700);
    if (k > 0) h += k * (fbm2(x * 0.0035, z * 0.0035, 5) * 260 - 40) + k * 30;
    const lx = x - LAKE.x, lz = z - LAKE.z, ld = Math.hypot(lx, lz);
    h -= 3.2 * smooth((LAKE.r + 8 - ld) / 16);
    return h;
  },
  buildTerrain() {
    const N = Settings.quality === 'baja' ? 120 : 200;
    const geo = new THREE.PlaneGeometry(5200, 5200, N, N); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = [];
    const c1 = new THREE.Color(0x6e9a45), c2 = new THREE.Color(0x4f7a32), c3 = new THREE.Color(0x8a8f6a), c4 = new THREE.Color(0xd8c99a), tc = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = this.heightAt(x, z);
      p.setY(i, h);
      const n = fbm2(x * 0.01, z * 0.01, 3);
      tc.copy(c1).lerp(c2, n);
      if (h > 80) tc.lerp(c3, smooth((h - 80) / 120));
      const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
      if (ld < LAKE.r + 10) tc.lerp(c4, smooth((LAKE.r + 10 - ld) / 8));
      col.push(tc.r, tc.g, tc.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const gt = Tex.grass(); gt.repeat.set(340, 340);
    const m = new THREE.MeshStandardMaterial({ map: gt, vertexColors: true, roughness: 0.96, metalness: 0 });
    const t = this.terrain = new THREE.Mesh(geo, m); t.receiveShadow = true; this.scene.add(t);
    // lago
    this.waterMat = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, sunDir: { value: this.sunDir }, night: { value: 0 }, fogColor: { value: new THREE.Color(0xa8c2dc) }, fogNear: { value: 250 }, fogFar: { value: 2600 } }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG });
    const w = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 10, 64), this.waterMat);
    w.rotation.x = -Math.PI / 2; w.position.set(LAKE.x, -0.9, LAKE.z); this.scene.add(w);
    const pv = Tex.paving(); pv.repeat.set(1, 1); this.pavingTex = pv;
  },
  buildTrees() {
    const q = Settings.quality, count = q === 'alta' ? 1400 : q === 'media' ? 800 : 380;
    const r = rng(42);
    const pine = new GB(); pine.geo(new THREE.ConeGeometry(2.6, 5, 7).translate(0, 4.5, 0)); pine.geo(new THREE.ConeGeometry(2.0, 4.2, 7).translate(0, 7, 0)); pine.geo(new THREE.ConeGeometry(1.3, 3.4, 7).translate(0, 9.3, 0));
    const round = new GB(); round.geo(new THREE.IcosahedronGeometry(2.8, 1).scale(1, 0.9, 1).translate(0, 5.6, 0)); round.geo(new THREE.IcosahedronGeometry(2.0, 1).translate(1.3, 4.6, 0.6)); round.geo(new THREE.IcosahedronGeometry(1.9, 1).translate(-1.2, 4.9, -0.7));
    const trunk = new THREE.CylinderGeometry(0.22, 0.38, 4, 6).translate(0, 2, 0);
    const fm = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
    const tm = new THREE.MeshStandardMaterial({ color: 0x5a3e28, roughness: 1 });
    const types = [pine.build(), round.build()];
    this.trees = [];
    const half = [Math.ceil(count * 0.55), Math.floor(count * 0.45)];
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), sv = new V3(), pv = new V3(), cc = new THREE.Color();
    const trunks = new THREE.InstancedMesh(trunk, tm, count); trunks.castShadow = true;
    let ti = 0;
    for (let k = 0; k < 2; k++) {
      const im = new THREE.InstancedMesh(types[k], fm, half[k]); im.castShadow = true; im.receiveShadow = true;
      const list = [];
      for (let i = 0; i < half[k]; i++) {
        let x, z, tries = 0;
        do {
          const a = r() * TAU, rad = r() < 0.45 ? 210 + r() * 300 : 380 + Math.pow(r(), 0.7) * 1300;
          x = Math.cos(a) * rad; z = Math.sin(a) * rad; tries++;
        } while (tries < 30 && (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 12 || (Math.abs(x) < PARK_HALF + 14 && Math.abs(z) < PARK_HALF + 14)));
        const y = this.heightAt(x, z), s = 0.75 + r() * 0.8;
        q4.setFromAxisAngle(new V3(0, 1, 0), r() * TAU);
        sv.set(s, s * (0.85 + r() * 0.4), s); pv.set(x, y, z);
        m4.compose(pv, q4, sv); im.setMatrixAt(i, m4); trunks.setMatrixAt(ti, m4);
        cc.setHSL(k ? 0.22 + r() * 0.08 : 0.3 + r() * 0.05, 0.45 + r() * 0.2, k ? 0.28 + r() * 0.12 : 0.2 + r() * 0.08); im.setColorAt(i, cc);
        list.push({ x, z, m: m4.clone(), ti }); ti++;
      }
      this.scene.add(im); this.trees.push({ im, list });
    }
    trunks.count = ti; this.trunks = trunks; this.scene.add(trunks);
  },
  hideTreesNear(tr) {
    const grid = new Map(), C = 8;
    for (let i = 0; i < tr.n; i += 2) { const p = tr.rail[i]; const k = Math.floor(p.x / C) + ',' + Math.floor(p.z / C); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
    grid.set('st', []);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const t of this.trees) {
      t.list.forEach((o, i) => {
        let near = false;
        const gx = Math.floor(o.x / C), gz = Math.floor(o.z / C);
        for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1 && !near; b++) {
          const L = grid.get((gx + a) + ',' + (gz + b)); if (!L) continue;
          for (const p of L) if (Math.hypot(p.x - o.x, p.z - o.z) < 7 && p.y < 26) { near = true; break; }
        }
        t.im.setMatrixAt(i, near ? zero : o.m); this.trunks.setMatrixAt(o.ti, near ? zero : o.m);
      });
      t.im.instanceMatrix.needsUpdate = true;
    }
    this.trunks.instanceMatrix.needsUpdate = true;
    const L = this.lamps;
    if (L) {
      L.list.forEach((p, i) => {
        let near = false;
        const gx = Math.floor(p[0] / C), gz = Math.floor(p[1] / C);
        for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1 && !near; b++) { const Q = grid.get((gx + a) + ',' + (gz + b)); if (Q) for (const q of Q) if (Math.hypot(q.x - p[0], q.z - p[1]) < 4 && q.y < 8) { near = true; break; } }
        const m = near ? zero : new THREE.Matrix4().makeTranslation(p[0], 0, p[1]);
        L.pole.setMatrixAt(i, m); L.heads.setMatrixAt(i, m);
      });
      L.pole.instanceMatrix.needsUpdate = true; L.heads.instanceMatrix.needsUpdate = true;
    }
  },
  buildPark() { this.nightObjs = []; this.anim = []; this.nightListeners = []; },
  update(dt, focus) {
    this.t += dt;
    this.skyMat.uniforms.time.value = this.t;
    this.waterMat.uniforms.time.value = this.t;
    for (const a of this.anim) a(dt);
    if (focus) {
      const sun = this.sun;
      const step = 190 / (sun.shadow.mapSize.x || 1024) * 4;
      const fx = Math.round(focus.x / step) * step, fz = Math.round(focus.z / step) * step;
      sun.target.position.set(fx, Math.max(0, focus.y * 0.5), fz);
      sun.position.copy(sun.target.position).addScaledVector(this.sunDir, 400);
    }
    this.sky.position.copy(this.camera.position);
  },
  render() {
    if (this.post) this.post.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }
};
const LAKE = { x: 330, z: -60, r: 80 };
const PARK_N = 96, TS = 4, PARK_HALF = PARK_N * TS / 2;
