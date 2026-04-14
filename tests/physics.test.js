import { describe, it, expect } from 'vitest';
import { Physics } from '../src/physics.js';
import { PHYSICS } from '../src/config.js';

describe('Physics', () => {
  it('should initialize at center of canvas', () => {
    const p = new Physics(800, 600);
    expect(p.pos.x).toBeCloseTo(800 * 0.15);
    expect(p.pos.y).toBeCloseTo(600 * 0.75);
  });

  it('should apply gravity over time', () => {
    const p = new Physics(800, 600);
    const startY = p.pos.y;
    p.setGravity(PHYSICS.GRAVITY_NORMAL);
    p.update(1 / 60);
    expect(p.pos.y).toBeGreaterThan(startY);
  });

  it('should apply thrust (negative vy)', () => {
    const p = new Physics(800, 600);
    p.applyThrust();
    expect(p.vel.vy).toBe(PHYSICS.THRUST_IMPULSE);
  });

  it('should clamp vy to MAX_VY', () => {
    const p = new Physics(800, 600);
    p.vel.vy = 2000;
    p.update(1 / 60);
    expect(Math.abs(p.vel.vy)).toBeLessThanOrEqual(PHYSICS.MAX_VY);
  });

  it('should keep avatar within corridor bounds', () => {
    const p = new Physics(800, 600);
    p.pos.y = 10; // above corridor
    p.vel.vy = -500;
    p.update(1 / 60);
    expect(p.pos.y).toBeGreaterThanOrEqual(p.corridorTop);
  });

  it('should increment scroll offset', () => {
    const p = new Physics(800, 600);
    p.setScrollSpeed(180);
    p.update(1);
    expect(p.scrollOffset).toBeCloseTo(180);
  });

  it('should apply knockback', () => {
    const p = new Physics(800, 600);
    p.applyKnockback();
    expect(p.vel.vx).toBe(PHYSICS.KNOCKBACK_VX);
    expect(p.knockbackTimer).toBe(PHYSICS.KNOCKBACK_DURATION_MS);
  });
});
