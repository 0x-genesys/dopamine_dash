import { describe, it, expect } from 'vitest';
import { AdaptiveController } from '../src/adaptiveController.js';
import { DIFFICULTY } from '../src/config.js';

describe('AdaptiveController', () => {
  it('should start with neutral modifiers', () => {
    const ac = new AdaptiveController();
    expect(ac.obstacleDensityMod).toBe(1.0);
    expect(ac.scrollSpeedMod).toBe(1.0);
  });

  it('should ease difficulty when error rate is high', () => {
    const ac = new AdaptiveController();
    // Simulate lots of collisions across multiple update windows
    for (let i = 0; i < 10; i++) ac.recordCollision();
    ac.update(DIFFICULTY.UPDATE_INTERVAL_MS + 1, 30, 400, 5000);
    // First pass sets error rate via EMA; run a second window to trigger reduction
    for (let i = 0; i < 10; i++) ac.recordCollision();
    ac.update(DIFFICULTY.UPDATE_INTERVAL_MS + 1, 30, 400, 5000);
    expect(ac.obstacleDensityMod).toBeLessThan(1.0);
  });

  it('should increase difficulty when player dominates', () => {
    const ac = new AdaptiveController();
    // Simulate clean play
    for (let i = 0; i < 20; i++) ac.recordObstaclePassed();
    ac.update(DIFFICULTY.UPDATE_INTERVAL_MS + 1, 90, 200, 1000);
    expect(ac.obstacleDensityMod).toBeGreaterThanOrEqual(1.0);
  });

  it('should not oscillate wildly', () => {
    const ac = new AdaptiveController();
    for (let i = 0; i < 5; i++) ac.recordCollision();
    for (let i = 0; i < 5; i++) ac.recordObstaclePassed();
    ac.update(DIFFICULTY.UPDATE_INTERVAL_MS + 1, 50, 400, 8000);
    // Modifiers should stay reasonable
    expect(ac.obstacleDensityMod).toBeGreaterThan(0.3);
    expect(ac.obstacleDensityMod).toBeLessThan(2.0);
  });
});
