import React from 'react';
import { MarkerNote, MarkerStroke } from './Marker';
import './office.css';

/** The Monday morning nobody sells to: a to-do list that crosses itself out. */
const LIST = {
  es: {
    day: 'Lunes',
    items: [
      ['7:40', 'Bajar las ventas de cada sucursal'],
      ['8:15', 'Pegar todo en el archivo maestro'],
      ['9:05', 'Arreglar el #REF! de siempre'],
      ['9:50', 'Averiguar cuál total es el bueno'],
      ['10:40', 'Mandar el reporte a seis personas'],
    ],
    done: 'esto ahora se hace solo',
  },
  en: {
    day: 'Monday',
    items: [
      ['7:40', 'Download sales from each location'],
      ['8:15', 'Paste it all into the master file'],
      ['9:05', 'Fix the same #REF! again'],
      ['9:50', 'Find out which total is right'],
      ['10:40', 'Email the report to six people'],
    ],
    done: 'now this runs by itself',
  },
} as const;

export default function MondayList({ lang }: { lang: 'es' | 'en' }) {
  const t = LIST[lang];
  return (
    <div className="ml">
      <div className="ml-pad">
        <p className="ml-day">{t.day}</p>
        <ul>
          {t.items.map(([time, task], i) => (
            <li key={time}>
              <time>{time}</time>
              <span className="mk-wrap">
                {task}
                <MarkerStroke shape="strike" tone="green" eager delay={1500 + i * 620} />
              </span>
            </li>
          ))}
        </ul>
        <MarkerNote text={t.done} tone="green" eager delay={1500 + t.items.length * 620 + 250} className="ml-done" />
      </div>
    </div>
  );
}
