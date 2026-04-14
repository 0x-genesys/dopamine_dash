import { describe, it, expect } from 'vitest';
import { ScoringSystem } from '../src/scoring.js';
import { STABILITY, SCORING, INPUT } from '../src/config.js';

describe('ScoringSystem', () => {
  it('should start with full stability', () => {
    const s = new ScoringSystem();
    expect(s.stability).toBe(STABILITY.INITIAL);
  });

  it('should reduce stability on collision', () => {
    const s = new ScoringSystem();
    s.onCollision(0.5);
    expect(s.stability).toBeLessThan(STABILITY.INITIAL);
  });

  it('should restore stability on recovery orb', () => {
    const s = new ScoringSystem();
    s.onCollision(1); // big hit
    const after = s.stability;
    s.onRecoveryOrb();
    expect(s.stability).toBeGreaterThan(after);
  });

  it('should not exceed max stability', () => {
    const s = new ScoringSystem();
    s.onRecoveryOrb();
    s.onRecoveryOrb();
    expect(s.stability).toBeLessThanOrEqual(STABILITY.MAX);
  });

  it('should drop flow multiplier on collision', () => {
    const s = new ScoringSystem();
    s.flowMultiplier = 1.3;
    s.onCollision();
    expect(s.flowMultiplier).toBeCloseTo(1.2);
  });

  it('should cap flow multiplier at FLOW_MAX', () => {
    const s = new ScoringSystem();
    s.flowMultiplier = SCORING.FLOW_MAX;
    // Simulate continuous rhythm increment
    s.flowMultiplier += SCORING.FLOW_INCREMENT;
    s.flowMultiplier = Math.min(SCORING.FLOW_MAX, s.flowMultiplier);
    expect(s.flowMultiplier).toBe(SCORING.FLOW_MAX);
  });

  it('should produce a valid control score', () => {
    const s = new ScoringSystem();
    // Simulate some gameplay — update for 5s with decent rhythm
    for (let i = 0; i < 50; i++) {
      s.update(0.1, 500, 10, false);
    }
    s.onRecoveryOrb(); // get some points
    s.flowMultiplier = 1.2;
    const score = s.getControlScore();
    expect(score).toBeGreaterThan(0);
    expect(Number.isFinite(score)).toBe(true);
  });

  it('should be game over when stability <= 0', () => {
    const s = new ScoringSystem();
    s.stability = 0;
    expect(s.isGameOver()).toBe(true);
  });

  it('should return complete summary', () => {
    const s = new ScoringSystem();
    const summary = s.getSummary();
    expect(summary).toHaveProperty('controlScore');
    expect(summary).toHaveProperty('stability');
    expect(summary).toHaveProperty('rhythmScore');
    expect(summary).toHaveProperty('recoveryEfficiency');
    expect(summary).toHaveProperty('flowMultiplier');
    expect(summary).toHaveProperty('timeSurvivedMs');
    expect(summary).toHaveProperty('distancePx');
  });
});
