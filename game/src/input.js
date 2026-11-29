// Lullock — input: drag the ring with the mouse, or turn it one slow
// slot at a time with the arrow keys. Dragging never spins fast: the ring
// follows the pointer and snaps gently to the nearest slot on release.

import { SLOT_ANGLE } from './config.js';

// handlers: { onWake, onDragTurn(radians), onSnap, onStep(steps), onRestart }
export function attachInput(canvas, handlers) {
  let dragging = false;
  let lastAngle = 0;
  let dragDelta = 0;

  const pointerAngle = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    return Math.atan2(y - 368, x - 640);
  };

  const wrapDelta = (delta) => {
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return delta;
  };

  canvas.addEventListener('pointerdown', (event) => {
    handlers.onWake();
    dragging = true;
    lastAngle = pointerAngle(event);
    dragDelta = 0;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    const delta = wrapDelta(angle - lastAngle);
    lastAngle = angle;
    dragDelta += delta;
    handlers.onDragTurn(delta);
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    // Snap to the nearest slot so the ring always rests where a petal
    // can settle. A tiny drag that never reached half a slot snaps back.
    handlers.onSnap();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      handlers.onWake();
      handlers.onStep(-1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      handlers.onWake();
      handlers.onStep(1);
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      handlers.onWake();
      handlers.onRestart();
    }
  });

  // The ring's centre on the canvas, for main.js to share with the drag.
  return { slotAngle: SLOT_ANGLE };
}
