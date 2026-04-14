import { WORLD } from './config.js';
import { ZoneType } from './zones.js';

/** Object types that populate the world */
export const ObjType = {
  SIGNAL_OBSTACLE: 'SIGNAL_OBSTACLE',
  NOISE: 'NOISE',
  RECOVERY_ORB: 'RECOVERY_ORB',
  RHYTHM_BEACON: 'RHYTHM_BEACON',
  GRAVITY_WELL: 'GRAVITY_WELL',
  FRICTION_PUDDLE: 'FRICTION_PUDDLE',
  // Real-world distraction demons
  DISTRACTION_PHONE: 'DISTRACTION_PHONE',
  DISTRACTION_MONEY: 'DISTRACTION_MONEY',
  DISTRACTION_WORK: 'DISTRACTION_WORK',
};

/**
 * Procedural world generator.
 * Spawns objects ahead of the camera and recycles objects left behind.
 */
export class WorldGenerator {
  constructor(canvasW, canvasH) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.objects = [];
    this.nextSpawnX = canvasW + 100;
    this._idCounter = 0;
    this.corridorTop = canvasH * 0.1;
    this.corridorBottom = canvasH * 0.9;
  }

  resize(canvasW, canvasH) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.corridorTop = canvasH * 0.1;
    this.corridorBottom = canvasH * 0.9;
  }

  reset() {
    this.objects = [];
    this.nextSpawnX = this.canvasW + 100;
    this._idCounter = 0;
  }

  /** Generate objects ahead of camera, cull behind */
  update(scrollOffset, zone, adaptiveCtrl) {
    const cameraLeft = scrollOffset;
    const cameraRight = scrollOffset + this.canvasW;
    const spawnAhead = this.canvasW * 1.5;

    // Remove objects far behind camera
    this.objects = this.objects.filter(o => o.worldX > cameraLeft - 200);

    // Spawn new objects if needed
    while (this.nextSpawnX < cameraRight + spawnAhead) {
      this._spawnCluster(this.nextSpawnX, zone, adaptiveCtrl);
      this.nextSpawnX += WORLD.OBSTACLE_MIN_GAP * (0.8 + Math.random() * 0.6);
    }
  }

  _spawnCluster(worldX, zone, adaptive) {
    const densMod = adaptive ? adaptive.obstacleDensityMod : 1.0;
    const noiseMod = adaptive ? adaptive.noiseDensityMod : 1.0;
    const orbMod = adaptive ? adaptive.recoveryOrbFreqMod : 1.0;

    const corridorH = this.corridorBottom - this.corridorTop;
    // Spatial helpers: peace items spawn in upper 35%, negatives biased toward bottom
    const topY = () => this.corridorTop + Math.random() * corridorH * 0.35;
    const bottomBiasedY = () => {
      // Weighted toward bottom 60%, but with variance across full corridor
      const bias = 0.4 + Math.random() * 0.6; // 0.4..1.0 of corridor
      return this.corridorTop + bias * corridorH;
    };
    const randomY = () => this.corridorTop + Math.random() * corridorH;

    // Signal obstacles (zone-modulated density, bottom-biased)
    let obstacleChance = WORLD.OBSTACLE_BASE_DENSITY * densMod * 100;
    if (zone === ZoneType.CALM) obstacleChance *= 0.5;
    if (zone === ZoneType.ESCALATION) obstacleChance *= 1.3;
    if (zone === ZoneType.OVERLOAD) obstacleChance *= 1.6;
    if (zone === ZoneType.RECOVERY) obstacleChance *= 0.3;

    if (Math.random() < obstacleChance) {
      this.objects.push(this._makeObj(ObjType.SIGNAL_OBSTACLE, worldX, bottomBiasedY(), 30, 30 + Math.random() * 40));
    }

    // Noise objects (bottom-biased)
    let noiseChance = WORLD.NOISE_DENSITY * noiseMod * 80;
    if (zone === ZoneType.OVERLOAD) noiseChance *= 2.5;
    if (zone === ZoneType.CALM) noiseChance *= 0.2;
    if (Math.random() < noiseChance) {
      this.objects.push(this._makeObj(ObjType.NOISE, worldX + Math.random() * 60, bottomBiasedY(), 20, 20));
    }

    // Distraction demons — MORE in peaceful realms (worldly temptation amid peace)
    const distractionTypes = [ObjType.DISTRACTION_PHONE, ObjType.DISTRACTION_MONEY, ObjType.DISTRACTION_WORK];
    let distractChance = 0;
    if (zone === ZoneType.CALM) distractChance = 0.30;
    else if (zone === ZoneType.MASTERY) distractChance = 0.35;
    else if (zone === ZoneType.ESCALATION) distractChance = 0.18;
    else if (zone === ZoneType.RECOVERY) distractChance = 0.10;
    else if (zone === ZoneType.OVERLOAD) distractChance = 0.08; // inner demons already present
    if (Math.random() < distractChance) {
      const dtype = distractionTypes[Math.floor(Math.random() * distractionTypes.length)];
      this.objects.push(this._makeObj(dtype, worldX + Math.random() * 80, bottomBiasedY(), 28, 28));
    }
    // Extra wave of distractions in calm/mastery (the peaceful path is hardest)
    if ((zone === ZoneType.CALM || zone === ZoneType.MASTERY) && Math.random() < 0.2) {
      const dtype = distractionTypes[Math.floor(Math.random() * distractionTypes.length)];
      this.objects.push(this._makeObj(dtype, worldX + 40 + Math.random() * 60, bottomBiasedY(), 26, 26));
    }

    // Recovery orbs — TOP of screen only (must ascend to find peace)
    let orbChance = WORLD.RECOVERY_ORB_DENSITY * orbMod * 30; // halved for scarcity
    if (zone === ZoneType.RECOVERY) orbChance *= 4;
    else if (zone === ZoneType.CALM || zone === ZoneType.MASTERY) orbChance *= 2.5;
    else if (zone === ZoneType.OVERLOAD) orbChance *= 0.8;
    if (Math.random() < orbChance) {
      this.objects.push(this._makeObj(ObjType.RECOVERY_ORB, worldX, topY(), 18, 18));
    }

    // Rhythm beacons — TOP of screen only
    let beaconChance = WORLD.RHYTHM_BEACON_DENSITY * 60;
    if (zone === ZoneType.CALM || zone === ZoneType.MASTERY) beaconChance *= 2;
    if (zone === ZoneType.OVERLOAD) beaconChance *= 0.3;
    if (Math.random() < beaconChance) {
      this.objects.push(this._makeObj(ObjType.RHYTHM_BEACON, worldX, topY(), 14, 14));
    }

    // Gravity wells (occasional, more in overload)
    let wellChance = 0.03;
    if (zone === ZoneType.OVERLOAD) wellChance = 0.08;
    if (Math.random() < wellChance) {
      this.objects.push(this._makeObj(ObjType.GRAVITY_WELL, worldX, randomY(), WORLD.GRAVITY_WELL_RADIUS * 2, WORLD.GRAVITY_WELL_RADIUS * 2));
    }

    // Friction puddles
    if (Math.random() < 0.04) {
      this.objects.push(this._makeObj(ObjType.FRICTION_PUDDLE, worldX, randomY(), WORLD.FRICTION_PUDDLE_WIDTH, 20));
    }
  }

  _makeObj(type, worldX, y, w, h) {
    return {
      id: ++this._idCounter,
      type,
      worldX,
      y,
      w,
      h,
      active: true,
    };
  }
}
