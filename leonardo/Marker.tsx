import React, { useEffect, useRef } from 'react';
import './marker.css';

/**
 * Hand-drawn annotations in fine ink. There is no pen on screen: the line itself is drawn, with
 * the pressure of a real pen (thin where it lands and leaves, fuller in the middle). Strokes are
 * computed in real pixels, so a wide word and a short one get the same line weight.
 * By default a mark waits until it is comfortably in view and draws again the next time the
 * visitor comes back to it. With `play` the parent decides. Always decorative (aria-hidden).
 */
type Point = [number, number];
/** A stroke maps 0..1 along the line to a place in the box it annotates (0..1 on each side). */
type Stroke = (t: number) => Point;

const quad = (a: Point, b: Point, c: Point): Stroke => (t) => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
};

const SHAPES: Record<string, { ms: number; ink: number; strokes: Stroke[] }> = {
  // One confident loop that starts outside, drifts in and overshoots where it closes.
  circle: {
    ms: 1300,
    ink: 2.5,
    strokes: [
      (t) => {
        const a = ((-128 + 398 * t) * Math.PI) / 180;
        const r = 0.525 - 0.05 * t + 0.012 * Math.sin(a * 2 + 0.6);
        return [0.5 + r * Math.cos(a) - 0.02 * (1 - t), 0.5 + r * Math.sin(a) * 1.02 - 0.05 * (1 - t) * Math.cos(a)];
      },
    ],
  },
  under: { ms: 750, ink: 3.4, strokes: [(t) => [t, 0.62 - 0.42 * Math.sin(t * 2.5) + 0.12 * t]] },
  strike: { ms: 600, ink: 3.4, strokes: [(t) => [t, 0.66 - 0.34 * t + 0.05 * Math.sin(t * 5)]] },
  check: { ms: 420, ink: 2.8, strokes: [(t) => (t < 0.32 ? [0.08 + 0.9 * t, 0.52 + 1.15 * t] : [0.37 + 0.84 * (t - 0.32), 0.89 - 1.2 * (t - 0.32)])] },
  // An accountant's double rule under a total that ties out.
  double: { ms: 900, ink: 2.4, strokes: [(t) => [t, 0.2 + 0.06 * Math.sin(t * 5)], (t) => [0.01 + t * 0.97, 0.78 + 0.07 * Math.sin(t * 4 + 1)]] },
  arrow: { ms: 750, ink: 1.9, strokes: [quad([0.96, 0.12], [0.42, 0.08], [0.12, 0.84]), quad([0.4, 0.68], [0.24, 0.78], [0.11, 0.86]), quad([0.11, 0.86], [0.1, 0.66], [0.12, 0.5])] },
};

/** `green` is the mint of the site as real ink, for paper. */
type Tone = 'mint' | 'copper' | 'red' | 'green';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// A hand starts slow, runs, and brakes at the end of the stroke.
const hand = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

const SAMPLES = 84;

/** The outline of one stroke drawn up to `upTo`, in pixels. */
function outline(stroke: Stroke, w: number, h: number, ink: number, upTo: number) {
  const n = Math.max(2, Math.round(SAMPLES * upTo));
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const [x, y] = stroke((i / n) * upTo);
    return [x * w, y * h] as Point;
  });
  const left: string[] = [];
  const right: string[] = [];
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const t = (i / n) * upTo;
    const land = Math.min(1, 0.25 + t * 9);
    const leave = Math.min(1, 0.12 + (1 - t) * 7);
    const press = 0.72 + 0.28 * Math.sin(t * 7.3 + 1.1);
    const half = (ink * press * land * leave) / 2;
    const nx = (-(by - ay) / len) * half;
    const ny = ((bx - ax) / len) * half;
    left.push(`${(x + nx).toFixed(2)} ${(y + ny).toFixed(2)}`);
    right.unshift(`${(x - nx).toFixed(2)} ${(y - ny).toFixed(2)}`);
  });
  return `M${left.join('L')}L${right.join('L')}Z`;
}

/** Runs `draw(0..1)` when the mark should appear and rewinds it when it should not. */
function useInk(
  ref: React.RefObject<HTMLElement | null>,
  { ms, delay, eager, play }: { ms: number; delay: number; eager: boolean; play?: boolean },
  draw: (el: HTMLElement, t: number) => void,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let timer = 0;
    const finish = () => {
      draw(el, 1);
      el.dataset.ink = 'done';
    };
    const rewind = () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      el.dataset.ink = 'dry';
    };
    const start = () => {
      el.dataset.ink = 'waiting';
      timer = window.setTimeout(() => {
        const from = performance.now();
        draw(el, 0.001);
        el.dataset.ink = 'drawing';
        const tick = (now: number) => {
          const x = Math.min(1, (now - from) / ms);
          if (x < 1) {
            draw(el, Math.max(0.001, hand(x)));
            raf = requestAnimationFrame(tick);
          } else finish();
        };
        raf = requestAnimationFrame(tick);
      }, delay);
    };
    // A finished mark follows its word when the layout changes.
    const resize = 'ResizeObserver' in window ? new ResizeObserver(() => el.dataset.ink === 'done' && draw(el, 1)) : null;
    resize?.observe(el);

    if (play !== undefined || reduceMotion() || !('IntersectionObserver' in window)) {
      if (play === false) rewind();
      else if (play && !reduceMotion()) start();
      else finish();
      return () => {
        resize?.disconnect();
        rewind();
      };
    }

    // One observer starts it once it is clear of the lower quarter of the screen, the other
    // rewinds it only when it is completely gone.
    const enter = new IntersectionObserver(([e]) => e.isIntersecting && el.dataset.ink === 'dry' && start(), {
      rootMargin: eager ? '0px' : '-70px 0px -24% 0px',
    });
    const leave = new IntersectionObserver(([e]) => !e.isIntersecting && rewind());
    rewind();
    enter.observe(el);
    leave.observe(el);
    return () => {
      resize?.disconnect();
      enter.disconnect();
      leave.disconnect();
      rewind();
    };
  }, [ref, ms, delay, eager, play, draw]);
}

function drawStrokes(el: HTMLElement, t: number) {
  const { ink: full, strokes } = SHAPES[el.dataset.shape as string];
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  // Crossing out small handwriting takes a finer line than crossing out a headline.
  const ink = el.dataset.shape === 'strike' ? Math.min(full, 1.1 + h * 0.13) : full;
  const paths = el.querySelectorAll('path');
  // The first stroke is the long one; the rest (arrow heads) share the last third.
  const share = strokes.length > 1 ? 0.66 : 1;
  strokes.forEach((stroke, i) => {
    const from = i === 0 ? 0 : share + ((1 - share) * (i - 1)) / (strokes.length - 1);
    const size = i === 0 ? share : (1 - share) / (strokes.length - 1);
    const upTo = Math.min(1, (t - from) / size);
    paths[i].setAttribute('d', upTo > 0 && w ? outline(stroke, w, h, ink, upTo) : '');
  });
}

type Common = {
  tone?: Tone;
  delay?: number;
  className?: string;
  /** Draw as soon as any part shows (things that start on the first screen). */
  eager?: boolean;
  /** Drawn while true, gone while false. Leave out to follow the scroll. */
  play?: boolean;
};

export function MarkerStroke({ shape, tone = 'mint', delay = 0, className = '', eager = false, play }: Common & { shape: 'circle' | 'under' | 'strike' | 'arrow' | 'check' | 'double' }) {
  const ref = useRef<HTMLSpanElement>(null);
  const s = SHAPES[shape];
  useInk(ref, { ms: s.ms, delay, eager, play }, drawStrokes);
  return (
    <span ref={ref} className={`mk mk--${shape} mk--${tone} ${className}`} data-shape={shape} data-ink="dry" aria-hidden="true">
      <svg>
        {s.strokes.map((_, i) => (
          <path key={i} />
        ))}
      </svg>
    </span>
  );
}

function writeText(el: HTMLElement, t: number) {
  el.style.setProperty('--w', `${(t * 100).toFixed(1)}%`);
}

/** A handwritten note that writes itself from left to right. */
export function MarkerNote({ text, tone = 'mint', delay = 0, className = '', eager = false, play }: Common & { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useInk(ref, { ms: 260 + text.length * 42, delay, eager, play }, writeText);
  return (
    <span ref={ref} className={`mk mk-write mk--${tone} ${className}`} data-ink="dry" aria-hidden="true">
      <span className="mk-ink">{text}</span>
    </span>
  );
}
