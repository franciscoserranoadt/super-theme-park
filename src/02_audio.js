/* ===================== Sonido procedural ===================== */
const Sound = {
  ctx: null, master: null, ride: null, musicOn: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const ctx = this.ctx = new C();
      this.master = ctx.createGain(); this.master.gain.value = Settings.sound ? 0.9 : 0; this.master.connect(ctx.destination);
      this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0; this.musicGain.connect(this.master);
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let b0 = 0, b1 = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99 * b0 + w * 0.05; b1 = 0.6 * b1 + w * 0.4; d[i] = (b0 * 3 + b1) * 0.5; }
      this.noise = buf;
      if (Settings.music) this.startMusic();
    } catch (e) { this.ctx = null; }
  },
  setSound(on) { Settings.sound = on; saveSettings(); if (this.master) this.master.gain.value = on ? 0.9 : 0; },
  setMusic(on) { Settings.music = on; saveSettings(); if (on) this.startMusic(); else this.stopMusic(); },
  noiseSrc() { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.loopStart = Math.random(); return s; },
  click(f = 880, d = 0.05, vol = 0.12, type = 'sine') {
    if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d);
    o.connect(g); g.connect(this.master); o.start(); o.stop(c.currentTime + d + 0.02);
  },
  boom(dist) {
    if (!this.ctx) return; const c = this.ctx, src = this.noiseSrc(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.frequency.value = 300 + Math.random() * 300; const v = clamp(1.2 - dist / 500, 0.08, 0.9) * 0.5;
    const t = c.currentTime + dist / 340 * 0.25; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + 1.3);
  },
  ui() { this.click(1200, 0.04, 0.06, 'triangle'); },
  ok() { this.click(660, 0.08, 0.08, 'triangle'); setTimeout(() => this.click(990, 0.12, 0.08, 'triangle'), 70); },
  startRide(wood) {
    if (!this.ctx) return; this.stopRide();
    const c = this.ctx, R = this.ride = {};
    R.roll = this.noiseSrc(); R.rollF = c.createBiquadFilter(); R.rollF.type = 'lowpass'; R.rollF.frequency.value = 200; R.rollG = c.createGain(); R.rollG.gain.value = 0;
    R.roll.connect(R.rollF); R.rollF.connect(R.rollG); R.rollG.connect(this.master); R.roll.start();
    R.wind = this.noiseSrc(); R.windF = c.createBiquadFilter(); R.windF.type = 'bandpass'; R.windF.frequency.value = 900; R.windF.Q.value = 0.6; R.windG = c.createGain(); R.windG.gain.value = 0;
    R.wind.connect(R.windF); R.windF.connect(R.windG); R.windG.connect(this.master); R.wind.start();
    R.lsm = c.createOscillator(); R.lsm.type = 'sawtooth'; R.lsmF = c.createBiquadFilter(); R.lsmF.type = 'lowpass'; R.lsmF.frequency.value = 1200; R.lsmG = c.createGain(); R.lsmG.gain.value = 0;
    R.lsm.connect(R.lsmF); R.lsmF.connect(R.lsmG); R.lsmG.connect(this.master); R.lsm.start();
    R.brk = this.noiseSrc(); R.brkF = c.createBiquadFilter(); R.brkF.type = 'highpass'; R.brkF.frequency.value = 2500; R.brkG = c.createGain(); R.brkG.gain.value = 0;
    R.brk.connect(R.brkF); R.brkF.connect(R.brkG); R.brkG.connect(this.master); R.brk.start();
    R.wood = wood; R.clack = 0; R.rattle = 0;
    this.musicGain.gain.setTargetAtTime(0, c.currentTime, 0.5);
  },
  updateRide(sim, dt, listenerFar) {
    const R = this.ride; if (!R || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, v = Math.abs(sim.v);
    const near = listenerFar ? 0.45 : 1;
    R.rollF.frequency.setTargetAtTime(120 + v * 28, t, 0.05);
    R.rollG.gain.setTargetAtTime(Math.min(0.55, v / 22) * near * (R.wood ? 1.3 : 1), t, 0.05);
    R.windG.gain.setTargetAtTime(Math.min(0.6, Math.pow(v / 32, 2)) * (listenerFar ? 0.15 : 1), t, 0.08);
    R.windF.frequency.setTargetAtTime(500 + v * 40, t, 0.1);
    R.lsm.frequency.setTargetAtTime(40 + v * 9, t, 0.03);
    R.lsmG.gain.setTargetAtTime(sim.launching ? 0.07 * near : 0, t, 0.05);
    R.brkG.gain.setTargetAtTime(sim.braking && v > 2 ? 0.12 * near : 0, t, 0.05);
    if (sim.onChain && v > 0.5) {
      R.clack += dt * v * 1.6;
      if (R.clack > 1) { R.clack = 0; this.click(140 + Math.random() * 30, 0.035, 0.18 * near, 'square'); }
    }
    if (R.wood && v > 4) {
      R.rattle += dt * v * 0.9;
      if (R.rattle > 1) { R.rattle = Math.random() * 0.5; this.click(90 + Math.random() * 120, 0.03, Math.min(0.25, v / 70) * near, 'square'); }
    }
  },
  stopRide() {
    const R = this.ride; if (!R) return;
    for (const k of ['roll', 'wind', 'lsm', 'brk']) try { R[k].stop(); } catch (e) { }
    this.ride = null;
    if (this.ctx && Settings.music && this.musicOn) this.musicGain.gain.setTargetAtTime(0.16, this.ctx.currentTime, 1);
  },
  startMusic() {
    if (!this.ctx || this.musicOn) { if (this.ctx && Settings.music) this.musicGain.gain.setTargetAtTime(0.16, this.ctx.currentTime, 0.8); return; }
    this.musicOn = true;
    const c = this.ctx;
    this.musicGain.gain.setTargetAtTime(0.16, c.currentTime, 1.5);
    // vals de feria (organillo) en Do mayor
    const mel = [64, 67, 72, 71, 69, 67, 65, 64, 62, 64, 65, 67, 69, 67, 64, 60, 64, 67, 72, 74, 76, 74, 72, 69, 71, 72, 74, 71, 67, 69, 71, 72];
    const bass = [48, 55, 52, 55, 53, 57, 50, 55];
    let step = 0, next = c.currentTime + 0.1;
    const tempo = 0.22;
    const note = (m, t0, d, type, vol) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(this.musicGain); o.start(t0); o.stop(t0 + d + 0.05);
    };
    this.musicTimer = setInterval(() => {
      if (!this.musicOn) return;
      while (next < c.currentTime + 0.5) {
        const m = mel[step % mel.length];
        note(m, next, tempo * 1.6, 'triangle', 0.35); note(m + 12, next, tempo * 0.8, 'sine', 0.08);
        if (step % 3 === 0) note(bass[(step / 3 | 0) % bass.length], next, tempo * 2.5, 'sine', 0.4);
        else note(bass[(step / 3 | 0) % bass.length] + 16, next, tempo * 0.9, 'triangle', 0.12);
        step++; next += tempo;
      }
    }, 120);
  },
  stopMusic() { this.musicOn = false; clearInterval(this.musicTimer); if (this.musicGain) this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3); }
};
