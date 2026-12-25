import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { trackPageView } from '../utils/analytics';
import { getLangFromPath, pairedAlternates } from '../utils/i18nRoutes';
import { CONTACT_CENTER_SLUGS, HUBS, SERVICES, type Service } from './servicesData';
import { ServicesLayout, ServiceActions } from './ServicesLayout';
import { STORIES } from './serviceStories';
import BookTabs from './BookTabs';
import MondayList from './MondayList';
import Sticky from './Sticky';

export default function ServicesHub() {
  const { pathname } = useLocation();
  const lang = getLangFromPath(pathname);
  const hub = HUBS[lang];
  useDocumentMeta(hub.title, hub.description, hub.path, pairedAlternates('/servicios/'), [
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: lang === 'es' ? 'Inicio' : 'Home', item: `https://www.sagepoint-analytics.com${lang === 'es' ? '/es/' : '/'}` },
      { '@type': 'ListItem', position: 2, name: lang === 'es' ? 'Servicios' : 'Services', item: `https://www.sagepoint-analytics.com${hub.path}` },
    ] }
  ]);
  useEffect(() => { trackPageView(hub.path, hub.title, lang); }, [hub.path, hub.title, lang]);
  const es = lang === 'es';
  const own = SERVICES.filter(s => s.lang === lang);
  const note = (path: string, quote: string, title: string, text: string, action: string) => <li key={path}>
    <Link to={path}>
      <Sticky>{quote}</Sticky>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="service-text-link">{action} →</span>
    </Link>
  </li>;
  const board = (list: Service[]) => list.map(s => note(s.path, STORIES[s.slug].quote, s.h1, s.subhead, es ? 'Ver cómo se arregla' : 'See how we fix it'));
  const costNote = es
    ? note('/guias/cuanto-cuesta-dashboard-power-bi-guatemala/', '¿Y cuánto me va a costar?', '¿Cuánto cuesta un dashboard de Power BI?', 'Conoce los factores que cambian el alcance, los paquetes publicados y cómo pedir una cotización comparable.', 'Leer la guía de costos')
    : note('/en/guides/small-business-dashboard-cost/', 'And how much will it cost me?', 'How much does a small business dashboard cost?', 'What changes the price, our published US prices, and how to ask for a quote you can compare.', 'Read the cost guide');
  return <ServicesLayout lang={lang} source="services_hub">
    <section className="wrap service-hero service-hero--split">
      <div>
        <nav aria-label={es ? 'Ruta de navegación' : 'Breadcrumb'} className="service-breadcrumb"><Link to={es ? '/es/' : '/'}>{es ? 'Inicio' : 'Home'}</Link><span aria-hidden="true">›</span><span aria-current="page">{es ? 'Servicios' : 'Services'}</span></nav>
        <h1>{hub.h1}</h1>
        <p className="service-lede">{hub.intro}</p>
        <ServiceActions lang={lang} source="services_hub" />
      </div>
      <MondayList lang={lang} />
    </section>
    <section className="wrap service-section"><h2>{es ? '¿Qué nota pegarías tú?' : 'Which note is yours?'}</h2><p>{es ? 'Cada servicio resuelve una de estas. Revisamos tus fuentes y el resultado que esperas antes de recomendar herramienta o paquete, para que quede claro qué construiremos y cómo lo usará tu equipo.' : 'Each service solves one of these. We look at your sources and the result you need before recommending a tool or package, so you know what we will build and how your team will use it.'}</p><ul className={`board${es ? '' : ' board--4'}`}>{board(own.filter(s => !CONTACT_CENTER_SLUGS.includes(s.slug)))}{costNote}</ul></section>
    {!es && <section className="wrap service-section"><h2>For contact centers and BPOs</h2><p>KPI and client reporting for operations that run on ACD, WFM, QA and CRM data.</p><ul className="board board--4">{board(own.filter(s => CONTACT_CENTER_SLUGS.includes(s.slug)))}</ul></section>}
    <section className="wrap service-section service-close"><h2>{es ? '¿No sabes por dónde empezar?' : 'Unsure where to start?'}</h2><p>{es ? 'Cuéntanos qué reporte, decisión o tarea te está consumiendo tiempo. En la llamada gratuita revisamos el contexto y te diremos qué datos hacen falta para acotar una propuesta.' : 'Tell us which report, decision or weekly task is taking too much time. On the free call we look at the context and tell you what data we need to give you a fixed price.'}</p><ServiceActions lang={lang} source="services_hub_close" /></section>
    <BookTabs lang={lang} />
  </ServicesLayout>;
}
