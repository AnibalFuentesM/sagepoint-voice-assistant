import React, { useEffect, useState } from 'react';
import { translateLeo, type LeoLanguage } from './leonardoEnglish';
import './sheetTabs.css';

/**
 * The rest of the page is still the same workbook: its sheet tabs stay at the bottom of the
 * screen and follow the section being read. Large screens only; the header covers phones.
 */
const TABS = [
  { id: 'casos', label: 'Trabajo' },
  { id: 'sistema', label: 'Cómo funciona' },
  { id: 'calculadora', label: 'Ahorro' },
  { id: 'paquetes', label: 'Precios' },
  { id: 'fundador', label: 'Quién soy' },
  { id: 'testimonios', label: 'Testimonio' },
  { id: 'faq', label: 'FAQ' },
  { id: 'agendar', label: 'Agendar' },
];

export default function SheetTabs({ lang }: { lang: LeoLanguage }) {
  const t = (text: string) => translateLeo(lang, text);
  const [active, setActive] = useState('');

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = window.innerHeight * 0.45;
      let current = '';
      TABS.forEach(({ id }) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top < line) current = id;
      });
      setActive(current);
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
  }, []);

  return (
    <nav className="stabs" aria-label={t('Secciones de la página')} data-open={active ? '' : undefined}>
      <div className="stabs-in">
        {TABS.map(({ id, label }) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined}>
            {t(label)}
          </a>
        ))}
        <span className="stabs-ok" aria-hidden="true">{t('Errores en esta hoja: 0')}</span>
      </div>
    </nav>
  );
}
