import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  trackPageView,
  trackEvent,
  trackScheduleCall,
  trackSelectPackage,
  trackWhatsAppClick,
} from '../utils/analytics';
import BookingModal from './BookingModal';
import RoiEstimator from './RoiEstimator';
import { getEnglishBookingUrl } from './booking';
import { translateLeo, type LeoLanguage } from './leonardoEnglish';
import { STACK, TILES } from './leonardoData';
import WhatsAppButton from '../components/WhatsAppButton';
import { FOUNDER_LINKEDIN, FOUNDER_PHOTO } from './booking';
import HeroShader from './HeroShader';
import ProofBand from './ProofBand';
import HeroCockpit from './HeroCockpit';
import BeforeAfter from './BeforeAfter';
import DataFlow from './DataFlow';
import MobileMenu from './MobileMenu';
import TrustGrid from './TrustGrid';
import CtaReassure from './CtaReassure';
import PricingEn from './PricingEn';
import { useHashScroll } from './useHashScroll';
import { useSpotlight } from './useSpotlight';
import './spotlight.css';
import './leonardo.css';
import { getLangFromPath, localizedPath, pairedAlternates } from '../utils/i18nRoutes';

const WA = 'https://wa.me/50240464716';

export const HOME_META = {
  es: {
    title: 'Dashboards y automatización para PYMEs | Sagepoint',
    description: 'Dashboards ejecutivos y reportes automatizados para PYMEs en Guatemala. Diagnóstico gratuito y proyectos con alcance, precio y plazo definidos.',
  },
  en: {
    title: 'Small Business Dashboards and Report Automation | Sagepoint',
    description: 'Live dashboards and automated reports for US small businesses. Free call, first dashboard in 14 days, price agreed in writing.',
  },
};

/** Package ids carried on the CTA buttons, mapped to the label the closer echoes back. */
const PACKAGE_NAMES: Record<string, string> = {
  'quick-win': 'Radiografía de Datos',
  executive: 'Cockpit Ejecutivo',
  custom: 'Sala de Control',
  retainer: 'Soporte Cercano',
};

// ---------------------------------------------------------------- flythrough geometry
const FLY_TILES = TILES.slice(0, 14); // strongest dashboard and automation views
const FLY_N = FLY_TILES.length;
const START = 0.24; // progress where the flight begins
const ZFAR = 2400; // spawn depth
const FOCAL = 820; // camera focal length
const LOOPS = 2.0; // how far the field advances across the section

/** Deterministic per-card jitter, so the layout is identical on every render and on the server. */
function seeded(i: number) {
  let s = (i * 2654435761 + 12345) >>> 0;
  const f = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  f();
  f();
  f();
  return f;
}

type FlyCard = { ang: number; rad: number; birth: number; spin: number; sz: number; src: string; h: number };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Real client websites shown under "Our work" (same sites as the portfolio). */
const CLIENT_SITES = [
  { name: 'JKS Mobiliario', url: 'https://www.muebles-jks.com/', image: '/projects/jks-mobiliario.jpg', kind: 'Catálogo con cotización' },
  { name: 'Plomeros Rapi2', url: 'https://plomerosrapid2.com.gt/', image: '/projects/plomeros-rapi2.jpg', kind: 'Servicios 24 horas' },
  { name: "Jen's Desserts", url: 'https://jens-desserts.vercel.app/', image: '/projects/jens-desserts.jpg', kind: 'Pastelería' },
  { name: 'Saludable', url: 'https://saludable-indol.vercel.app/', image: '/projects/saludable.jpg', kind: 'Clínica de nutrición' },
];

export default function LeonardoHome() {
  const navigate = useNavigate();
  const location = useLocation();
  const lang: LeoLanguage = getLangFromPath(location.pathname);
  const t = (text: string) => translateLeo(lang, text);
  const { title, description } = HOME_META[lang];
  useDocumentMeta(title, description, localizedPath('/', lang), pairedAlternates('/'));

  const switchLanguage = (next: LeoLanguage) => {
    navigate(`${localizedPath('/', next)}${location.hash}`, { preventScrollReset: true });
  };
  const portfolioPath = localizedPath('/portfolio/', lang);
  const servicesPath = localizedPath('/servicios/', lang);
  const externalBookingUrl = getEnglishBookingUrl(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useHashScroll();
  useSpotlight();

  /** Package the visitor last showed interest in, by id. Drives the closer echo and the modal. */
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [booking, setBooking] = useState({ open: false, pkg: 'general', source: 'nav' });
  /** 'on' only on screens with room for the flythrough, and never under reduced-motion. */
  const [cinema, setCinema] = useState(false);
  /** Decorative cards wait until the browser is idle so the headline renders first. */
  const [fieldReady, setFieldReady] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const flightRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const landingRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);

  const cards = useMemo<FlyCard[]>(
    () =>
      Array.from({ length: FLY_N }, (_, i) => {
        const r = seeded(i + 3);
        const t = FLY_TILES[i];
        return {
          ang: i * 2.39996 + r() * 0.55, // golden angle keeps them evenly scattered
          rad: 0.36 + Math.pow(r(), 0.7) * 0.92, // leave a corridor around the headline
          birth: (i / FLY_N) * 0.92 + r() * 0.05,
          spin: (r() - 0.5) * 10,
          sz: 0.68 + r() * 0.7,
          src: t.src,
          h: t.h,
        };
      }),
    [],
  );

  useEffect(() => {
    trackPageView(localizedPath('/', lang), title, lang);
  }, [lang, title]);

  /** The page is pure black; keep the overscroll gutter from flashing the app's dark green. */
  useEffect(() => {
    document.body.classList.add('leo-page');
    return () => document.body.classList.remove('leo-page');
  }, []);

  /** Restore the package the visitor picked before reloading. */
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('sp_package');
      if (saved && PACKAGE_NAMES[saved]) setPickedId(saved);
    } catch {
      // Private browsing: the echo just stays hidden.
    }
  }, []);

  /** Reveal-on-scroll for every [data-rv] block inside this page. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-rv]'));
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    els.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
      io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  /** Hairline under the sticky header, once the page has moved at all. */
  useEffect(() => {
    const onScroll = () => {
      const nav = navRef.current;
      if (!nav) return;
      nav.classList.toggle('stuck', window.scrollY > 12);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      nav.style.setProperty('--read', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /** Decide whether the flythrough runs at all, and re-decide when the viewport or the preference changes. */
  useEffect(() => {
    const roomy = window.matchMedia('(min-width: 860px) and (min-height: 620px)');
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

  /** Build the card field only once the main thread is free, or as soon as the visitor scrolls. */
  useEffect(() => {
    if (!cinema) {
      setFieldReady(false);
      return;
    }
    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        setFieldReady(true);
      }
    };
    const idle = (window as unknown as { requestIdleCallback?: typeof requestIdleCallback })
      .requestIdleCallback;
    const handle = idle ? idle(go, { timeout: 2500 }) : window.setTimeout(go, 1200);
    window.addEventListener('scroll', go, { passive: true, once: true });
    return () => {
      done = true;
      window.removeEventListener('scroll', go);
      if (idle && 'cancelIdleCallback' in window) {
        (window as unknown as { cancelIdleCallback: (h: number) => void }).cancelIdleCallback(
          handle as number,
        );
      } else {
        window.clearTimeout(handle as number);
      }
    };
  }, [cinema]);

  /**
   * The flythrough itself. This stays imperative on purpose: it writes transforms for the
   * elements on every animation frame, and routing that through React state would drop frames.
   */
  useEffect(() => {
    const flight = flightRef.current;
    if (!flight) return;

    const fit = (el: HTMLElement, avail: number, max: number) => {
      el.style.fontSize = '100px';
      const natural = el.offsetWidth;
      if (!natural) return;
      el.style.fontSize = `${Math.min(max, (avail / natural) * 100)}px`;
    };

    const fitAll = () => {
      const root = rootRef.current;
      if (!root) return;
      const vw = window.innerWidth;
      const depth = window.innerHeight * 1.25;
      root.querySelectorAll<HTMLElement>('[data-fit]').forEach((el) => {
        const m = el.dataset.fit;
        const avail =
          m === 'd' ? depth * 0.86 : m === 'd-sm' ? depth * 0.3 : m === 'w-sm' ? vw * 0.78 : vw * 0.955;
        fit(el, avail, 460);
      });
      const closer = root.querySelector<HTMLElement>('.closer-disp');
      if (closer) {
        const parent = closer.closest('.wrap') as HTMLElement | null;
        if (parent) {
          fit(
            closer,
            parent.clientWidth - parseFloat(getComputedStyle(parent).paddingLeft) * 2,
            168,
          );
        }
      }
    };

    const render = () => {
      const rect = flight.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = cinema && span > 0 ? clamp01(-rect.top / span) : 0;
      flight.style.setProperty('--flight-p', p.toFixed(3));
      if (landingRef.current) landingRef.current.style.pointerEvents = 'none';
      // The cockpit sits over the hero buttons and stays invisible until p = 0.7. Until it is
      // mostly visible it must not swallow the clicks meant for "Book a free call".
      const cockpit = landingRef.current?.querySelector<HTMLElement>('.leo-cockpit');
      if (cockpit) cockpit.style.pointerEvents = cinema && p < 0.85 ? 'none' : '';

      // The camera dollies down the room, then the walls sweep past the lens.
      if (boxRef.current) {
        const q = clamp01(p / 0.22);
        const depth = window.innerHeight * 1.25;
        boxRef.current.style.transform = `translateZ(${(Math.pow(q, 1.55) * depth * 0.92).toFixed(1)}px)`;
      }
      if (roomRef.current) roomRef.current.style.opacity = (0.06 * (1 - clamp01((p - 0.15) / 0.09))).toFixed(3);
      if (glowRef.current) {
        glowRef.current.style.opacity = cinema ? clamp01((p - 0.13) / 0.12).toFixed(3) : '1';
      }

      // Keep the offer and CTA visible from the first frame to the last. No exit fade: once the
      // stage unpins it scrolls away with its content, instead of leaving a blank black screen.
      const out = 1;
      if (plateRef.current) {
        const f = out;
        plateRef.current.style.opacity = f.toFixed(3);
        plateRef.current.style.transform = cinema ? `translateY(${(-220 * clamp01((p - 0.64) / 0.32)).toFixed(1)}px)` : '';
        
        const fadeElements = plateRef.current.querySelectorAll<HTMLElement>('.ctareassure, .micro');
        fadeElements.forEach((el) => {
          el.style.opacity = cinema ? (1 - clamp01((p - 0.7) / 0.15)).toFixed(3) : '1';
          el.style.pointerEvents = cinema && p > 0.8 ? 'none' : 'auto';
        });
      }
      if (fieldRef.current) fieldRef.current.style.opacity = (1 - clamp01((p - 0.68) / 0.22)).toFixed(3);
      if (cueRef.current) cueRef.current.style.opacity = (1 - clamp01(p / 0.05)).toFixed(2);

      // The field: cards surface at the vanishing point and sail past the camera.
      if (!cinema) return;
      const travel = clamp01((p - START) / (1 - START));
      const reach = Math.max(window.innerWidth, window.innerHeight) * 0.86;

      cards.forEach((c, i) => {
        const el = cardEls.current[i];
        if (!el) return;
        let u = travel * LOOPS - c.birth;
        if (u <= 0) {
          el.style.opacity = '0';
          return;
        }
        if (u > 1) u = u % 1;
        const z = ZFAR * (1 - u) - FOCAL * 0.74;
        const k = FOCAL / (FOCAL + z);
        if (k <= 0.03 || k > 8) {
          el.style.opacity = '0';
          return;
        }
        const sc = k * c.sz;
        const x = Math.cos(c.ang) * c.rad * reach * k;
        const y = Math.sin(c.ang) * c.rad * reach * k;
        el.style.opacity = (Math.min(1, u * 8) * (1 - clamp01((sc - 1.4) / 1.5))).toFixed(3);
        el.style.transform =
          `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) ` +
          `scale(${sc.toFixed(3)}) rotate(${(c.spin * k).toFixed(2)}deg)`;
      });
    };

    if (!cinema) {
      if (boxRef.current) boxRef.current.style.transform = '';
      if (roomRef.current) roomRef.current.style.opacity = '';
    }

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        render();
        ticking = false;
      });
    };
    const onResize = () => {
      fitAll();
      render();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // Fitting depends on the webfonts having landed, so measure again once they have.
    let alive = true;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      if (!alive) return;
      fitAll();
      requestAnimationFrame(() => {
        fitAll();
        render();
      });
    });
    fitAll();
    render();

    return () => {
      alive = false;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [cinema, fieldReady, cards, lang]);

  const pickPackage = (id: string, name: string) => {
    try {
      sessionStorage.setItem('sp_package', id);
    } catch {
      // Private browsing: the pick just does not survive a reload.
    }
    setPickedId(id);
    trackSelectPackage({ package_id: id, package_name: t(name), language: lang });
  };

  const openBooking = (e: React.MouseEvent, pkg: string, source: string) => {
    e.preventDefault();
    if (externalBookingUrl) {
      trackScheduleCall({ source_section: source, package_id: pkg, method: 'booking_link', language: lang });
      window.open(externalBookingUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setBooking({ open: true, pkg, source });
    trackEvent('lead_form_open', { source_section: source, package_id: pkg, language: lang });
  };

  const handlePrimaryBooking = (e: React.MouseEvent, pkg: string, source: string) => {
    if (!externalBookingUrl) {
      openBooking(e, pkg, source);
      return;
    }
    trackScheduleCall({
      source_section: source,
      package_id: pkg,
      method: 'booking_link',
      language: lang,
    });
  };

  const packageCta = (id: string, className: string) => (
    <a
      className={className}
      href={externalBookingUrl ?? '#agendar'}
      target={externalBookingUrl ? '_blank' : undefined}
      rel={externalBookingUrl ? 'noopener noreferrer' : undefined}
      onClick={(e) => {
        pickPackage(id, PACKAGE_NAMES[id]);
        handlePrimaryBooking(e, id, `paquete:${id}`);
      }}
    >
      {t("Solicitar diagnóstico gratuito")}
    </a>
  );

  return (
    <div className="leo" ref={rootRef}>
      <a className="skip" href="#top">
        {t("Saltar al contenido")}
      </a>

      <header className="nav" id="nav" ref={navRef}>
        <div className="wrap nav-in">
          <a className="mark" href="#top">
            <i />
            SAGEPOINT
          </a>
          <nav className="nav-links" aria-label={t("Secciones del sitio")}>
            <Link to={servicesPath}>{t("Servicios")}</Link>
            <Link to={localizedPath('/web/', lang)}>{t("Páginas web")}</Link>
            <Link to={portfolioPath}>{t("Portafolio")}</Link>
            <a href="#sistema">{t("Cómo funciona")}</a>
            <a href="#paquetes">{t("Precios")}</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="nav-act">
            <div className="language-switch" role="group" aria-label={lang === 'en' ? 'Language' : 'Idioma'}>
              <button type="button" lang="en" aria-label="English" aria-pressed={lang === 'en'} onClick={() => switchLanguage('en')}>EN</button>
              <button type="button" lang="es" aria-label="Español" aria-pressed={lang === 'es'} onClick={() => switchLanguage('es')}>ES</button>
            </div>
            <a
              className="pill pill--fill pill--sm"
              href={externalBookingUrl ?? '#agendar'}
              target={externalBookingUrl ? '_blank' : undefined}
              rel={externalBookingUrl ? 'noopener noreferrer' : undefined}
              onClick={(e) => handlePrimaryBooking(e, pickedId ?? 'general', 'nav')}
            >
              {t("Diagnóstico gratis")}
            </a>
          </div>
          <i className="nav-progress" aria-hidden="true" />
          <MobileMenu
            lang={lang}
            items={[
              { href: servicesPath, label: t('Servicios') },
              { href: '#casos', label: t('Casos') },
              { href: portfolioPath, label: t('Portafolio') },
              { href: '#sistema', label: t('Cómo funciona') },
              { href: '#paquetes', label: t('Precios') },
              { href: '#faq', label: 'FAQ' },
            ]}
            cta={{
              label: t('Diagnóstico gratis'),
              onClick: () => {
                const pkg = pickedId ?? 'general';
                if (externalBookingUrl) {
                  trackScheduleCall({ source_section: 'mobile_nav', package_id: pkg, method: 'booking_link', language: lang });
                  window.open(externalBookingUrl, '_blank', 'noopener,noreferrer');
                } else {
                  setBooking({ open: true, pkg, source: 'mobile_nav' });
                  trackEvent('lead_form_open', { source_section: 'mobile_nav', package_id: pkg, language: lang });
                }
              },
            }}
          />
        </div>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="flight" id="flight" ref={flightRef} data-cinema={cinema ? 'on' : 'off'}>
          <div className="stage">
            <HeroShader />
            <div className="room" id="room" ref={roomRef} aria-hidden="true">
              <div className="box" id="box" ref={boxRef}>
                <div className="face face--top">
                  <span data-fit="w">Sagepoint</span>
                </div>
                <div className="face face--left">
                  <span className="stack2">
                    <b data-fit="d-sm">{t("Tus")}</b>
                    <b data-fit="d">{t("Datos")}</b>
                  </span>
                </div>
                <div className="face face--right">
                  <span className="stack2">
                    <b data-fit="d-sm">{t("Tu")}</b>
                    <b data-fit="d">{t("Contexto")}</b>
                  </span>
                </div>
                <div className="face face--bot">
                  <span data-fit="w-sm">{t("Tú decides")}</span>
                </div>
              </div>
            </div>

            <div className="glow" id="glow" ref={glowRef} aria-hidden="true" />
            <div className="field" id="field" ref={fieldRef} aria-hidden="true">
              {cinema && fieldReady
                ? cards.map((c, i) => (
                    <div
                      className="fly"
                      key={i}
                      ref={(el) => {
                        cardEls.current[i] = el;
                      }}
                    >
                      <img
                        src={c.src}
                        alt=""
                        width={920}
                        height={c.h}
                        decoding="async"
                        fetchPriority="low"
                        loading="lazy"
                      />
                    </div>
                  ))
                : null}
            </div>

            <div className="plate" id="plate" ref={plateRef}>
              <p className="eyebrow">{t("Dashboards y reportes automáticos para pymes")}</p>
              <h1 className="hero-h1">
                {t("Tus ventas, margen y cobros")} <em>{t("en un solo dashboard")}</em>
              </h1>
              <p className="hero-sub">
                {t("Conectamos tus hojas de cálculo, tu CRM y tu sistema contable en un dashboard que se actualiza solo. Trabajo de nivel senior por una fracción de lo que cuesta un analista interno. Primer dashboard en 14 días.")}
              </p>
              <div className="hero-cta">
                <a
                  className="pill pill--fill"
                  href={externalBookingUrl ?? '#agendar'}
                  target={externalBookingUrl ? '_blank' : undefined}
                  rel={externalBookingUrl ? 'noopener noreferrer' : undefined}
                  onClick={(e) => handlePrimaryBooking(e, 'general', 'hero')}
                >
                  {t("Solicitar diagnóstico gratuito")}
                </a>
                <a className="pill pill--ghost" href="#paquetes">
                  {t("Ver precios")}
                </a>
              </div>
              <CtaReassure lang={lang} />
            </div>

            <div className="hero-chips" aria-hidden="true">
              <span className="chip chip--a"><i />{t("Ventas netas")} <b>{lang === 'es' ? 'Q' : '$'}124,500</b> <em>▲ 11.2%</em></span>
              <span className="chip chip--b"><i />{t("Margen bruto")} <b>42.5%</b></span>
              <span className="chip chip--c"><i />{t("Reporte del lunes enviado solo")} <b>7:00 AM</b></span>
              <span className="chip chip--d"><i />{t("Alerta: cuentas vencidas")} <b>{lang === 'es' ? 'Q' : '$'}15,300</b></span>
            </div>

            <div className="cockpit-landing" ref={landingRef}><HeroCockpit lang={lang} /></div>

            <div className="cue" id="cue" ref={cueRef}>
              <span>{t("Baja")}</span>
              <i />
            </div>
          </div>
        </section>

        {/* TICKER / HERRAMIENTAS */}
        <div className="ticker ticker--say" aria-label={t("Herramientas con las que trabajamos")}>
          {/* The row is rendered twice so the -50% translate loops seamlessly. Fragments, not a
              wrapper div: the spans have to stay direct flex children of .ticker-track. */}
          <div className="ticker-track">
            {[0, 1].map((dup) => (
              <React.Fragment key={dup}>
                {STACK.map((item) => (
                  <span className="tq tq--tool" key={item.tool} aria-hidden={dup === 1}>
                    <cite>
                      <b>{t(item.tool)}</b>
                    </cite>
                    <i />
                    <span>{t(item.use)}</span>
                  </span>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>

        <ProofBand lang={lang} />

        <BeforeAfter lang={lang} />

        {/* CASES */}
        <section id="casos">
          <div className="wrap">
            <div className="sec-head" data-rv>
              <div>
                <p className="eyebrow">{t("Nuestro trabajo")}</p>
                <h2 className="sec-title">
                  {t("Lo que hemos")}
                  <br />
                  {t("construido")}
                </h2>
              </div>
              <p className="sec-lede">
                {t("Dashboards, reportes automáticos y sitios web hechos para clientes reales, más una demo con datos de muestra. Aquí van algunos; el resto está en el portafolio.")}
              </p>
            </div>
            <div className="cases">
              <article className="case spot" data-rv>
                <div className="case-top">
                  <div>
                    <div className="case-stat" style={{ color: 'var(--amber)' }}>
                      Demo
                    </div>
                    <div className="case-statl">{t("Datos de muestra")}</div>
                  </div>
                  <span className="tag" style={{ background: 'var(--amber)' }}>
                    {t("Automoción")}
                  </span>
                </div>
                <h3>{t("Cockpit para un grupo de concesionarios (demo)")}</h3>
                <p>
                  {t("Una demo en Power BI para doce concesionarios: ventas contra meta, margen bruto por región e inventario envejecido, con datos de muestra.")}
                </p>
                <div className="ba">
                  <div className="b">
                    <i>✕</i>
                    <span>{t("Un reporte por tienda, armado a mano")}</span>
                  </div>
                  <div className="a">
                    <i>✓</i>
                    <span>{t("Una sola vista para todas las tiendas")}</span>
                  </div>
                </div>
                <div className="chips">
                  <span className="chip">Power BI</span>
                  <span className="chip">SQL &amp; DAX</span>
                  <span className="chip">Python ETL</span>
                </div>
              </article>

              <article className="case spot" data-rv>
                <div className="case-top">
                  <div>
                    <div className="case-stat" style={{ color: 'var(--arc)' }}>
                      33,370
                    </div>
                    <div className="case-statl">{t("filas reconciliadas")}</div>
                  </div>
                  <span className="tag" style={{ background: 'var(--arc)' }}>
                    {t("Operaciones")}
                  </span>
                </div>
                <h3>{t("Operador BPO — reportería de producción")}</h3>
                <p>
                  {t("Un workbook ejecutivo con 33,370 filas de 14 sistemas de telefonía y CRM, con tablas y gráficos semanales para la gerencia.")}
                </p>
                <div className="ba">
                  <div className="b">
                    <i>✕</i>
                    <span>{t("Cada informe semanal armado a mano")}</span>
                  </div>
                  <div className="a">
                    <i>✓</i>
                    <span>{t("Tablas y gráficos que se actualizan juntos")}</span>
                  </div>
                </div>
                <div className="chips">
                  <span className="chip">Apps Script</span>
                  <span className="chip">Looker Studio</span>
                  <span className="chip">{lang === 'en' ? '14 system APIs' : '14 PM APIs'}</span>
                </div>
              </article>
            </div>
            <figure className="tile tile--shot case-shot" data-rv style={{ '--c': 'var(--amber)' } as React.CSSProperties}>
              <img
                src="/assets/img/work-apex-powerbi.webp"
                alt={t("Demo de Power BI con datos de muestra: unidades vendidas, ingreso neto y margen bruto por región")}
                loading="lazy"
                width={900}
                height={507}
              />
              <figcaption className="tile-bar">
                <i />
                <b>{t("Demo de cockpit ejecutivo en Power BI (datos de muestra)")}</b>
              </figcaption>
            </figure>
            <div className="client-strip" data-rv>
              {CLIENT_SITES.map((site) => (
                <a key={site.url} className="client-site" href={site.url} target="_blank" rel="noopener noreferrer">
                  <img src={site.image} alt={`${t("Sitio web de")} ${site.name}`} loading="lazy" width={1280} height={720} />
                  <span className="client-site-bar">
                    <b>{site.name}</b>
                    <em>{t(site.kind)} ↗</em>
                  </span>
                </a>
              ))}
            </div>
            <div className="gal-foot" data-rv>
              <Link className="pill pill--ghost" to={portfolioPath}>
                {t("Ver el portafolio completo")}
              </Link>
            </div>
          </div>
        </section>

        {/* SYSTEM */}
        <section id="sistema">
          <div className="wrap">
            <div className="sec-head" data-rv>
              <div>
                <p className="eyebrow">{t("Cómo funciona")}</p>
                <h2 className="sec-title">
                  {t("Tres pasos,")}
                  <br />
                  {t("cero TI interno")}
                </h2>
              </div>
              <p className="sec-lede">
                {t("Trabajamos con las herramientas que ya usas y una persona revisa cada número antes de que llegue a tu pantalla.")}
              </p>
            </div>
            <DataFlow lang={lang} />
            <div className="steps">
              <article className="step" data-rv>
                <div className="step-n" style={{ '--c': 'var(--mint)' } as React.CSSProperties}>
                  {t("PASO 01")}
                </div>
                <h3>{t("Revisamos tus datos")}</h3>
                <p>
                  {t("Revisamos dónde viven hoy tus números —hojas de cálculo, CRM, sistema contable o ERP, telefonía— y encontramos dónde se pierde la información.")}
                </p>
              </article>
              <article className="step" data-rv>
                <div className="step-n" style={{ '--c': 'var(--arc)' } as React.CSSProperties}>
                  {t("PASO 02")}
                </div>
                <h3>{t("Conectamos y validamos")}</h3>
                <p>
                  {t("Tus datos se cargan solos cada día y pasan por reglas de validación. Una persona revisa todo lo que el sistema marca como dudoso.")}
                </p>
              </article>
              <article className="step" data-rv>
                <div className="step-n" style={{ '--c': 'var(--amber)' } as React.CSSProperties}>
                  {t("PASO 03")}
                </div>
                <h3>{t("Entregamos tu dashboard")}</h3>
                <p>
                  {t("Dashboards que tu equipo entiende sin capacitación de tres semanas, con alertas que llegan a Slack o WhatsApp antes de que el problema crezca.")}
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="calculadora">
          <RoiEstimator lang={lang} onBook={(event, packageId) => openBooking(event, packageId, 'roi_calculator')} />
        </section>

        {/* PACKAGES */}
        <section id="paquetes">
          <div className="wrap">
            <div className="sec-head" data-rv>
              <div>
                <p className="eyebrow">{t("Precios")}</p>
                <h2 className="sec-title">
                  {t("Empieza en pequeño,")}
                  <br />
                  {t("sigue si funciona")}
                </h2>
              </div>
              <p className="sec-lede">
                {lang === 'en' ? 'Every price here is fixed and written into the proposal before any work starts. You can stop after any step and keep what has been built.' : t("Todo empieza con una llamada de diagnóstico gratuita. Si hay encaje, arrancas con una Radiografía de Datos de dos semanas por $750 y después decides si sigues. Alcance, plazo y precio siempre por escrito.")}
              </p>
            </div>

            {lang === 'en' ? (
              <PricingEn cta={packageCta} portfolioPath={portfolioPath} />
            ) : (
            <>
            <div className="plist">
              <p className="lstep">
                <span>{t("Etapa 1")}</span> {t("Primer proyecto")}
              </p>
              <article className="prow prow--lead spot" data-rv>
                <div className="prow-price">
                  <b>$750</b>
                  <span>{t("pago único")}</span>
                </div>
                <div className="prow-body">
                  <h3>{t("Radiografía de Datos")}</h3>
                  <p className="prow-facts">
                    <em>{t("14 días")}</em> · <em>{t("90 minutos")}</em> {t("de tu equipo · NDA antes de tocar un archivo")}
                  </p>
                  <p className="prow-scope">
                    {t("Auditamos dos de tus fuentes y te dejamos un dashboard vivo con hasta ocho KPIs, más un informe de oportunidades priorizadas y una ronda de revisiones. En catorce días sabes qué se puede automatizar y qué no.")}
                  </p>
                  <div className="prow-act">
                    {packageCta('quick-win', 'pill pill--mint')}
                    <span className="prow-note">
                      {t("Se acredita completo al proyecto si contratas en 30 días")}
                    </span>
                  </div>
                </div>
              </article>

              <p className="lstep lstep--mid" data-rv>
                <span>{t("Etapa 2")}</span> {t("Si la radiografía muestra que vale la pena")}
              </p>
              <article className="prow spot" data-rv>
                <div className="prow-price">
                  <b>$2,500</b>
                  <span>{t("desde · por proyecto")}</span>
                </div>
                <div className="prow-body">
                  <h3>
                    {t("Cockpit Ejecutivo")}
                  </h3>
                  <p className="prow-facts">
                    <em>{t("4–6 semanas")}</em> · <em>{t("4 horas")}</em> {t("de tu equipo")}
                  </p>
                  <p className="prow-scope">
                    {t("Hasta cuatro fuentes integradas, hasta tres dashboards ejecutivos y un flujo de reportes automatizado que se lleva más del 75% del tiempo manual. Incluye dos sesiones de capacitación, documentación y dos rondas de revisiones.")}
                  </p>
                  <div className="prow-act">
                    {packageCta('executive', 'pill pill--ghost')}
                    <span className="prow-note">
                      {t("No incluye data warehouse ni modelos a medida")}
                    </span>
                  </div>
                </div>
              </article>

              <article className="prow spot" data-rv>
                <div className="prow-price">
                  <b>$12,000</b>
                  <span>{t("desde · por proyecto")}</span>
                </div>
                <div className="prow-body">
                  <h3>{t("Sala de Control")}</h3>
                  <p className="prow-facts">
                    <em>{t("10–14 semanas")}</em> {t("· alcance cerrado por escrito")}
                  </p>
                  <p className="prow-scope">
                    {t("Para operaciones multi-sistema donde el dato hay que construirlo antes de graficarlo. Data warehouse propio, portal a medida con usuarios y permisos, modelos predictivos dedicados e integraciones con tu CRM o ERP.")}
                  </p>
                  <div className="prow-act">{packageCta('custom', 'pill pill--ghost')}</div>
                </div>
              </article>

              <p className="lstep lstep--mid" data-rv>
                <span>{t("Etapa 3")}</span> {t("Cuando el proyecto termina")}
              </p>
              <article className="prow prow--sm spot" data-rv>
                <div className="prow-price">
                  <b>$300+</b>
                  <span>{t("al mes · tres niveles")}</span>
                </div>
                <div className="prow-body">
                  <h3>{t("Soporte Cercano")}</h3>
                  <p className="prow-scope">
                    {t("Tus dashboards siguen vivos: mantenimiento, ajustes, coaching y WhatsApp prioritario. Prepago anual con dos meses de cortesía. Tres niveles según intensidad; cada uno define sus horas mensuales y no se acumulan.")}
                  </p>
                  <div className="prow-act">{packageCta('retainer', 'pill pill--ghost')}</div>
                </div>
              </article>
            </div>

            <p className="aside" data-rv>
              {t("¿Buscas solo un sitio web o una aplicación, sin la parte de datos? También lo hacemos, aparte de esta escalera —")} <Link to={portfolioPath}>{t("mira el portafolio")}</Link>.
            </p>
            </>
            )}
          </div>
        </section>

        {/* FOUNDER */}
        <section id="fundador">
          <div className="wrap">
            <div className="founder-card" data-rv>
              <div className="founder-identity">
                {FOUNDER_PHOTO ? (
                  <img
                    className="founder-photo"
                    src={FOUNDER_PHOTO}
                    alt={t("Anibal Fuentes, fundador de Sagepoint Analytics")}
                    width={128}
                    height={128}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="founder-monogram" aria-hidden="true">AF</div>
                )}
                <div>
                  <p className="eyebrow">{t("Quién está detrás")}</p>
                  <h2>Anibal Fuentes</h2>
                  <p className="founder-role">{t("Fundador")}</p>
                  <a
                    className="founder-link"
                    href={FOUNDER_LINKEDIN}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('linkedin_click', { source_section: 'founder', language: lang })}
                  >
                    {t("Sagepoint en LinkedIn")} <span aria-hidden="true">↗</span>
                  </a>
                  {/* // TODO(Anibal): 1 línea de trayectoria verificable */}
                </div>
              </div>
              <ul className="founder-facts">
                <li>{t("Está en Ciudad de Guatemala y atiende en horario de oficina de Guatemala.")}</li>
                <li>{t("Bilingüe en inglés y español.")}</li>
                <li>{t("Construye personalmente los dashboards y las automatizaciones con Power BI, Python, Playwright y Google Apps Script.")}</li>
                <li>{t("Trabaja dentro de las cuentas y licencias del cliente.")}</li>
                <li>{t("Firma un NDA antes de tocar cualquier archivo.")}</li>
              </ul>
            </div>
          </div>
        </section>

        <TrustGrid lang={lang} />

        {/* QUOTES */}
        <section id="testimonios">
          <div className="wrap">
            <div className="sec-head" data-rv>
              <div>
                <p className="eyebrow">{t("Testimonios")}</p>
                <h2 className="sec-title">
                  {t("Lo que dice")}
                  <br />
                  {t("una clienta")}
                </h2>
              </div>
              <p className="sec-lede">
                {t("Una cita real de un proyecto entregado.")}
              </p>
            </div>
            <div className="quotes">
              <figure className="quote" data-rv>
                <blockquote>
                  {t("“Tuvo la paciencia de entender nuestras ideas antes de proponer nada. El primer dashboard funcional llegó en menos de 10 días.”")}
                </blockquote>
                <figcaption>
                  <span className="av c">MS</span>
                  <span className="who">
                    Meylin Sic<span>{t("Coordinadora de Proyecto")}</span>
                  </span>
                  <span className="kpi">
                    {t("10 días")}
                    <br />
                    {t("a producción")}
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq">
          <div className="wrap">
            <div className="sec-head" data-rv>
              <div>
                <p className="eyebrow">{t("Preguntas frecuentes")}</p>
                <h2 className="sec-title">
                  {t("Lo que")}
                  <br />
                  {t("más preguntan")}
                </h2>
              </div>
            </div>
            <div className="faq" data-rv>
              <details>
                <summary>{t("¿El diagnóstico inicial realmente es gratuito?")}</summary>
                <p>
                  {t("Sí. Es una videollamada de 30 a 45 minutos donde revisamos tus fuentes de datos y te decimos qué se puede automatizar y qué no. Sales con un diagnóstico escrito aunque no contrates nada.")}
                </p>
              </details>
              <details>
                <summary>{t("¿Necesito un departamento de TI para esto?")}</summary>
                <p>
                  {t("No. Trabajamos con las herramientas que ya tienes —Excel, Google Sheets, tu CRM, tu ERP— y nos integramos como tu equipo de datos externo. Si hace falta infraestructura nueva, lo decimos antes de empezar y va cotizado aparte.")}
                </p>
              </details>
              <details>
                <summary>{t("¿De quién son los datos y los dashboards?")}</summary>
                <p>
                  {t("Tuyos, al 100%. Todo se construye en tus cuentas, con tus licencias. Firmamos NDA antes de tocar cualquier archivo y te entregamos la documentación completa al cierre del proyecto.")}
                </p>
              </details>
              <details>
                <summary>{t("¿Qué pasa si el alcance crece a mitad del proyecto?")}</summary>
                <p>
                  {t("Cada paquete define entregables, plazos y exclusiones por escrito antes de arrancar. Si aparece algo fuera de alcance, se cotiza como adición y decides tú — nunca se factura una sorpresa.")}
                </p>
              </details>
            </div>
          </div>
        </section>

        {/* CLOSER */}
        <section className="closer" id="agendar">
          <HeroShader className="closer-shader" intensity={0.8} />
          <div className="wrap">
            <h2 className="disp closer-disp" data-rv>
              {t("Hablemos")} <em>{t("de tus datos")}</em>
            </h2>
            <p
              className="sec-lede"
              style={{ marginInline: 'auto', textAlign: 'center' }}
              data-rv
            >
              {t("De 30 a 45 minutos, sin compromiso. Traes tus fuentes y te decimos qué se puede automatizar esta misma quincena.")}
            </p>
            <p className="pkg-echo" id="pkgEcho" hidden={!pickedId}>
              {pickedId ? `${t('Diagnóstico para:')} ${t(PACKAGE_NAMES[pickedId])}` : null}
            </p>
            <div className="hero-cta" style={{ marginTop: 30 }} data-rv>
              <a
                className="pill pill--fill"
                href={externalBookingUrl ?? '#agendar'}
                target={externalBookingUrl ? '_blank' : undefined}
                rel={externalBookingUrl ? 'noopener noreferrer' : undefined}
                onClick={(e) => handlePrimaryBooking(e, pickedId ?? 'general', 'closer')}
              >
                {t("Solicitar diagnóstico gratuito")}
              </a>
              {lang === 'en' ? (
                <a className="pill pill--ghost" href="mailto:info@sagepoint-analytics.com">
                  info@sagepoint-analytics.com
                </a>
              ) : null}
              <a
                className="pill pill--ghost"
                href={WA}
                onClick={() => trackWhatsAppClick({ source_section: 'closer', language: lang })}
              >
                {t("Escribir por WhatsApp")}
              </a>
              {lang === 'es' ? (
                <a className="pill pill--ghost" href="mailto:info@sagepoint-analytics.com">
                  info@sagepoint-analytics.com
                </a>
              ) : null}
            </div>
            <ul className="guarantees" data-rv>
              <li>{t("Videollamada de 30–45 min")}</li>
              <li>{t("Diagnóstico escrito aunque no contrates")}</li>
              <li>{t("NDA antes de tocar un archivo")}</li>
              <li>{t("Sin contratos forzosos")}</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="site-foot">
        <div className="wrap">
          <div className="f-grid">
            <div className="f-col f-about">
              <a className="mark" href="#top">
                <i />
                SAGEPOINT
              </a>
              <p>
                {t("Inteligencia de negocios y automatización para empresas en crecimiento. Guatemala y Estados Unidos.")}
              </p>
            </div>
            <nav className="f-col" aria-labelledby="f-servicios">
              <h2 className="f-h" id="f-servicios">
                {t("Servicios")}
              </h2>
              <ul>
                <li>
                  <Link to={lang === 'en' ? '/en/services/small-business-dashboards/' : '/servicios/dashboards-power-bi-guatemala/'}>Dashboards &amp; BI</Link>
                </li>
                <li>
                  <Link to={localizedPath('/web/', lang)}>{t("Páginas web")}</Link>
                </li>
                <li>
                  <Link to={lang === 'en' ? '/en/services/excel-report-automation/' : '/servicios/automatizar-reportes-excel-sheets/'}>{t("Automatización en Excel")}</Link>
                </li>
                {lang === 'en' && (
                  <li>
                    <Link to="/en/services/quickbooks-dashboard/">QuickBooks dashboards</Link>
                  </li>
                )}
                {lang === 'es' && (
                  <li>
                    <Link to="/servicios/pronosticos-ventas-demanda/">{t("Modelos predictivos")}</Link>
                  </li>
                )}
              <li><Link to={lang === 'en' ? '/en/guides/small-business-dashboard-cost/' : '/guias/cuanto-cuesta-dashboard-power-bi-guatemala/'}>{lang === 'en' ? 'Dashboard cost guide' : 'Guía de costos'}</Link></li>
              <li><Link to={servicesPath}>{lang === 'en' ? 'All services' : 'Todos los servicios'}</Link></li>
              </ul>
            </nav>
            <nav className="f-col" aria-labelledby="f-compania">
              <h2 className="f-h" id="f-compania">
                {t("Compañía")}
              </h2>
              <ul>
                <li>
                  <a href="#casos">{t("Casos")}</a>
                </li>
                <li>
                  <Link to={portfolioPath}>{t("Portafolio")}</Link>
                </li>
                <li>
                  <a href="#paquetes">{t("Precios")}</a>
                </li>
                <li>
                  <a href="#faq">FAQ</a>
                </li>
              </ul>
            </nav>
            <nav className="f-col" aria-labelledby="f-contacto">
              <h2 className="f-h" id="f-contacto">
                {t("Contacto")}
              </h2>
              <ul>
                <li>
                  <a href={externalBookingUrl ?? '#agendar'} target={externalBookingUrl ? '_blank' : undefined} rel={externalBookingUrl ? 'noopener noreferrer' : undefined} onClick={(e) => handlePrimaryBooking(e, pickedId ?? 'general', 'footer')}>
                    {t("Solicitar diagnóstico gratuito")}
                  </a>
                </li>
                {lang === 'en' ? (
                  <li>
                    <a href="mailto:info@sagepoint-analytics.com">info@sagepoint-analytics.com</a>
                  </li>
                ) : null}
                <li>
                  <a
                    href={WA}
                    onClick={() => trackWhatsAppClick({ source_section: 'footer', language: lang })}
                  >
                    WhatsApp +502 4046 4716
                  </a>
                </li>
                {lang === 'es' ? (
                  <li>
                    <a href="mailto:info@sagepoint-analytics.com">info@sagepoint-analytics.com</a>
                  </li>
                ) : null}
              </ul>
            </nav>
          </div>
          <div className="f-bot">
            <p>© 2026 Sagepoint Analytics</p>
            <p>{t("Guatemala & Estados Unidos")}</p>
          </div>
        </div>
      </footer>

      <BookingModal
        lang={lang}
        open={booking.open}
        packageId={booking.pkg}
        source={booking.source}
        onClose={() => setBooking((b) => ({ ...b, open: false }))}
      />
      {!booking.open && <WhatsAppButton lang={lang} />}
    </div>
  );
}
