import { PHYSICS } from './config.js';

/**
 * Avatar physics state and integration.
 * Uses discrete Euler integration at fixed-step ticks.
 */
export class Physics {
  constructor(canvasW, canvasH) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;

    // Avatar state
    this.pos = { x: canvasW * 0.15, y: canvasH * 0.75 };
    this.vel = { vx: 0, vy: 0 };
    this.acc = { ax: 0, ay: 0 };
    this.orientation = 0; // radians, derived from vy

    // Active gravity (modulated by zones / gravity wells)
    this.gravity = PHYSICS.GRAVITY_NORMAL;
    this.frictionActive = false;

    // Knockback state
    this.knockbackTimer = 0;

    // Corridor bounds (top / bottom playable area)
    this.corridorTop = canvasH * 0.1;
    this.corridorBottom = canvasH * 0.9;

    // Scroll
    this.scrollSpeed = PHYSICS.BASE_SCROLL_SPEED;
    this.scrollOffset = 0;
  }

  resize(canvasW, canvasH) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.corridorTop = canvasH * 0.1;
    this.corridorBottom = canvasH * 0.9;
  }

  applyThrust() {
    this.vel.vy = PHYSICS.THRUST_IMPULSE;
  }

  applyKnockback() {
    this.vel.vx = PHYSICS.KNOCKBACK_VX;
    this.knockbackTimer = PHYSICS.KNOCKBACK_DURATION_MS;
  }

  setGravity(g) {
    this.gravity = g;
  }

  setScrollSpeed(s) {
    this.scrollSpeed = s;
  }

  update(dt) {
    // Knockback countdown
    if (this.knockbackTimer > 0) {
      this.knockbackTimer -= dt * 1000;
    }

    // Gravity
    this.acc.ay = this.gravity;

    // Integrate velocity
    this.vel.vy += this.acc.ay * dt;

    // Friction (per-tick damping)
    const friction = this.frictionActive ? PHYSICS.FRICTION_FACTOR * 0.95 : PHYSICS.FRICTION_FACTOR;
    this.vel.vy *= friction;
    this.vel.vx *= friction;

    // Clamp vy
    if (this.vel.vy > PHYSICS.MAX_VY) this.vel.vy = PHYSICS.MAX_VY;
    if (this.vel.vy < -PHYSICS.MAX_VY) this.vel.vy = -PHYSICS.MAX_VY;

    // Integrate position
    this.pos.y += this.vel.vy * dt;
    this.pos.x += this.vel.vx * dt;

    // Keep avatar within corridor
    if (this.pos.y < this.corridorTop) {
      this.pos.y = this.corridorTop;
      this.vel.vy = Math.abs(this.vel.vy) * 0.3; // gentle bounce
    }
    if (this.pos.y > this.corridorBottom) {
      this.pos.y = this.corridorBottom;
      this.vel.vy = -Math.abs(this.vel.vy) * 0.3;
    }

    // Keep x from drifting too far
    const minX = this.canvasW * 0.08;
    const maxX = this.canvasW * 0.25;
    if (this.pos.x < minX) { this.pos.x = minX; this.vel.vx = 0; }
    if (this.pos.x > maxX) { this.pos.x = maxX; this.vel.vx = 0; }

    // Scroll
    this.scrollOffset += this.scrollSpeed * dt;

    // Orientation from vy
    this.orientation = Math.atan2(this.vel.vy, this.scrollSpeed) * 0.5;
  }
}
