// Lullock — screenshot presets. Each shot is a real game state reached by
// playing the real puzzle: the ring is turned step by step through the same
// settle logic the player uses, never by painting a state by hand.
//   ?shot=start     — dusk, ring untouched, no petal home.
//   ?shot=dimmed   — six petals home, the night well on its way.
//   ?shot=breathing — the ring at rest, mid-breath on the closing cue.

import { turnRing, updateRing } from './puzzle.js';
import { startBreathing } from './breathing.js';

// Turn the ring clockwise until `count` petals have settled.
function settlePetals(puzzle, count) {
  let guard = 0;
  while (puzzle.settledCount < count && guard < 40) {
    guard++;
    turnRing(puzzle, 1);
    // Ease the ring all the way to rest, as the game loop would.
    for (let i = 0; i < 60; i++) updateRing(puzzle, 1);
  }
}

export function applyShotPreset(puzzle, breathing, shot) {
  if (shot === 'dimmed') {
    settlePetals(puzzle, 6);
    return 'playing';
  }
  if (shot === 'breathing') {
    settlePetals(puzzle, 8);
    startBreathing(breathing);
    // Midway through the first slow breath in, the circle half full.
    breathing.elapsed = 2;
    return 'breathing';
  }
  return 'playing';
}
