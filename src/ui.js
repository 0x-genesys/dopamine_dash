import { COLORS } from './config.js';
import { ZoneType } from './zones.js';

/** Zen zone labels */
const ZONE_LABELS = {
  [ZoneType.CALM]: '🙏 Stillness',
  [ZoneType.ESCALATION]: '🌊 Restlessness',
  [ZoneType.OVERLOAD]: '👹 Māra\'s Realm',
  [ZoneType.RECOVERY]: '🪷 Letting Go',
  [ZoneType.MASTERY]: '✨ Clarity',
};

/**
 * HUD, modals, tutorial, and settings panel — Zen Buddhist framing.
 */
export class UI {
  constructor() {
    this.els = {
      score: document.getElementById('hud-score'),
      timer: document.getElementById('hud-timer'),
      multiplier: document.getElementById('multiplier-label'),
      stabilityBar: document.getElementById('stability-bar'),
      stabilityPct: document.getElementById('stability-pct'),
      phaseCaption: document.getElementById('phase-caption'),
      hintText: document.getElementById('hint-text'),
      startScreen: document.getElementById('start-screen'),
      tutorialOverlay: document.getElementById('tutorial-overlay'),
      btnBegin: document.getElementById('btn-begin'),
      modalOverlay: document.getElementById('modal-overlay'),
      modalStats: document.getElementById('modal-stats'),
      btnReplay: document.getElementById('btn-replay'),
      btnShare: document.getElementById('btn-share'),
      btnSettings: document.getElementById('btn-settings'),
      settingsOverlay: document.getElementById('settings-overlay'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      optMute: document.getElementById('opt-mute'),
      optReducedMotion: document.getElementById('opt-reduced-motion'),
      optHighContrast: document.getElementById('opt-high-contrast'),
      tapZone: document.getElementById('tap-zone'),
    };

    this.onReplay = null;
    this.onShare = null;
    this.onSettingsChange = null;
    this.onTutorialDone = null;

    this._bindUI();
  }

  _bindUI() {
    this.els.btnSettings.addEventListener('click', () => this.showSettings());
    this.els.btnCloseSettings.addEventListener('click', () => this.hideSettings());
    this.els.btnReplay.addEventListener('click', () => this.onReplay?.());
    this.els.btnShare.addEventListener('click', () => this.onShare?.());
    this.els.btnBegin.addEventListener('click', () => {
      this.hideTutorial();
      this.onTutorialDone?.();
    });

    const emitSettings = () => {
      this.onSettingsChange?.({
        muted: this.els.optMute.checked,
        reducedMotion: this.els.optReducedMotion.checked,
        highContrast: this.els.optHighContrast.checked,
      });
    };
    this.els.optMute.addEventListener('change', emitSettings);
    this.els.optReducedMotion.addEventListener('change', emitSettings);
    this.els.optHighContrast.addEventListener('change', emitSettings);

    try {
      const saved = JSON.parse(localStorage.getItem('dd_settings') || '{}');
      if (saved.muted) this.els.optMute.checked = true;
      if (saved.reducedMotion) this.els.optReducedMotion.checked = true;
      if (saved.highContrast) this.els.optHighContrast.checked = true;
    } catch { /* ignore */ }
  }

  saveSettings(settings) {
    try { localStorage.setItem('dd_settings', JSON.stringify(settings)); } catch { /* */ }
  }

  /** Has the user seen the tutorial before? */
  hasTutorialBeenSeen() {
    try { return localStorage.getItem('dd_tutorial_seen') === '1'; } catch { return false; }
  }

  markTutorialSeen() {
    try { localStorage.setItem('dd_tutorial_seen', '1'); } catch { /* */ }
  }

  showTutorial() {
    this.els.tutorialOverlay.classList.remove('hidden');
    this.els.startScreen.classList.add('hidden');
  }

  hideTutorial() {
    this.els.tutorialOverlay.classList.add('hidden');
    this.markTutorialSeen();
  }

  showStart() {
    this.els.startScreen.classList.remove('hidden');
    this.els.modalOverlay.classList.add('hidden');
    this.els.tutorialOverlay.classList.add('hidden');
  }

  hideStart() {
    this.els.startScreen.classList.add('hidden');
  }

  showGameOver(summary) {
    this.els.modalStats.innerHTML = `
      <div>☸ Mindfulness: <span>${summary.controlScore}</span></div>
      <div>🪷 Inner Peace: <span>${summary.stability}%</span></div>
      <div>🔔 Rhythm: <span>${summary.rhythmScore}</span></div>
      <div>☯ Recovery: <span>${summary.recoveryEfficiency}%</span></div>
      <div>🧘 Flow: <span>×${summary.flowMultiplier}</span></div>
      <div>⏱ Duration: <span>${(summary.timeSurvivedMs / 1000).toFixed(1)}s</span></div>
    `;
    this.els.modalOverlay.classList.remove('hidden');
  }

  hideGameOver() {
    this.els.modalOverlay.classList.add('hidden');
  }

  showSettings() {
    this.els.settingsOverlay.classList.remove('hidden');
  }

  hideSettings() {
    this.els.settingsOverlay.classList.add('hidden');
  }

  updateHUD(score, timeSurvivedMs, flowMultiplier, stability, zone) {
    this.els.score.textContent = `☸ ${score}`;
    const sec = Math.floor(timeSurvivedMs / 1000);
    const min = Math.floor(sec / 60);
    this.els.timer.textContent = `${min}:${String(sec % 60).padStart(2, '0')}`;
    this.els.multiplier.textContent = `☯ ×${flowMultiplier.toFixed(1)}`;

    const pct = Math.max(0, Math.min(100, stability));
    this.els.stabilityBar.style.height = `${pct}%`;

    let barColor;
    if (pct > 60) barColor = COLORS.STABILITY_GOOD;
    else if (pct > 30) barColor = COLORS.STABILITY_MID;
    else barColor = COLORS.STABILITY_LOW;
    this.els.stabilityBar.style.background = barColor;

    this.els.phaseCaption.textContent = ZONE_LABELS[zone] || '';
  }

  /** Update the floating hint text element */
  updateHintDOM(hint) {
    if (!this.els.hintText) return;
    if (hint.text && hint.opacity > 0) {
      this.els.hintText.textContent = hint.text;
      this.els.hintText.style.opacity = hint.opacity;
    } else {
      this.els.hintText.style.opacity = '0';
    }
  }

  /** Flash the peace bar for visual feedback */
  flashPeaceBar(type) {
    const bar = this.els.stabilityBar;
    bar.classList.remove('flash-loss', 'flash-gain');
    // Force reflow to restart animation
    void bar.offsetWidth;
    bar.classList.add(type === 'loss' ? 'flash-loss' : 'flash-gain');
  }

  applyBodyClasses(settings) {
    document.body.classList.toggle('reduced-motion', settings.reducedMotion);
    document.body.classList.toggle('high-contrast', settings.highContrast);
  }
}
