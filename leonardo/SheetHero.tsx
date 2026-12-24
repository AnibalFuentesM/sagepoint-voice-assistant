import React, { useEffect, useRef, useState } from 'react';
import HeroCockpit from './HeroCockpit';
import CtaReassure from './CtaReassure';
import { translateLeo, type LeoLanguage } from './leonardoEnglish';
import './sheetHero.css';

/**
 * The hero is the visitor's own Monday spreadsheet. On desktop the section is pinned and the
 * sheet repairs itself as you scroll: the errors turn into numbers, the sticky notes peel off,
 * the paper goes dark and the live cockpit lands. Small screens and reduced-motion get the
 * messy sheet first and the cockpit right under it, with no pinning.
 */
type Cell = { c: number; r: number; bad: string; good: string; tone?: 'red' | 'yellow' | 'grey'; wide?: boolean; m?: boolean };

// c = column index (0 = A), r = row index (0 = row 1). Kept away from the headline block.
const CELLS: Cell[] = [
  { c: 0, r: 0, bad: 'Ventas', good: 'Ventas', m: true },
  { c: 1, r: 0, bad: 'Nov 3', good: '2026-11-03', tone: 'yellow', m: true },
  { c: 10, r: 0, bad: 'TOTAL??', good: 'Total', tone: 'yellow' },
  { c: 11, r: 0, bad: '=SUM(B2:B9', good: '$124,500', tone: 'red' },
  { c: 0, r: 1, bad: '11/02/2023', good: '2026-11-02', m: true },
  { c: 1, r: 1, bad: '#REF!', good: '$18,240', tone: 'red', m: true },
  { c: 11, r: 1, bad: '#N/A', good: '$9,870', tone: 'red' },
  { c: 0, r: 2, bad: 'Sucursal 2', good: 'Sucursal 2' },
  { c: 1, r: 2, bad: '#DIV/0!', good: '42.5%', tone: 'red' },
  { c: 11, r: 2, bad: 'pregúntale a Carlos', good: '✓ sincronizado', tone: 'grey', wide: true },
  { c: 0, r: 12, bad: 'Cobros', good: 'Cobros', m: true },
  { c: 1, r: 12, bad: '#REF!', good: '$15,300', tone: 'red', m: true },
  { c: 0, r: 13, bad: 'copia de copia', good: 'Margen', tone: 'grey', m: true },
  { c: 1, r: 13, bad: '????', good: '42.5%', tone: 'yellow', m: true },
  { c: 10, r: 12, bad: 'no borrar', good: 'Meta', tone: 'yellow' },
  { c: 11, r: 12, bad: '0', good: '105%', tone: 'red' },
  { c: 10, r: 13, bad: '#VALUE!', good: '98%', tone: 'red' },
  { c: 11, r: 13, bad: '=VLOOKUP(', good: '✓ al día', tone: 'red' },
];

const NOTES = [
  { cls: 'note--a', text: '¿Quién borró la fórmula?' },
  { cls: 'note--b', text: '¡NO tocar la columna F!' },
  { cls: 'note--c', text: 'Lunes 7:40 a. m.… sigo copiando y pegando' },
];

const TABS = ['Hoja1', 'Copia de Copia', 'NO BORRAR', 'final_FINAL'];
const COLS = 'ABCDEFGHIJKL'.split('');
const ROWS = 26;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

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
  const [cinema, setCinema] = useState(false);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const roomy = window.matchMedia('(min-width: 900px) and (min-height: 620px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const decide = () => setCinema(roomy.matches && !reduce.matches);
    decide();
    roomy.addEventListener('change', decide);
    reduce.addEventListener('change', decide);
    return () => {
      roomy.removeEventListener('change', decide);
      reduce.removeEventListener('change', decide);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!cinema) {
      el.style.setProperty('--flight-p', '1');
      setStage(0);
      return;
    }
    let raf = 0;
    const render = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = span > 0 ? clamp01(-rect.top / span) : 0;
      el.style.setProperty('--flight-p', p.toFixed(3));
      setStage(p < 0.1 ? 0 : p < 0.36 ? 1 : p < 0.64 ? 2 : 3);
      el.dataset.live = p >= 0.76 ? '1' : '0';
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
  }, [cinema]);

  const formula = stage >= 2 ? t('=EN_VIVO(ventas; margen; cobros)') : t('Tus ventas, margen y cobros') + ' ' + t('en un solo dashboard');

  return (
    <section
      className="flight sheet-hero"
      id="flight"
      ref={ref}
      data-cinema={cinema ? 'on' : 'off'}
      data-stage={stage}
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
            <span className="sh-ref">D4</span>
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
                <div className="sh-data" aria-hidden="true">
                  {CELLS.map((cell, i) => (
                    <span
                      key={i}
                      className={`sh-cell sh-cell--${cell.tone ?? 'plain'}${cell.wide ? ' sh-cell--wide' : ''}${cell.m ? ' sh-cell--m' : ''}`}
                      style={{ '--c': cell.c, '--r': cell.r, '--b': 14 - cell.r, '--i': i } as React.CSSProperties}
                      data-low={cell.r > 6 ? '' : undefined}
                    >
                      <em className="bad">{t(cell.bad)}</em>
                      <em className="good">{money(t(cell.good))}</em>
                    </span>
                  ))}
                  <svg className="sh-circle" viewBox="0 0 220 90" preserveAspectRatio="none">
                    <path d="M18 52 C 10 22, 90 6, 160 14 C 214 20, 216 64, 168 76 C 112 90, 34 84, 16 60 C 8 48, 30 30, 58 24" pathLength={1} />
                  </svg>
                  <span className="sh-scrawl">{t('¿¡otra vez!?')}</span>
                </div>

                <div className="sh-plate">
                  <p className="sh-eyebrow">{t('Dashboards y reportes automáticos para pymes')}</p>
                  <h1 className="sh-h1">
                    <span className="sh-sel">
                      {t('Tus ventas, margen y cobros')} <em>{t('en un solo dashboard')}</em>
                      <i className="sh-handle" aria-hidden="true" />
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
                  <p className={`sh-note ${n.cls}`} key={n.cls} style={{ '--i': i } as React.CSSProperties} aria-hidden="true">
                    <i className="tape" />
                    {t(n.text)}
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

        <p className="sh-hint" aria-hidden="true">{t('Baja y mira cómo se arregla sola')} ↓</p>

        <div className="cockpit-landing sh-landing">
          <p className="sh-caption" aria-hidden="true">{t('Los mismos números, cada lunes, sin que nadie copie y pegue')}</p>
          <HeroCockpit lang={lang} />
        </div>
      </div>
    </section>
  );
}
