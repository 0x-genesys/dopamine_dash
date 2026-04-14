import { INPUT } from './config.js';

/**
 * Handles tap / click / spacebar input with rhythm metrics.
 */
export class InputHandler {
  constructor() {
    this.tapBuffer = [];        // circular buffer of timestamps
    this.lastTapTime = 0;
    this.tapCount = 0;
    this.pending = false;       // consumed by game loop each tick

    this._onTap = this._onTap.bind(this);
    this._onKey = this._onKey.bind(this);

    this._attached = false;
  }

  attach(tapZoneEl) {
    if (this._attached) return;
    this._attached = true;
    this.tapZoneEl = tapZoneEl;

    // Touch / click on tap zone
    tapZoneEl.addEventListener('pointerdown', this._onTap, { passive: true });
    // Keyboard
    window.addEventListener('keydown', this._onKey);
    // Also allow clicking anywhere on canvas
    const canvas = document.getElementById('game-canvas');
    if (canvas) canvas.addEventListener('pointerdown', this._onTap, { passive: true });
  }

  detach() {
    if (!this._attached) return;
    this._attached = false;
    this.tapZoneEl?.removeEventListener('pointerdown', this._onTap);
    window.removeEventListener('keydown', this._onKey);
    const canvas = document.getElementById('game-canvas');
    if (canvas) canvas.removeEventListener('pointerdown', this._onTap);
  }

  _onKey(e) {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      this._recordTap();
    }
  }

  _onTap() {
    this._recordTap();
  }

  _recordTap() {
    const now = performance.now();
    this.tapBuffer.push(now);
    if (this.tapBuffer.length > INPUT.TAP_BUFFER_SIZE) {
      this.tapBuffer.shift();
    }
    this.lastTapTime = now;
    this.tapCount++;
    this.pending = true;
  }

  /** Consume the pending tap flag (called once per game tick) */
  consumeTap() {
    if (this.pending) {
      this.pending = false;
      return true;
    }
    return false;
  }

  /** Taps per second over the last 1s window */
  getTapRate() {
    const now = performance.now();
    const cutoff = now - 1000;
    const recent = this.tapBuffer.filter(t => t > cutoff);
    return recent.length;
  }

  /** Average interval between the last N taps (ms) */
  getAvgTapInterval(n = 10) {
    const len = this.tapBuffer.length;
    if (len < 2) return INPUT.RHYTHM_WINDOW_MS;
    const start = Math.max(0, len - n);
    const slice = this.tapBuffer.slice(start);
    let sum = 0;
    for (let i = 1; i < slice.length; i++) {
      sum += slice[i] - slice[i - 1];
    }
    return sum / (slice.length - 1);
  }

  /** Variance of tap intervals (ms²) */
  getTapVariance(n = 10) {
    const len = this.tapBuffer.length;
    if (len < 3) return 0;
    const start = Math.max(0, len - n);
    const slice = this.tapBuffer.slice(start);
    const intervals = [];
    for (let i = 1; i < slice.length; i++) {
      intervals.push(slice[i] - slice[i - 1]);
    }
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    return intervals.reduce((s, v) => s + (v - mean) ** 2, 0) / intervals.length;
  }

  /** Is the player over-tapping? */
  isJittering() {
    return this.getTapRate() > INPUT.JITTER_PENALTY_THRESHOLD;
  }

  reset() {
    this.tapBuffer = [];
    this.lastTapTime = 0;
    this.tapCount = 0;
    this.pending = false;
  }
}
