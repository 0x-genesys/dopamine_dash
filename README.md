# Dopamine Dash

A rhythmic, momentum-driven browser arcade game that trains dopamine regulation and attention control. Pilot a sleek "Glider" avatar through alternating calm and chaos zones, using measured taps to maintain stability and regain control after overload spikes. Scoring rewards **control and recovery**, not raw distance.

## Quick Start

```bash
npm install
npm run dev        # starts Vite dev server (port 3000) + Express API (port 3001)
```

Open **http://localhost:3000** in your browser. Tap, click, or press **Space** to play.

### Build for production

```bash
npm run build      # outputs to dist/
npm run preview    # serve the production build locally
```

### Run tests

```bash
npm test           # run all unit tests once
npm run test:watch # watch mode
```

---

## Project Structure

```
├── index.html              # Entry point with responsive canvas + UI overlays
├── src/
│   ├── main.js             # Bootstrap
│   ├── engine.js           # Main game loop & state machine
│   ├── config.js           # All tunable constants
│   ├── physics.js          # Avatar physics (Euler integration)
│   ├── zones.js            # Zone controller (Calm → Escalation → Overload → Recovery → Mastery)
│   ├── input.js            # Tap / click / keyboard input with rhythm metrics
│   ├── collision.js        # Collision detection (rect-circle, circle-circle)
│   ├── scoring.js          # Stability, flow multiplier, control score
│   ├── adaptiveController.js  # Real-time difficulty adaptation
│   ├── audioManager.js     # Procedural audio via Web Audio API
│   ├── analytics.js        # Event batching & flush to API
│   ├── world.js            # Procedural obstacle/orb generation
│   ├── renderer.js         # Canvas rendering (background, objects, avatar, particles)
│   ├── ui.js               # HUD, modals, settings panel
│   └── styles.css          # All CSS
├── assets/                 # Placeholder SVGs (avatar, orbs, obstacles)
├── server/
│   └── index.js            # Express mock API (in-memory leaderboard, run tracking)
├── tests/                  # Vitest unit tests
└── package.json
```

---

## Tuning Constants

All gameplay constants live in [`src/config.js`](src/config.js). Key values to tweak during playtesting:

| Constant | Default | Description |
|---|---|---|
| `PHYSICS.BASE_SCROLL_SPEED` | 180 px/s | Horizontal scroll speed |
| `PHYSICS.THRUST_IMPULSE` | -220 px/s | Upward impulse per tap |
| `PHYSICS.GRAVITY_NORMAL` | 600 px/s² | Default gravity |
| `PHYSICS.GRAVITY_LOW` | 420 px/s² | Calm / recovery gravity |
| `PHYSICS.GRAVITY_HIGH` | 900 px/s² | Overload gravity |
| `PHYSICS.MAX_VY` | 900 px/s | Maximum vertical speed |
| `INPUT.JITTER_PENALTY_THRESHOLD` | 6 taps/s | Over-input detection |
| `INPUT.RHYTHM_WINDOW_MS` | 400 ms | Ideal tap interval |
| `SCORING.FLOW_MAX` | 1.5 | Max flow multiplier |
| `STABILITY.INITIAL` | 100 | Starting stability |
| `STABILITY.COLLISION_DROP_MIN` | 10% | Min stability loss per hit |
| `STABILITY.COLLISION_DROP_MAX` | 30% | Max stability loss per hit |
| `ZONES.CALM_DURATION_MS` | 8000 ms | Calm zone length |
| `ZONES.OVERLOAD_DURATION_MS` | 6000 ms | Overload zone length |

---

## Game Loop (per frame)

1. **processInputs()** — consume tap, compute rhythm metrics
2. **adaptiveController.update()** — adjust difficulty modifiers
3. **zones.update()** — advance zone timer, possibly transition
4. **physics.update()** — integrate position/velocity with active gravity
5. **world.update()** — spawn/cull procedural objects
6. **collisions.checkAll()** — detect hits, trigger rewards/penalties
7. **scoring.update()** — update stability, rhythm, flow multiplier
8. **analytics.maybeFlush()** — batch-send events
9. **render()** — draw background, objects, avatar, HUD

---

## Game Zones

| Zone | Gravity | Obstacles | Visual |
|---|---|---|---|
| Calm | Low (420) | Sparse | Cool blues |
| Escalation | Ramping → High | Increasing | Shifting to warm |
| Overload | High + spikes | Dense + noise | Reds, vignette |
| Recovery | Very low | Sparse + orbs | Soft greens |
| Mastery | Normal | Moderate | Deep blue-purple |

---

## Scoring Formula

```
control_score = floor(
  (stability × 10 + rhythm × 8 + recovery × 12 + time × 0.5 + points) × flow_multiplier
)
```

---

## API Endpoints (Mock Server)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/run/start` | Start a run → returns `run_id` |
| POST | `/api/run/event` | Batch analytics events |
| POST | `/api/run/end` | End run with summary |
| GET | `/api/leaderboard?scope=weekly&limit=50` | Leaderboard |
| GET | `/api/skin/list` | Available skins |

---

## Accessibility

- **Reduced motion** toggle: disables particles, trail, vignette, pulse animation
- **High contrast** mode: increased contrast colors
- **Tap zone** ≥ 64px; keyboard (Space) supported
- **Phase captions**: text labels for current zone (Calm, Focus, Overload, Recover, Mastery)

---

## Privacy

- No persistent identifiers stored without consent
- Leaderboard entries are anonymous by default
- Disclaimer displayed: "Designed to exercise attention — not a medical treatment."

---

## License

MIT
