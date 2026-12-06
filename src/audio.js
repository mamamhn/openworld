// 轻量 WebAudio：引擎声 + 提示音（失败不致命）
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.osc = null;
    this.osc2 = null;
    this.gain = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch (e) { return; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.ctx && !this.osc) this._build();
  }

  _build() {
    const c = this.ctx;
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 420;
    this.gain = c.createGain();
    this.gain.gain.value = 0;
    this.osc = c.createOscillator();
    this.osc.type = 'sawtooth';
    this.osc.frequency.value = 70;
    this.osc2 = c.createOscillator();
    this.osc2.type = 'square';
    this.osc2.frequency.value = 70;
    const g2 = c.createGain(); g2.gain.value = 0.4;
    this.osc.connect(filt); this.osc2.connect(g2); g2.connect(filt);
    filt.connect(this.gain); this.gain.connect(c.destination);
    this.osc.start(); this.osc2.start();
  }

  setEngine(speedRatio, active) {
    if (!this.ctx || !this.osc) return;
    const f = 60 + speedRatio * 150;
    this.osc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
    this.osc2.frequency.setTargetAtTime(f * 0.5 + 30, this.ctx.currentTime, 0.05);
    this.gain.gain.setTargetAtTime(active ? 0.05 + speedRatio * 0.04 : 0, this.ctx.currentTime, 0.08);
  }

  blip() {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880;
    g.gain.setValueAtTime(0.12, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime + 0.26);
  }
}
