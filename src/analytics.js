/**
 * Analytics event emitter.
 * Batches events and flushes periodically to the backend (or console in dev).
 */
export class Analytics {
  constructor(apiBase = '/api') {
    this.apiBase = apiBase;
    this.buffer = [];
    this.flushIntervalMs = 5000;
    this.timer = 0;
    this.runId = null;
    this.sessionId = this._generateId();
  }

  _generateId() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  startRun() {
    this.runId = this._generateId();
    this.emit('game_start', { session_id: this.sessionId, run_id: this.runId });
    return this.runId;
  }

  emit(eventType, payload = {}) {
    this.buffer.push({
      event_type: eventType,
      timestamp: Date.now(),
      run_id: this.runId,
      ...payload,
    });
  }

  update(dtMs) {
    this.timer += dtMs;
    if (this.timer >= this.flushIntervalMs) {
      this.timer = 0;
      this.flush();
    }
  }

  async flush() {
    if (this.buffer.length === 0) return;
    const batch = this.buffer.splice(0);
    try {
      await fetch(`${this.apiBase}/run/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ run_id: this.runId, events: batch }),
      });
    } catch {
      // Network failure — re-queue
      this.buffer.unshift(...batch);
    }
  }

  async endRun(summary) {
    this.emit('run_end', summary);
    await this.flush();
  }
}
