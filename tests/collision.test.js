import { describe, it, expect } from 'vitest';
import { CollisionSystem } from '../src/collision.js';
import { RENDER } from '../src/config.js';
import { ObjType } from '../src/world.js';

describe('CollisionSystem', () => {
  it('should detect rect-circle collision with signal obstacle', () => {
    const cs = new CollisionSystem();
    let hit = false;
    cs.onCollision = () => { hit = true; };

    const objects = [{
      id: 1, type: ObjType.SIGNAL_OBSTACLE,
      worldX: 100, y: 100, w: 30, h: 40, active: true,
    }];

    cs.checkAll({ x: 115, y: 120 }, 0, objects);
    expect(hit).toBe(true);
  });

  it('should not collide when avatar is far away', () => {
    const cs = new CollisionSystem();
    let hit = false;
    cs.onCollision = () => { hit = true; };

    const objects = [{
      id: 1, type: ObjType.SIGNAL_OBSTACLE,
      worldX: 500, y: 100, w: 30, h: 40, active: true,
    }];

    cs.checkAll({ x: 100, y: 100 }, 0, objects);
    expect(hit).toBe(false);
  });

  it('should detect recovery orb pickup', () => {
    const cs = new CollisionSystem();
    let collected = false;
    cs.onRecoveryOrb = () => { collected = true; };

    const objects = [{
      id: 2, type: ObjType.RECOVERY_ORB,
      worldX: 100, y: 100, w: 16, h: 16, active: true,
    }];

    cs.checkAll({ x: 108, y: 108 }, 0, objects);
    expect(collected).toBe(true);
  });

  it('should ignore noise objects', () => {
    const cs = new CollisionSystem();
    let hit = false;
    cs.onCollision = () => { hit = true; };

    const objects = [{
      id: 3, type: ObjType.NOISE,
      worldX: 100, y: 100, w: 20, h: 20, active: true,
    }];

    cs.checkAll({ x: 110, y: 110 }, 0, objects);
    expect(hit).toBe(false);
  });

  it('should deactivate objects after collision', () => {
    const cs = new CollisionSystem();
    cs.onCollision = () => {};

    const objects = [{
      id: 1, type: ObjType.SIGNAL_OBSTACLE,
      worldX: 100, y: 100, w: 30, h: 40, active: true,
    }];

    cs.checkAll({ x: 115, y: 120 }, 0, objects);
    expect(objects[0].active).toBe(false);
  });
});
