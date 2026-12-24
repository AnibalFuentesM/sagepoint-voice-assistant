import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MarkerNote, MarkerStroke } from './Marker';
import { translateLeo, type LeoLanguage } from './leonardoEnglish';
import './heroStory.css';

/**
 * What happens between the messy sheet and the dashboard, told with the same few numbers:
 *   scene 1  three files, three different totals
 *   scene 2  the files are connected; duplicates go, errors get fixed, the three totals become one
 *   scene 3  those numbers land in the cockpit (SheetHero owns it; `landing` says where)
 * Every number on screen is an element that travels, so the eye can follow it all the way.
 * The clean values are the cockpit's own week (DATA_MOCK in HeroCockpit): the branches add up to
 * the total, and margin and overdue match.
 */
type Pair = [label: string, value: string];
type Row = {
  id: string;
  file: 0 | 1 | 2;
  /** Position inside its file. */
  line: 0 | 1 | 2;
  bad: Pair;
  good?: Pair;
  /** Row of the clean table it ends in. Without one it is a duplicate and drops out. */
  to?: number;
  /** A rival total: it joins the real one and disappears into it. */
  merges?: boolean;
  /** Where it lands in the cockpit: a KPI card, or the branch filter. */
  lands?: 'kpi0' | 'kpi1' | 'kpi2' | 'branches';
};

const ROWS: Row[] = [
  { id: 'north', file: 0, line: 0, bad: ['norte', '45000'], good: ['Norte', '$45,000'], to: 0, lands: 'branches' },
  { id: 'south', file: 0, line: 1, bad: ['SUR', '#REF!'], good: ['Sur', '$52,000'], to: 1, lands: 'branches' },
  { id: 'digital', file: 1, line: 0, bad: ['digitl', '27.500,00'], good: ['Digital', '$27,500'], to: 2, lands: 'branches' },
  { id: 'copy', file: 1, line: 1, bad: ['norte (2)', '45000'] },
  { id: 'margin', file: 2, line: 0, bad: ['margen??', '#DIV/0!'], good: ['Margen', '42.5%'], to: 4, lands: 'kpi1' },
  { id: 'overdue', file: 2, line: 1, bad: ['por cobrar', '15300'], good: ['Vencido', '$15,300'], to: 5, lands: 'kpi2' },
  { id: 'total-2', file: 1, line: 2, bad: ['Total', '$131,200'], to: 3, merges: true },
  { id: 'total-3', file: 2, line: 2, bad: ['TOTAL', '$109,450'], to: 3, merges: true },
  { id: 'total', file: 0, line: 2, bad: ['Total', '$118,900'], good: ['Total', '$124,500'], to: 3, lands: 'kpi0' },
];

const FILES = [
  { app: 'Excel', name: 'Ventas_FINAL_v3 (2) - Copia.xlsx' },
  { app: 'CRM', name: 'clientes_export_ok.csv' },
  { app: 'Contabilidad', name: 'contabilidad nov.xls' },
];

type Rect = { x: number; y: number; w: number; h: number; r?: number };
export type Landing = Partial<Record<NonNullable<Row['lands']>, Rect>>;

/** A file beside its caption (large screens). SheetHero shrinks the big sheet to this. */
export const fileWidth = (W: number) => Math.min(W * (W < 720 ? 0.46 : 0.5), 390);

/** Where everything goes for a pane of this size. `tight` is the single-column phone layout. */
function plan(W: number, H: number) {
  const tight = W < 560;
  const line = tight ? Math.max(21, Math.min(34, H * 0.066)) : 40;
  // Title bar of a file; also set as --head for its styles.
  const head = tight && H < 400 ? 28 : 36;
  const w = tight ? Math.min(W * 0.76, 300) : fileWidth(W);
  const h = head + line * 3 + 10;
  const files: Rect[] = tight
    ? [
        { x: 0, y: 4, w, h, r: -2 },
        { x: W - w, y: (H - h) / 2, w, h, r: 1.8 },
        { x: W * 0.05, y: H - h - 6, w, h, r: -1.2 },
      ]
    : [
        { x: W * 0.01, y: H * 0.05, w, h, r: -3 },
        { x: W - w - 6, y: H * 0.25, w, h, r: 2.4 },
        { x: W * 0.17, y: H - h - H * 0.05, w, h, r: -1.6 },
      ];
  const chipW = tight ? (W - 16) / 3 : Math.max(150, Math.min(200, W * 0.24));
  const chipH = tight ? 44 : 56;
  const chips: Rect[] = files.map((_, i) =>
    tight ? { x: i * (chipW + 8), y: 0, w: chipW, h: chipH } : { x: 0, y: H / 2 + (i - 1) * (chipH + 54) - chipH / 2, w: chipW, h: chipH },
  );
  const tableX = tight ? 0 : chipW + W * 0.16;
  const top = tight ? chipH + 46 : 0;
  const rowH = tight ? Math.min(54, (H - top - 80) / 6) : Math.min(66, (H - 90) / 6);
  const tableH = 46 + rowH * 6 + 8;
  const table: Rect = { x: tableX, y: tight ? top : (H - tableH) / 2, w: W - tableX, h: tableH };
  // One line per file, from its chip to the table.
  const wires = chips.map((c, i) => {
    if (tight) {
      const x = c.x + c.w / 2;
      return `M${x} ${c.h}C${x} ${c.h + 26} ${W / 2 + (i - 1) * 18} ${top - 26} ${W / 2 + (i - 1) * 18} ${top}`;
    }
    const y = c.y + c.h / 2;
    const end = H / 2 + (i - 1) * 34;
    const mid = (c.w + table.x) / 2;
    return `M${c.w} ${y}C${mid} ${y} ${mid} ${end} ${table.x} ${end}`;
  });
  return { tight, line, head, files, chips, table, rowH, wires };
}

const box = ({ x, y, w, h, r = 0 }: Rect, inner = [0, 0]): React.CSSProperties => ({
  transform: `translate(${x}px,${y}px) rotate(${r}deg) translate(${inner[0]}px,${inner[1]}px)`,
  width: w,
  height: h,
});

/** Rolls the digits of a repaired value before they settle, like a departures board. */
export function rollDigits(el: HTMLElement, delay: number) {
  const node = el.firstChild;
  const final = node?.nodeValue ?? '';
  if (!node || !/\d/.test(final)) return () => {};
  let raf = 0;
  let last = 0;
  const from = performance.now() + delay;
  const tick = (now: number) => {
    const x = (now - from) / 700;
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

type Props = {
  lang: LeoLanguage;
  /** 0 not started, 1 the mess, 2 connected and clean, 3 landed in the cockpit. */
  scene: number;
  landing: Landing | null;
  still: boolean;
  paneRef: React.RefObject<HTMLDivElement | null>;
};

export default function HeroStory({ lang, scene, landing, still, paneRef }: Props) {
  const t = (text: string) => translateLeo(lang, text);
  const money = (v: string) => (lang === 'es' ? v.replace('$', 'Q') : v);
  const [size, setSize] = useState({ W: 860, H: 600 });
  const rowsRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const read = () => el.clientWidth && setSize({ W: el.clientWidth, H: el.clientHeight });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [paneRef]);

  const { tight, line, head, files, chips, table, rowH, wires } = plan(size.W, size.H);
  const clean = scene >= 2;
  // Without a landing (phones) the clean table simply stays, and the cockpit follows below it.
  const landed = scene >= 3 && landing !== null;

  useEffect(() => {
    if (!clean || still || !rowsRef.current) return;
    const stops = Array.from(rowsRef.current.querySelectorAll<HTMLElement>('.st-v .good')).map((el, i) => rollDigits(el, 260 + i * 70));
    return () => stops.forEach((stop) => stop());
  }, [clean, still, lang]);

  const place = (row: Row): React.CSSProperties => {
    const spot = row.lands && landing?.[row.lands];
    if (landed && spot) return box(spot);
    if (clean && row.to !== undefined) return box({ x: table.x, y: table.y, w: table.w - 32, h: rowH }, [16, 42 + row.to * rowH]);
    const file = files[row.file];
    const inFile = box({ ...file, w: file.w - 24, h: line }, [12, head + 4 + row.line * line]);
    // The duplicate is crossed out where it was, then falls off the page.
    return clean ? { ...inFile, transform: `translate(${file.x}px,${file.y + 150}px) rotate(9deg) translate(12px,${head + 4 + row.line * line}px)` } : inFile;
  };

  return (
    <div className={`st-pane${tight ? ' is-tight' : ''}`} ref={paneRef} style={{ '--head': `${head}px` } as React.CSSProperties} data-landed={landed ? '' : undefined} aria-hidden="true">
      <svg className="st-wires">
        {wires.map((d, i) => (
          <g key={i} style={{ '--i': i } as React.CSSProperties}>
            <path d={d} />
            <path d={d} className="st-flow" pathLength={100} />
          </g>
        ))}
      </svg>

      <div className="st-table" style={box(table)}>
        <p>
          <b>{t('Una sola tabla limpia')}</b>
          <span>{t('0 errores')}</span>
        </p>
      </div>

      {FILES.map((file, i) => (
        <div className="st-file" data-file={i} key={file.app} style={{ ...box(clean ? chips[i] : files[i]), '--i': i } as React.CSSProperties}>
          <p>
            <i />
            <span className="bad">{t(file.name)}</span>
            <span className="good">
              <b>{t(file.app)}</b>
              <small>{t('conectado')}</small>
            </span>
          </p>
        </div>
      ))}

      <div className="st-rows" ref={rowsRef}>
        {ROWS.map((row, i) => (
          <div
            key={row.id}
            className={`st-row${row.id.startsWith('total') ? ' is-total' : ''}${row.merges ? ' merges' : ''}${row.good || row.merges ? '' : ' drops'}`}
            style={{ ...place(row), '--i': i, '--f': row.file, '--to': row.to ?? 0 } as React.CSSProperties}
            data-broken={/#/.test(row.bad[1]) ? '' : undefined}
          >
            <span className="st-k">
              <em className="bad">{t(row.bad[0])}</em>
              {row.good ? <em className="good" key={lang}>{t(row.good[0])}</em> : null}
            </span>
            <span className="st-v">
              <em className="bad">
                {money(row.bad[1])}
                {row.id.startsWith('total') ? <MarkerStroke shape="circle" tone="red" play={scene === 1} delay={900 + row.file * 520} /> : null}
              </em>
              {row.good ? <em className="good" key={lang}>{money(row.good[1])}</em> : null}
            </span>
            {row.good || row.merges ? null : <MarkerStroke shape="strike" tone="red" play={scene === 2} />}
          </div>
        ))}
      </div>
      <MarkerNote className="st-which" text={t('¿cuál es el bueno?')} tone="red" play={scene === 1} delay={2700} />
      <p className="st-sample">{t('Datos de ejemplo')}</p>
    </div>
  );
}
