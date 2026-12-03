/* ===================== Interfaz ===================== */
const CSS = `
*{box-sizing:border-box}
#ui{position:fixed;inset:0;pointer-events:none;font-family:"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#fff;z-index:5;-webkit-user-select:none;user-select:none}
#ui .p{pointer-events:auto}
.glass{background:linear-gradient(160deg,rgba(28,30,60,.82),rgba(12,14,32,.78));border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.08);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-radius:16px}
.btn{pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:none;outline:none;color:#fff;font-weight:700;font-size:14px;padding:9px 14px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);cursor:pointer;transition:transform .08s,background .15s;white-space:nowrap}
.btn:active{transform:scale(.95)}
.btn.pri{background:linear-gradient(135deg,#ff3d7f,#ff9a3d);border-color:rgba(255,255,255,.35);box-shadow:0 6px 18px rgba(255,80,110,.45)}
.btn.go{background:linear-gradient(135deg,#00e09b,#00a2ff);border-color:rgba(255,255,255,.35);box-shadow:0 6px 18px rgba(0,200,180,.4)}
.btn.warn{background:linear-gradient(135deg,#ffb300,#ff6f00)}
.btn.del{background:rgba(255,60,80,.25);border-color:rgba(255,90,110,.5)}
.btn.ic{width:40px;height:40px;padding:0;font-size:18px}
.btn.on{background:rgba(54,224,255,.28);border-color:#36e0ff}
.hide{display:none!important}
.screen{position:absolute;inset:0;pointer-events:none}
/* menú */
#menu{display:flex;align-items:center;padding-left:5vw;background:linear-gradient(90deg,rgba(8,6,28,.82) 0%,rgba(8,6,28,.35) 45%,rgba(0,0,0,0) 70%)}
.logo{font-weight:900;line-height:.92;letter-spacing:-1px;font-size:min(10.5vh,64px);background:linear-gradient(120deg,#ffe259 0%,#ff7a3d 45%,#ff2d7a 75%,#b84dff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 12px rgba(255,60,120,.45));font-style:italic;text-transform:uppercase}
.sub{opacity:.85;font-size:min(3.4vh,14px);margin:6px 0 2.5vh;letter-spacing:3px;text-transform:uppercase;white-space:nowrap}
.mcol{display:flex;flex-direction:column;gap:1.8vh;width:min(320px,40vw)}
.mcol .btn{font-size:min(4.2vh,16px);padding:min(2.6vh,12px) 18px;justify-content:flex-start}
.ver{position:absolute;right:12px;bottom:8px;font-size:11px;opacity:.5}
/* modales */
.modal{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(5,6,18,.55);pointer-events:auto;z-index:20}
.mbox{max-width:94vw;max-height:92vh;overflow:auto;padding:16px 18px}
.mbox h2{margin:0 0 10px;font-size:20px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;width:min(900px,92vw)}
.card{border-radius:14px;padding:12px;min-height:118px;position:relative;overflow:hidden;cursor:pointer;border:1px solid rgba(255,255,255,.2);pointer-events:auto}
.card:active{transform:scale(.97)}
.card b{font-size:16px;display:block}
.card i{font-style:normal;font-size:11px;letter-spacing:1px;text-transform:uppercase;opacity:.9;background:rgba(0,0,0,.25);padding:2px 7px;border-radius:9px;display:inline-block;margin:5px 0}
.card p{margin:4px 0 0;font-size:12px;opacity:.92;line-height:1.3}
.card svg{position:absolute;right:-6px;bottom:-6px;opacity:.28}
.list{display:flex;flex-direction:column;gap:8px;width:min(640px,90vw)}
.row{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}
.row .sw{width:44px;height:44px;border-radius:10px;flex:none}
.row .tx{flex:1;min-width:0}
.row .tx b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .tx span{font-size:12px;opacity:.75}
.row .btn{padding:8px 10px;font-size:13px}
/* editor */
#topbar{position:absolute;left:8px;right:8px;top:6px;display:flex;align-items:center;gap:6px}
#topbar .nm{pointer-events:auto;font-weight:800;font-size:15px;padding:8px 12px;max-width:30vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.btn.lb2{flex-direction:column;gap:0;width:50px;height:44px;padding:2px 0;font-size:17px;line-height:1.05}
.btn.lb2 small{font-size:8.5px;font-weight:700;opacity:.85;letter-spacing:.2px}
#timeline{position:absolute;left:8px;right:8px;top:56px;display:flex;align-items:center;gap:5px;padding:5px 6px;overflow-x:auto;pointer-events:auto;scrollbar-width:none;border-radius:12px}
#timeline::-webkit-scrollbar{display:none}
.tlh{font-size:9px;font-weight:900;letter-spacing:1.5px;opacity:.55;flex:none;margin:0 2px}
.tc{flex:none;font-size:12px;font-weight:700;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);cursor:pointer;white-space:nowrap;pointer-events:auto}
.tc i{font-style:normal;opacity:.6;margin-right:2px}
.tc.sel{background:rgba(54,224,255,.35);border-color:#36e0ff;box-shadow:0 0 12px rgba(54,224,255,.5)}
.tc.bad{border-color:#ff5050;background:rgba(255,60,60,.25)}
.tc.end{opacity:.7;font-weight:600;cursor:default}
.tc.next{border-style:dashed;border-color:#40ffb0;color:#9dffd6;cursor:default}
.where{margin-left:auto;font-size:11.5px;opacity:.85;align-self:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw;padding-left:8px}
.hintbar{position:absolute;left:8px;top:132px;font-size:12px;padding:6px 12px;border-radius:10px;background:rgba(10,12,30,.7);border:1px solid rgba(255,255,255,.14);white-space:nowrap;max-width:56vw;overflow:hidden;text-overflow:ellipsis}
.sec{margin:12px 0 2px;padding-top:9px;border-top:1px solid rgba(255,255,255,.15);font-size:12.5px;font-weight:800;color:#ffd36b}
.empty{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);width:min(430px,70vw);padding:14px 16px;font-size:13.5px;line-height:1.5;pointer-events:auto}
.empty h3{margin:0 0 6px;font-size:18px}
.pc .sp{font-size:26px;height:34px;line-height:34px;margin-bottom:2px}
.seg{flex-wrap:wrap}
#editor.ws #side{top:100px;bottom:6px;max-height:none!important}
#editor.ws #palette{right:258px}
#editor.ws #actions{right:258px}
#editor.ws .where{display:none}
#editor.ws #lefttools{display:none}
#editor.ws #stats{max-width:calc(100vw - 280px)}
#stats{position:absolute;left:8px;top:100px;display:flex;gap:5px;flex-wrap:wrap;max-width:58vw}
.chip{font-size:12px;padding:5px 9px;border-radius:10px;background:rgba(10,12,30,.62);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(6px)}
.chip b{color:#7fe8ff}
.chip.bad{background:rgba(255,60,60,.55);pointer-events:auto}
#palette{position:absolute;left:6px;right:6px;bottom:6px;padding:6px 6px 7px}
#tabs{display:flex;gap:5px;margin-bottom:6px;align-items:center}
#tabs .btn{padding:5px 11px;font-size:12.5px;border-radius:10px}
#pieces{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;pointer-events:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#pieces::-webkit-scrollbar{display:none}
.pc{flex:none;width:82px;height:64px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:700;text-align:center;line-height:1.05;cursor:pointer;pointer-events:auto;padding:3px}
.pc:active{transform:scale(.93);background:rgba(54,224,255,.25)}
.pc svg{width:54px;height:34px;margin-bottom:2px}
.pc.dis{opacity:.35}
#side{position:absolute;right:6px;top:100px;width:246px;padding:10px 12px;max-height:calc(100vh - 160px);overflow-y:auto;pointer-events:auto}
#side h3{margin:0 0 2px;font-size:16px}
#side .ds{font-size:11.5px;opacity:.75;margin-bottom:8px;line-height:1.3}
.prm{margin:7px 0}
.prm .lb{display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px;opacity:.95}
.prm .lb b{color:#7fe8ff}
.prm .ctl{display:flex;align-items:center;gap:5px}
.prm .ctl .btn{width:30px;height:30px;padding:0;font-size:16px;border-radius:9px}
input[type=range]{-webkit-appearance:none;appearance:none;flex:1;height:30px;background:transparent;pointer-events:auto}
input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,#36e0ff,#b84dff)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;margin-top:-8px;box-shadow:0 2px 8px rgba(0,0,0,.5)}
.seg{display:flex;gap:4px}
.seg .btn{flex:1;padding:6px 4px;font-size:12px}
.tog{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;padding:4px 0;pointer-events:auto;cursor:pointer}
.tog .sw2{width:42px;height:24px;border-radius:12px;background:rgba(255,255,255,.18);position:relative;transition:background .15s;flex:none}
.tog .sw2:after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}
.tog.on .sw2{background:#00c9a7}.tog.on .sw2:after{left:21px}
#actions{position:absolute;right:8px;display:flex;gap:6px;align-items:flex-end}
#lefttools{position:absolute;left:8px;display:flex;gap:5px}
input[type=text]{width:100%;font-size:16px;padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.35);color:#fff;outline:none;pointer-events:auto}
.swatches{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
.swc{width:30px;height:30px;border-radius:50%;border:2px solid rgba(255,255,255,.3);cursor:pointer;pointer-events:auto}
.swc.sel{border-color:#fff;box-shadow:0 0 0 3px rgba(54,224,255,.8)}
/* viaje */
#hud{position:absolute;left:10px;top:10px;display:flex;gap:8px;align-items:stretch}
.spd{padding:8px 14px;text-align:center;min-width:110px}
.spd .v{font-size:40px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums;background:linear-gradient(180deg,#fff,#9fe9ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.spd .u{font-size:11px;opacity:.75;letter-spacing:2px}
.gm{padding:8px 12px;font-size:12px;min-width:120px}
.gm .bar{height:8px;border-radius:4px;background:rgba(255,255,255,.12);margin:3px 0 7px;position:relative;overflow:hidden}
.gm .bar i{position:absolute;top:0;bottom:0;left:0;border-radius:4px;background:linear-gradient(90deg,#00e0a0,#ffd000,#ff3050)}
#ridebtns{position:absolute;right:10px;top:10px;display:flex;gap:6px}
#camlabel{position:absolute;left:50%;top:12px;transform:translateX(-50%);font-size:13px;opacity:.85}
.toast{position:absolute;left:50%;top:18%;transform:translate(-50%,0);padding:10px 18px;font-weight:800;font-size:16px;border-radius:14px;background:rgba(10,12,30,.8);border:1px solid rgba(255,255,255,.2);transition:opacity .4s,transform .4s;pointer-events:none;text-align:center;max-width:80vw;z-index:30}
.big{font-size:30px;font-weight:900;letter-spacing:1px;text-shadow:0 4px 18px rgba(0,0,0,.6)}
.res{width:min(620px,92vw)}
.stars{font-size:30px;color:#ffd23f;letter-spacing:2px;text-shadow:0 2px 10px rgba(255,180,0,.5)}
.rbar{display:flex;align-items:center;gap:8px;font-size:13px;margin:5px 0}
.rbar span:first-child{width:86px}
.rbar .bar{flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}
.rbar .bar i{display:block;height:100%;border-radius:6px}
.rbar b{width:110px;text-align:right}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}
.grid div{background:rgba(255,255,255,.06);border-radius:10px;padding:6px 8px;font-size:11px;opacity:.95}
.grid div b{display:block;font-size:16px;color:#7fe8ff}
.wn{font-size:12.5px;background:rgba(255,120,40,.18);border:1px solid rgba(255,140,60,.4);border-radius:10px;padding:7px 9px;margin:5px 0}
.hint{font-size:12px;opacity:.7}

/* ===== parque ===== */
.ptop{position:absolute;left:6px;right:6px;top:6px;display:flex;gap:6px;align-items:center}
.pchip{pointer-events:auto;padding:7px 11px;font-size:13.5px;border-radius:12px;white-space:nowrap;cursor:pointer}
.pchip b{color:#7fe8ff}
.spdbox{display:flex;gap:3px;padding:3px;border-radius:12px}
.btn.ic.sm{width:34px;height:34px;font-size:15px;border-radius:10px}
.pcam{position:absolute;right:6px;top:54px;display:flex;flex-direction:column;gap:5px}
.pbar{position:absolute;left:6px;right:6px;bottom:6px;display:flex;gap:4px;padding:5px;overflow-x:auto;scrollbar-width:none;pointer-events:auto}
.pbar::-webkit-scrollbar{display:none}
.btn.lb3{flex:1 0 auto;flex-direction:column;gap:1px;min-width:66px;height:50px;padding:3px 6px;font-size:20px;line-height:1}
.btn.lb3 small{font-size:9.5px;font-weight:700;opacity:.9}
.tray{position:absolute;left:6px;right:6px;bottom:68px;padding:6px;pointer-events:auto}
.tsub{display:flex;gap:5px;margin-bottom:5px;flex-wrap:wrap}
.tsub .btn{padding:5px 11px;font-size:12.5px;border-radius:10px}
.tsub:empty{display:none}
.titems{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.titems::-webkit-scrollbar{display:none}
.tcard{flex:none;width:96px;height:84px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;pointer-events:auto;padding:4px}
.tcard.on{background:rgba(54,224,255,.28);border-color:#36e0ff}
.tcard .ti{font-size:27px;line-height:32px;height:34px}
.tcard .tn{font-size:11px;font-weight:700;line-height:1.1;max-height:26px;overflow:hidden}
.tcard .tp{font-size:10.5px;color:#9dffd6;margin-top:2px}
.tcard .sw{width:40px;height:28px;border-radius:7px;border:2px solid rgba(255,255,255,.4);margin:3px 0}
.tcard .sw.q{background-image:repeating-linear-gradient(90deg,transparent 0 8px,rgba(255,255,255,.7) 8px 10px)!important}
.toolhint{position:absolute;left:6px;right:52px;bottom:68px;display:flex;gap:6px;align-items:center;padding:5px 6px 5px 12px;font-size:12.5px;pointer-events:auto}
.toolhint>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.toolhint .btn{padding:7px 11px;font-size:13px}
.pinfo{position:absolute;right:48px;top:54px;width:270px;max-height:calc(100vh - 130px);overflow-y:auto;padding:10px 12px;pointer-events:auto}
.ihd{display:flex;align-items:center;gap:6px;margin-bottom:4px}.ihd h3{flex:1;margin:0;font-size:16px}
.rbar.sm{font-size:12px;margin:3px 0}.rbar.sm span:first-child{width:70px}.rbar.sm .bar{height:9px}.rbar.sm b{width:34px}
.grid.g3{grid-template-columns:repeat(3,1fr)}
.brow{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;margin-top:10px}
.ths{display:flex;flex-direction:column;gap:4px;margin:6px 0}
.th{font-size:12.5px;padding:5px 8px;border-radius:9px;background:rgba(255,255,255,.06)}
.th.ok{border-left:3px solid #00e09b}.th.ko{border-left:3px solid #ff5a5a}
.chips{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}
.povhud{position:absolute;left:10px;top:10px;padding:8px 14px;font-size:15px}.povhud b{font-size:30px}
.btn.povx{position:absolute;right:10px;top:10px}
#park.pov .ptop,#park.pov .pbar,#park.pov .pcam,#park.pov .tray{display:none}
@media (max-height:420px){ .pc{width:76px;height:56px}.pc svg{height:26px}.pc .sp{font-size:22px;height:26px;line-height:26px} #side{width:236px} .spd .v{font-size:32px} #stats .chip{font-size:11px;padding:3px 7px} }
`;

/* ---------- Iconos de piezas (se dibujan con el propio generador) ---------- */
function pieceIcon(t, color) {
  try {
    const T = COASTER_TYPES.acero, g = new Gen(T);
    g.pos.set(0, 30, 0); g.eh = 30 + 18 * 18 / (2 * G); g.groundY = 0;
    g.phase(4, () => ({}));
    const p = defaultParams(t);
    if (t === 'caida') p.suelo = false;
    PIECES[t].gen(g, p);
    g.phase(3, () => ({}));
    const pts = g.out.map(o => { const u = upFromAngles(o.yaw, o.pitch, o.bank, new V3()); return o.p.clone().addScaledVector(u, -o.d); });
    // vista 3/4
    const pr = pts.map(q => [q.z * 0.92 - q.x * 0.55, -(q.y) - q.x * 0.22 - q.z * 0.12]);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of pr) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const W = 54, H = 34, sc = Math.min((W - 6) / Math.max(1, x1 - x0), (H - 6) / Math.max(1, y1 - y0));
    const ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
    const d = pr.filter((_, i) => i % 2 === 0 || i === pr.length - 1).map(([x, y], i) => (i ? 'L' : 'M') + ((x - x0) * sc + ox).toFixed(1) + ' ' + ((y - y0) * sc + oy).toFixed(1)).join('');
    return `<svg viewBox="0 0 ${W} ${H}"><path d="${d}" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color || '#7fe8ff'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  } catch (e) { return ''; }
}

const UI = {
  root: null, toastEl: null,
  init() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.root = el('div', '', '', document.body); this.root.id = 'ui';
    this.icons = {};
    const cc = { basicas: '#7fe8ff', colinas: '#9dff7a', inversiones: '#ff8ad8', especiales: '#ffd36b' };
    for (const k in PIECES) this.icons[k] = pieceIcon(k, cc[PIECES[k].cat]);
  },
  clear() { this.root.innerHTML = ''; },
  screen(id) { const s = el('div', 'screen', '', this.root); s.id = id; return s; },
  btn(parent, html, cls, fn) {
    const b = el('button', 'btn ' + (cls || ''), html, parent);
    b.addEventListener('click', e => { e.stopPropagation(); Sound.init(); Sound.ui(); fn && fn(e); });
    return b;
  },
  modal(title, build, opts) {
    const m = el('div', 'modal', '', this.root);
    const box = el('div', 'glass mbox ' + ((opts && opts.cls) || ''), '', m);
    if (title) el('h2', '', title, box);
    build(box, () => m.remove());
    m.addEventListener('click', e => { if (e.target === m && !(opts && opts.sticky)) m.remove(); });
    return m;
  },
  toast(html, ms, big) {
    const t = el('div', 'toast' + (big ? ' big' : ''), html, this.root);
    t.style.opacity = 0; t.style.transform = 'translate(-50%,10px)';
    requestAnimationFrame(() => { t.style.opacity = 1; t.style.transform = 'translate(-50%,0)'; });
    setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 450); }, ms || 1800);
  },
  confirm(text, yes, fn) {
    this.modal('', (b, close) => {
      el('div', '', text, b).style.cssText = 'font-size:15px;margin-bottom:14px;max-width:420px';
      const r = el('div', '', '', b); r.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
      this.btn(r, 'Cancelar', '', close); this.btn(r, yes, 'pri', () => { close(); fn(); });
    });
  },
  param(box, q, val, onChange) {
    const w = el('div', 'prm', '', box);
    if (q.kind === 'num') {
      const lb = el('div', 'lb', `<span>${q.label}</span><b></b>`, w);
      const ctl = el('div', 'ctl', '', w);
      const show = v => { lb.querySelector('b').textContent = fmt(v, q.step < 1 ? (q.step < 0.5 ? 2 : 1) : 0) + (q.unit ? ' ' + q.unit : ''); };
      const minus = this.btn(ctl, '−', '', () => set(+r.value - q.step, true));
      const r = el('input', '', null, ctl); r.type = 'range'; r.min = q.min; r.max = q.max; r.step = q.step; r.value = val;
      const plus = this.btn(ctl, '+', '', () => set(+r.value + q.step, true));
      const set = (v, fin) => { v = clamp(Math.round(v / q.step) * q.step, q.min, q.max); v = +v.toFixed(3); r.value = v; show(v); onChange(v, fin); };
      r.addEventListener('input', () => { show(+r.value); onChange(+r.value, false); });
      r.addEventListener('change', () => onChange(+r.value, true));
      show(val);
    } else if (q.kind === 'opt') {
      el('div', 'lb', `<span>${q.label}</span>`, w);
      const sg = el('div', 'seg', '', w);
      for (const [k, name] of q.opts) {
        const b = this.btn(sg, name, val === k ? 'on' : '', () => { sg.querySelectorAll('.btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); onChange(k, true); });
      }
    } else {
      const t = el('div', 'tog' + (val ? ' on' : ''), `<span>${q.label}</span><div class="sw2"></div>`, w);
      t.addEventListener('click', e => { e.stopPropagation(); Sound.ui(); const v = !t.classList.contains('on'); t.classList.toggle('on', v); onChange(v, true); });
    }
    return w;
  }
};

const PALETTE_ITEMS = [
  { cat: 'basicas', t: 'recta' }, { cat: 'basicas', t: 'curva' }, { cat: 'basicas', t: 'helice' }, { cat: 'basicas', t: 'inclinar' }, { cat: 'basicas', t: 'nivelar' },
  { cat: 'colinas', t: 'cadena' }, { cat: 'colinas', t: 'caida' }, { cat: 'colinas', t: 'colina' }, { cat: 'colinas', t: 'tophat' },
  { cat: 'inversiones', t: 'loop' }, { cat: 'inversiones', t: 'sacacorchos' }, { cat: 'inversiones', t: 'tonel' }, { cat: 'inversiones', t: 'immelmann' }, { cat: 'inversiones', t: 'picado' }, { cat: 'inversiones', t: 'batwing' },
  { cat: 'especiales', t: 'recta', name: 'Lanzador', icon: '🚀', preset: { len: 40, sys: 'lanz', velLanz: 110 } },
  { cat: 'especiales', t: 'recta', name: 'Frenos', icon: '🛑', preset: { len: 22, sys: 'freno', velFreno: 20 } },
  { cat: 'especiales', t: 'recta', name: 'Propulsores', icon: '⏩', preset: { len: 16, sys: 'prop', velProp: 15 } },
  { cat: 'especiales', t: 'recta', name: 'Túnel', icon: '🕳️', preset: { len: 30, tunnel: true } },
  { cat: 'especiales', t: 'pico', icon: '🗼' }, { cat: 'especiales', t: 'retorno', icon: '↩️' }
];
const PALETTE = ['#e3263f', '#ff6d00', '#ffc400', '#43a047', '#00bfa5', '#00b0ff', '#1e5bd8', '#7c4dff', '#d500f9', '#ff4081', '#ffffff', '#b0bec5', '#455a64', '#1b1b1f', '#7a5534', '#efe6d2'];
