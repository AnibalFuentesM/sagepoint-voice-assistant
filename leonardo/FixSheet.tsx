import React, { useEffect, useRef, useState } from 'react';
import { MarkerNote, MarkerStroke } from './Marker';
import { rollDigits } from './rollDigits';
import type { ServiceStory } from './serviceStories';
import './office.css';

/** The two states of a service's sheet. It repairs itself once, then the visitor can switch with the sheet tabs. */
export default function FixSheet({ story, lang }: { story: ServiceStory; lang: 'es' | 'en' }) {
  const es = lang === 'es';
  const ref = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [seen, setSeen] = useState(false);
  const [fixed, setFixed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSeen(true);
      setFixed(true);
      return;
    }
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setSeen(true);
        timer = window.setTimeout(() => !touched.current && setFixed(true), 5600);
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!fixed || !ref.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stops = Array.from(ref.current.querySelectorAll<HTMLElement>('.fx-row')).flatMap((row, r) =>
      Array.from(row.querySelectorAll<HTMLElement>('.fx-c:not(:nth-child(2)) .good')).map((el) => rollDigits(el, 150 + r * 190)),
    );
    return () => stops.forEach((stop) => stop());
  }, [fixed]);

  const pick = (next: boolean) => {
    touched.current = true;
    setSeen(true);
    setFixed(next);
  };
  const [markRow, markCol] = story.mark;

  return (
    <div className="fx" ref={ref} data-fixed={fixed ? '' : undefined} style={{ '--n': story.rows.length } as React.CSSProperties}>
      <div className="fx-win">
        <p className="fx-title">
          <i /><i /><i />
          <b>{story.file}</b>
        </p>
        <div className="fx-grid" role="table" aria-label={es ? 'Hoja de ejemplo, antes y después' : 'Sample sheet, before and after'}>
          <div className="fx-letters" aria-hidden="true"><span /><span>A</span><span>B</span><span>C</span></div>
          <div className="fx-head" role="row">
            <span aria-hidden="true">1</span>
            {story.head.map((h) => <b role="columnheader" key={h}>{h}</b>)}
          </div>
          {story.rows.map((row, r) => (
            <div className={`fx-row${row.good ? '' : ' drops'}`} role="row" key={r} style={{ '--r': r } as React.CSSProperties}>
              <span className="fx-n" aria-hidden="true">{r + 2 - (fixed ? story.rows.slice(0, r).filter((above) => !above.good).length : 0)}</span>
              {row.bad.map((bad, c) => (
                <span className="fx-c" role="cell" key={c} data-broken={/#|\?\?|\?$/.test(bad) ? '' : undefined}>
                  <em className="bad">{bad}</em>
                  {row.good ? <em className="good">{row.good[c]}</em> : null}
                  {r === markRow && c === markCol ? <MarkerStroke shape="circle" tone="red" play={seen && !fixed} delay={900} /> : null}
                </span>
              ))}
            </div>
          ))}
          <i className="fx-sel" aria-hidden="true" />
        </div>
        <div className="fx-tabs" role="group" aria-label={es ? 'Ver la hoja' : 'Show the sheet'}>
          <button type="button" aria-pressed={!fixed} onClick={() => pick(false)}>{es ? 'Antes' : 'Before'}</button>
          <button type="button" aria-pressed={fixed} onClick={() => pick(true)}>{es ? 'Después' : 'After'}</button>
          <span>{es ? 'Datos de ejemplo' : 'Sample data'}</span>
        </div>
      </div>
      <div className="fx-note">
        <MarkerNote text={story.badNote} tone="red" play={seen && !fixed} delay={2100} />
        <MarkerNote text={story.goodNote} tone="mint" play={fixed} delay={1300} />
      </div>
    </div>
  );
}
