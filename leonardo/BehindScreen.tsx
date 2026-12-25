import React, { useEffect, useRef, useState } from 'react';
import { MarkerNote, MarkerStroke } from './Marker';
import './behindScreen.css';

/**
 * The answer to "how much does a dashboard cost?" in one picture: two screens that look the same,
 * and what each one has behind it. It opens once by itself; the tabs let the visitor switch.
 */
const COPY = {
  es: {
    title: 'Ventas del mes',
    kpis: [['Ventas', 'Q124,500'], ['Margen', '42.5%']],
    ask: '¿cuál cuesta más?',
    answer: 'el costo está aquí',
    tabs: ['La pantalla', 'Lo que hay detrás'],
    group: 'Comparar los dos dashboards',
    sample: 'Datos de ejemplo',
    sides: [
      { name: 'Dashboard A', files: ['ventas.xlsx'], work: ['Leer el archivo', 'Armar la pantalla'] },
      {
        name: 'Dashboard B',
        files: ['Contabilidad', 'CRM', 'zona 10.xlsx', 'ventas (2).xlsx', 'ventas FINAL.xlsx'],
        work: ['Cruzar los clientes', 'Quitar duplicados', 'Acordar el margen', 'Cuadrar los totales', 'Armar la pantalla'],
      },
    ],
  },
  en: {
    title: 'Sales this month',
    kpis: [['Sales', '$124,500'], ['Margin', '42.5%']],
    ask: 'which one costs more?',
    answer: 'the cost is in here',
    tabs: ['The screen', 'What is behind it'],
    group: 'Compare the two dashboards',
    sample: 'Sample data',
    sides: [
      { name: 'Dashboard A', files: ['sales.xlsx'], work: ['Read the file', 'Build the screen'] },
      {
        name: 'Dashboard B',
        files: ['QuickBooks', 'CRM', 'east side.xlsx', 'sales (2).xlsx', 'sales FINAL.xlsx'],
        work: ['Match customers', 'Remove duplicates', 'Agree on margin', 'Check the totals', 'Build the screen'],
      },
    ],
  },
};
const BARS = [52, 64, 48, 78, 70, 92];

export default function BehindScreen({ lang }: { lang: 'es' | 'en' }) {
  const c = COPY[lang];
  const ref = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [seen, setSeen] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSeen(true);
      setOpen(true);
      return;
    }
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setSeen(true);
        timer = window.setTimeout(() => !touched.current && setOpen(true), 3600);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const pick = (next: boolean) => {
    touched.current = true;
    setSeen(true);
    setOpen(next);
  };

  return (
    <div className="bs" ref={ref} data-open={open ? '' : undefined}>
      <div className="bs-pair">
        {c.sides.map((side, s) => (
          <div className="bs-side" key={side.name}>
            <div className="bs-stack" aria-hidden="true">
              {side.files.map((file, f) => (
                <div className="bs-file" key={file} data-mess={s === 1 || undefined} style={{ '--f': f } as React.CSSProperties}>
                  <b>{file}</b>
                  <i /><i /><i /><i />
                </div>
              ))}
              {s === 1 ? <MarkerStroke shape="circle" tone="red" play={open} delay={1900} /> : null}
              <div className="bs-dash">
                <p>{c.title}</p>
                <dl>
                  {c.kpis.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="bs-bars">
                  {BARS.map((h, i) => (
                    <i key={i} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
            </div>
            <p className="bs-name">{side.name}</p>
            <ol>
              {side.work.map((job, j) => (
                <li key={job} style={{ '--j': j } as React.CSSProperties}>{job}</li>
              ))}
            </ol>
          </div>
        ))}
        <MarkerNote text={c.ask} play={seen && !open} delay={700} className="bs-ask" />
        <MarkerNote text={c.answer} tone="red" play={open} delay={2700} className="bs-answer" />
      </div>
      <div className="bs-tabs" role="group" aria-label={c.group}>
        {c.tabs.map((tab, i) => (
          <button key={tab} type="button" aria-pressed={open === (i === 1)} onClick={() => pick(i === 1)}>{tab}</button>
        ))}
        <span>{c.sample}</span>
      </div>
    </div>
  );
}
