import type React from 'react';

/** Sticky notes can be picked up and moved with the mouse. */
export function dragNote(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  e.preventDefault();
  const el = e.currentTarget;
  const startX = e.clientX - (Number(el.dataset.x) || 0);
  const startY = e.clientY - (Number(el.dataset.y) || 0);
  el.setPointerCapture(e.pointerId);
  el.dataset.held = '';
  const move = (ev: PointerEvent) => {
    el.dataset.x = String(ev.clientX - startX);
    el.dataset.y = String(ev.clientY - startY);
    el.style.translate = `${el.dataset.x}px ${el.dataset.y}px`;
  };
  const drop = () => {
    delete el.dataset.held;
    el.removeEventListener('pointermove', move);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('lostpointercapture', drop, { once: true });
}
