'use strict';
/* ===================== SUPER THEME PARK — base ===================== */
const GAME_ID = 'SuperThemePark';
const TAU = Math.PI * 2, DEG = Math.PI / 180, G = 9.81;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const smoother = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
// curvatura cero en los extremos: integral de (1-cos 2πt)
const easeC = t => t - Math.sin(TAU * t) / TAU;
// integral de un trapecio (rampa a, meseta, rampa a) normalizada a 1
function rampInt(t, a) {
  t = clamp(t, 0, 1);
  let F;
  if (t < a) F = t * t / (2 * a);
  else if (t > 1 - a) F = (1 - a) - (1 - t) * (1 - t) / (2 * a);
  else F = a / 2 + (t - a);
  return F / (1 - a);
}
function rampShape(t, a) { return smooth(t / a) * smooth((1 - t) / a); }
const V3 = THREE.Vector3;
const isTouch = 'ontouchstart' in window;

function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
// ruido de valor 2D suave
function hash2(x, y) { let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm2(x, y, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 4); i++) { s += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

const Store = {
  get(k, def) {
    try {
      const v = window.Android ? window.Android.load(k) : localStorage.getItem('stp_' + k);
      return v ? JSON.parse(v) : def;
    } catch (e) { return def; }
  },
  set(k, v) {
    const s = JSON.stringify(v);
    try { if (window.Android) window.Android.save(k, s); else localStorage.setItem('stp_' + k, s); } catch (e) { }
  }
};
function vibrate(ms) { try { window.Android && window.Android.vibrate(ms | 0); } catch (e) { } }

const Settings = Object.assign({ quality: 'alta', sound: true, music: true, night: false }, Store.get('settings', {}));
function saveSettings() { Store.set('settings', Settings); }

function el(tag, cls, html, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
function fmt(n, d) { return (d ? n.toFixed(d) : Math.round(n).toString()).replace('.', ','); }
