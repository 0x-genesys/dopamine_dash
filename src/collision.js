import { RENDER, WORLD } from './config.js';
import { ObjType } from './world.js';

/**
 * Collision detection between avatar and world objects.
 */
export class CollisionSystem {
  constructor() {
    this.onCollision = null;        // (obj) => void
    this.onRecoveryOrb = null;      // (obj) => void
    this.onRhythmBeacon = null;     // (obj) => void
    this.onGravityWell = null;      // (obj, distToCenter) => void
    this.onFrictionPuddle = null;   // (obj) => void
  }

  /** Check all objects against avatar position */
  checkAll(avatarPos, scrollOffset, objects) {
    const ax = avatarPos.x;
    const ay = avatarPos.y;
    const ar = RENDER.AVATAR_SIZE;

    let inFriction = false;

    for (const obj of objects) {
      if (!obj.active) continue;

      // Convert world X to screen X
      const screenX = obj.worldX - scrollOffset;

      // Quick culling
      if (screenX < -obj.w || screenX > 1920) continue;

      switch (obj.type) {
        case ObjType.SIGNAL_OBSTACLE:
        case ObjType.DISTRACTION_PHONE:
        case ObjType.DISTRACTION_MONEY:
        case ObjType.DISTRACTION_WORK:
          if (this._rectCircle(screenX, obj.y, obj.w, obj.h, ax, ay, ar)) {
            obj.active = false;
            this.onCollision?.(obj);
          }
          break;

        case ObjType.RECOVERY_ORB:
          if (this._circleCircle(screenX + obj.w / 2, obj.y + obj.h / 2, obj.w / 2, ax, ay, ar)) {
            obj.active = false;
            this.onRecoveryOrb?.(obj);
          }
          break;

        case ObjType.RHYTHM_BEACON:
          if (this._circleCircle(screenX + obj.w / 2, obj.y + obj.h / 2, obj.w, ax, ay, ar * 1.5)) {
            obj.active = false;
            this.onRhythmBeacon?.(obj);
          }
          break;

        case ObjType.GRAVITY_WELL: {
          const cx = screenX + obj.w / 2;
          const cy = obj.y + obj.h / 2;
          const dist = Math.hypot(ax - cx, ay - cy);
          if (dist < WORLD.GRAVITY_WELL_RADIUS * 1.5) {
            this.onGravityWell?.(obj, dist);
          }
          break;
        }

        case ObjType.FRICTION_PUDDLE:
          if (this._rectCircle(screenX, obj.y, obj.w, obj.h, ax, ay, ar)) {
            inFriction = true;
            this.onFrictionPuddle?.(obj);
          }
          break;

        // NOISE objects: no collision, pass through
        default:
          break;
      }
    }

    return { inFriction };
  }

  /** AABB-rect vs circle */
  _rectCircle(rx, ry, rw, rh, cx, cy, cr) {
    const nearestX = Math.max(rx, Math.min(cx, rx + rw));
    const nearestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy < cr * cr;
  }

  /** Circle vs circle */
  _circleCircle(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    const rSum = r1 + r2;
    return dx * dx + dy * dy < rSum * rSum;
  }
}
