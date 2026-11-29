// Lullock — rendering: the whole scene is drawn on one canvas.
// Dusk sky, a soft moon, a ring of eight petals, and the breathing circle.
// The scene dims one smooth step per settled petal; nothing ever flashes.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PETAL_COUNT,
  PETALS,
  SLOT_ANGLE,
  PALETTE,
} from './config.js';
import { breathFullness, breathPhase, breathRound } from './breathing.js';

const CENTER_X = CANVAS_WIDTH / 2;
const CENTER_Y = 368;
const MOON_RADIUS = 92;
const RING_INNER = 148;
const RING_OUTER = 252;
const SLOT_GAP = 0.045;

// Stars, placed once by a tiny seeded shuffle so every load looks the same.
const STARS = makeStars(90, 20261129);

function makeStars(count, seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: 30 + next() * (CANVAS_WIDTH - 60),
      y: 20 + next() * (CANVAS_HEIGHT - 140),
      radius: 0.8 + next() * 1.7,
      phase: next() * Math.PI * 2,
      speed: 0.25 + next() * 0.5,
    });
  }
  return stars;
}

// The centre angle of a slot, slot 0 at the top of the ring.
export function slotAngle(slot) {
  return -Math.PI / 2 + slot * SLOT_ANGLE;
}

// Blend two RGB colours by t (0 = dusk, 1 = night).
function blend(a, b, t) {
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)}, ${Math.round(a[1] + (b[1] - a[1]) * t)}, ${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

// Draw one frame. `scene` carries the puzzle, dim level, time and phase.
export function drawScene(ctx, scene) {
  const { puzzle, dim, time, breathing, phase } = scene;
  drawSky(ctx, dim, time);
  if (phase === 'breathing') {
    drawBreathingScreen(ctx, breathing, dim, time);
    return;
  }
  drawMoon(ctx, dim, time);
  drawHomeGuides(ctx, dim);
  drawRing(ctx, puzzle, dim, time);
  drawText(ctx, puzzle, dim);
}

function drawSky(ctx, dim, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, blend(PALETTE.skyTop, PALETTE.nightTop, dim));
  gradient.addColorStop(1, blend(PALETTE.skyBottom, PALETTE.nightBottom, dim));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Stars fade as the night deepens, but never vanish.
  for (const star of STARS) {
    const twinkle = 0.65 + 0.35 * Math.sin(time * star.speed + star.phase);
    ctx.globalAlpha = (0.25 + 0.65 * twinkle) * (1 - dim * 0.55);
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, dim, time) {
  // A soft glow, then the moon itself, breathing almost imperceptibly.
  const glowRadius = MOON_RADIUS + 46 + Math.sin(time * 0.3) * 4;
  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, MOON_RADIUS * 0.4, CENTER_X, CENTER_Y, glowRadius);
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(244, 233, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, glowRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1 - dim * 0.25;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, MOON_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  // Two quiet craters, darker than the moon, soft as thumbprints.
  ctx.fillStyle = 'rgba(190, 175, 140, 0.5)';
  ctx.beginPath();
  ctx.arc(CENTER_X - 30, CENTER_Y - 18, 13, 0, Math.PI * 2);
  ctx.arc(CENTER_X + 26, CENTER_Y + 28, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// Faint glyphs on the ring band mark where each petal belongs: the player
// matches the coloured glyph on a petal to its pale outline at home.
function drawHomeGuides(ctx, dim) {
  ctx.save();
  ctx.translate(CENTER_X, CENTER_Y);
  for (let slot = 0; slot < PETAL_COUNT; slot++) {
    const angle = slotAngle(slot);
    ctx.save();
    ctx.rotate(angle);
    ctx.globalAlpha = 0.28 * (1 - dim * 0.4);
    ctx.strokeStyle = PALETTE.inkSoft;
    ctx.lineWidth = 1.5;
    drawGlyph(ctx, PETALS[slot].glyph, 0, -(RING_INNER + RING_OUTER) / 2, 15, false);
    ctx.restore();
  }
  ctx.restore();
}

function drawRing(ctx, puzzle, dim, time) {
  // Settled petals first: they stay at home, glowing softly.
  for (let petal = 0; petal < PETAL_COUNT; petal++) {
    if (!puzzle.settled[petal]) continue;
    drawPetal(ctx, petal, slotAngle(petal), dim, time, true);
  }
  // Travelling petals ride the ring at its current rotation.
  for (let slot = 0; slot < PETAL_COUNT; slot++) {
    const petal = puzzle.order[slot];
    if (petal < 0 || puzzle.settled[petal]) continue;
    const angle = slotAngle(slot) + puzzle.rotation;
    drawPetal(ctx, petal, angle, dim, time, false);
  }
  // A thin resting ring to hold the circle together.
  ctx.strokeStyle = `rgba(233, 226, 242, ${0.22 * (1 - dim * 0.4)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, (RING_INNER + RING_OUTER) / 2, 0, Math.PI * 2);
  ctx.stroke();
}

// One petal: a soft wedge with its glyph, brighter once it is home.
function drawPetal(ctx, petalIndex, angle, dim, time, settled) {
  const petal = PETALS[petalIndex];
  const midRadius = (RING_INNER + RING_OUTER) / 2;
  const start = angle - SLOT_ANGLE / 2 + SLOT_GAP;
  const end = angle + SLOT_ANGLE / 2 - SLOT_GAP;
  ctx.save();
  ctx.globalAlpha = settled ? 0.95 : 0.82 * (1 - dim * 0.25);
  ctx.fillStyle = petal.colour;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, RING_OUTER, start, end);
  ctx.arc(CENTER_X, CENTER_Y, RING_INNER, end, start, true);
  ctx.closePath();
  ctx.fill();
  if (settled) {
    // A settled petal glows: a pale halo around its wedge.
    ctx.globalAlpha = 0.35 + 0.1 * Math.sin(time * 0.6 + petalIndex);
    ctx.strokeStyle = '#f4e9c8';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // The glyph sits mid-wedge, upright to the ring.
  ctx.translate(CENTER_X, CENTER_Y);
  ctx.rotate(angle);
  ctx.globalAlpha = settled ? 0.95 : 0.85;
  ctx.fillStyle = 'rgba(24, 18, 44, 0.72)';
  ctx.strokeStyle = 'rgba(24, 18, 44, 0.72)';
  drawGlyph(ctx, petal.glyph, 0, -midRadius, 16, true);
  ctx.restore();
}

// The eight glyphs, each a few strokes: moth, leaf, wave, ember, drop,
// feather, star, ring. Small on purpose — a quiet mark, not an icon set.
function drawGlyph(ctx, glyph, x, y, size, filled) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (glyph === 'moth') {
    ctx.moveTo(0, -s * 0.6);
    ctx.lineTo(-s * 0.7, s * 0.2);
    ctx.lineTo(-s * 0.2, s * 0.6);
    ctx.lineTo(0, s * 0.2);
    ctx.lineTo(s * 0.2, s * 0.6);
    ctx.lineTo(s * 0.7, s * 0.2);
    ctx.closePath();
  } else if (glyph === 'leaf') {
    ctx.moveTo(0, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.8, 0, 0, s * 0.7);
    ctx.quadraticCurveTo(-s * 0.8, 0, 0, -s * 0.7);
    ctx.moveTo(0, -s * 0.7);
    ctx.lineTo(0, s * 0.7);
  } else if (glyph === 'wave') {
    ctx.moveTo(-s * 0.7, -s * 0.2);
    ctx.quadraticCurveTo(-s * 0.35, -s * 0.6, 0, -s * 0.2);
    ctx.quadraticCurveTo(s * 0.35, s * 0.2, s * 0.7, -s * 0.2);
    ctx.moveTo(-s * 0.7, s * 0.35);
    ctx.quadraticCurveTo(-s * 0.35, 0, 0, s * 0.35);
    ctx.quadraticCurveTo(s * 0.35, s * 0.7, s * 0.7, s * 0.35);
  } else if (glyph === 'ember') {
    ctx.moveTo(0, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.1, s * 0.35, s * 0.4);
    ctx.quadraticCurveTo(0, s * 0.75, -s * 0.35, s * 0.4);
    ctx.quadraticCurveTo(-s * 0.55, -s * 0.1, 0, -s * 0.7);
  } else if (glyph === 'drop') {
    ctx.moveTo(0, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.6, s * 0.1, 0, s * 0.65);
    ctx.quadraticCurveTo(-s * 0.6, s * 0.1, 0, -s * 0.7);
  } else if (glyph === 'feather') {
    ctx.moveTo(0, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.6, -s * 0.2, s * 0.3, s * 0.5);
    ctx.quadraticCurveTo(0, s * 0.7, -s * 0.2, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.2, 0, -s * 0.7);
    ctx.moveTo(0, s * 0.7);
    ctx.lineTo(0, s * 0.95);
  } else if (glyph === 'star') {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const b = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7);
      ctx.lineTo(Math.cos(b) * s * 0.3, Math.sin(b) * s * 0.3);
    }
    ctx.closePath();
  } else {
    ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
  }
  if (filled) ctx.fill();
  else ctx.stroke();
  ctx.restore();
}

// Title, the gentle instruction, and eight quiet dots for settled petals.
function drawText(ctx, puzzle, dim) {
  ctx.textAlign = 'center';
  ctx.globalAlpha = 1 - dim * 0.35;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '44px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', CANVAS_WIDTH / 2, 66);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('a bedtime puzzle that dims you to sleep', CANVAS_WIDTH / 2, 96);
  ctx.globalAlpha = 1 - dim * 0.3;
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = PALETTE.hint;
  const hint =
    puzzle.settledCount === 0
      ? 'Drag the ring slowly, or use the arrow keys — match each petal to its pale twin.'
      : puzzle.settledCount < PETAL_COUNT
        ? 'Unhurried. Turn the ring until the next petal finds its home.'
        : 'The ring is at rest.';
  ctx.fillText(hint, CANVAS_WIDTH / 2, 664);
  // Eight dots: filled for settled petals, hollow for the rest.
  for (let i = 0; i < PETAL_COUNT; i++) {
    const x = CANVAS_WIDTH / 2 + (i - (PETAL_COUNT - 1) / 2) * 26;
    ctx.beginPath();
    ctx.arc(x, 690, 5, 0, Math.PI * 2);
    if (puzzle.settled[i]) {
      ctx.fillStyle = PETALS[i].colour;
      ctx.fill();
    } else {
      ctx.strokeStyle = PALETTE.inkSoft;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// The breathing screen: night at its deepest, one circle, few words.
function drawBreathingScreen(ctx, breathing, dim, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, blend(PALETTE.skyTop, PALETTE.nightTop, 1));
  gradient.addColorStop(1, blend(PALETTE.skyBottom, PALETTE.nightBottom, 1));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  for (const star of STARS) {
    ctx.globalAlpha = 0.3 + 0.2 * Math.sin(time * star.speed + star.phase);
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '40px Georgia, serif';
  ctx.fillText('Lullock', CANVAS_WIDTH / 2, 66);
  const fullness = breathFullness(breathing);
  const radius = 110 + fullness * 130;
  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, radius * 0.3, CENTER_X, CENTER_Y, radius + 40);
  glow.addColorStop(0, 'rgba(244, 233, 200, 0.20)');
  glow.addColorStop(1, 'rgba(244, 233, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius + 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 233, 200, 0.16)';
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233, 226, 242, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  if (breathing.done) {
    ctx.font = '44px Georgia, serif';
    ctx.fillText('Good night.', CANVAS_WIDTH / 2, CENTER_Y - 6);
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText('The light stays low. Press R to begin again — or just close your eyes.', CANVAS_WIDTH / 2, CENTER_Y + 34);
  } else {
    const phase = breathPhase(breathing);
    ctx.font = '34px Georgia, serif';
    ctx.fillText(phase === 'in' ? 'Breathe in…' : 'Breathe out…', CANVAS_WIDTH / 2, CENTER_Y - 6);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`Breath ${breathRound(breathing)} of 3 — slow, all the way down`, CANVAS_WIDTH / 2, CENTER_Y + 34);
  }
}
