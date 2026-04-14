import { SCORING, STABILITY, INPUT } from './config.js';

/**
 * Scoring, stability meter, and flow multiplier.
 */
export class ScoringSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.stability = STABILITY.INITIAL;
    this.flowMultiplier = 1.0;
    this.rhythmAccumulator = 0;   // ms of continuous rhythm
    this.rhythmScore = 0;         // 0..100
    this.recoveryEfficiency = 0;  // 0..100
    this.totalRecoveries = 0;
    this.successfulRecoveries = 0;
    this.timeSurvivedMs = 0;
    this.distancePx = 0;
    this.points = 0;              // accumulated micro-reward points
    this._displayScore = 0;       // smoothed score for HUD display
    this._survivalPoints = 0;     // passive points from surviving
  }

  /** Called every tick with dt in seconds */
  update(dt, avgTapInterval, tapVariance, isJittering) {
    this.timeSurvivedMs += dt * 1000;

    // Passive survival points: earn more when stability is high
    const peaceBonus = this.stability / 100; // 0..1
    this._survivalPoints += dt * (1 + peaceBonus * 2) * this.flowMultiplier;

    // Rhythm scoring: how close is avg interval to ideal?
    const idealMs = INPUT.RHYTHM_WINDOW_MS;
    const deviation = Math.abs(avgTapInterval - idealMs);
    const rhythmRaw = Math.max(0, 100 - (deviation / idealMs) * 100);
    // Smooth update
    this.rhythmScore += (rhythmRaw - this.rhythmScore) * 0.05;

    // Rhythm accumulator for flow multiplier
    if (deviation < idealMs * 0.3 && !isJittering) {
      this.rhythmAccumulator += dt * 1000;
      if (this.rhythmAccumulator >= 5000) {
        this.rhythmAccumulator -= 5000;
        this.flowMultiplier = Math.min(SCORING.FLOW_MAX, this.flowMultiplier + SCORING.FLOW_INCREMENT);
      }
    } else {
      this.rhythmAccumulator = 0;
    }

    // Jitter penalty — hurts stability but doesn't reduce score
    if (isJittering) {
      this.stability = Math.max(0, this.stability - STABILITY.JITTER_DROP * dt * 10);
    }

    // Smooth display score toward actual score (only goes up)
    const actualScore = this.getControlScore();
    if (actualScore > this._displayScore) {
      this._displayScore += (actualScore - this._displayScore) * 0.08;
      if (actualScore - this._displayScore < 1) this._displayScore = actualScore;
    }
  }

  /** Called when avatar collides with an obstacle/distraction */
  onCollision(objType) {
    const mult = (STABILITY.DAMAGE && STABILITY.DAMAGE[objType]) || 1.0;
    const baseDrop = STABILITY.COLLISION_DROP_MIN +
      (STABILITY.COLLISION_DROP_MAX - STABILITY.COLLISION_DROP_MIN) * 0.5;
    this.stability = Math.max(0, this.stability - baseDrop * mult);
    this.flowMultiplier = Math.max(1.0, this.flowMultiplier - SCORING.FLOW_COLLISION_DROP);
  }

  /** Called when player collects a recovery orb */
  onRecoveryOrb() {
    this.stability = Math.min(STABILITY.MAX, this.stability + STABILITY.RECOVERY_ORB_RESTORE);
    this.points += SCORING.RECOVERY_BONUS_POINTS;
    this.successfulRecoveries++;
  }

  /** Called when recovery phase succeeds (stabilized after overload) */
  onRecoverySuccess() {
    this.totalRecoveries++;
    this.successfulRecoveries++;
    this.flowMultiplier = Math.min(SCORING.FLOW_MAX, this.flowMultiplier + SCORING.FLOW_RECOVERY_BONUS);
    this.points += SCORING.RECOVERY_BONUS_POINTS;
    if (this.totalRecoveries > 0) {
      this.recoveryEfficiency = (this.successfulRecoveries / this.totalRecoveries) * 100;
    }
  }

  /** Called when hitting a rhythm beacon at correct phase */
  onRhythmBeaconHit() {
    this.points += SCORING.RHYTHM_BEACON_POINTS;
  }

  /** Add distance each tick */
  addDistance(px) {
    this.distancePx += px;
  }

  /** Is the game over? */
  isGameOver() {
    return this.stability <= 0;
  }

  /** Accumulated score — only goes up from actions and survival */
  getControlScore() {
    return Math.floor(this.points + this._survivalPoints);
  }

  /** Smoothed display score for HUD (avoids visual jumping) */
  getDisplayScore() {
    return Math.floor(this._displayScore);
  }

  /** Summary object for run end */
  getSummary() {
    return {
      controlScore: this.getControlScore(),
      stability: Math.round(this.stability),
      rhythmScore: Math.round(this.rhythmScore),
      recoveryEfficiency: Math.round(this.recoveryEfficiency),
      flowMultiplier: +this.flowMultiplier.toFixed(2),
      timeSurvivedMs: Math.round(this.timeSurvivedMs),
      distancePx: Math.round(this.distancePx),
    };
  }
}
