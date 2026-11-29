// Lullock — the closing breathing cue. Once the last petal settles, the
// ring rests and a single soft circle breathes with the player: four
// seconds in, six seconds out, three slow rounds, then good night.
// No buttons to win, nothing to tap in time — just the circle and the words.

import { BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATH_ROUNDS } from './config.js';

export function createBreathing() {
  return {
    active: false,
    // elapsed: seconds since the cue began.
    elapsed: 0,
    // done: true after the last breath out, when "Good night" shows.
    done: false,
  };
}

export function startBreathing(breathing) {
  breathing.active = true;
  breathing.elapsed = 0;
  breathing.done = false;
}

// Advance the cue by dt seconds. Returns 'in' | 'out' | 'done'.
export function updateBreathing(breathing, dt) {
  if (!breathing.active) return 'out';
  breathing.elapsed += dt;
  const roundSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  if (breathing.elapsed >= roundSeconds * BREATH_ROUNDS) {
    breathing.done = true;
    return 'done';
  }
  const inRound = breathing.elapsed % roundSeconds;
  return inRound < BREATH_IN_SECONDS ? 'in' : 'out';
}

// Which half of the breath the cue is in right now: 'in', 'out' or 'done'.
export function breathPhase(breathing) {
  if (!breathing.active) return 'out';
  if (breathing.done) return 'done';
  const roundSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  return breathing.elapsed % roundSeconds < BREATH_IN_SECONDS ? 'in' : 'out';
}

// How full the breathing circle is, 0 (small, empty lungs) to 1 (full).
// Eases in and out so the circle never jumps.
export function breathFullness(breathing) {
  if (!breathing.active) return 0.35;
  const roundSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const inRound = breathing.elapsed % roundSeconds;
  if (breathing.done) return 0.35;
  if (inRound < BREATH_IN_SECONDS) {
    const t = inRound / BREATH_IN_SECONDS;
    return 0.35 + 0.65 * easeInOut(t);
  }
  const t = (inRound - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  return 1 - 0.65 * easeInOut(t);
}

// Which breath of the three the player is on, for the small caption.
export function breathRound(breathing) {
  const roundSeconds = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  return Math.min(BREATH_ROUNDS, Math.floor(breathing.elapsed / roundSeconds) + 1);
}

// Smoothstep easing: slow at both ends, like a breath.
function easeInOut(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}
