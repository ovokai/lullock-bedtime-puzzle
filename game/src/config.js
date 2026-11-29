// Lullock — constants: the palette, the pacing and the eight petals.
// Everything here is a choice about calm: slow turns, soft colours,
// nothing bright, nothing sudden.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The ring has eight slots, one petal each. A full turn is slow on purpose.
export const PETAL_COUNT = 8;
export const SLOT_ANGLE = (Math.PI * 2) / PETAL_COUNT;

// How fast the ring may turn: radians per second at full drag speed.
// The ring eases toward its target, so it never jumps.
export const TURN_SPEED = 0.9;
export const SNAP_EASE = 0.12;

// Dimming: the night deepens one step per settled petal, 0 = dusk, 1 = night.
export const DIM_PER_PETAL = 1 / PETAL_COUNT;

// Breathing cue: slow breaths, four seconds in, six seconds out.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_ROUNDS = 3;

// Soft dusk-to-night palette. Low contrast on purpose; it stays readable
// as it darkens because the text and the moon stay a little brighter.
export const PALETTE = {
  skyTop: [38, 32, 74],
  skyBottom: [88, 70, 122],
  nightTop: [12, 10, 30],
  nightBottom: [30, 24, 56],
  moon: '#f4e9c8',
  moonGlow: 'rgba(244, 233, 200, 0.28)',
  ink: '#e9e2f2',
  inkSoft: '#b9b0d4',
  hint: '#9d94bd',
};

// One petal each: a name, a soft colour and a tiny glyph drawn on it.
// The glyphs are simple shapes (dot, crescent, star, wave, leaf, drop,
// feather, ring) so the player can tell petals apart at a glance.
export const PETALS = [
  { name: 'Moth', colour: '#d8b4e2', glyph: 'moth' },
  { name: 'Fern', colour: '#a8c8a0', glyph: 'leaf' },
  { name: 'Tide', colour: '#9fc4d8', glyph: 'wave' },
  { name: 'Ember', colour: '#e0a878', glyph: 'ember' },
  { name: 'Dew', colour: '#a8c8d8', glyph: 'drop' },
  { name: 'Plume', colour: '#e8e0c8', glyph: 'feather' },
  { name: 'Comet', colour: '#c8b8e8', glyph: 'star' },
  { name: 'Halo', colour: '#f0d8a8', glyph: 'ring' },
];

// The order the petals start in around the ring (shuffled once, by hand):
// no petal begins at home, and turning clockwise settles at most two
// petals on any one step, so the light dims one gentle step at a time.
export const START_ORDER = [1, 0, 5, 7, 6, 2, 4, 3];

// Pentatonic notes for the settle chime, low to high, one per petal.
export const SETTLE_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25, 587.33];
