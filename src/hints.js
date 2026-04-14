/**
 * Contextual hint system.
 * Shows gentle, timed suggestions during gameplay so the player
 * understands what to do without being told directly.
 *
 * Hints fade in/out as floating text near the top of the canvas.
 * They are contextual — triggered by game-state, not timers alone.
 */

const HINTS = {
  // Opening (first 5 seconds)
  WELCOME: 'Breathe… tap gently to guide the monk upward',
  FIRST_TAP: 'Good. Each tap is a breath. Find your rhythm.',

  // Calm zone
  CALM_STEADY: 'The path is quiet. Steady breaths keep you centered.',
  CALM_FLOAT: 'Let the monk float gently… no need to rush.',

  // Approaching difficulty
  ESCALATION_COMING: 'Restlessness approaches. Stay present.',
  ESCALATION_MID: 'Thoughts grow louder. Breathe through them.',

  // Overload / Mara's realm
  OVERLOAD_ENTER: "Māra's illusions surround you. Don't chase them.",
  OVERLOAD_AVOID: 'Phones, money, work… worldly temptations pull at you.',
  OVERLOAD_PANIC: 'Too many taps scatter your mind. Slow down.',
  OVERLOAD_DISTRACTIONS: 'The world calls with its distractions. Stay present.',

  // Recovery
  RECOVERY_ENTER: 'The storm passes. Seek the lotus flowers.',
  RECOVERY_LOTUS: 'Lotus blooms restore your inner peace.',

  // Mastery
  MASTERY_ENTER: 'A moment of clarity. Your focus deepens.',
  MASTERY_PEACEFUL: 'The path is golden. Breathe and absorb the calm.',

  // Gameplay coaching
  TAP_TOO_FAST: 'Frantic energy disturbs the mind. Breathe slower.',
  TAP_TOO_SLOW: 'Gentle taps… the monk needs your guidance.',
  LOW_PEACE: 'Inner peace fading… collect lotus blooms to restore it.',
  CRITICAL_PEACE: 'Your peace is nearly gone. Find stillness.',
  SINGING_BOWL: 'Singing bowls mark the rhythm of mindfulness.',
  MARA_HIT: 'A distraction touched you. Acknowledge it. Let it go.',
  DISTRACTION_HIT: 'The world pulled you in. Return to your breath.',

  // Score milestone
  FLOW_UP: 'Your mindfulness deepens… ×{mult}',
  GOOD_RHYTHM: 'Beautiful rhythm. The monk walks the Middle Way.',
};

export class HintSystem {
  constructor() {
    this.currentHint = '';
    this.opacity = 0;
    this.timer = 0;
    this.displayDuration = 3500;  // ms
    this.fadeDuration = 600;      // ms
    this._queue = [];
    this._shownSet = new Set();
    this._lastHintTime = 0;
    this._cooldown = 2500; // min ms between hints
    this._firstTapDone = false;
    this._hintCount = 0;
  }

  reset() {
    this.currentHint = '';
    this.opacity = 0;
    this.timer = 0;
    this._queue = [];
    this._shownSet.clear();
    this._lastHintTime = 0;
    this._firstTapDone = false;
    this._hintCount = 0;
  }

  /** Queue a hint (deduplicates by key, respects cooldown) */
  show(key, replacements = {}) {
    let text = HINTS[key];
    if (!text) return;

    // Some hints should only show once per run
    const onceKeys = ['WELCOME', 'FIRST_TAP', 'OVERLOAD_ENTER', 'OVERLOAD_DISTRACTIONS', 'RECOVERY_ENTER', 'MASTERY_ENTER', 'MASTERY_PEACEFUL'];
    if (onceKeys.includes(key) && this._shownSet.has(key)) return;

    // Apply replacements
    for (const [k, v] of Object.entries(replacements)) {
      text = text.replace(`{${k}}`, v);
    }

    this._queue.push({ text, key });
  }

  /** Called by engine every tick. Returns { text, opacity } for renderer. */
  update(dtMs) {
    const now = performance.now();

    // Currently displaying
    if (this.currentHint) {
      this.timer += dtMs;
      if (this.timer < this.fadeDuration) {
        this.opacity = this.timer / this.fadeDuration;
      } else if (this.timer < this.displayDuration - this.fadeDuration) {
        this.opacity = 1;
      } else if (this.timer < this.displayDuration) {
        this.opacity = 1 - (this.timer - (this.displayDuration - this.fadeDuration)) / this.fadeDuration;
      } else {
        this.currentHint = '';
        this.opacity = 0;
        this.timer = 0;
      }
    }

    // Try to dequeue next hint
    if (!this.currentHint && this._queue.length > 0 && now - this._lastHintTime > this._cooldown) {
      const next = this._queue.shift();
      this.currentHint = next.text;
      this._shownSet.add(next.key);
      this.timer = 0;
      this._lastHintTime = now;
      this._hintCount++;
    }

    return { text: this.currentHint, opacity: this.opacity };
  }

  /** Get current hint state without advancing. */
  getCurrent() {
    return { text: this.currentHint, opacity: this.opacity };
  }

  /** Contextual triggers — called by engine with current game state */
  evaluate(state) {
    const { timeSurvivedMs, zone, stability, tapRate, isJittering, flowMultiplier, tapped, firstTap } = state;

    // Very first moment
    if (timeSurvivedMs < 500 && this._hintCount === 0) {
      this.show('WELCOME');
    }

    // First tap acknowledgment
    if (firstTap && !this._firstTapDone) {
      this._firstTapDone = true;
      this.show('FIRST_TAP');
    }

    // Zone-based hints
    if (zone === 'CALM' && timeSurvivedMs > 3000 && timeSurvivedMs < 6000) {
      this.show('CALM_STEADY');
    }
    if (zone === 'ESCALATION' && state.zoneProgress < 0.2) {
      this.show('ESCALATION_COMING');
    }
    if (zone === 'ESCALATION' && state.zoneProgress > 0.5) {
      this.show('ESCALATION_MID');
    }
    if (zone === 'OVERLOAD' && state.zoneProgress < 0.15) {
      this.show('OVERLOAD_ENTER');
    }
    if (zone === 'OVERLOAD' && state.zoneProgress > 0.3 && state.zoneProgress < 0.5) {
      this.show('OVERLOAD_DISTRACTIONS');
    }
    if (zone === 'OVERLOAD' && state.zoneProgress > 0.6) {
      this.show('OVERLOAD_AVOID');
    }
    if (zone === 'RECOVERY' && state.zoneProgress < 0.15) {
      this.show('RECOVERY_ENTER');
    }
    if (zone === 'MASTERY' && state.zoneProgress < 0.15) {
      this.show('MASTERY_ENTER');
    }
    if (zone === 'MASTERY' && state.zoneProgress > 0.4) {
      this.show('MASTERY_PEACEFUL');
    }

    // Behavioral hints
    if (isJittering) {
      this.show(zone === 'OVERLOAD' ? 'OVERLOAD_PANIC' : 'TAP_TOO_FAST');
    }
    if (stability < 25) {
      this.show('CRITICAL_PEACE');
    } else if (stability < 50) {
      this.show('LOW_PEACE');
    }
  }

  /** One-off hints triggered by events */
  onCollision() { this.show('MARA_HIT'); }
  onRecoveryOrb() { this.show('RECOVERY_LOTUS'); }
  onRhythmBeacon() { this.show('SINGING_BOWL'); }
  onFlowUp(mult) { this.show('FLOW_UP', { mult: mult.toFixed(1) }); }
  onGoodRhythm() { this.show('GOOD_RHYTHM'); }
}
