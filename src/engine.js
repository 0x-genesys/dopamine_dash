import { PHYSICS, COLORS } from './config.js';
import { Physics } from './physics.js';
import { ZoneController, ZoneType } from './zones.js';
import { InputHandler } from './input.js';
import { ScoringSystem } from './scoring.js';
import { AdaptiveController } from './adaptiveController.js';
import { AudioManager } from './audioManager.js';
import { Analytics } from './analytics.js';
import { WorldGenerator, ObjType } from './world.js';
import { CollisionSystem } from './collision.js';
import { Renderer } from './renderer.js';
import { UI } from './ui.js';
import { HintSystem } from './hints.js';

const State = {
  IDLE: 'IDLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

/**
 * Main game engine — orchestrates all subsystems.
 */
export class Engine {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.state = State.IDLE;

    // Subsystems
    this.physics = new Physics(this.canvas.clientWidth, this.canvas.clientHeight);
    this.zones = new ZoneController();
    this.input = new InputHandler();
    this.scoring = new ScoringSystem();
    this.adaptive = new AdaptiveController();
    this.audio = new AudioManager();
    this.analytics = new Analytics();
    this.world = new WorldGenerator(this.canvas.clientWidth, this.canvas.clientHeight);
    this.collisions = new CollisionSystem();
    this.renderer = new Renderer(this.canvas);
    this.ui = new UI();
    this.hints = new HintSystem();

    this._lastTs = 0;
    this._rafId = null;

    this._settings = { muted: false, reducedMotion: false, highContrast: false };

    this._init();
  }

  _init() {
    window.addEventListener('resize', () => this._resize());
    this._resize();

    // Wire UI callbacks
    this.ui.onReplay = () => this._startRun();
    this.ui.onShare = () => this._share();
    this.ui.onSettingsChange = (s) => this._applySettings(s);
    this.ui.onTutorialDone = () => this._onTutorialDone();

    // Wire collision callbacks
    this.collisions.onCollision = (obj) => this._onCollision(obj);
    this.collisions.onRecoveryOrb = (obj) => this._onRecoveryOrb(obj);
    this.collisions.onRhythmBeacon = (obj) => this._onRhythmBeacon(obj);
    this.collisions.onGravityWell = (obj, dist) => this._onGravityWell(obj, dist);
    this.collisions.onFrictionPuddle = () => {};

    // Wire zone changes
    this.zones.onZoneChange = (z, old) => this._onZoneChange(z, old);

    // Attach input
    this.input.attach(this.ui.els.tapZone);

    // Load saved settings
    try {
      const saved = JSON.parse(localStorage.getItem('dd_settings') || '{}');
      if (saved.muted || saved.reducedMotion || saved.highContrast) {
        this._applySettings({ ...this._settings, ...saved });
      }
    } catch { /* ignore */ }

    // Show tutorial for first-time users, otherwise start screen
    if (!this.ui.hasTutorialBeenSeen()) {
      this.ui.showTutorial();
    } else {
      this._showStartWithInput();
    }
  }

  /** Show start screen and wire one-tap-to-begin */
  _showStartWithInput() {
    this.ui.showStart();
    const startOnce = () => {
      this.audio.init();
      this._startRun();
      window.removeEventListener('keydown', startOnceKey);
      this.ui.els.tapZone.removeEventListener('pointerdown', startOnce);
      this.canvas.removeEventListener('pointerdown', startOnce);
    };
    const startOnceKey = (e) => {
      if (e.code === 'Space') { e.preventDefault(); startOnce(); }
    };
    window.addEventListener('keydown', startOnceKey);
    this.ui.els.tapZone.addEventListener('pointerdown', startOnce, { once: true });
    this.canvas.addEventListener('pointerdown', startOnce, { once: true });
  }

  /** Called when tutorial "Begin" button is clicked */
  _onTutorialDone() {
    this.audio.init();
    this._startRun();
  }

  _resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.resize();
    this.physics.resize(w, h);
    this.world.resize(w, h);
  }

  _applySettings(s) {
    this._settings = s;
    this.audio.setMuted(s.muted);
    this.renderer.setReducedMotion(s.reducedMotion);
    this.renderer.setHighContrast(s.highContrast);
    this.ui.applyBodyClasses(s);
    this.ui.saveSettings(s);
  }

  /* --- Run lifecycle --- */

  _startRun() {
    this.state = State.PLAYING;
    this.ui.hideStart();
    this.ui.hideGameOver();

    const w = window.innerWidth;
    const h = window.innerHeight;
    this.physics = new Physics(w, h);
    this.zones.reset();
    this.input.reset();
    this.scoring.reset();
    this.adaptive.reset();
    this.world.reset();
    this.hints.reset();
    this.renderer.clearTrail();

    this.analytics.startRun();
    this.audio.startAmbientLoop();
    this._lastTs = performance.now();
    this._loop(this._lastTs);
  }

  _endRun() {
    this.state = State.GAME_OVER;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = null;
    this.audio.stopAmbientLoop();

    const summary = this.scoring.getSummary();
    summary.tapCount = this.input.tapCount;
    summary.avgTapIntervalMs = Math.round(this.input.getAvgTapInterval());

    this.analytics.endRun(summary);
    this.ui.showGameOver(summary);
  }

  /* --- Main loop --- */

  _loop(ts) {
    if (this.state !== State.PLAYING) return;

    const dtRaw = (ts - this._lastTs) / 1000;
    const dt = Math.min(dtRaw, 0.05); // cap to avoid spiral of death
    this._lastTs = ts;
    const dtMs = dt * 1000;

    // 1. Process input
    const tapped = this.input.consumeTap();
    if (tapped) {
      this.physics.applyThrust();
      this.analytics.emit('input_tap', {
        tap_interval_ms: this.input.getAvgTapInterval(2),
        current_phase: this.zones.currentZone,
      });
    }

    // 2. Adaptive controller
    this.adaptive.update(
      dtMs,
      this.scoring.stability,
      this.input.getAvgTapInterval(),
      this.input.getTapVariance(),
    );

    // 3. Zone update — realm follows inner stability
    this.zones.update(dtMs, this.scoring.stability);

    // 4. Physics update (gravity from zone, scroll speed from zone + adaptive)
    this.physics.setGravity(this.zones.getGravity());
    this.physics.setScrollSpeed(
      PHYSICS.BASE_SCROLL_SPEED *
      this.zones.getScrollSpeedMultiplier() *
      this.adaptive.scrollSpeedMod
    );
    this.physics.update(dt);

    // 5. World generation
    this.world.update(this.physics.scrollOffset, this.zones.currentZone, this.adaptive);

    // 6. Collision detection
    const collResult = this.collisions.checkAll(
      this.physics.pos,
      this.physics.scrollOffset,
      this.world.objects,
    );
    this.physics.frictionActive = collResult.inFriction;

    // 7. Scoring
    this.scoring.update(
      dt,
      this.input.getAvgTapInterval(),
      this.input.getTapVariance(),
      this.input.isJittering(),
    );
    this.scoring.addDistance(this.physics.scrollSpeed * dt);

    // 8. Analytics batch
    this.analytics.update(dtMs);

    // 9. Hints — contextual guidance
    this.hints.evaluate({
      zone: this.zones.currentZone,
      zoneProgress: this.zones.progress,
      stability: this.scoring.stability,
      tapRate: this.input.getAvgTapInterval(),
      isJittering: this.input.isJittering(),
      flowMultiplier: this.scoring.flowMultiplier,
      timeSurvivedMs: this.scoring.timeSurvivedMs,
      tapped,
      firstTap: tapped && !this.hints._firstTapDone,
    });
    this.hints.update(dtMs);

    // 10. Check game over
    if (this.scoring.isGameOver()) {
      this._endRun();
      this._render(dt);
      return;
    }

    // 11. Render
    this._render(dt);

    // 12. HUD + Hints DOM
    this.ui.updateHUD(
      this.scoring.getDisplayScore(),
      this.scoring.timeSurvivedMs,
      this.scoring.flowMultiplier,
      this.scoring.stability,
      this.zones.currentZone,
    );
    this.ui.updateHintDOM(this.hints.getCurrent());

    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _render(dt) {
    this.renderer.render({
      zone: this.zones.currentZone,
      zoneProgress: this.zones.progress,
      scrollOffset: this.physics.scrollOffset,
      objects: this.world.objects,
      avatarPos: this.physics.pos,
      orientation: this.physics.orientation,
      stability: this.scoring.stability,
      hint: this.hints.getCurrent(),
      dt,
    });
  }

  /* --- Event handlers --- */

  _onCollision(obj) {
    this.scoring.onCollision(obj.type);
    this.physics.applyKnockback();
    this.adaptive.recordCollision();
    this.audio.playCollision();
    this.audio.vibrate(50);
    this.hints.onCollision();
    this.renderer.spawnParticles(this.physics.pos.x, this.physics.pos.y, COLORS.OBSTACLE, 8);

    // Context-specific floating text per distraction type
    const labels = {
      [ObjType.SIGNAL_OBSTACLE]: '👹 Demon!',
      [ObjType.DISTRACTION_PHONE]: '📱 Distracted!',
      [ObjType.DISTRACTION_MONEY]: '💰 Greed!',
      [ObjType.DISTRACTION_WORK]: '💼 Stress!',
    };
    this.renderer.spawnFloatingText(
      this.physics.pos.x, this.physics.pos.y - 20,
      (labels[obj.type] || '👹 Peace lost!') + ' -Peace', '#b04040'
    );
    this.ui.flashPeaceBar('loss');
    this.analytics.emit('collision', {
      object_type: obj.type,
      stability_before: Math.round(this.scoring.stability + 15),
      stability_after: Math.round(this.scoring.stability),
    });
  }

  _onRecoveryOrb(obj) {
    this.scoring.onRecoveryOrb();
    this.audio.playRecoveryChime();
    this.audio.vibrate(20);
    this.hints.onRecoveryOrb();
    this.renderer.spawnParticles(this.physics.pos.x, this.physics.pos.y, COLORS.RECOVERY_ORB, 6);
    this.renderer.spawnFloatingText(
      this.physics.pos.x, this.physics.pos.y - 20,
      '🪷 +Peace', '#5a9e6f'
    );
    this.ui.flashPeaceBar('gain');
    this.analytics.emit('recovery_orb_collected', { orb_id: obj.id });
  }

  _onRhythmBeacon(obj) {
    this.scoring.onRhythmBeaconHit();
    this.audio.playRhythmHit();
    this.hints.onRhythmBeacon();
    this.renderer.spawnParticles(this.physics.pos.x, this.physics.pos.y, COLORS.RHYTHM_BEACON, 5);
    this.renderer.spawnFloatingText(
      this.physics.pos.x, this.physics.pos.y - 20,
      '🔔 +Mindful', '#7a9e70'
    );
    this.analytics.emit('rhythm_beacon_hit', { beacon_id: obj.id, timing_error_ms: 0 });
  }

  _onGravityWell(_obj, dist) {
    // Pull avatar toward well center; stronger when closer
    const pull = Math.max(0, 1 - dist / 120) * 200;
    this.physics.vel.vy += pull * 0.02 * (Math.random() > 0.5 ? 1 : -1);
  }

  _onZoneChange(newZone, oldZone) {
    this.analytics.emit('zone_enter', { zone_type: newZone });

    if (newZone === ZoneType.OVERLOAD) {
      this.audio.playOverloadThump();
      this.audio.vibrate(80);
      this.analytics.emit('overload_enter', {});
    }
    if (newZone === ZoneType.RECOVERY && oldZone === ZoneType.OVERLOAD) {
      this.scoring.onRecoverySuccess();
      this.audio.playRecoveryChime();
      this.analytics.emit('recovery_success', {
        stability_before: Math.round(this.scoring.stability),
        stability_after: Math.round(this.scoring.stability),
      });
    }
    if (newZone === ZoneType.MASTERY) {
      this.audio.playMasteryStart();
    }
  }

  _share() {
    const summary = this.scoring.getSummary();
    const text = `🧘 Monk's Path — Mindfulness: ${summary.controlScore} | Inner Peace: ${summary.stability}% | Time: ${(summary.timeSurvivedMs / 1000).toFixed(1)}s`;
    if (navigator.share) {
      navigator.share({ title: "Monk's Path", text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
    this.analytics.emit('share_click', { platform: 'native' });
  }
}
