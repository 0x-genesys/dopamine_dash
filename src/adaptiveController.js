import { DIFFICULTY, INPUT } from './config.js';

/**
 * Real-time adaptive difficulty controller.
 * Runs every DIFFICULTY.UPDATE_INTERVAL_MS, uses exponential moving average.
 */
export class AdaptiveController {
  constructor() {
    this.reset();
  }

  reset() {
    this.timer = 0;

    // Smoothed metrics (EMA)
    this.errorRate = 0;
    this.avgTapInterval = INPUT.RHYTHM_WINDOW_MS;
    this.tapVariance = 0;
    this.stabilityScore = 100;

    // Difficulty modifiers (multiplied onto base values)
    this.obstacleDensityMod = 1.0;
    this.scrollSpeedMod = 1.0;
    this.recoveryOrbFreqMod = 1.0;
    this.noiseDensityMod = 1.0;

    // Per-window tracking
    this._collisions = 0;
    this._attempts = 0; // obstacles passed or collided
  }

  recordCollision() {
    this._collisions++;
    this._attempts++;
  }

  recordObstaclePassed() {
    this._attempts++;
  }

  update(dtMs, stability, avgTapInterval, tapVariance) {
    this.timer += dtMs;

    // EMA smoothing factor
    const alpha = 0.15;
    this.stabilityScore += (stability - this.stabilityScore) * alpha;
    this.avgTapInterval += (avgTapInterval - this.avgTapInterval) * alpha;
    this.tapVariance += (tapVariance - this.tapVariance) * alpha;

    if (this.timer < DIFFICULTY.UPDATE_INTERVAL_MS) return;
    this.timer = 0;

    // Compute error rate
    if (this._attempts > 0) {
      const rawError = this._collisions / this._attempts;
      this.errorRate += (rawError - this.errorRate) * alpha;
    }
    this._collisions = 0;
    this._attempts = 0;

    // Adjust difficulty
    if (this.errorRate > DIFFICULTY.ERROR_RATE_HIGH || this.stabilityScore < DIFFICULTY.STABILITY_LOW) {
      // Player struggling — ease up
      this.obstacleDensityMod = Math.max(0.4, this.obstacleDensityMod - DIFFICULTY.DENSITY_DECREASE);
      this.recoveryOrbFreqMod = Math.min(2.0, this.recoveryOrbFreqMod + 0.1);
      this.scrollSpeedMod = Math.max(0.7, this.scrollSpeedMod - 0.03);
    } else if (
      this.stabilityScore > 70 &&
      this.errorRate < 0.05 &&
      this.avgTapInterval < INPUT.RHYTHM_WINDOW_MS * 0.7 &&
      this.tapVariance < 5000
    ) {
      // Player dominating — gently increase
      this.obstacleDensityMod = Math.min(1.8, this.obstacleDensityMod + 0.05);
      this.scrollSpeedMod = Math.min(1.4, this.scrollSpeedMod + DIFFICULTY.SPEED_INCREASE);
      this.noiseDensityMod = Math.min(2.0, this.noiseDensityMod + 0.05);
    } else {
      // Drift back toward baseline
      this.obstacleDensityMod += (1.0 - this.obstacleDensityMod) * 0.05;
      this.scrollSpeedMod += (1.0 - this.scrollSpeedMod) * 0.05;
      this.recoveryOrbFreqMod += (1.0 - this.recoveryOrbFreqMod) * 0.05;
      this.noiseDensityMod += (1.0 - this.noiseDensityMod) * 0.05;
    }
  }
}
