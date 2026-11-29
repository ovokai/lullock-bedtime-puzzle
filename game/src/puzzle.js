// Lullock — puzzle state: one slow ring of eight petals around the moon.
// The player turns the ring; whenever a petal arrives at its home slot it
// settles there, glows softly and stays put while the rest keep turning.
// There is no score, no timer and no fail state: turning is the whole game.

import { PETAL_COUNT, PETALS, SLOT_ANGLE, START_ORDER } from './config.js';

// A petal's home slot is its index: petal i belongs at slot i, measured
// clockwise from the top of the ring.
export function createPuzzle() {
  return {
    // rotation: the ring's current angle in radians.
    rotation: 0,
    // targetRotation: where the ring is easing toward.
    targetRotation: 0,
    // order[slot] = petal index currently travelling in that slot, or -1
    // once the petal that belonged there has settled.
    order: [...START_ORDER],
    // settled[i] is true once petal i has found its home.
    settled: PETALS.map(() => false),
    // settledCount: how many petals are home; drives dimming and quieting.
    settledCount: 0,
    // justSettled: the petal that settled on the latest turn, for the chime.
    justSettled: -1,
  };
}

// The slot a travelling petal currently sits in, given the ring's rotation.
// Rotation is measured in whole slots: the ring always rests on a slot.
export function slotOf(rotation, slotIndex) {
  const steps = Math.round(rotation / SLOT_ANGLE);
  return (((slotIndex + steps) % PETAL_COUNT) + PETAL_COUNT) % PETAL_COUNT;
}

// Turn the ring by whole slots. Positive steps turn clockwise.
export function turnRing(puzzle, steps) {
  if (steps === 0 || puzzle.settledCount >= PETAL_COUNT) return;
  puzzle.targetRotation += steps * SLOT_ANGLE;
  puzzle.justSettled = -1;
}

// Ease the ring toward its target and settle any petal that arrives home.
// Returns the list of petal indexes that settled on this frame (usually
// none or one; at most two share one step of the turn).
export function updateRing(puzzle, ease) {
  const gap = puzzle.targetRotation - puzzle.rotation;
  puzzle.rotation += gap * ease;
  if (Math.abs(gap) < 0.001) puzzle.rotation = puzzle.targetRotation;
  if (Math.abs(puzzle.targetRotation - puzzle.rotation) > 0.02) return [];
  // The ring has come to rest: check every travelling petal against home.
  const settledNow = [];
  for (let slot = 0; slot < PETAL_COUNT; slot++) {
    const petal = puzzle.order[slot];
    if (petal < 0 || puzzle.settled[petal]) continue;
    if (slotOf(puzzle.rotation, slot) === petal) {
      puzzle.settled[petal] = true;
      puzzle.settledCount += 1;
      puzzle.order[slot] = -1;
      puzzle.justSettled = petal;
      settledNow.push(petal);
    }
  }
  return settledNow;
}

// True once every petal is home and the session may close on breathing.
export function isComplete(puzzle) {
  return puzzle.settledCount >= PETAL_COUNT;
}

// Start over: same shuffle, same dusk, the ring back at the top.
export function resetPuzzle(puzzle) {
  puzzle.rotation = 0;
  puzzle.targetRotation = 0;
  puzzle.order = [...START_ORDER];
  puzzle.settled = PETALS.map(() => false);
  puzzle.settledCount = 0;
  puzzle.justSettled = -1;
}
