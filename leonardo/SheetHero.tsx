import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import HeroCockpit from './HeroCockpit';
import HeroStory, { type Landing } from './HeroStory';
import CtaReassure from './CtaReassure';
import { MarkerNote, MarkerStroke } from './Marker';
import { useMondayLoop, type Box } from './useMondayLoop';
import { translateLeo, type LeoLanguage } from './leonardoEnglish';
import './sheetHero.css';

/**
 * The hero opens on the visitor's own Monday spreadsheet, which keeps breaking by itself
 * (useMondayLoop). Scrolling tells the rest in three scenes, each with its caption (HeroStory):
 * the sheet turns out to be one of three files that disagree, the files get connected and
 * cleaned, and the same numbers land in the live cockpit. Large screens pin the whole story;
 * phones and short windows let the sheet scroll away and pin only scenes 1 and 2, with the
 * cockpit in the flow below. Reduced motion gets the same scenes as plain cuts.
 */
type Cell = {
  c: number; r: number; bad: string;
  /** What it says once the visitor clicks the error away (red cells only). */
  good?: string;
  tone?: 'red' | 'yellow' | 'grey'; wide?: boolean;
  /** Shown on phones too. */
  m?: boolean;
  /** Rows it sits away from its own place, until someone sorts the sheet. */
  off?: number;
  tilt?: number;
  /** Hangs from one corner like a loose sign. */
  hang?: boolean;
};

// c = column index (0 = A), r = row index (0 = row 1). Kept away from the headline block.
const CELLS: Cell[] = [
  { c: 0, r: 0, bad: 'Ventas', m: true, off: 1 },
  { c: 1, r: 0, bad: 'Nov 3', tone: 'yellow', m: true, off: 1 },
  { c: 10, r: 0, bad: 'TOTAL??', tone: 'yellow', tilt: -2.5 },
  { c: 11, r: 0, bad: '=SUM(B2:B9', good: '$124,500', tone: 'red' },
  { c: 0, r: 1, bad: '11/02/2023', m: true, off: -1 },
  { c: 1, r: 1, bad: '#REF!', good: '$45,000', tone: 'red', m: true, off: -1 },
  { c: 11, r: 1, bad: '#N/A', good: '↑ 11.2%', tone: 'red' },
  { c: 0, r: 2, bad: 'Sucursal 2' },
  { c: 1, r: 2, bad: '#DIV/0!', good: '$52,000', tone: 'red', hang: true },
  { c: 11, r: 5, bad: 'pregúntale a Carlos', tone: 'grey', wide: true },
  { c: 0, r: 12, bad: 'Cobros', m: true },
  { c: 1, r: 12, bad: '#REF!', good: '$15,300', tone: 'red', m: true },
  { c: 0, r: 13, bad: 'copia de copia', tone: 'grey', m: true },
  { c: 1, r: 13, bad: '????', tone: 'yellow', m: true },
  { c: 10, r: 12, bad: 'no borrar', tone: 'yellow', tilt: 2 },
  { c: 11, r: 12, bad: '0', good: '105%', tone: 'red', off: 1 },
  { c: 10, r: 13, bad: '#VALUE!', good: '42.5%', tone: 'red', hang: true },
  { c: 11, r: 13, bad: '=VLOOKUP(', good: '✓ en vivo', tone: 'red', off: -1 },
  { c: 0, r: 3, bad: 'digitl' },
  { c: 1, r: 3, bad: '27500 aprox' },
  { c: 10, r: 1, bad: 'vs ???' },
];

const NOTES = [
  { cls: 'note--a', text: '¿Quién borró la fórmula?' },
  { cls: 'note--b', text: '¡NO tocar la columna F!' },
  { cls: 'note--c', text: 'Lunes, 7:40 am y sigo copiando y pegando' },
];

const TABS = ['Hoja1', 'Copia de Copia', 'NO BORRAR', 'final_FINAL'];
const COLS = 'ABCDEFGHIJKL'.split('');
const ROWS = 26;

const SCENES = ['El lunes de hoy', 'La conexión', 'Tu lunes nuevo'];
/** Where in the pinned scroll each scene starts (0..1). */
const STARTS = [0.07, 0.38, 0.69];

// Same condition as the inline script in scripts/postbuild-seo.mjs, which sets the layout of the
// prerendered page before React arrives.
const ROOMY = '(min-width: 900px) and (min-height: 620px)';
const REDUCE = '(prefers-reduced-motion: reduce)';
const matches = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches;
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const refName = (i: number, shift: number) => `${COLS[CELLS[i].c]}${CELLS[i].r + shift + 1}`;
const Cockpit = memo(HeroCockpit);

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
  // The Spanish cockpit shows quetzales, so every other number in the hero must too.
  const money = (v: string) => (lang === 'es' ? v.replace('$', 'Q') : v);
  const ref = useRef<HTMLElement>(null);
  const dataRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  // Known before the first paint, so the pinned layout never swaps in under the visitor.
  const [cinema, setCinema] = useState(() => matches(ROOMY));
  const [still, setStill] = useState(() => typeof window === 'undefined' || matches(REDUCE));
  const [scene, setScene] = useState(0);
  const [landing, setLanding] = useState<Landing | null>(null);
  const [watched, setWatched] = useState(false);
  const { live, fix } = useMondayLoop(!still && watched && (scene === 0 || !cinema), dataRef, refName);

  useEffect(() => {
    const roomy = window.matchMedia(ROOMY);
    const reduce = window.matchMedia(REDUCE);
    const decide = () => {
      setCinema(roomy.matches);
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

  /** The scroll picks the scene; the scene plays by itself. */
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    const story = el.querySelector<HTMLElement>('.st')!;
    const end = el.querySelector<HTMLElement>('.sh-landing')!;
    let raf = 0;
    const read = () => {
      raf = 0;
      const vh = window.innerHeight;
      if (cinema) {
        const rect = el.getBoundingClientRect();
        const p = clamp01(-rect.top / Math.max(1, rect.height - vh));
        setScene(STARTS.filter((start) => p >= start).length);
        return;
      }
      const rect = story.getBoundingClientRect();
      const p = -rect.top / Math.max(1, rect.height - vh);
      setScene(end.getBoundingClientRect().top < vh * 0.6 ? 3 : p > 0.42 ? 2 : rect.top < vh * 0.8 ? 1 : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [cinema]);

  /** Where the travelling numbers land, and where the big sheet shrinks to. */
  useEffect(() => {
    const el = ref.current;
    const pane = paneRef.current;
    if (!el || !pane) return;
    if (!cinema) {
      setLanding(null);
      return;
    }
    const cockpit = el.querySelector<HTMLElement>('.leo-cockpit')!;
    const sheet = el.querySelector<HTMLElement>('.sh-window')!;
    const measure = () => {
      // Layout positions, untouched by the transforms the scenes animate.
      const home = (node: HTMLElement | null) => {
        let x = 0;
        let y = 0;
        for (let n = node; n && n !== el; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft;
          y += n.offsetTop;
        }
        return { x, y };
      };
      const from = home(pane);
      const at = (node: HTMLElement) => {
        const { x, y } = home(node);
        return { x: x - from.x, y: y - from.y, w: node.offsetWidth, h: node.offsetHeight };
      };
      const [k0, k1, k2] = Array.from(cockpit.querySelectorAll<HTMLElement>('.leo-cockpit-kpi-val')).map(at);
      const chart = at(cockpit.querySelector<HTMLElement>('.leo-cockpit-chart-wrap')!);
      const bar = (i: number) => ({ x: chart.x + chart.w * (0.12 + i * 0.3), y: chart.y + chart.h * 0.45, w: chart.w * 0.2, h: 34 });
      setLanding({ kpi0: k0, kpi1: k1, kpi2: k2, chart0: bar(0), chart1: bar(1), chart2: bar(2) });

      const big = home(sheet);
      const scale = Math.min(pane.clientWidth * 0.5, 390) / sheet.offsetWidth;
      el.style.setProperty('--to-x', `${(from.x + pane.clientWidth * 0.01 - big.x).toFixed(1)}px`);
      el.style.setProperty('--to-y', `${(from.y + pane.clientHeight * 0.05 - big.y).toFixed(1)}px`);
      el.style.setProperty('--to-s', scale.toFixed(4));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(pane);
    watch.observe(cockpit);
    return () => watch.disconnect();
  }, [cinema, lang]);

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const span = el.offsetHeight - window.innerHeight;
    // A little past the start, so the scene is on for sure.
    window.scrollTo({ top: el.offsetTop + span * (STARTS[i] + 0.03), behavior: still ? 'auto' : 'smooth' });
  };

  const fixCell = useCallback((i: number) => fix(i, CELLS[i].bad), [fix]);
  const formula = live.fx ?? `${t('Tus ventas, margen y cobros')} ${t('en un solo dashboard')}`;
  const act = (n: number) => ({ className: 'st-act', 'data-on': scene === n ? '' : undefined });
  const bookLink = { href: bookHref, target: external ? '_blank' : undefined, rel: external ? 'noopener noreferrer' : undefined };

  return (
    <section
      className="flight sheet-hero"
      id="flight"
      ref={ref}
      data-cinema={cinema ? 'on' : 'off'}
      data-scene={scene}
      data-live={scene === 3 ? '1' : '0'}
      data-still={still ? '' : undefined}
    >
      <div className="sh-stage">
        <div className="sh-window">
          <div className="sh-title" aria-hidden="true">
            <span className="sh-dots"><i /><i /><i /></span>
            <span className="sh-file">
              <b>{t('Ventas_FINAL_v3 (2) - Copia.xlsx')}</b>
            </span>
            <span className="sh-ro">{t('Solo lectura · alguien más lo tiene abierto')}</span>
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
                          '--tilt': `${cell.tilt ?? 0}deg`,
                        } as React.CSSProperties}
                        data-i={i}
                        data-low={cell.r > 6 ? '' : undefined}
                        onClick={cell.tone === 'red' ? () => fixCell(i) : undefined}
                      >
                        <em className="bad" key={live.broke[i] ?? 0} data-broke={live.broke[i] ? '' : undefined}>
                          {live.text[i] ?? t(cell.bad)}
                        </em>
                        {cell.good ? <em className="good">{money(t(cell.good))}</em> : null}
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
                      {...bookLink}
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

        <div className="st">
          <div className="st-in">
            <div className="st-copy">
              <div {...act(1)}>
                <p className="st-when">{t('Lunes, 7:40 am')}</p>
                <p className="st-say"><span>{t('Tres archivos.')}</span> <span>{t('Tres totales distintos.')}</span></p>
                <p className="st-why">{t('Excel dice una cosa, el CRM otra y contabilidad todavía no cuadra. ¿A cuál le crees?')}</p>
              </div>
              <div {...act(2)}>
                <p className="st-when">{t('Aquí entramos nosotros')}</p>
                <p className="st-say">{t('Conectamos todo y lo limpiamos.')}</p>
                <p className="st-why">{t('Los duplicados se van, los errores se corrigen y los tres totales se vuelven uno. Una persona revisa todo lo que el sistema marca como dudoso.')}</p>
              </div>
            </div>
            <HeroStory lang={lang} scene={scene} landing={landing} still={still} paneRef={paneRef} />
          </div>
        </div>

        <div className="cockpit-landing sh-landing">
          <div {...act(3)}>
            <p className="st-when">{t('14 días después, lunes, 7:00 am')}</p>
            <p className="st-say">{t('Un solo total, listo antes que tu café.')}</p>
            <p className="st-why">{t('El dashboard se actualizó solo. Nadie copió, nadie pegó y todos ven los mismos números.')}</p>
            <a className="pill pill--fill" {...bookLink} onClick={onBook}>
              {t('Solicitar diagnóstico gratuito')}
            </a>
          </div>
          <Cockpit lang={lang} />
        </div>

        <div className="st-tabs" role="group" aria-label={t('Escenas de la historia')}>
          {SCENES.map((name, i) => (
            <button key={name} type="button" aria-current={scene === i + 1 ? 'step' : undefined} onClick={() => goTo(i)}>
              <b>{i + 1}</b> {t(name)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
