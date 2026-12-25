import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const dist = new URL('../dist/', import.meta.url).pathname;
const site = 'https://www.sagepoint-analytics.com';
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const blocks = [...template.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
const org = blocks[0]['@graph'].find(item => item['@id'] === `${site}/#organization`);
const { hasOfferCatalog, ...organization } = org;
const homeFaq = blocks.find(item => item['@type'] === 'FAQPage');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const getLang = p => (p === '/en' || p.startsWith('/en/')) ? 'en' : (p === '/es' || p.startsWith('/es/') || p.startsWith('/servicios') || p.startsWith('/guias') || p.startsWith('/web')) ? 'es' : 'en';
const paired = path => {
  if (path === '/' || path === '/es/') return [{ lang: 'es', path: '/es/' }, { lang: 'en', path: '/' }, { lang: 'x-default', path: '/' }];
  if (path === '/portfolio/' || path === '/es/portfolio/') return [{ lang: 'es', path: '/es/portfolio/' }, { lang: 'en', path: '/portfolio/' }, { lang: 'x-default', path: '/portfolio/' }];
  if (path === '/web/' || path === '/en/web/') return [{ lang: 'es', path: '/web/' }, { lang: 'en', path: '/en/web/' }, { lang: 'x-default', path: '/web/' }];
  if (path === '/servicios/' || path === '/en/services/') return [{ lang: 'es', path: '/servicios/' }, { lang: 'en', path: '/en/services/' }];
  return [{ lang: getLang(path), path }];
};
organization.image = `${site}/og-en.png`;
// What a pasted link shows: each section has its own picture, taken from its page. The home uses og-en/og-es.
const SHARE = [
  [/\/portfolio\/$/, 'portfolio', { en: 'Sagepoint portfolio: client projects taped on a wall', es: 'Portafolio de Sagepoint: proyectos de clientes pegados en la pared' }],
  [/^\/(en\/)?web\/$/, 'web', { en: 'Sagepoint websites: from a sketch to a site that brings customers', es: 'Páginas web de Sagepoint: del boceto a un sitio que trae clientes' }],
  [/\/(servicios|services)\//, 'services', { en: 'Sagepoint services: a Monday to-do list crossing itself out', es: 'Servicios de Sagepoint: la lista del lunes que se tacha sola' }],
  [/\/(guias|guides)\//, 'guide', { en: 'Two dashboards that look the same and the files behind each one', es: 'Dos dashboards que se ven iguales y los archivos que hay detrás de cada uno' }],
];
const HOME_ALT = {
  en: 'Sagepoint: your sales, margin and cash in one live dashboard',
  es: 'Sagepoint: tus ventas, margen y cobros en un solo dashboard',
};
const share = (path, language) => {
  const own = SHARE.find(([test]) => test.test(path));
  return { image: `${site}/og-${own ? `${own[1]}-` : ''}${language}.${own ? 'jpg' : 'png'}`, alt: (own ? own[2] : HOME_ALT)[language] };
};
// Founder as a Person, so the organization has a named expert behind it (E-E-A-T).
organization.founder = { '@type': 'Person', '@id': `${site}/#founder`, name: 'Anibal Fuentes', jobTitle: 'Founder, senior data analyst', image: `${site}/assets/img/anibal.jpg`, worksFor: { '@id': `${site}/#organization` }, knowsLanguage: ['es', 'en'], address: { '@type': 'PostalAddress', addressLocality: 'Guatemala City', addressCountry: 'GT' } };
// The prerendered hero cannot know the screen. This goes first inside the section and sets the pinned
// layout before the sheet is even parsed, so nothing jumps when React takes over (React replaces the
// whole root, script included). Same condition as ROOMY in leonardo/SheetHero.tsx.
const HERO_LAYOUT = `<script>(function(f){if(matchMedia('(min-width: 900px) and (min-height: 620px)').matches){f.dataset.cinema='on'}})(document.currentScript.parentNode)</script>`;
// Published prices per language. Keep in step with leonardo/PricingEn.tsx (EN) and LeonardoHome.tsx (ES).
const OFFERS = {
  en: [
    ['14-Day Dashboard Pilot', 'Two data sources connected and a working dashboard with up to eight numbers in 14 days. Paid on delivery; if it is not useful, you do not pay.', { price: '750' }],
    ['Executive Cockpit', 'Up to four sources, up to three dashboards and one automated report, with training and documentation. 4 to 6 weeks.', { price: '3900' }],
    ['Control Room', 'For businesses running on several systems: data warehouse, portal with user permissions, forecasting models and CRM or ERP integrations. 10 to 14 weeks.', { priceSpecification: { '@type': 'PriceSpecification', minPrice: '15000', priceCurrency: 'USD' } }],
    ['Ongoing Support', 'Monthly support: checks, fixes, improvements and new reports. Cancel any month.', { priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: '450', priceCurrency: 'USD', unitText: 'MONTH' } }],
  ],
  es: [
    ['Radiografía de Datos', 'Hasta 2 fuentes de datos, un dashboard vivo con hasta 8 KPIs e informe de oportunidades. Entrega en 14 días.', { price: '750' }],
    ['Cockpit Ejecutivo', 'Hasta 4 fuentes integradas, hasta 3 dashboards y un flujo de reportes automatizado, con capacitación y documentación. 4 a 6 semanas.', { priceSpecification: { '@type': 'PriceSpecification', minPrice: '2500', priceCurrency: 'USD' } }],
    ['Sala de Control', 'Para operaciones con varios sistemas: almacén de datos, portal con permisos, pronósticos e integraciones.', { priceSpecification: { '@type': 'PriceSpecification', minPrice: '12000', priceCurrency: 'USD' } }],
    ['Soporte Cercano', 'Soporte mensual: revisiones, ajustes y mejoras. Cancelas cuando quieras.', { priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: '300', priceCurrency: 'USD', unitText: 'MONTH' } }],
  ],
};
const homeOffers = language => ({
  '@type': 'OfferCatalog', '@id': `${site}${language === 'es' ? '/es/' : '/'}#offers`,
  name: language === 'es' ? 'Paquetes de dashboards y automatización' : 'Dashboard and reporting packages',
  itemListElement: OFFERS[language].map(([name, description, price]) => ({
    '@type': 'Offer', name, description, priceCurrency: 'USD', ...price,
    url: `${site}${language === 'es' ? '/es/' : '/'}#paquetes`,
    seller: { '@id': `${site}/#organization` },
    itemOffered: { '@type': 'Service', name, provider: { '@id': `${site}/#organization` } },
  })),
});
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', ssr: { resolve: { externalConditions: ['module-sync', 'node'] } } });
let paths;
try {
  const { renderPage, translateLeo, ALL_ROUTES } = await vite.ssrLoadModule('/scripts/render-pages.tsx');
  const { serviceGraph } = await vite.ssrLoadModule('/leonardo/ServicePage.tsx');
  const { guideGraph } = await vite.ssrLoadModule('/leonardo/GuidePage.tsx');
  const { webContent } = await vite.ssrLoadModule('/components/WebPage.tsx');
  paths = ALL_ROUTES;
  for (const path of paths) {
    const language = getLang(path);
    const url = `${site}${path}`;
    const { markup, meta, service, guide } = renderPage(path);
    const graph = [
      organization,
      { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'Sagepoint Analytics', publisher: { '@id': `${site}/#organization` } },
      { '@type': path.includes('/portfolio/') ? 'CollectionPage' : 'WebPage', '@id': `${url}#webpage`, url, name: meta.title, description: meta.description, inLanguage: language, isPartOf: { '@id': `${site}/#website` }, about: { '@id': `${site}/#organization` } },
    ];
    if (path === '/' || path === '/es/') graph.push(homeOffers(language));
    if (path === '/' || path === '/es/') graph.push({ ...homeFaq, mainEntity: homeFaq.mainEntity.map(q => ({ ...q, name: translateLeo(language, q.name), acceptedAnswer: { ...q.acceptedAnswer, text: translateLeo(language, q.acceptedAnswer.text) } })) });
    if (service) graph.push(...serviceGraph(service));
    if (guide) graph.push(...guideGraph(guide));
    if (path === '/web/' || path === '/en/web/') {
      const web = webContent[language];
      graph.push(
        { '@type': 'Service', name: web.meta.title.split(' | ')[0], description: web.meta.description, serviceType: language === 'es' ? 'Diseño de páginas web' : 'Website design', provider: { '@id': `${site}/#organization` }, areaServed: language === 'es' ? 'GT' : 'US', url },
        { '@type': 'FAQPage', mainEntity: web.faq.items.map(item => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })) },
      );
    }
    if (path.includes('/portfolio/')) graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: language === 'es' ? 'Inicio' : 'Home', item: `${site}${language === 'es' ? '/es/' : '/'}` },
      { '@type': 'ListItem', position: 2, name: language === 'es' ? 'Portafolio' : 'Portfolio', item: url },
    ] });
    if (path === '/servicios/' || path === '/en/services/') graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: language === 'es' ? 'Inicio' : 'Home', item: `${site}${language === 'es' ? '/es/' : '/'}` },
      { '@type': 'ListItem', position: 2, name: language === 'es' ? 'Servicios' : 'Services', item: url },
    ] });
    let html = template
      .replace(/<html lang="[^"]+"/, `<html lang="${language}"`)
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(meta.title)}</title>`)
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
      .replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
      .replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, '');
    for (const [attr, key, value] of [
      ['name', 'description', meta.description], ['property', 'og:title', meta.title],
      ['property', 'og:description', meta.description], ['property', 'og:url', url],
      ['property', 'og:locale', language === 'en' ? 'en_US' : 'es_GT'],
      ['property', 'og:locale:alternate', language === 'en' ? 'es_GT' : 'en_US'],
      ['name', 'twitter:title', meta.title], ['name', 'twitter:description', meta.description],
      ['property', 'og:image', share(path, language).image], ['name', 'twitter:image', share(path, language).image],
      ['property', 'og:image:alt', share(path, language).alt], ['name', 'twitter:image:alt', share(path, language).alt],
    ]) html = html.replace(new RegExp(`<meta\\s+${attr}="${key}"[\\s\\S]*?\\/>`), `<meta ${attr}="${key}" content="${escape(value)}" />`);
    const alternates = paired(path).map(item => `<link rel="alternate" hreflang="${item.lang}" href="${site}${item.path}" />`).join('\n');
    const head = `<link rel="canonical" href="${url}" />\n${alternates}\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')}</script>\n<noscript><style>.leo [data-rv],#root [style*="opacity:0"]{opacity:1!important;transform:none!important}</style></noscript>`;
    html = html.replace('</head>', `${head}\n</head>`).replace('<div id="root"></div>', () => `<div id="root">${markup.replace(/<section[^>]*id="flight"[^>]*>/, tag => tag + HERO_LAYOUT)}</div>`);
    const dir = join(dist, path);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
    console.log(`SEO: rendered ${path}`);
  }
} finally {
  await vite.close();
}
const entries = paths.map(path => `<url><loc>${site}${path}</loc>${paired(path).map(item => `<xhtml:link rel="alternate" hreflang="${item.lang}" href="${site}${item.path}"/>`).join('')}</url>`);
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries.join('\n')}</urlset>`);
