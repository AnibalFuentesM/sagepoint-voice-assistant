import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import HeroCockpit from './HeroCockpit';
import CtaReassure from './CtaReassure';
import { MarkerNote, MarkerStroke } from './Marker';
import { useMondayLoop, type Box } from './useMondayLoop';
import { translateLeo, type LeoLanguage } from './leonardoEnglish';
import './sheetHero.css';

/**
 * The hero is the visitor's own Monday spreadsheet. While nobody scrolls it keeps breaking by
 * itself (useMondayLoop). Scrolling repairs it: a selection is dragged over the whole sheet and
 * every cell behind it lands in its row with the right number, the sticky notes peel off, the
 * columns grow into bars and flood the page dark, and the live cockpit lands. On desktop the
 * section is pinned; on phones the same stages follow the sheet as it scrolls past. Reduced
 * motion gets the still sheet with the cockpit under it.
 */
type Cell = {
  c: number; r: number; bad: string; good: string;
  tone?: 'red' | 'yellow' | 'grey'; wide?: boolean;
  /** Shown on phones too. */
  m?: boolean;
  /** Rows it sits away from its right place until the sheet is repaired. */
  off?: number;
  tilt?: number;
  /** Hangs from one corner like a loose sign. */
  hang?: boolean;
};

// c = column index (0 = A), r = row index (0 = row 1). Kept away from the headline block.
// The repaired values are the cockpit's own week: branches add up to the total, margin and
// overdue accounts match. "Same numbers" has to be literally true (see DATA_MOCK in HeroCockpit).
const CELLS: Cell[] = [
  { c: 0, r: 0, bad: 'Ventas', good: 'Sucursal', m: true, off: 1 },
  { c: 1, r: 0, bad: 'Nov 3', good: 'Ventas', tone: 'yellow', m: true, off: 1 },
  { c: 10, r: 0, bad: 'TOTAL??', good: 'Total', tone: 'yellow', tilt: -2.5 },
  { c: 11, r: 0, bad: '=SUM(B2:B9', good: '$124,500', tone: 'red' },
  { c: 0, r: 1, bad: '11/02/2023', good: 'Norte', m: true, off: -1 },
  { c: 1, r: 1, bad: '#REF!', good: '$45,000', tone: 'red', m: true, off: -1 },
  { c: 11, r: 1, bad: '#N/A', good: '↑ 11.2%', tone: 'red' },
  { c: 0, r: 2, bad: 'Sucursal 2', good: 'Sur' },
  { c: 1, r: 2, bad: '#DIV/0!', good: '$52,000', tone: 'red', hang: true },
  { c: 11, r: 5, bad: 'pregúntale a Carlos', good: '✓ sincronizado', tone: 'grey', wide: true },
  { c: 0, r: 12, bad: 'Cobros', good: 'Vencido', m: true },
  { c: 1, r: 12, bad: '#REF!', good: '$15,300', tone: 'red', m: true },
  { c: 0, r: 13, bad: 'copia de copia', good: 'Margen', tone: 'grey', m: true },
  { c: 1, r: 13, bad: '????', good: '42.5%', tone: 'yellow', m: true },
  { c: 10, r: 12, bad: 'no borrar', good: 'Errores', tone: 'yellow', tilt: 2 },
  { c: 11, r: 12, bad: '0', good: '0', tone: 'red', off: 1 },
  { c: 10, r: 13, bad: '#VALUE!', good: 'Estado', tone: 'red', hang: true },
  { c: 11, r: 13, bad: '=VLOOKUP(', good: '✓ en vivo', tone: 'red', off: -1 },
  { c: 0, r: 3, bad: 'digitl', good: 'Digital' },
  { c: 1, r: 3, bad: '27500 aprox', good: '$27,500' },
  { c: 10, r: 1, bad: 'vs ???', good: 'vs ant.' },
];

const NOTES = [
  { cls: 'note--a', text: '¿Quién borró la fórmula?' },
  { cls: 'note--b', text: '¡NO tocar la columna F!' },
  { cls: 'note--c', text: 'Lunes, 7:40 am y sigo copiando y pegando' },
];

const TABS = ['Hoja1', 'Copia de Copia', 'NO BORRAR', 'final_FINAL'];
const COLS = 'ABCDEFGHIJKL'.split('');
const ROWS = 26;
/** How tall each column gets while the sheet is a bar chart, before it floods the page. */
const BARS = [0.26, 0.38, 0.32, 0.46, 0.4, 0.54, 0.5, 0.63, 0.58, 0.72, 0.8, 0.93];

// Same condition as the inline script in scripts/postbuild-seo.mjs, which sets the layout of the
// prerendered page before React arrives.
const ROOMY = '(min-width: 900px) and (min-height: 620px)';
const REDUCE = '(prefers-reduced-motion: reduce)';
const matches = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches;
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const refName = (i: number, shift: number) => `${COLS[CELLS[i].c]}${CELLS[i].r + shift + 1}`;
const Cockpit = memo(HeroCockpit);

/** Rolls the digits of a repaired cell before they settle, like a departures board. */
function shuffleDigits(el: HTMLElement, delay: number) {
  const node = el.firstChild;
  const final = node?.nodeValue ?? '';
  if (!node || !/\d/.test(final)) return () => {};
  let raf = 0;
  let last = 0;
  const from = performance.now() + delay;
  const tick = (now: number) => {
    const x = (now - from) / 620;
    if (x >= 1) {
      node.nodeValue = final;
      return;
    }
    if (now - last > 45) {
      last = now;
      const settled = Math.floor(Math.max(0, x) * final.length);
      node.nodeValue = final.replace(/\d/g, (d, at: number) => (at < settled ? d : String(Math.floor(Math.random() * 10))));
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    node.nodeValue = final;
  };
}

/** Sticky notes can be picked up and moved with the mouse. */
function dragNote(e: React.PointerEvent<HTMLParagraphElement>) {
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

const at = (b: Box): React.CSSProperties => ({ transform: `translate(${b.x}px,${b.y}px)`, width: b.w, height: b.h });

type Props = {
  lang: LeoLanguage;
  bookHref: string;
  external: boolean;
  onBook: (e: React.MouseEvent) => void;
};

export default function SheetHero({ lang, bookHref, external, onBook }: Props) {
  const t = (text: string) => translateLeo(lang, text);
  // The Spanish cockpit shows quetzales, so the repaired sheet must too ("the same numbers").
  const money = (v: string) => (lang === 'es' ? v.replace('$', 'Q') : v);
  const ref = useRef<HTMLElement>(null);
  const dataRef = useRef<HTMLDivElement>(null);
  // Known before the first paint, so the pinned layout never swaps in under the visitor.
  const [cinema, setCinema] = useState(() => matches(ROOMY) && !matches(REDUCE));
  const [still, setStill] = useState(() => typeof window === 'undefined' || matches(REDUCE));
  const [stage, setStage] = useState(0);
  const [watched, setWatched] = useState(false);
  /** The "select everything" drag plays once each time the messy sheet gets repaired. */
  const [dragging, setDragging] = useState(false);
  const { live, fix } = useMondayLoop(!still && watched && stage === 0, dataRef, refName);

  useEffect(() => {
    const roomy = window.matchMedia(ROOMY);
    const reduce = window.matchMedia(REDUCE);
    const decide = () => {
      setCinema(roomy.matches && !reduce.matches);
      setStill(reduce.matches);
    };
    decide();
    roomy.addEventListener('change', decide);
    reduce.addEventListener('change', decide);
    return () => {
      roomy.removeEventListener('change', decide);
      reduce.removeEventListener('change', decide);
    };
  }, []);

  /** The sheet only lives while someone can see it. */
  useEffect(() => {
    const el = dataRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    let seen = false;
    const update = () => setWatched(seen && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useBeforePaint(() => {
    const el = ref.current;
    const sheet = el?.querySelector<HTMLElement>('.sh-window');
    if (!el || !sheet) return;
    if (!cinema) el.style.setProperty('--flight-p', '1');
    if (still) {
      setStage(0);
      return;
    }
    let raf = 0;
    const render = () => {
      raf = 0;
      let p: number;
      if (cinema) {
        const rect = el.getBoundingClientRect();
        const span = rect.height - window.innerHeight;
        p = span > 0 ? clamp01(-rect.top / span) : 0;
        el.style.setProperty('--flight-p', p.toFixed(3));
        el.dataset.live = p >= 0.76 ? '1' : '0';
      } else {
        // Phones: the same story, told while the sheet scrolls past. It never reaches stage 3.
        const rect = sheet.getBoundingClientRect();
        p = clamp01((84 - rect.top) / rect.height) * 0.9;
      }
      el.style.setProperty('--grow', clamp01((p - 0.13) / 0.2).toFixed(3));
      el.style.setProperty('--flood', clamp01((p - 0.35) / 0.11).toFixed(3));
      setStage(p < 0.08 ? 0 : p < 0.42 ? 1 : p < 0.64 || !cinema ? 2 : 3);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };
    render();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [cinema, still]);

  /** Where the headline has to go so it fits between the top of the sheet and the cockpit. */
  useEffect(() => {
    const el = ref.current;
    if (!el || !cinema) return;
    const fit = () => {
      const cells = el.querySelector<HTMLElement>('.sh-cells')!;
      const plate = el.querySelector<HTMLElement>('.sh-plate')!;
      const h1 = el.querySelector<HTMLElement>('.sh-h1')!;
      const room = el.querySelector('.sh-landing')!.getBoundingClientRect().top - cells.getBoundingClientRect().top;
      const scale = Math.min(0.8, (room - 24) / h1.offsetHeight);
      const lift = (room - scale * h1.offsetHeight) / 2 - plate.offsetTop - scale * h1.offsetTop;
      el.style.setProperty('--shrink', scale.toFixed(3));
      el.style.setProperty('--lift', `${lift.toFixed(1)}px`);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el.querySelector('.sh-h1')!);
    watch.observe(el.querySelector('.sh-stage')!);
    return () => watch.disconnect();
  }, [cinema, lang]);

  const repaired = stage > 0;
  useEffect(() => setDragging(repaired), [repaired]);
  useEffect(() => {
    if (stage === 3) setDragging(false);
  }, [stage]);
  useEffect(() => {
    if (!repaired || !dataRef.current) return;
    const stops = Array.from(dataRef.current.querySelectorAll<HTMLElement>('.sh-cell')).map((el) =>
      shuffleDigits(el.querySelector<HTMLElement>('.good')!, parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0),
    );
    return () => stops.forEach((stop) => stop());
  }, [repaired, lang]);

  const fixCell = useCallback((i: number) => fix(i, CELLS[i].bad), [fix]);

  const formula =
    stage >= 2
      ? t('=EN_VIVO(ventas; margen; cobros)')
      : (live.fx ?? `${t('Tus ventas, margen y cobros')} ${t('en un solo dashboard')}`);

  return (
    <section
      className="flight sheet-hero"
      id="flight"
      ref={ref}
      data-cinema={cinema ? 'on' : 'off'}
      data-stage={stage}
      data-still={still ? '' : undefined}
    >
      <div className="sh-stage">
        <div className="sh-window">
          <div className="sh-title" aria-hidden="true">
            <span className="sh-dots"><i /><i /><i /></span>
            <span className="sh-file">
              <b className="sh-file-bad">{t('Ventas_FINAL_v3 (2) - Copia.xlsx')}</b>
              <b className="sh-file-good">{t('Sagepoint · dashboard en vivo')}</b>
            </span>
            <span className="sh-ro">{stage >= 2 ? t('Actualizado solo · 7:00 a. m.') : t('Solo lectura · alguien más lo tiene abierto')}</span>
          </div>
          <div className="sh-fx" aria-hidden="true">
            <span className="sh-ref">{live.youRef}</span>
            <span className="sh-fx-i">fx</span>
            <span className="sh-fx-v">{formula}</span>
          </div>

          <div className="sh-grid">
            <div className="sh-cols" aria-hidden="true">
              <span />
              {COLS.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
            <div className="sh-body">
              <div className="sh-rows" aria-hidden="true">
                {Array.from({ length: ROWS }, (_, i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>
              <div className="sh-cells">
                <div className="sh-bars" aria-hidden="true">
                  {BARS.map((h, i) => (
                    <i key={h} style={{ '--h': h, '--i': i } as React.CSSProperties} />
                  ))}
                </div>
                <div className="sh-data" aria-hidden="true" ref={dataRef}>
                  {CELLS.map((cell, i) => {
                    const off = cell.off && !live.sorted ? cell.off : 0;
                    const cls = [
                      'sh-cell',
                      `sh-cell--${cell.tone ?? 'plain'}`,
                      cell.wide && 'sh-cell--wide',
                      cell.m && 'sh-cell--m',
                      cell.hang && 'sh-cell--hang',
                      live.typing === i && 'is-typing',
                      live.fixed[i] && 'is-fixed',
                    ];
                    return (
                      <span
                        key={i}
                        className={cls.filter(Boolean).join(' ')}
                        style={{
                          '--c': cell.c, '--r': cell.r, '--b': 14 - cell.r, '--i': i, '--dr': off,
                          '--tilt': `${cell.tilt ?? 0}deg`, '--d': `${cell.c * 48 + cell.r * 20}ms`,
                        } as React.CSSProperties}
                        data-i={i}
                        data-low={cell.r > 6 ? '' : undefined}
                        onClick={cell.tone === 'red' ? () => fixCell(i) : undefined}
                      >
                        <em className="bad" key={live.broke[i] ?? 0} data-broke={live.broke[i] ? '' : undefined}>
                          {live.text[i] ?? t(cell.bad)}
                        </em>
                        <em className="good" key={lang}>{money(t(cell.good))}</em>
                      </span>
                    );
                  })}
                  {live.you ? <span className="sh-pick" style={at(live.you)} /> : null}
                  {live.carlos ? (
                    <span className="sh-pick sh-pick--carlos" style={at(live.carlos)}>
                      <b>{live.oops ? t('Carlos: ups') : 'Carlos'}</b>
                    </span>
                  ) : null}
                  <MarkerStroke shape="circle" tone="red" delay={1700} eager className="sh-circle" />
                  <MarkerNote text={t('¿¡otra vez!?')} tone="red" delay={3300} eager className="sh-scrawl" />
                </div>
                {dragging ? <span className="sh-fill" aria-hidden="true" onAnimationEnd={() => setDragging(false)} /> : null}

                <div className="sh-plate">
                  <p className="sh-eyebrow">{t('Dashboards y reportes automáticos para pymes')}</p>
                  <h1 className="sh-h1">
                    <span className="sh-sel">
                      {t('Tus ventas, margen y cobros')} <em>{t('en un solo dashboard')}</em>
                    </span>
                  </h1>
                  <p className="sh-sub">
                    {t('Conectamos tus hojas de cálculo, tu CRM y tu sistema contable en un dashboard que se actualiza solo. Trabajo de nivel senior por una fracción de lo que cuesta un analista interno. Primer dashboard en 14 días.')}
                  </p>
                  <div className="sh-cta">
                    <a
                      className="pill pill--ink"
                      href={bookHref}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noopener noreferrer' : undefined}
                      onClick={onBook}
                    >
                      {t('Solicitar diagnóstico gratuito')}
                    </a>
                    <a className="pill pill--line" href="#paquetes">
                      {t('Ver precios')}
                    </a>
                  </div>
                  <CtaReassure lang={lang} />
                </div>

                {NOTES.map((n, i) => (
                  <p className={`sh-note ${n.cls}`} key={n.cls} style={{ '--i': i } as React.CSSProperties} aria-hidden="true" onPointerDown={dragNote}>
                    <span className="sh-paper">{t(n.text)}</span>
                    <i className="tape" />
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="sh-tabs" aria-hidden="true">
            {TABS.map((tab, i) => (
              <span key={tab} className={i === 3 ? 'on' : undefined}>
                {t(tab)}
              </span>
            ))}
            <b>+</b>
          </div>
        </div>

        <p className="sh-hint" aria-hidden="true">{t('Baja y mira cómo se arregla sola')} <i>↓</i></p>

        <div className="cockpit-landing sh-landing">
          <p className="sh-caption" aria-hidden="true">{t('Los mismos números, cada lunes, sin que nadie copie y pegue')}</p>
          <Cockpit lang={lang} />
        </div>
      </div>
    </section>
  );
}
