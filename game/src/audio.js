// Lullock — sound: everything is synthesised with WebAudio, no files.
// A low, slow pad hums underneath; each settled petal answers with one
// soft chime. As petals settle the pad gets quieter, never louder, and
// never jumps: the gain eases toward its target every frame.

import { SETTLE_NOTES } from './config.js';

// startGain: the pad's volume at dusk. endGain: its volume at night.
const START_GAIN = 0.045;
const END_GAIN = 0.008;

export function createAudio() {
  return {
    context: null,
    padGain: null,
    padOscillators: [],
    // gainTarget: where the pad volume is easing toward (0..1 of start).
    gainTarget: 1,
    started: false,
  };
}

// Begin the pad. Browsers only allow sound after the player interacts,
// so this is called from the first pointer or key press, never on load.
export function startAudio(audio) {
  if (audio.started) return;
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const padGain = context.createGain();
    padGain.gain.value = 0;
    padGain.connect(context.destination);
    // Two detuned sines a fifth apart, plus a slow-breathing low sine:
    // a warm hum with no edge to it.
    const notes = [130.81, 196.0, 65.41];
    const oscillators = notes.map((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index === 1 ? 4 : -3;
      const voiceGain = context.createGain();
      voiceGain.gain.value = index === 2 ? 0.5 : 0.3;
      oscillator.connect(voiceGain);
      voiceGain.connect(padGain);
      oscillator.start();
      return oscillator;
    });
    audio.context = context;
    audio.padGain = padGain;
    audio.padOscillators = oscillators;
    audio.started = true;
    padGain.gain.linearRampToValueAtTime(START_GAIN, context.currentTime + 3);
  } catch {
    // No audio is fine: the game is silent, never broken.
    audio.started = false;
  }
}

// Ease the pad toward the volume for this many settled petals.
export function updateAudio(audio, settledCount, petalCount) {
  if (!audio.started || !audio.padGain) return;
  const fraction = settledCount / petalCount;
  const target = START_GAIN + (END_GAIN - START_GAIN) * fraction;
  const now = audio.context.currentTime;
  audio.padGain.gain.setTargetAtTime(target, now, 0.8);
}

// One soft chime when a petal settles: a sine note that fades slowly,
// quieter the later it comes in the session.
export function playSettleChime(audio, petalIndex, settledCount, petalCount) {
  if (!audio.started || !audio.context) return;
  const context = audio.context;
  const frequency = SETTLE_NOTES[petalIndex % SETTLE_NOTES.length];
  const quiet = 1 - (settledCount / petalCount) * 0.5;
  const oscillator = context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.12 * quiet, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 2.5);
}

// Let the pad fade almost to silence for the breathing cue.
export function quietAudioForBreathing(audio) {
  if (!audio.started || !audio.padGain) return;
  audio.padGain.gain.setTargetAtTime(0.004, audio.context.currentTime, 1.5);
}
