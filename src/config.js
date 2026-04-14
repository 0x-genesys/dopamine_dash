/** Tunable game constants — adjust during playtesting */

export const PHYSICS = {
  BASE_SCROLL_SPEED: 140,       // px/s — slower, more meditative
  THRUST_IMPULSE: -200,         // px/s (negative = upward)
  GRAVITY_NORMAL: 500,          // px/s²
  GRAVITY_LOW: 350,             // px/s²
  GRAVITY_HIGH: 800,            // px/s²
  FRICTION_FACTOR: 0.985,       // per tick
  MAX_VY: 800,                  // px/s
  KNOCKBACK_VX: -50,            // px/s
  KNOCKBACK_DURATION_MS: 300,
};

export const INPUT = {
  JITTER_PENALTY_THRESHOLD: 5,  // taps/sec — calmer threshold
  RHYTHM_WINDOW_MS: 500,        // ideal interval between taps (slower breathing)
  TAP_BUFFER_SIZE: 20,
};

export const SCORING = {
  STABILITY_WEIGHT: 10,
  RHYTHM_WEIGHT: 8,
  RECOVERY_WEIGHT: 12,
  TIME_WEIGHT: 0.5,
  FLOW_INCREMENT: 0.05,
  FLOW_MAX: 1.5,
  FLOW_COLLISION_DROP: 0.1,
  FLOW_RECOVERY_BONUS: 0.1,
  RHYTHM_BEACON_POINTS: 10,
  RECOVERY_BONUS_POINTS: 30,
};

export const STABILITY = {
  INITIAL: 100,
  MAX: 100,
  COLLISION_DROP_MIN: 8,        // % — default for demons
  COLLISION_DROP_MAX: 22,
  JITTER_DROP: 1,
  RECOVERY_ORB_RESTORE: 18,     // % — more restorative
  // Per-type damage multipliers (applied to base drop)
  DAMAGE: {
    SIGNAL_OBSTACLE: 1.0,       // demon — standard
    DISTRACTION_PHONE: 0.7,     // phone — moderate
    DISTRACTION_MONEY: 1.3,     // greed — heavy (attachment)
    DISTRACTION_WORK: 0.9,      // stress — slightly less than demon
  },
};

export const ZONES = {
  CALM_DURATION_MS: 10000,      // longer calm to let players settle
  ESCALATION_DURATION_MS: 10000,
  OVERLOAD_DURATION_MS: 6000,
  RECOVERY_DURATION_MS: 6000,
  MASTERY_DURATION_MS: 4000,
};

export const DIFFICULTY = {
  UPDATE_INTERVAL_MS: 1000,
  WINDOW_MS: 5000,
  ERROR_RATE_HIGH: 0.2,
  STABILITY_LOW: 40,
  DENSITY_DECREASE: 0.15,
  SPEED_INCREASE: 0.05,
};

export const WORLD = {
  CORRIDOR_HEIGHT_RATIO: 0.8,
  OBSTACLE_MIN_GAP: 220,        // slightly more room
  OBSTACLE_BASE_DENSITY: 0.003,
  NOISE_DENSITY: 0.004,
  RECOVERY_ORB_DENSITY: 0.0025,
  RHYTHM_BEACON_DENSITY: 0.002,
  GRAVITY_WELL_RADIUS: 60,
  FRICTION_PUDDLE_WIDTH: 80,
};

export const RENDER = {
  PARALLAX_FACTOR_BG: 0.3,
  PARALLAX_FACTOR_ZONE: 0.6,
  AVATAR_SIZE: 22,
  TRAIL_LENGTH: 14,
};

// Zen color palette
export const COLORS = {
  // Zone backgrounds — earthy, muted
  CALM_BG:       ['#0a0f16', '#111a24'],      // deep night sky
  ESCALATION_BG: ['#111a24', '#1a1510'],      // dusk amber
  OVERLOAD_BG:   ['#1a1008', '#2a0e0e'],      // Māra's realm — dark ember
  RECOVERY_BG:   ['#0a1810', '#0a0f16'],      // forest dawn
  MASTERY_BG:    ['#0e1220', '#16102a'],      // golden hour indigo

  // Game objects
  AVATAR:         '#c9a84c',                   // saffron gold (monk robe)
  AVATAR_GLOW:    'rgba(201,168,76,0.3)',
  OBSTACLE:       '#8b3030',                   // demon red-brown
  NOISE:          'rgba(180,80,80,0.12)',       // faint demon aura
  RECOVERY_ORB:   '#c9a84c',                   // golden lotus
  RHYTHM_BEACON:  '#7a9e70',                   // singing bowl green
  GRAVITY_WELL:   'rgba(120,60,160,0.18)',     // Māra vortex
  FRICTION_PUDDLE:'rgba(100,80,60,0.15)',      // muddy attachment

  // Peace meter
  STABILITY_GOOD: '#5a9e6f',
  STABILITY_MID:  '#c9a84c',
  STABILITY_LOW:  '#b04040',
};
