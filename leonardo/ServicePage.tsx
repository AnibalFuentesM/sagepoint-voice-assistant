import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { trackPageView } from '../utils/analytics';
import { SERVICES, type Service } from './servicesData';
import { ServicesLayout, ServiceActions } from './ServicesLayout';
import { STORIES } from './serviceStories';
import { MarkerStroke } from './Marker';
import BookTabs from './BookTabs';
import FixSheet from './FixSheet';
import Sticky from './Sticky';

const SITE = 'https://www.sagepoint-analytics.com';
export function serviceGraph(service: Service) {
  const home = service.lang === 'es' ? '/es/' : '/';
  const hub = service.lang === 'es' ? '/servicios/' : '/en/services/';
  return [
    { '@type': 'Service', name: service.h1, description: service.description, serviceType: service.h1, provider: { '@id': `${SITE}/#organization` }, areaServed: { '@type': 'Country', name: service.lang === 'es' ? 'Guatemala' : 'United States' }, url: `${SITE}${service.path}` },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: service.lang === 'es' ? 'Inicio' : 'Home', item: `${SITE}${home}` },
      { '@type': 'ListItem', position: 2, name: service.lang === 'es' ? 'Servicios' : 'Services', item: `${SITE}${hub}` },
      { '@type': 'ListItem', position: 3, name: service.h1, item: `${SITE}${service.path}` },
    ] },
    { '@type': 'FAQPage', mainEntity: service.faq.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
  ];
}

export default function ServicePage() {
  const { pathname } = useLocation();
  const service = SERVICES.find(item => item.path === (pathname.endsWith('/') ? pathname : `${pathname}/`));
  if (!service) return null;
  return <ServiceContent service={service} />;
}

export function ServiceContent({ service }: { service: Service }) {
  const { lang } = service;
  const home = lang === 'es' ? '/es/' : '/';
  const hub = lang === 'es' ? '/servicios/' : '/en/services/';
  const source = `service_${service.slug}`;
  useDocumentMeta(service.title, service.description, service.path, [{ lang, path: service.path }], serviceGraph(service));
  useEffect(() => { trackPageView(service.path, service.title, lang); }, [service.path, service.title, lang]);
  const es = lang === 'es';
  const story = STORIES[service.slug];
  const [tieA, tieB, tieDiff] = story.tie;
  return <ServicesLayout lang={lang} source={source}>
    <section className="wrap service-hero service-hero--split">
      <div>
        <nav className="service-breadcrumb" aria-label={es ? 'Ruta de navegación' : 'Breadcrumb'}><Link to={home}>{es ? 'Inicio' : 'Home'}</Link><span aria-hidden="true">›</span><Link to={hub}>{es ? 'Servicios' : 'Services'}</Link><span aria-hidden="true">›</span><span aria-current="page">{story.tab}</span></nav>
        <h1>{service.h1}</h1>
        <p className="service-lede">{service.subhead}</p>
        <ServiceActions lang={lang} source={source} />
      </div>
      <FixSheet key={service.slug} story={story} lang={lang} />
    </section>

    <section className="wrap service-section">
      <h2>{es ? '¿Te suena alguna?' : 'Sound familiar?'}</h2>
      <p>{service.problemIntro}</p>
      <ul className="stickies">{service.symptoms.map(item => <Sticky as="li" key={item}>{item}</Sticky>)}</ul>
    </section>

    <section className="wrap service-section service-split">
      <div>
        <h2>{es ? 'Lo que te queda' : 'What you keep'}</h2>
        <p>{service.approach}</p>
      </div>
      <ul className="service-list">{service.deliverables.map((item, i) => <li key={item.title}><MarkerStroke shape="check" delay={i * 160} /><div><h3>{item.title}</h3><p>{item.detail}</p></div></li>)}</ul>
    </section>

    <section className="wrap service-section">
      <h2>{es ? 'Del diagnóstico a la entrega' : 'From free call to handoff'}</h2>
      <ol className="service-steps">{service.process.map((step, i) => <li key={step}><span className="service-step-number">{i + 1}<MarkerStroke shape="circle" delay={i * 320} /></span><p>{step}</p></li>)}</ol>
    </section>

    <section className="wrap service-section service-split service-split--slip">
      <div>
        <h2>{service.proof ? (es ? 'Trabajo comprobable' : 'Work you can inspect') : service.validation?.title}</h2>
        <p>{service.proof ?? service.validation?.detail}</p>
        {service.proof && <Link className="service-text-link" to={`${home}#casos`}>{es ? 'Ver casos publicados →' : 'See published cases →'}</Link>}
      </div>
      <dl className="slip" aria-label={es ? 'Ejemplo de verificación' : 'Sample check'}>
        <div><dt>{tieA[0]}</dt><dd>{tieA[1]}</dd></div>
        <div><dt>{tieB[0]}</dt><dd>{tieB[1]}</dd></div>
        <div className="slip-total"><dt>{tieDiff[0]}</dt><dd><span className="mk-wrap">{tieDiff[1]}<MarkerStroke shape="double" tone="green" delay={500} /></span></dd></div>
        <p>{es ? 'Datos de ejemplo' : 'Sample data'}</p>
      </dl>
    </section>

    <section className="wrap service-section service-split">
      <h2>{es ? 'Cuánto cuesta' : 'What it costs'}</h2>
      <div>
        <p>{service.packageFit}</p>
        <Link className="service-text-link" to={`${home}#paquetes`}>{es ? 'Comparar paquetes →' : 'Compare packages →'}</Link>
      </div>
    </section>

    <section className="wrap service-section service-split">
      <h2>{es ? 'Preguntas frecuentes' : 'Frequently asked questions'}</h2>
      <div>
        <div className="service-faq">{service.faq.map(item => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div>
        {service.slug === 'dashboards-power-bi-guatemala' && <p><Link className="service-text-link" to="/guias/cuanto-cuesta-dashboard-power-bi-guatemala/">Leer la guía: ¿cuánto cuesta un dashboard de Power BI en Guatemala? →</Link></p>}
        {(service.slug === 'small-business-dashboards' || service.slug === 'quickbooks-dashboard') && <p><Link className="service-text-link" to="/en/guides/small-business-dashboard-cost/">Read the guide: how much does a small business dashboard cost? →</Link></p>}
      </div>
    </section>

    <section className="wrap service-section service-split">
      <h2>{es ? 'Las otras hojas' : 'The other sheets'}</h2>
      <ul className="service-index">{SERVICES.filter(item => item.lang === lang && item.slug !== service.slug).map(item => <li key={item.slug}><Link to={item.path}><h3>{item.h1}</h3><span aria-hidden="true">→</span></Link></li>)}</ul>
    </section>

    <section className="wrap service-section service-close"><h2>{es ? 'Conversemos sobre tus datos' : 'Let’s look at your reporting work'}</h2><p>{es ? 'Trae un ejemplo del reporte o proceso actual. Revisaremos fuentes, decisiones y excepciones para proponer un alcance útil.' : 'Bring a current report or workflow example. We will review sources, decisions, and exceptions before proposing a useful scope.'}</p><ServiceActions lang={lang} source={source} /></section>
    <BookTabs lang={lang} />
  </ServicesLayout>;
}
