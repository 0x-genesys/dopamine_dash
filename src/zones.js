import { PHYSICS, ZONES } from './config.js';

export const ZoneType = {
  CALM: 'CALM',
  ESCALATION: 'ESCALATION',
  OVERLOAD: 'OVERLOAD',
  RECOVERY: 'RECOVERY',
  MASTERY: 'MASTERY',
};

/**
 * Health-based realm controller.
 * The monk's stability (inner peace) determines the current realm —
 * a core Buddhist concept: your inner state shapes your outer reality.
 *
 *   Mastery    : stability >= 85  (Nirvana-like clarity)
 *   Calm       : stability 60–84  (Samatha — tranquility)
 *   Escalation : stability 40–59  (Dukkha — restlessness grows)
 *   Recovery   : stability 25–39  (Letting go, seeking balance)
 *   Overload   : stability < 25   (Māra's Realm — samsara)
 */
export class ZoneController {
  constructor() {
    this.currentZone = ZoneType.CALM;
    this.progress = 0;       // time spent in current zone (0..1 over 4s)
    this.zoneTimer = 0;
    this.onZoneChange = null;
  }

  reset() {
    this.currentZone = ZoneType.CALM;
    this.progress = 0;
    this.zoneTimer = 0;
  }

  /** Update realm based on stability. Called each tick with dtMs and current stability. */
  update(dtMs, stability = 100) {
    this.zoneTimer += dtMs;
    this.progress = Math.min(this.zoneTimer / 4000, 1); // 4s progress window

    const newZone = this._zoneForStability(stability);
    if (newZone !== this.currentZone) {
      const old = this.currentZone;
      this.currentZone = newZone;
      this.zoneTimer = 0;
      this.progress = 0;
      if (this.onZoneChange) this.onZoneChange(newZone, old);
    }
  }

  _zoneForStability(stability) {
    if (stability >= 85) return ZoneType.MASTERY;
    if (stability >= 60) return ZoneType.CALM;
    if (stability >= 40) return ZoneType.ESCALATION;
    if (stability >= 25) return ZoneType.RECOVERY;
    return ZoneType.OVERLOAD;
  }

  forceRecovery() {
    // No-op in health-based system — zone follows stability naturally
  }

  getGravity() {
    switch (this.currentZone) {
      case ZoneType.MASTERY: return PHYSICS.GRAVITY_LOW * 0.85;
      case ZoneType.CALM: return PHYSICS.GRAVITY_LOW;
      case ZoneType.ESCALATION:
        return PHYSICS.GRAVITY_LOW + (PHYSICS.GRAVITY_HIGH - PHYSICS.GRAVITY_LOW) * this.progress;
      case ZoneType.OVERLOAD:
        return PHYSICS.GRAVITY_HIGH + Math.sin(this.zoneTimer * 0.005) * 120;
      case ZoneType.RECOVERY: return PHYSICS.GRAVITY_NORMAL;
      default: return PHYSICS.GRAVITY_NORMAL;
    }
  }

  getScrollSpeedMultiplier() {
    switch (this.currentZone) {
      case ZoneType.MASTERY: return 1.1;
      case ZoneType.CALM: return 1.0;
      case ZoneType.ESCALATION: return 1.0 + 0.25 * this.progress;
      case ZoneType.OVERLOAD: return 1.3;
      case ZoneType.RECOVERY: return 0.85;
      default: return 1.0;
    }
  }
}
