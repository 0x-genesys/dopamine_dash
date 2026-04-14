import { Engine } from './engine.js';

// Boot the game
const engine = new Engine();

// Expose for debugging in dev
if (import.meta.env?.DEV) {
  window.__dd = engine;
}
