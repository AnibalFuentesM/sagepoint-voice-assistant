import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer, preview } from 'vite';

let vite, submit, interpret;
const originalFetch = globalThis.fetch;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  ({ submitToGoogleSheet: submit, interpretLeadResponse: interpret } = await vite.ssrLoadModule('/utils/sheetUtils.ts'));
});
after(async () => { globalThis.fetch = originalFetch; await vite?.close(); });

test('only an explicit successful acknowledgement confirms receipt', () => {
  for (const body of ['{"success":true}', '{"status":"success"}']) assert.equal(interpret(body), 'confirmed');
  // Un duplicado es exito para el visitante pero NO una conversion nueva: el backend
  // no escribio una segunda fila, asi que generate_lead no debe volver a dispararse.
  assert.equal(interpret('{"success":true,"duplicate":true}'), 'duplicate');
  for (const body of ['', '<html>Sign in</html>', 'OK', 'null', '[]', '{}', '{"status":"pending"}']) assert.equal(interpret(body), 'unconfirmed');
  for (const body of ['{"success":false}', '{"success":true,"error":"write failed"}', '{"status":"error"}']) assert.equal(interpret(body), false);
});

test('CORS and timeout failures never trigger a second POST', async () => {
  for (const error of [new TypeError('CORS'), new DOMException('Timed out', 'AbortError')]) {
    let calls = 0;
    globalThis.fetch = async () => { calls++; throw error; };
    assert.equal(await submit({ name: 'Test', details: 'Context' }), 'unconfirmed');
    assert.equal(calls, 1);
  }
});

test('HTTP errors and ambiguous 200s stay unconfirmed', async () => {
  for (const response of [new Response('Error', { status: 500 }), new Response('<html>Login</html>')]) {
    globalThis.fetch = async () => response;
    assert.equal(await submit({ name: 'Test' }), 'unconfirmed');
  }
});

test('submission preserves context, attribution and selected package without sending anything externally', async () => {
  for (const packageId of ['general', 'quick-win', 'executive', 'custom', 'retainer']) {
    globalThis.fetch = async (_, options) => {
      assert.equal(options.method, 'POST');
      assert.equal(options.body.get('details'), 'Sales & margin = weekly');
      assert.equal(options.body.get('packageId'), packageId);
      assert.equal(options.body.get('utm_campaign'), 'pilot');
      return new Response('{"success":true}');
    };
    assert.equal(await submit({ details: 'Sales & margin = weekly', packageId, utm_campaign: 'pilot' }), 'confirmed');
  }
});

const routes = [
  ['/', 'en'], ['/es/', 'es'], ['/portfolio/', 'en'], ['/es/portfolio/', 'es'],
  ['/web/', 'es'], ['/en/web/', 'en'], ['/servicios/', 'es'], ['/en/services/', 'en'],
  ['/servicios/dashboards-power-bi-guatemala/', 'es'],
  ['/servicios/automatizar-reportes-excel-sheets/', 'es'],
  ['/servicios/automatizacion-procesos-pymes/', 'es'],
  ['/servicios/integracion-crm-erp-apis/', 'es'],
  ['/servicios/pronosticos-ventas-demanda/', 'es'],
  ['/en/services/small-business-dashboards/', 'en'],
  ['/en/services/excel-report-automation/', 'en'],
  ['/en/services/quickbooks-dashboard/', 'en'],
  ['/en/services/call-center-kpi-dashboards/', 'en'],
  ['/en/services/bpo-client-reporting-automation/', 'en'],
  ['/en/services/contact-center-qa-reporting/', 'en'],
  ['/en/services/contact-center-wfm-reporting/', 'en'],
  ['/guias/cuanto-cuesta-dashboard-power-bi-guatemala/', 'es'],
  ['/en/guides/small-business-dashboard-cost/', 'en'],
];
const site = 'https://www.sagepoint-analytics.com';
const built = path => readFileSync(join('dist', path, 'index.html'), 'utf8');
const graph = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(match => {
  const data = JSON.parse(match[1]);
  return data['@graph'] ?? [data];
});

test('every built route has its own canonical, language, and one h1', () => {
  for (const [path, lang] of routes) {
    const html = built(path);
    assert.match(html, new RegExp(`<html lang="${lang}"`));
    assert.match(html, /<div id="root"><[^>]+/);
    assert.equal([...html.matchAll(/<h1(?:\s|>)/g)].length, 1, path);
    assert.ok(html.includes(`<link rel="canonical" href="${site}${path}"`), path);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/s)?.[1];
    assert.ok(title && title.length <= 60, `${path}: title ${title?.length}`);
    assert.ok(description && description.length <= 155, `${path}: description ${description?.length}`);
    for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(block[1]);
    if (path === '/') assert.ok(html.includes('Book a free call'));
    if (path === '/es/') assert.ok(html.includes('Solicitar diagnóstico gratuito'));
  }
});

test('new landing pages have short metadata and matching structured data', () => {
  for (const [path, lang] of routes.filter(([path]) => path.includes('/servicios/') || path.includes('/services/'))) {
    const html = built(path);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/s)?.[1];
    assert.ok(title && title.length <= 60, `${path}: title ${title?.length}`);
    assert.ok(description && description.length <= 155, `${path}: description ${description?.length}`);
    const items = graph(html);
    assert.ok(items.some(item => item['@type'] === 'BreadcrumbList'), path);
    if (path !== '/servicios/' && path !== '/en/services/') {
      const service = items.find(item => item['@type'] === 'Service');
      const faq = items.find(item => item['@type'] === 'FAQPage');
      assert.equal(service?.url, `${site}${path}`);
      assert.equal(service?.areaServed?.name, lang === 'es' ? 'Guatemala' : 'United States');
      const visible = [...html.matchAll(/<summary>(.*?)<\/summary>/g)].map(match => match[1]);
      assert.deepEqual(faq?.mainEntity.map(item => item.name), visible, path);
      assert.equal(visible.length, 5, path);
      for (const entry of faq.mainEntity) assert.ok(html.includes(`<p>${entry.acceptedAnswer.text}</p>`), `${path}: ${entry.name}`);
    }
  }
});

test('sitemap has all first-wave canonical URLs and paired alternates only', () => {
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls, routes.map(([path]) => `${site}${path}`));
  assert.doesNotMatch(sitemap, /\?lang=|_localized/);
  for (const [path] of routes.filter(([path]) => path.includes('/servicios/') && path !== '/servicios/')) {
    const item = sitemap.match(new RegExp(`<url><loc>${site}${path}</loc>(.*?)<\/url>`))?.[1];
    assert.ok(item?.includes(`hreflang="es" href="${site}${path}"`));
    assert.doesNotMatch(item, /hreflang="en"|x-default/);
  }
});

test('guide has matching visible FAQ and Article, BreadcrumbList, FAQPage schema', () => {
  const path = '/guias/cuanto-cuesta-dashboard-power-bi-guatemala/';
  const html = built(path);
  const items = graph(html);
  for (const type of ['Article', 'BreadcrumbList', 'FAQPage']) assert.ok(items.some(item => item['@type'] === type), type);
  const breadcrumb = items.find(item => item['@type'] === 'BreadcrumbList');
  assert.deepEqual(breadcrumb.itemListElement.map(item => item.name).slice(0, 3), ['Inicio', 'Servicios', 'Dashboards Power BI']);
  const faq = items.find(item => item['@type'] === 'FAQPage');
  assert.deepEqual(faq.mainEntity.map(item => item.name), [...html.matchAll(/<summary>(.*?)<\/summary>/g)].map(match => match[1]));
  for (const entry of faq.mainEntity) assert.ok(html.includes(`<p>${entry.acceptedAnswer.text}</p>`), entry.name);
  assert.ok(html.includes(`<link rel="alternate" hreflang="es" href="${site}${path}"`));
  assert.doesNotMatch(html, /<link rel="alternate" hreflang="en"/);
  assert.ok(built('/servicios/').includes(path));
  assert.ok(built('/servicios/dashboards-power-bi-guatemala/').includes(path));
});

test('English cost guide uses US prices, English breadcrumb and is linked from the hub and home', () => {
  const path = '/en/guides/small-business-dashboard-cost/';
  const html = built(path);
  const items = graph(html);
  for (const type of ['Article', 'BreadcrumbList', 'FAQPage']) assert.ok(items.some(item => item['@type'] === type), type);
  const breadcrumb = items.find(item => item['@type'] === 'BreadcrumbList');
  assert.deepEqual(breadcrumb.itemListElement.map(item => item.name).slice(0, 3), ['Home', 'Services', 'Small business dashboards']);
  const faq = items.find(item => item['@type'] === 'FAQPage');
  assert.deepEqual(faq.mainEntity.map(item => item.name), [...html.matchAll(/<summary>(.*?)<\/summary>/g)].map(match => match[1]));
  assert.match(html, /<html lang="en"/);
  for (const price of ['US$750', 'US$3,900', 'US$15,000', 'US$450']) assert.ok(html.includes(price), price);
  assert.doesNotMatch(html, /US\$2,500|US\$12,000|US\$300/);
  for (const from of ['/en/services/', '/en/services/small-business-dashboards/', '/']) assert.ok(built(from).includes(path), from);
  assert.ok(readFileSync('dist/sitemap.xml', 'utf8').includes(`${site}${path}`));
});

test('English websites page targets the US in dollars; Spanish page keeps quetzales', () => {
  const en = built('/en/web/');
  const es = built('/web/');
  assert.doesNotMatch(en, /\bQ\d{1,2},\d{3}|quetzal|Guatemalan Chamber/);
  for (const text of ['$1,200', '$2,400', 'US dollars', 'Book a free call', 'calendar.google.com']) assert.ok(en.includes(text), text);
  for (const text of ['Q4,500', 'Q8,500', 'quetzales']) assert.ok(es.includes(text), text);
  const faq = graph(en).find(item => item['@type'] === 'FAQPage');
  assert.ok(faq && faq.mainEntity.length >= 5);
  for (const entry of faq.mainEntity) assert.ok(en.includes(entry.acceptedAnswer.text.replaceAll('&', '&amp;').replaceAll("'", '&#x27;')) || en.includes(entry.acceptedAnswer.text), entry.name);
});

test('portfolio and websites pages share the site header with the mobile menu', () => {
  for (const path of ['/portfolio/', '/es/portfolio/', '/web/', '/en/web/']) {
    const html = built(path);
    assert.match(html, /class="mm-toggle"/, path);
    assert.match(html, /class="nav-links"/, path);
  }
  assert.ok(built('/portfolio/').includes('/en/web/'));
});

test('built HTML and JS use path language links', () => {
  for (const [path] of routes) assert.doesNotMatch(built(path), /\?lang=en|_localized/, path);
  for (const entry of readdirSync('dist/assets')) if (entry.endsWith('.js')) {
    assert.doesNotMatch(readFileSync(join('dist/assets', entry), 'utf8'), /\?lang=en|_localized/, entry);
  }
  assert.ok(built('/es/').includes('/servicios/dashboards-power-bi-guatemala/'));
  for (const path of ['/', '/es/']) {
    const html = built(path);
    const faq = graph(html).find(item => item['@type'] === 'FAQPage');
    const visible = [...html.matchAll(/<summary>(.*?)<\/summary>/g)].map(match => match[1]);
    assert.deepEqual(faq.mainEntity.map(item => item.name), visible, path);
  }
  assert.ok(built('/').includes('/en/services/small-business-dashboards/'));
  assert.ok(built('/en/services/').includes('/en/services/call-center-kpi-dashboards/'));
});

test('built home shows no invented results or testimonials and keeps phone examples in the selected language', () => {
  const spanish = readFileSync('dist/es/index.html', 'utf8');
  const english = readFileSync('dist/index.html', 'utf8');
  assert.ok(spanish.includes('+502 5555 5555'), 'Spanish home phone example');
  assert.ok(english.includes('+1 (555) 555-5555'), 'English home phone example');
  for (const [language, html] of [['es', spanish], ['en', english]]) {
    assert.doesNotMatch(html, /Marcus Vance|Maylin|\$420(?:,000|k)|99\.4%|81\.2%|&gt;99%|~81%|6 cifras|Six figures|seis cifras|six-figure|25\+ hours|25 h\/semana|28 (?:h\/semana|horas|hours)/, `${language} home`);
    assert.ok(html.includes('Meylin Sic'), `${language} home keeps the real quote`);
  }
});

test('excluded client material is absent from published text and asset names', () => {
  function inspect(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      assert.doesNotMatch(path, /inboxhealth|medical-billing/i);
      if (entry.isDirectory()) inspect(path);
      else if (/\.(html|js|txt)$/.test(path)) assert.doesNotMatch(readFileSync(path, 'utf8'), /Inbox\s?Health|eClinicalWorks|ECW\b|IBH BPO|Carlos Arenas|medical billing|facturación médica/i, path);
    }
  }
  inspect('dist');
});


test('local production preview serves the matching initial HTML', async () => {
  let server;
  try {
    server = await preview({ preview: { host: '127.0.0.1', port: 4186, strictPort: true } });
  } catch (error) {
    if (error?.code !== 'EPERM') throw error;
    for (const [path, language] of routes) {
      const html = built(path);
      assert.ok(html.includes(`<html lang="${language}"`));
      assert.match(html, /<h1[ >]/);
    }
    return;
  }
  try {
    for (const [path, language] of routes) {
      const response = await originalFetch(`http://127.0.0.1:4186${path}`);
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.ok(html.includes(`<html lang="${language}"`));
      assert.match(html, /<h1[ >]/);
    }
  } finally {
    await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
  }
});

test('hidden hero cockpit does not block the hero buttons on desktop', () => {
  // The cockpit overlays the hero CTAs while it is still transparent; it must let clicks through.
  // The story keeps the cockpit click-through until its numbers have landed (scene 3).
  const css = readFileSync('leonardo/heroStory.css', 'utf8');
  assert.match(css, /\[data-cinema="on"\]:not\(\[data-live="1"\]\) \.leo-cockpit\{pointer-events:none\}/);
  assert.match(css, /\[data-cinema=\"on\"\] :is\(\.st,\.sh-landing\)\{[^}]*pointer-events:none/);
});

test('analytics bootstrap queues gtag Arguments, preserving event name and parameters', async () => {
  const { default: ts } = await import('typescript');
  const { runInNewContext } = await import('node:vm');
  const source = readFileSync('utils/analytics.ts', 'utf8').replaceAll('import.meta.env', 'testEnv');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const context = { exports: {}, window: {}, testEnv: { PROD: true }, document: { createElement: () => ({}), head: { appendChild() {} } } };
  runInNewContext(js, context);
  context.exports.initializeAnalytics();
  context.exports.trackEvent('lead_form_open', { language: 'en' });
  const command = context.window.dataLayer.at(-1);
  assert.equal(Object.prototype.toString.call(command), '[object Arguments]');
  assert.equal(command[0], 'event');
  assert.equal(command[1], 'lead_form_open');
  assert.equal(command[2].language, 'en');
});

test('external booking URL is opt-in, English-only and wired to booking CTAs', async () => {
  const { BOOKING_URL, getEnglishBookingUrl } = await vite.ssrLoadModule('/leonardo/booking.ts');
  // Either unset, or a Google Calendar booking page; never anything else.
  assert.match(BOOKING_URL, /^(|https:\/\/calendar\.google\.com\/calendar\/appointments\/schedules\/[A-Za-z0-9_-]+)$/);
  assert.equal(getEnglishBookingUrl('en'), BOOKING_URL || null);
  assert.equal(getEnglishBookingUrl('es'), null);
  assert.equal(getEnglishBookingUrl('es', 'https://example.com/book'), null);
  assert.equal(getEnglishBookingUrl('en', ' https://example.com/book '), 'https://example.com/book');

  const home = readFileSync('leonardo/LeonardoHome.tsx', 'utf8');
  assert.match(home, /trackScheduleCall\(\{/);
  assert.equal(home.match(/onClick=\{\(e\) => handlePrimaryBooking\(/g)?.length, 3);
  assert.match(home, /onBook=\{\(e\) => handlePrimaryBooking\(e, 'general', 'hero'\)\}/);
  assert.match(home, /href=\{externalBookingUrl \?\? '#agendar'\}[\s\S]*?pickPackage\(id, PACKAGE_NAMES\[id\]\)/);
  assert.match(home, /if \(externalBookingUrl\) \{[\s\S]*?window\.open\(externalBookingUrl/);
});

test('deployment config redirects legacy URLs and serves each prerendered route', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.equal(config.framework, null);
  assert.equal(config.outputDirectory, 'dist');
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(config.routes[0].status, 308);
  assert.equal(config.routes[0].has[0].type, 'host');
  assert.equal(config.routes[0].has[0].value, 'sagepoint-analytics.com');
  const fileIndex = config.routes.findIndex(r => r.handle === 'filesystem');
  for (const [source, target] of [['/', '/'], ['/portfolio/', '/portfolio/'], ['/web/', '/en/web/']]) {
    const route = config.routes.find(r => r.src === `^${source}$` && r.has?.some(h => h.type === 'query' && h.key === 'lang' && h.value === 'en'));
    assert.equal(route?.status, 308);
    assert.equal(route?.headers.Location, target);
  }
  for (const [source, target] of [['/portfolio', '/portfolio/'], ['/web', '/en/web/']]) {
    const route = config.routes.find(r => r.src === `^${source}$` && r.has?.some(h => h.key === 'lang' && h.value === 'en'));
    assert.equal(route?.headers.Location, target);
  }
  for (const [source, target] of [['/en/', '/'], ['/en', '/'], ['/en/portfolio/', '/portfolio/']]) {
    const route = config.routes.find(r => r.src === `^${source}$` && !r.has && r.status === 308);
    assert.equal(route?.status, 308);
    assert.equal(route?.headers.Location, target);
  }
  for (const [path, lang] of routes) {
    const route = config.routes.slice(0, fileIndex).find(r => r.src === `^${path}$` && r.dest);
    assert.equal(route?.dest, `${path}index.html`, path);
    assert.match(built(path), new RegExp(`<html lang="${lang}"`));
    if (path !== '/') {
      const redirect = config.routes.slice(0, fileIndex).find(r => r.src === `^${path.slice(0, -1)}$` && r.status === 308 && !r.has);
      assert.equal(redirect?.headers.Location, path, path);
    }
  }
  assert.equal(config.routes.at(-1).status, 404);
  const cache = path => config.routes.find(r => r.headers?.['Cache-Control'] && new RegExp(r.src).test(path))?.headers['Cache-Control'];
  assert.match(cache('/assets/index-12345678.js'), /immutable/);
  assert.doesNotMatch(cache('/assets/img/project.webp'), /immutable/);
});

test('every ALL_ROUTES path has a Vercel destination rule', async () => {
  const { ALL_ROUTES } = await vite.ssrLoadModule('/leonardo/servicesData.ts');
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  for (const path of ALL_ROUTES) {
    const rule = config.routes.find(route => route.src === `^${path}$` && route.dest);
    assert.equal(rule?.dest, `${path}index.html`, path);
  }
});

test('the websites page shows real client sites and the home no longer undersells the work', () => {
  const web = readFileSync('components/WebPage.tsx', 'utf8');
  assert.match(web, /<ExamplesSection lang=\{lang\} \/>/);
  for (const url of ['https://www.muebles-jks.com/', 'https://plomerosrapid2.com.gt/']) assert.ok(web.includes(url), url);
  const home = readFileSync('leonardo/LeonardoHome.tsx', 'utf8');
  assert.doesNotMatch(home, /Un proyecto de reportería entregado y una demo/);
  assert.match(home, /CLIENT_SITES\.map/);
});

test('Meta Pixel stays off without a real numeric ID and never forwards personal fields', () => {
  const src = readFileSync('utils/analytics.ts', 'utf8');
  assert.match(src, /const PROD_META_PIXEL_ID = '(\d{10,20})?';/);
  assert.match(src, /\^\\d\{10,20\}\$/);
  const allowed = src.match(/for \(const key of \[([^\]]+)\]\)/)[1];
  for (const field of ['name', 'email', 'phone', 'whatsapp', 'details']) assert.ok(!allowed.includes(`'${field}'`), field);
});
