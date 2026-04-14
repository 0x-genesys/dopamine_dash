import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '256kb' }));

/* ---------- In-memory stores ---------- */
const runs = new Map();        // run_id -> { ...runData }
const events = new Map();      // run_id -> [ ...events ]
const leaderboard = [];        // sorted array of { displayName, controlScore, timestamp, week }

function currentWeek() {
  const d = new Date();
  const jan1 = new Date(d.getFullYear(), 0, 1);
  return `${d.getFullYear()}-W${Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7)}`;
}

/* ---------- Routes ---------- */

/** Start a run */
app.post('/api/run/start', (req, res) => {
  const runId = Math.random().toString(36).slice(2) + Date.now().toString(36);
  runs.set(runId, {
    run_id: runId,
    start_ts: Date.now(),
    difficulty_profile: 'default',
  });
  events.set(runId, []);
  res.json({ run_id: runId, difficulty_profile: 'default' });
});

/** Batch events */
app.post('/api/run/event', (req, res) => {
  const { run_id, events: batch } = req.body;
  if (!run_id || !Array.isArray(batch)) {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  const store = events.get(run_id);
  if (store) {
    store.push(...batch);
  }
  res.json({ ok: true });
});

/** End a run */
app.post('/api/run/end', (req, res) => {
  const { run_id, summary } = req.body;
  if (!run_id) return res.status(400).json({ error: 'Missing run_id' });

  const run = runs.get(run_id);
  if (run) {
    run.end_ts = Date.now();
    run.summary = summary;
  }

  // Add to leaderboard
  if (summary?.controlScore != null) {
    leaderboard.push({
      displayName: 'Anonymous',
      controlScore: summary.controlScore,
      timestamp: Date.now(),
      week: currentWeek(),
    });
    leaderboard.sort((a, b) => b.controlScore - a.controlScore);
    if (leaderboard.length > 200) leaderboard.length = 200;
  }

  res.json({ ok: true });
});

/** Leaderboard */
app.get('/api/leaderboard', (req, res) => {
  const scope = req.query.scope || 'weekly';
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
  const week = currentWeek();

  let entries = leaderboard;
  if (scope === 'weekly') {
    entries = entries.filter(e => e.week === week);
  }
  res.json(entries.slice(0, limit));
});

/** Skin list (placeholder) */
app.get('/api/skin/list', (_req, res) => {
  res.json([
    { id: 'default', name: 'Default Glider', unlocked: true },
    { id: 'neon', name: 'Neon Trail', unlocked: false, xpRequired: 500 },
    { id: 'stealth', name: 'Stealth', unlocked: false, xpRequired: 1200 },
  ]);
});

/* ---------- Start ---------- */
app.listen(PORT, () => {
  console.log(`Dopamine Dash API running on http://localhost:${PORT}`);
});
