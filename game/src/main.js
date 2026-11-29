// Lullock — entry point: wires the puzzle, the renderer, the sound and the
// input together, and runs the frame loop. One session: turn the ring,
// watch the night deepen petal by petal, and close on three slow breaths.

import { PETAL_COUNT, SLOT_ANGLE, SNAP_EASE } from './config.js';
import { createPuzzle, isComplete, resetPuzzle, turnRing, updateRing } from './puzzle.js';
import { drawScene } from './render.js';
import { attachInput } from './input.js';
import { createAudio, playSettleChime, quietAudioForBreathing, startAudio, updateAudio } from './audio.js';
import { createBreathing, startBreathing, updateBreathing } from './breathing.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const puzzle = createPuzzle();
const audio = createAudio();
const breathing = createBreathing();

// phase: 'playing' while the ring turns, 'breathing' for the closing cue.
let phase = 'playing';
// dim: 0 at dusk, 1 at night; eases toward settledCount / 8, never jumps.
let dim = 0;
let time = 0;
let lastFrame = performance.now();
// completeAt: when the last petal settled; the breathing cue waits a
// quiet moment after it before it begins.
let completeAt = -1;

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  phase = applyShotPreset(puzzle, breathing, shot);
  dim = puzzle.settledCount / PETAL_COUNT;
  if (phase === 'breathing') quietAudioForBreathing(audio);
}

function announce(message) {
  statusLine.textContent = message;
}

function wakeAudio() {
  startAudio(audio);
}

attachInput(canvas, {
  onWake: wakeAudio,
  onDragTurn(delta) {
    if (phase !== 'playing' || isComplete(puzzle)) return;
    puzzle.targetRotation += delta;
  },
  onSnap() {
    if (phase !== 'playing' || isComplete(puzzle)) return;
    // Rest on the nearest slot so a petal can settle there.
    puzzle.targetRotation = Math.round(puzzle.targetRotation / SLOT_ANGLE) * SLOT_ANGLE;
  },
  onStep(steps) {
    if (phase !== 'playing' || isComplete(puzzle)) return;
    turnRing(puzzle, steps);
  },
  onRestart() {
    if (phase === 'breathing' && breathing.done) {
      resetPuzzle(puzzle);
      breathing.active = false;
      breathing.done = false;
      breathing.elapsed = 0;
      phase = 'playing';
      dim = 0;
      completeAt = -1;
      announce('A new night begins. Turn the ring slowly.');
    }
  },
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  time += dt;

  if (phase === 'playing') {
    const settledNow = updateRing(puzzle, SNAP_EASE);
    for (const petal of settledNow) {
      playSettleChime(audio, petal, puzzle.settledCount, PETAL_COUNT);
    }
    if (settledNow.length > 0) {
      announce(
        puzzle.settledCount >= PETAL_COUNT
          ? 'Every petal is home. Rest now; the breathing cue follows.'
          : `${puzzle.settledCount} of ${PETAL_COUNT} petals home. The night deepens.`,
      );
    }
    updateAudio(audio, puzzle.settledCount, PETAL_COUNT);
    const dimTarget = puzzle.settledCount / PETAL_COUNT;
    dim += (dimTarget - dim) * Math.min(1, dt * 0.7);
    if (isComplete(puzzle)) {
      if (completeAt < 0) completeAt = time;
      if (time - completeAt > 1.4) {
        phase = 'breathing';
        startBreathing(breathing);
        quietAudioForBreathing(audio);
        announce('Breathe in… and out. Three slow breaths to close the night.');
      }
    }
  } else {
    updateBreathing(breathing, dt);
  }

  drawScene(ctx, { puzzle, dim, time, breathing, phase });
  requestAnimationFrame(frame);
}

announce('Lullock. Turn the ring slowly — match each petal to its pale twin.');
requestAnimationFrame(frame);
