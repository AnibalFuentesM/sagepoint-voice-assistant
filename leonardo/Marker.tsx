import React, { useEffect, useRef } from 'react';
import './marker.css';

/**
 * Hand-drawn marker annotations. Each one waits until it is comfortably in view, then a
 * marker pen comes in and draws it stroke by stroke. It resets once it is off screen, so it
 * draws again the next time the visitor scrolls past. Always decorative (aria-hidden).
 */
const SHAPES = {
  // Two passes, the way a person circles something they mean.
  circle: {
    box: '0 0 220 90',
    ms: 1500,
    strokes: [
      'M30 60 C 2 40, 26 14, 92 9 C 160 4, 216 18, 212 46 C 208 76, 134 86, 82 82 C 40 79, 10 66, 12 44 C 14 24, 60 8, 118 8 C 168 8, 206 24, 205 48 C 204 70, 160 84, 108 84',
    ],
  },
  under: { box: '0 0 300 20', ms: 800, strokes: ['M4 12 C 60 4, 150 3, 296 8 C 220 8, 120 11, 60 17'] },
  zigzag: { box: '0 0 300 20', ms: 1000, strokes: ['M3 13 L 34 5 L 52 15 L 86 5 L 106 15 L 142 5 L 162 15 L 200 5 L 220 15 L 256 5 L 274 14 L 297 6'] },
  strike: { box: '0 0 300 40', ms: 700, strokes: ['M4 26 C 90 14, 200 12, 296 18', 'M292 28 C 200 22, 110 26, 10 34'] },
  arrow: { box: '0 0 80 50', ms: 700, strokes: ['M72 6 C 50 8, 28 20, 14 40', 'M28 37 L 13 41 L 15 25'] },
  right: { box: '0 0 80 50', ms: 700, strokes: ['M4 34 C 22 10, 46 8, 70 24', 'M56 12 L 72 25 L 54 34'] },
  down: { box: '0 0 60 80', ms: 800, strokes: ['M44 4 C 14 14, 10 40, 30 72', 'M14 60 L 31 74 L 40 54'] },
} as const;

type Tone = 'mint' | 'copper' | 'red' | 'ink';

function Pen() {
  return (
    <svg className="mk-pen" viewBox="0 0 72 72" aria-hidden="true">
      <g className="mk-pen-halo">
        <path d="M5 67 L 13 47 L 25 59 Z M13 47 L 47 13 L 59 25 L 25 59 Z M47 13 L 55 5 Q 60 2 65 7 Q 70 12 67 17 L 59 25 Z" />
      </g>
      <path className="mk-pen-tip" d="M5 67 L 13 47 L 25 59 Z" />
      <path className="mk-pen-body" d="M13 47 L 47 13 L 59 25 L 25 59 Z" />
      <path className="mk-pen-cap" d="M47 13 L 55 5 Q 60 2 65 7 Q 70 12 67 17 L 59 25 Z" />
      <path className="mk-pen-shine" d="M20 48 L 47 21" />
    </svg>
  );
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// A hand starts slow, runs, and brakes at the end of the stroke.
const hand = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/** Runs `draw(0..1)` when the element is well in view, and rewinds it once it leaves. */
function useDrawInView(
  ref: React.RefObject<HTMLElement | null>,
  ms: number,
  delay: number,
  eager: boolean,
  draw: (el: HTMLElement, t: number) => void,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduceMotion() || !('IntersectionObserver' in window)) {
      el.dataset.ink = 'done';
      return;
    }
    let raf = 0;
    let timer = 0;
    const rewind = () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      el.dataset.ink = 'dry';
    };
    const play = () => {
      const from = performance.now();
      el.dataset.ink = 'drawing';
      const tick = (now: number) => {
        const x = Math.min(1, (now - from) / ms);
        draw(el, hand(x));
        if (x < 1) raf = requestAnimationFrame(tick);
        else el.dataset.ink = 'done';
      };
      raf = requestAnimationFrame(tick);
    };
    // Two observers: one starts the drawing once it is clear of the lower quarter of the screen,
    // the other rewinds it only when it is completely gone.
    const enter = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && el.dataset.ink === 'dry') {
          el.dataset.ink = 'waiting';
          timer = window.setTimeout(play, delay);
        }
      },
      { rootMargin: eager ? '0px' : '-70px 0px -24% 0px', threshold: 0 },
    );
    const leave = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) rewind();
    });
    rewind();
    enter.observe(el);
    leave.observe(el);
    return () => {
      enter.disconnect();
      leave.disconnect();
      rewind();
    };
  }, [ref, ms, delay, eager, draw]);
}

function placePen(el: HTMLElement, x: number, y: number) {
  const pen = el.querySelector<SVGElement>('.mk-pen');
  if (pen) pen.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
}

function drawStrokes(el: HTMLElement, t: number) {
  const paths = Array.from(el.querySelectorAll<SVGPathElement>('path[data-stroke]'));
  const lengths = paths.map((p) => p.getTotalLength());
  let left = lengths.reduce((a, b) => a + b, 0) * t;
  paths.forEach((path, i) => {
    const on = Math.max(0, Math.min(lengths[i], left));
    path.style.strokeDashoffset = String(1 - on / lengths[i]);
    path.style.opacity = on > 0 ? '1' : '0';
    if (on > 0) {
      const at = path.getPointAtLength(on);
      const box = path.ownerSVGElement!.viewBox.baseVal;
      placePen(el, (at.x / box.width) * el.offsetWidth, (at.y / box.height) * el.offsetHeight);
    }
    left -= lengths[i];
  });
}

type Common = { tone?: Tone; delay?: number; className?: string; /** Draw as soon as any part shows (things that start on the first screen). */ eager?: boolean };

export function MarkerStroke({ shape, tone = 'mint', delay = 0, className = '', eager = false }: Common & { shape: keyof typeof SHAPES }) {
  const ref = useRef<HTMLSpanElement>(null);
  const s = SHAPES[shape];
  useDrawInView(ref, s.ms, delay, eager, drawStrokes);
  return (
    <span ref={ref} className={`mk mk--${shape} mk--${tone} ${className}`} data-ink="dry" aria-hidden="true">
      <svg viewBox={s.box} preserveAspectRatio="none">
        {s.strokes.map((d) => (
          <path key={d} d={d} pathLength={1} data-stroke="" />
        ))}
      </svg>
      <Pen />
    </span>
  );
}

function writeText(el: HTMLElement, t: number) {
  const ink = el.querySelector<HTMLElement>('.mk-ink');
  if (!ink) return;
  const letters = (ink.textContent ?? '').length;
  el.style.setProperty('--w', `${(t * 100).toFixed(1)}%`);
  placePen(el, t * el.offsetWidth, el.offsetHeight * (0.55 + 0.28 * Math.sin(t * letters * 2.4)));
}

/** A handwritten note that writes itself, letter by letter, behind the pen. */
export function MarkerNote({ text, tone = 'mint', delay = 0, className = '', eager = false }: Common & { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useDrawInView(ref, 260 + text.length * 48, delay, eager, writeText);
  return (
    <span ref={ref} className={`mk mk-write mk--${tone} ${className}`} data-ink="dry" aria-hidden="true">
      <span className="mk-ink">{text}</span>
      <Pen />
    </span>
  );
}
