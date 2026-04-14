import { RENDER, COLORS, WORLD } from './config.js';
import { ZoneType } from './zones.js';
import { ObjType } from './world.js';

/**
 * Zen-themed canvas renderer.
 * Draws serene backgrounds, a meditating monk, lotus flowers,
 * Māra's demons, singing bowls, and ambient particles.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reducedMotion = false;
    this.highContrast = false;

    this.trail = [];
    this.particles = [];
    this.floatingTexts = [];

    // Ambient floating particles (fireflies/petals)
    this.ambientParticles = [];

    this.resize();
    this._initAmbient();
  }

  _initAmbient() {
    for (let i = 0; i < 25; i++) {
      this.ambientParticles.push({
        x: Math.random() * (this.w || 800),
        y: Math.random() * (this.h || 600),
        size: 1 + Math.random() * 2,
        speed: 8 + Math.random() * 15,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = rect.width;
    this.h = rect.height;
  }

  setReducedMotion(v) { this.reducedMotion = v; }
  setHighContrast(v) { this.highContrast = v; }

  render(state) {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);

    this._drawBackground(state.zone, state.zoneProgress, state.scrollOffset);
    this._drawAmbient(state.dt, state.scrollOffset, state.zone);
    this._drawCorridorBounds();
    this._drawObjects(state.objects, state.scrollOffset, state.zone);
    this._drawTrail(state.avatarPos);
    this._drawMonk(state.avatarPos, state.orientation, state.stability);
    if (!this.reducedMotion) this._drawParticles(state.dt);
    this._drawFloatingTexts(state.dt);
    if (state.zone === ZoneType.OVERLOAD && !this.reducedMotion) {
      this._drawDarkVignette();
    }
    // Hints rendered only via DOM #hint-text for accessibility
  }

  /* --- Background --- */
  _drawBackground(zone, progress, scrollOffset) {
    const { ctx, w, h } = this;
    const colors = this._zoneColors(zone);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(1, colors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Distant mountain silhouettes
    this._drawMountains(scrollOffset);

    // Ground line
    const groundY = h * 0.88;
    ctx.fillStyle = 'rgba(201,168,76,0.04)';
    ctx.fillRect(0, groundY, w, h - groundY);
  }

  _drawMountains(scrollOffset) {
    const { ctx, w, h } = this;
    const baseY = h * 0.65;
    ctx.fillStyle = 'rgba(255,255,255,0.02)';

    // Layer 1 — far mountains
    const off1 = (scrollOffset * 0.08) % (w * 2);
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 3) {
      const y = baseY - Math.sin((x + off1) * 0.004) * 40 - Math.sin((x + off1) * 0.01) * 20;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Layer 2 — nearer hills
    ctx.fillStyle = 'rgba(255,255,255,0.015)';
    const off2 = (scrollOffset * 0.15) % (w * 2);
    const baseY2 = h * 0.72;
    ctx.beginPath();
    ctx.moveTo(0, baseY2);
    for (let x = 0; x <= w; x += 3) {
      const y = baseY2 - Math.sin((x + off2) * 0.007) * 25 - Math.sin((x + off2) * 0.02) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  _zoneColors(zone) {
    switch (zone) {
      case ZoneType.CALM: return COLORS.CALM_BG;
      case ZoneType.ESCALATION: return COLORS.ESCALATION_BG;
      case ZoneType.OVERLOAD: return COLORS.OVERLOAD_BG;
      case ZoneType.RECOVERY: return COLORS.RECOVERY_BG;
      case ZoneType.MASTERY: return COLORS.MASTERY_BG;
      default: return COLORS.CALM_BG;
    }
  }

  _drawAmbient(dt, scrollOffset, zone) {
    if (this.reducedMotion) return;
    const { ctx, w, h } = this;
    const t = performance.now() * 0.001;

    // Calm/Recovery/Mastery: warm golden fireflies + gentle falling petals
    // Overload/Escalation: dim red embers
    const isPositive = zone === ZoneType.CALM || zone === ZoneType.RECOVERY || zone === ZoneType.MASTERY;
    const particleColor = isPositive ? 'rgba(201,168,76,0.2)' : 'rgba(160,50,50,0.12)';

    ctx.fillStyle = particleColor;
    for (const p of this.ambientParticles) {
      p.x -= p.speed * dt;
      if (p.x < -10) { p.x = w + 10; p.y = Math.random() * h * 0.8; }
      const flicker = isPositive
        ? 0.5 + Math.sin(t * 2 + p.phase) * 0.4
        : 0.2 + Math.sin(t * 3 + p.phase) * 0.15;
      ctx.globalAlpha = flicker;
      ctx.beginPath();
      ctx.arc(p.x, p.y + Math.sin(t + p.phase) * 8, isPositive ? p.size * 1.3 : p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Extra: falling lotus petals in calm/mastery zones
    if (isPositive) {
      ctx.fillStyle = 'rgba(201,168,76,0.08)';
      for (let i = 0; i < 8; i++) {
        const px = ((scrollOffset * 0.05 + i * 137.5) % w);
        const py = ((t * 20 + i * 97) % (h * 0.9));
        const size = 3 + Math.sin(t + i) * 1.5;
        ctx.globalAlpha = 0.15 + Math.sin(t * 0.8 + i * 2) * 0.1;
        ctx.beginPath();
        ctx.ellipse(px, py, size, size * 1.6, (t * 0.5 + i), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }

  _drawCorridorBounds() {
    const { ctx, w, h } = this;
    const top = h * 0.1;
    const bot = h * 0.9;
    ctx.strokeStyle = 'rgba(201,168,76,0.04)';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.moveTo(0, top); ctx.lineTo(w, top);
    ctx.moveTo(0, bot); ctx.lineTo(w, bot);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /* --- World Objects --- */
  _drawObjects(objects, scrollOffset, zone) {
    const { ctx } = this;

    for (const obj of objects) {
      if (!obj.active) continue;
      const sx = obj.worldX - scrollOffset;
      if (sx < -obj.w - 20 || sx > this.w + obj.w + 20) continue;

      switch (obj.type) {
        case ObjType.SIGNAL_OBSTACLE:
          this._drawDemon(sx, obj.y, obj.w, obj.h, obj.id);
          break;

        case ObjType.NOISE:
          this._drawNoiseSpirit(sx, obj.y, obj.w, obj.id);
          break;

        case ObjType.RECOVERY_ORB:
          this._drawLotus(sx + obj.w / 2, obj.y + obj.h / 2, obj.w / 2);
          break;

        case ObjType.RHYTHM_BEACON:
          this._drawSingingBowl(sx + obj.w / 2, obj.y + obj.h / 2, obj.w);
          break;

        case ObjType.GRAVITY_WELL:
          this._drawMaelstrom(sx + obj.w / 2, obj.y + obj.h / 2, obj.w / 2);
          break;

        case ObjType.FRICTION_PUDDLE:
          this._drawMud(sx, obj.y, obj.w, obj.h);
          break;

        case ObjType.DISTRACTION_PHONE:
          this._drawDistractionPhone(sx, obj.y, obj.w, obj.h, obj.id);
          break;

        case ObjType.DISTRACTION_MONEY:
          this._drawDistractionMoney(sx, obj.y, obj.w, obj.h, obj.id);
          break;

        case ObjType.DISTRACTION_WORK:
          this._drawDistractionWork(sx, obj.y, obj.w, obj.h, obj.id);
          break;
      }
    }
  }

  /** Māra's demon — horned face with menacing expression */
  _drawDemon(x, y, w, h, id) {
    const { ctx } = this;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const t = performance.now() * 0.003 + id;
    const r = Math.min(w, h) * 0.5;
    const bob = Math.sin(t * 1.5) * 3;

    // Pulsing dark aura
    const auraSize = r * 2.5 + Math.sin(t * 2) * r * 0.3;
    const grad = ctx.createRadialGradient(cx, cy + bob, 0, cx, cy + bob, auraSize);
    grad.addColorStop(0, 'rgba(180,30,30,0.3)');
    grad.addColorStop(0.5, 'rgba(120,20,20,0.12)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, auraSize, 0, Math.PI * 2);
    ctx.fill();

    // Main body — rounded dark shape
    ctx.fillStyle = this.highContrast ? '#ff4444' : '#5a1818';
    ctx.beginPath();
    ctx.ellipse(cx, cy + bob, r * 0.85, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();

    // Horns
    ctx.fillStyle = '#3a0808';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy + bob - r * 0.6);
    ctx.quadraticCurveTo(cx - r * 0.9, cy + bob - r * 1.6, cx - r * 0.2, cy + bob - r * 1.1);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.5, cy + bob - r * 0.6);
    ctx.quadraticCurveTo(cx + r * 0.9, cy + bob - r * 1.6, cx + r * 0.2, cy + bob - r * 1.1);
    ctx.fill();

    // Eyes — glowing slits
    ctx.fillStyle = '#ff3';
    ctx.shadowColor = '#ff3';
    ctx.shadowBlur = 8;
    const eyeY = cy + bob - r * 0.15;
    // Left eye — angular slit
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, eyeY);
    ctx.lineTo(cx - r * 0.22, eyeY - r * 0.12);
    ctx.lineTo(cx - r * 0.08, eyeY);
    ctx.lineTo(cx - r * 0.22, eyeY + r * 0.08);
    ctx.closePath();
    ctx.fill();
    // Right eye
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.08, eyeY);
    ctx.lineTo(cx + r * 0.22, eyeY - r * 0.12);
    ctx.lineTo(cx + r * 0.42, eyeY);
    ctx.lineTo(cx + r * 0.22, eyeY + r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Mouth — jagged frown
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const mouthY = cy + bob + r * 0.3;
    ctx.moveTo(cx - r * 0.35, mouthY);
    ctx.lineTo(cx - r * 0.15, mouthY + r * 0.1);
    ctx.lineTo(cx, mouthY - r * 0.05);
    ctx.lineTo(cx + r * 0.15, mouthY + r * 0.1);
    ctx.lineTo(cx + r * 0.35, mouthY);
    ctx.stroke();
  }

  /** Noise spirits — translucent flickering wisps with faint face */
  _drawNoiseSpirit(x, y, w, id) {
    const { ctx } = this;
    const t = performance.now() * 0.003 + id;
    const cx = x + w / 2;
    const cy = y + w / 2;
    const drift = Math.sin(t * 2) * 4;

    // Wispy body
    ctx.globalAlpha = 0.2 + Math.sin(t) * 0.1;
    const grad = ctx.createRadialGradient(cx, cy + drift, 0, cx, cy + drift, w);
    grad.addColorStop(0, 'rgba(180,80,80,0.3)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy + drift, w * 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Ghostly eyes
    ctx.fillStyle = 'rgba(255,100,100,0.5)';
    ctx.beginPath();
    ctx.arc(cx - w * 0.15, cy + drift - w * 0.05, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + w * 0.15, cy + drift - w * 0.05, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** Lotus flower — golden bloom */
  _drawLotus(x, y, r) {
    const { ctx } = this;
    const t = performance.now() * 0.002;
    const bloom = 1 + Math.sin(t) * 0.1;

    // Outer glow
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    grad.addColorStop(0, 'rgba(201,168,76,0.25)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 3, 0, Math.PI * 2);
    ctx.fill();

    // Petals
    ctx.fillStyle = COLORS.RECOVERY_ORB;
    const petals = 6;
    for (let i = 0; i < petals; i++) {
      const angle = (i * Math.PI * 2) / petals + t * 0.3;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, -r * bloom, r * 0.35, r * 0.8 * bloom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center
    ctx.fillStyle = '#e8dcc8';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Singing bowl — concentric rings */
  _drawSingingBowl(x, y, r) {
    const { ctx } = this;
    const t = performance.now() * 0.004;
    const pulse = 1 + Math.sin(t) * 0.25;

    // Ripple rings
    for (let i = 3; i >= 1; i--) {
      ctx.strokeStyle = COLORS.RHYTHM_BEACON;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.2 + (0.15 * (3 - i)) * Math.abs(Math.sin(t + i));
      ctx.beginPath();
      ctx.arc(x, y, r * pulse * i * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bowl shape (small filled circle)
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = COLORS.RHYTHM_BEACON;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** Māra's maelstrom — swirling void */
  _drawMaelstrom(x, y, r) {
    const { ctx } = this;
    const t = performance.now() * 0.002;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, COLORS.GRAVITY_WELL);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Spiral arms
    ctx.strokeStyle = 'rgba(120,60,160,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4; a += 0.1) {
      const sr = a * r / (Math.PI * 4);
      const px = Math.cos(a) * sr;
      const py = Math.sin(a) * sr;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  /** Muddy attachment — brown patch */
  _drawMud(x, y, w, h) {
    const { ctx } = this;
    ctx.fillStyle = COLORS.FRICTION_PUDDLE;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* --- Distraction Demons (real-world temptations) --- */

  /** Phone distraction — glowing screen rectangle with notification dot */
  _drawDistractionPhone(x, y, w, h, id) {
    const { ctx } = this;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const t = performance.now() * 0.004 + id;
    const bob = Math.sin(t) * 3;

    // Eerie glow
    ctx.shadowColor = '#4488ff';
    ctx.shadowBlur = 12;

    // Phone body
    ctx.fillStyle = '#1a1a2e';
    ctx.strokeStyle = '#445';
    ctx.lineWidth = 1.5;
    const pw = w * 0.6;
    const ph = h * 0.85;
    const rx = cx - pw / 2;
    const ry = cy + bob - ph / 2;
    ctx.beginPath();
    ctx.roundRect(rx, ry, pw, ph, 3);
    ctx.fill();
    ctx.stroke();

    // Screen glow
    ctx.fillStyle = `rgba(68,136,255,${0.3 + Math.sin(t * 2) * 0.15})`;
    ctx.fillRect(rx + 2, ry + 3, pw - 4, ph - 6);

    // Notification dot (pulsing red)
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.arc(rx + pw - 1, ry + 4, 3 + Math.sin(t * 3) * 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
  }

  /** Money distraction — spinning coin with $ */
  _drawDistractionMoney(x, y, w, h, id) {
    const { ctx } = this;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const t = performance.now() * 0.003 + id;
    const r = Math.min(w, h) * 0.45;
    const bob = Math.sin(t * 1.5) * 3;
    const squeeze = Math.abs(Math.cos(t * 1.2)); // spin effect

    // Red glow — greed burns
    ctx.shadowColor = '#cc3030';
    ctx.shadowBlur = 10;

    // Coin body (ellipse to simulate spin) — crimson for greed
    ctx.fillStyle = '#aa2020';
    ctx.strokeStyle = '#801010';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + bob, r * Math.max(0.3, squeeze), r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // $ symbol
    if (squeeze > 0.5) {
      ctx.fillStyle = '#400000';
      ctx.font = `bold ${r * 1.1}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', cx, cy + bob + 1);
    }

    ctx.shadowBlur = 0;
  }

  /** Work distraction — briefcase / laptop shape */
  _drawDistractionWork(x, y, w, h, id) {
    const { ctx } = this;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const t = performance.now() * 0.003 + id;
    const bob = Math.sin(t * 1.3) * 3;

    // Stress aura
    ctx.shadowColor = '#aa5522';
    ctx.shadowBlur = 8;

    // Briefcase body
    const bw = w * 0.8;
    const bh = h * 0.55;
    ctx.fillStyle = '#6b3a1a';
    ctx.strokeStyle = '#4a2810';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, cy + bob - bh / 2, bw, bh, 3);
    ctx.fill();
    ctx.stroke();

    // Handle
    ctx.strokeStyle = '#4a2810';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + bob - bh / 2 - 3, bw * 0.2, Math.PI, 0);
    ctx.stroke();

    // Clasp
    ctx.fillStyle = '#c9a84c';
    ctx.fillRect(cx - 3, cy + bob - 2, 6, 4);

    // Exclamation mark (urgency)
    ctx.fillStyle = '#ff4444';
    ctx.font = `bold ${h * 0.35}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx + bw / 2 + 6, cy + bob - bh / 2);

    ctx.shadowBlur = 0;
  }

  /* --- Monk Avatar --- */
  _drawMonk(pos, orientation, stability) {
    const { ctx } = this;
    const size = RENDER.AVATAR_SIZE * 1.3; // bigger for visibility

    ctx.save();
    ctx.translate(pos.x, pos.y);
    const tilt = orientation * 0.3; // subtle tilt
    ctx.rotate(tilt);

    const peaceRatio = stability / 100;
    const t = performance.now() * 0.002;

    // Outer aura — halo ring
    const haloR = size * (1.8 + Math.sin(t) * 0.15);
    const haloAlpha = 0.08 + peaceRatio * 0.15;
    const haloColor = stability > 50
      ? `rgba(201,168,76,${haloAlpha})`
      : `rgba(176,64,64,${haloAlpha})`;
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -size * 0.3, haloR, 0, Math.PI * 2);
    ctx.stroke();

    // Inner glow
    const glowR = size * (1.2 + peaceRatio * 0.5);
    const grad = ctx.createRadialGradient(0, -size * 0.1, size * 0.2, 0, -size * 0.1, glowR);
    grad.addColorStop(0, stability > 50
      ? `rgba(201,168,76,${0.12 + peaceRatio * 0.12})`
      : `rgba(176,64,64,0.15)`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -size * 0.1, glowR, 0, Math.PI * 2);
    ctx.fill();

    const robeColor = this.highContrast ? '#fff' : COLORS.AVATAR;

    // Seated legs (cross-legged base — wide rounded triangle)
    ctx.fillStyle = robeColor;
    ctx.beginPath();
    ctx.moveTo(-size * 0.75, size * 0.55);
    ctx.quadraticCurveTo(-size * 0.3, size * 0.7, 0, size * 0.5);
    ctx.quadraticCurveTo(size * 0.3, size * 0.7, size * 0.75, size * 0.55);
    ctx.quadraticCurveTo(size * 0.6, size * 0.2, 0, size * 0.15);
    ctx.quadraticCurveTo(-size * 0.6, size * 0.2, -size * 0.75, size * 0.55);
    ctx.fill();

    // Torso (upright rectangle with soft curves)
    ctx.beginPath();
    ctx.moveTo(-size * 0.35, size * 0.2);
    ctx.quadraticCurveTo(-size * 0.4, -size * 0.3, -size * 0.28, -size * 0.55);
    ctx.lineTo(size * 0.28, -size * 0.55);
    ctx.quadraticCurveTo(size * 0.4, -size * 0.3, size * 0.35, size * 0.2);
    ctx.closePath();
    ctx.fill();

    // Hands (two small circles resting in lap — meditation mudra)
    ctx.fillStyle = '#d4a845';
    ctx.beginPath();
    ctx.arc(-size * 0.1, size * 0.25, size * 0.09, 0, Math.PI * 2);
    ctx.arc(size * 0.1, size * 0.25, size * 0.09, 0, Math.PI * 2);
    ctx.fill();

    // Head (proportional circle)
    ctx.fillStyle = robeColor;
    ctx.beginPath();
    ctx.arc(0, -size * 0.78, size * 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Face — peaceful closed eyes (gentle downward arcs)
    ctx.strokeStyle = '#0a0e14';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-size * 0.11, -size * 0.8, size * 0.07, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(size * 0.11, -size * 0.8, size * 0.07, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Gentle smile
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -size * 0.68, size * 0.08, 0.3, Math.PI - 0.3);
    ctx.stroke();

    // Breathing animation — subtle chest expansion
    if (!this.reducedMotion) {
      const breathe = Math.sin(t * 1.2) * size * 0.03;
      ctx.strokeStyle = `rgba(201,168,76,${0.15 + peaceRatio * 0.1})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, -size * 0.1, size * 0.45 + breathe, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* --- Trail (incense smoke) --- */
  _drawTrail(pos) {
    this.trail.push({ x: pos.x, y: pos.y });
    if (this.trail.length > RENDER.TRAIL_LENGTH) this.trail.shift();
    if (this.reducedMotion || this.trail.length < 2) return;

    const { ctx } = this;
    ctx.strokeStyle = 'rgba(201,168,76,0.08)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.trail[0].x, this.trail[0].y);
    for (let i = 1; i < this.trail.length; i++) {
      ctx.lineTo(this.trail[i].x, this.trail[i].y);
    }
    ctx.stroke();
  }

  /* --- Particles --- */
  spawnParticles(x, y, color, count = 5) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 80,
        vy: (Math.random() - 0.5) * 80,
        life: 0.5 + Math.random() * 0.4,
        color,
        size: 2 + Math.random() * 2,
      });
    }
  }

  _drawParticles(dt) {
    const { ctx } = this;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = p.life * 0.8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* --- Māra's vignette (overload) --- */
  _drawDarkVignette() {
    const { ctx, w, h } = this;
    const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.85);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(1, 'rgba(50,10,10,0.4)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  clearTrail() {
    this.trail = [];
    this.particles = [];
    this.floatingTexts = [];
  }

  /** Spawn a floating score indicator near the avatar */
  spawnFloatingText(x, y, text, color = '#e8dcc8') {
    this.floatingTexts.push({
      x, y, text, color,
      vy: -40,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  /** Draw and animate floating score texts */
  _drawFloatingTexts(dt) {
    const { ctx } = this;
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) { this.floatingTexts.splice(i, 1); continue; }
      ft.y += ft.vy * dt;
      ft.vy *= 0.97; // decelerate

      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.3));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillStyle = ft.color;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
