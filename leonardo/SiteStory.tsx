import React, { useEffect, useRef, useState } from 'react';
import { MarkerNote, MarkerStroke } from './Marker';
import './siteStory.css';

/**
 * The websites page told in one picture: a sketch on paper turns into a live site, a visitor
 * arrives and writes, and the customer dashboard counts it. The shop is made up; the card says so.
 */
type Row = { label: string; value: string; delta: string };
type Card = { label: string; rows: Row[]; note: string };

const COPY = {
  es: {
    url: 'tunegocio.com',
    shop: 'Donas del Lunes',
    head: ['Los lunes', 'saben mejor.'],
    sub: 'Recién hechas desde las 6 a. m.',
    button: 'Pedir por WhatsApp',
    pencil: 'que escriban aquí',
    from: 'de',
    note: 'llegó de',
    steps: ['Lo dibujamos contigo', 'Lo publicamos a tu nombre', 'Ves quién llega y de dónde'],
    visitors: [
      { who: 'María', from: 'Google', says: 'Hola, ¿tienen de chocolate?' },
      { who: 'Luis', from: 'Facebook', says: '¿Hacen entregas hoy?' },
      { who: 'Ana', from: 'Instagram', says: 'Quiero dos docenas, porfa' },
    ],
  },
  en: {
    url: 'yourbusiness.com',
    shop: 'Monday Donuts',
    head: ['Mondays', 'taste better.'],
    sub: 'Made fresh from 6 a.m.',
    button: 'Order by message',
    pencil: 'they write you here',
    from: 'from',
    note: 'came from',
    steps: ['We sketch it with you', 'We launch it in your name', 'You see who comes, and from where'],
    visitors: [
      { who: 'Maria', from: 'Google', says: 'Hi! Do you have chocolate?' },
      { who: 'Mike', from: 'Facebook', says: 'Do you deliver today?' },
      { who: 'Jess', from: 'Instagram', says: 'Two dozen for Friday, please' },
    ],
  },
};

type Scene = 'sketch' | 'site' | 'arrive' | 'click' | 'count';
const visit = (v: number): { scene: Scene; v: number; ms: number }[] => [
  { scene: 'arrive', v, ms: 1700 },
  { scene: 'click', v, ms: 1300 },
  { scene: 'count', v, ms: 3400 },
];
const FRAMES: { scene: Scene; v: number; ms: number }[] = [
  { scene: 'sketch', v: 0, ms: 6200 },
  { scene: 'site', v: 0, ms: 2400 },
  ...visit(0),
  ...visit(1),
  ...visit(2),
];
/** The frame each step button stops on. */
const STOPS = [0, 1, 4];

const SPRINKLES = [[30, 24, 40], [52, 15, -20], [73, 27, 60], [84, 50, 10], [72, 74, -50], [47, 85, 25], [23, 70, -35], [15, 46, 70], [36, 38, -60], [64, 62, 15]];

function Donut({ glaze, className }: { glaze: string; className: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100">
      <path fillRule="evenodd" fill="#c9762f" d="M50 2a48 48 0 1 0 0 96a48 48 0 1 0 0-96ZM50 36a14 14 0 1 1 0 28a14 14 0 1 1 0-28Z" />
      <path fillRule="evenodd" fill={glaze} d="M50 6C62 4 70 11 78 15C88 21 90 31 93 41C96 53 91 60 88 69C84 80 75 84 66 90C56 96 47 92 37 91C26 89 21 81 14 73C7 64 8 55 6 45C5 33 13 27 19 19C27 9 39 8 50 6ZM50 32a18 18 0 1 0 0 36a18 18 0 1 0 0-36Z" />
      <path d="M20 40C23 28 31 20 43 16" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3.6" strokeLinecap="round" />
      {SPRINKLES.map(([x, y, r], i) => (
        <rect key={i} x={x - 3.4} y={y - 1.2} width="6.8" height="2.4" rx="1.2" transform={`rotate(${r} ${x} ${y})`} fill={['#fff', '#ffd84d', '#63e6be'][i % 3]} />
      ))}
    </svg>
  );
}

/** Same boxes as the finished page, in ink. Each path draws itself in turn. */
const INK = [
  'M5 6.6C9 6.1 15 6.9 21 6.4',
  'M66 6.5C69 6.2 71 6.7 74 6.4M79 6.5C82 6.2 84 6.7 87 6.4M91 6.4C93 6.2 94 6.6 95 6.4',
  'M76 11.5C88 11 96.3 20 96 31C95.7 42.5 87 51 75.5 50.8C64 50.5 56 42 56.2 30.5C56.5 19 65 11.3 78 11.9',
  'M76 24.6C80 24.5 82.6 27.5 82.5 31C82.4 35 79.5 37.6 76 37.4C72 37.2 69.5 34.5 69.7 31C69.9 27.2 72.5 24.4 77 24.8',
  'M62 20L65 22M70 15.5L73 16M84 17L86 19.5M91 27L90.5 30M88 41L86 43.5M73 46.5L76 46.2M61 38L63.5 40',
  'M5.6 40.5C6.2 40 9 39.5 18 39.4C30 39.2 42 39.3 44.3 39.6C45.6 40 45.5 47 45 48C44 48.7 26 48.9 10 48.7C5.2 48.6 5 48.3 4.9 46C4.8 43.5 4.9 41 6.4 40.2',
  'M5 34.2C12 33.6 25 34.6 36 34',
];

export default function SiteStory({ lang, card }: { lang: 'es' | 'en'; card: Card }) {
  const c = COPY[lang];
  const ref = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(0);
  const [onScreen, setOnScreen] = useState(false);
  const [held, setHeld] = useState(false);
  const { scene, v, ms } = FRAMES[frame];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFrame(STOPS[2]);
      setHeld(true);
      return;
    }
    if (!('IntersectionObserver' in window)) return setOnScreen(true);
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!onScreen || held) return;
    const timer = window.setTimeout(() => setFrame((f) => (f + 1) % FRAMES.length), ms);
    return () => clearTimeout(timer);
  }, [frame, onScreen, held, ms]);

  const live = scene !== 'sketch';
  const here = live && scene !== 'site';
  const wrote = scene === 'click' || scene === 'count';
  const counted = scene === 'count';
  const visitor = c.visitors[v];
  const step = !live ? 0 : here ? 2 : 1;
  // Visits go up when somebody arrives, messages when they write.
  const add = [here ? v + 1 : v, counted ? v + 1 : v];
  // Before there is a site there is nothing to count.
  const value = (row: Row, i: number) => (!live ? '0' : i < 2 ? (Number(row.value.replace(',', '')) + add[i]).toLocaleString('en-US') : row.value);
  const source = visitor.from === 'Google' ? 2 : 3;

  return (
    <div className="ss" ref={ref} data-scene={scene} data-live={live || undefined}>
      <div className="ss-stage">
        <div className="ss-win" aria-hidden="true">
          <div className="ss-chrome">
            <i /><i /><i />
            <span>{c.url}</span>
          </div>
          <div className="ss-page">
            <div className="ss-sketch" key={live ? 'done' : 'drawing'}>
              <svg viewBox="0 0 100 64">
                {INK.map((d, i) => (
                  <path key={i} d={d} pathLength={1} style={{ '--i': i } as React.CSSProperties} />
                ))}
                <path className="red" d="M62 57.5C55 59.5 49 56.5 46.8 50.5M46.3 54L46.7 50.3L49.7 52.3" pathLength={1} style={{ '--i': 9 } as React.CSSProperties} />
              </svg>
              <p className="ss-hand ss-h">{c.head.map((line) => <span key={line}>{line}</span>)}</p>
              <p className="ss-hand ss-btn">{lang === 'es' ? 'WhatsApp' : 'message us'}</p>
              <p className="ss-hand ss-pencil">{c.pencil}</p>
            </div>
            <div className="ss-real">
              <p className="ss-shop">{c.shop}</p>
              <p className="ss-menu"><i /><i /><i /></p>
              <p className="ss-h">{c.head.map((line) => <span key={line}>{line}</span>)}</p>
              <p className="ss-sub">{c.sub}</p>
              <p className="ss-btn" data-hit={wrote ? v : undefined}>{c.button}</p>
              <Donut className="ss-d1" glaze="#ff6f9c" />
              <Donut className="ss-d2" glaze="#6a3324" />
            </div>
            <i className="ss-edge" />
          </div>
          {here ? (
            <span className="ss-cursor" key={v} data-v={v} data-click={wrote || undefined}>
              <svg viewBox="0 0 20 20"><path d="M2 1.5L17 9.5L10 11.2L6.8 17.8Z" /></svg>
              <b>{visitor.who} · {c.from} {visitor.from}</b>
            </span>
          ) : null}
        </div>

        <div className="ss-low">
          <div aria-hidden="true">
            <p className="ss-chat" data-on={wrote || undefined}>
              <b>{visitor.who}</b>
              {visitor.says}
            </p>
            <MarkerNote key={v} text={`${c.note} ${visitor.from}`} play={counted} delay={1500} className="ss-note" />
          </div>
          <div className="ss-dash">
            <p className="ss-label">{card.label}</p>
            <dl>
              {card.rows.map((row, i) => (
                <div key={row.label} data-hot={(counted && (i === 1 || i === source)) || undefined}>
                  <dt>{row.label}</dt>
                  <dd>
                    <span className="mk-wrap">
                      <span className="ss-num" key={`n${value(row, i)}`}>{value(row, i)}</span>
                      {i === 1 ? <MarkerStroke shape="circle" key={`c${v}`} play={counted} delay={450} /> : null}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <ol className="ss-steps">
        {c.steps.map((label, i) => (
          <li key={label}>
            <button type="button" aria-pressed={held && step === i} data-on={step === i || undefined} onClick={() => { setHeld(true); setFrame(STOPS[i]); }}>
              <span>{i + 1}</span> {label}
            </button>
          </li>
        ))}
      </ol>
      <p className="ss-fine">{card.note}</p>
    </div>
  );
}
