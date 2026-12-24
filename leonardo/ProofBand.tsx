import { useEffect, useRef } from 'react';
import { translateLeo, type LeoLanguage } from './leonardoEnglish';
import './proofBand.css';

/** Facts already stated elsewhere on the site (14-day pilot, you own everything, no lock-in, one analyst). */
const STATS = [
  { value: 14, suffix: '', label: 'días al primer dashboard', tone: 'mint' },
  { value: 100, suffix: '%', label: 'propiedad de tus datos', tone: 'arc' },
  { value: 0, suffix: '', label: 'contratos forzosos', tone: 'violet' },
  { value: 1, suffix: '', label: 'analista senior de principio a fin', tone: 'amber' },
];

/**
 * Four big numbers that count up once when the band scrolls into view. The server-rendered
 * markup carries the final values, so crawlers and no-JS visitors read the real figures.
 */
export default function ProofBand({ lang }: { lang: LeoLanguage }) {
  const t = (text: string) => translateLeo(lang, text);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    const nums = Array.from(root.querySelectorAll<HTMLElement>('[data-to]'));
    if (root.getBoundingClientRect().top < window.innerHeight) return;
    nums.forEach((el) => (el.textContent = '0'));
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / 1400);
          const e = 1 - Math.pow(1 - k, 3);
          nums.forEach((el) => (el.textContent = String(Math.round(Number(el.dataset.to) * e))));
          if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.35 },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [lang]);

  return (
    <section className="proof-band" ref={ref} aria-label={t('Nuestros compromisos')}>
      <div className="wrap proof-grid">
        {STATS.map((s) => (
          <div className={`proof proof--${s.tone}`} key={s.label}>
            <p className="proof-num">
              <span data-to={s.value}>{s.value}</span>
              {s.suffix}
            </p>
            <p className="proof-label">{t(s.label)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
