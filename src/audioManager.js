/**
 * Procedural audio cues using Web Audio API.
 * Falls back gracefully if AudioContext is unavailable.
 */
export class AudioManager {
  constructor() {
    this.muted = false;
    this.ctx = null;
    this._initialized = false;
  }

  /** Must be called from a user gesture to unlock audio */
  init() {
    if (this._initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this._initialized = true;
    } catch {
      // Audio unavailable — degrade silently
    }
  }

  _play(fn) {
    if (this.muted || !this.ctx) return;
    try { fn(this.ctx); } catch { /* ignore */ }
  }

  /** Soft rhythmic tick — baseline metronome */
  playBaselineTick() {
    this._play(ctx => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.08);
    });
  }

  /** Rhythm beacon hit — soft bell */
  playRhythmHit() {
    this._play(ctx => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.2);
    });
  }

  /** Overload start — low thump */
  playOverloadThump() {
    this._play(ctx => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(80, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    });
  }

  /** Recovery chime — harmonic sequence */
  playRecoveryChime() {
    this._play(ctx => {
      [523, 659, 784].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * 0.12;
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    });
  }

  /** Collision thud */
  playCollision() {
    this._play(ctx => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.15);
    });
  }

  /** Mastery window start — ascending tone */
  playMasteryStart() {
    this._play(ctx => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    });
  }

  /* --- Ambient flowing-river loop --- */

  startAmbientLoop() {
    if (!this.ctx || this._ambientRunning) return;
    this._ambientRunning = true;
    const ctx = this.ctx;

    // Brown noise buffer (integrated white noise → deeper, water-like rumble)
    const bufLen = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      prev = (prev + 0.02 * white) / 1.02;   // leaky integrator → brown noise
      data[i] = prev * 3.5;                   // boost amplitude
    }

    // River body — bandpass around 200-800 Hz gives flowing-water character
    const riverSrc = ctx.createBufferSource();
    riverSrc.buffer = buf;
    riverSrc.loop = true;
    const riverBP = ctx.createBiquadFilter();
    riverBP.type = 'bandpass';
    riverBP.frequency.value = 400;
    riverBP.Q.value = 0.6;
    const riverGain = ctx.createGain();
    riverGain.gain.value = this.muted ? 0 : 0.045;
    riverSrc.connect(riverBP).connect(riverGain).connect(ctx.destination);
    riverSrc.start();

    // Gentle high-frequency babble layer (splash detail)
    const babbleSrc = ctx.createBufferSource();
    babbleSrc.buffer = buf;
    babbleSrc.loop = true;
    babbleSrc.playbackRate.value = 1.6; // shift pitch up for splash texture
    const babbleBP = ctx.createBiquadFilter();
    babbleBP.type = 'bandpass';
    babbleBP.frequency.value = 2200;
    babbleBP.Q.value = 0.8;
    const babbleGain = ctx.createGain();
    babbleGain.gain.value = this.muted ? 0 : 0.015;
    babbleSrc.connect(babbleBP).connect(babbleGain).connect(ctx.destination);
    babbleSrc.start();

    // Slow LFO to modulate river volume (ebb and flow)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.15;  // very slow ~7s cycle
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.008;  // subtle swell
    lfo.connect(lfoGain).connect(riverGain.gain);
    lfo.start();

    this._ambientNodes = { riverSrc, riverGain, babbleSrc, babbleGain, lfo };
  }

  stopAmbientLoop() {
    if (!this._ambientRunning || !this._ambientNodes) return;
    try {
      this._ambientNodes.riverSrc.stop();
      this._ambientNodes.babbleSrc.stop();
      this._ambientNodes.lfo.stop();
    } catch { /* ignore */ }
    this._ambientNodes = null;
    this._ambientRunning = false;
  }

  /** Update ambient volume based on mute state */
  setMuted(m) {
    this.muted = m;
    if (this._ambientNodes) {
      const v = m ? 0 : 1;
      this._ambientNodes.riverGain.gain.value = 0.045 * v;
      this._ambientNodes.babbleGain.gain.value = 0.015 * v;
    }
  }

  /** Try haptics if available */
  vibrate(ms = 30) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }
}
