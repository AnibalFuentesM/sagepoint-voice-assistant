import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { legacyEnglishPath, localizedPath } from './utils/i18nRoutes';
import LeonardoHome from './leonardo/LeonardoHome';
import { captureLeadAttribution, initializeAnalytics, initializeMetaPixel } from './utils/analytics';
import './index.css';

// Separate chunk: the portfolio (and its `motion` dependency) is only downloaded
// when someone actually visits /portfolio, keeping the landing page bundle lean.
// The same goes for /web, the paid-traffic destination, and the service pages.
const load = {
  portfolio: () => import('./components/PortfolioPage'),
  web: () => import('./components/WebPage'),
  hub: () => import('./leonardo/ServicesHub'),
  service: () => import('./leonardo/ServicePage'),
  guide: () => import('./leonardo/GuidePage'),
};
type Page = keyof typeof load;
const pages: Record<Page, React.ComponentType> = {
  portfolio: lazy(load.portfolio),
  web: lazy(load.web),
  hub: lazy(load.hub),
  service: lazy(load.service),
  guide: lazy(load.guide),
};
/** The page this address opens on, if it has its own chunk. */
const FIRST_PAGE: [RegExp, Page][] = [
  [/\/portfolio\/?$/, 'portfolio'],
  [/\/web\/?$/, 'web'],
  [/\/(servicios|services)\/?$/, 'hub'],
  [/\/(servicios|services)\/[^/]+\/?$/, 'service'],
  [/\/(guias|guides)\//, 'guide'],
];

initializeAnalytics();
initializeMetaPixel();
captureLeadAttribution();

function LegacyLanguageFallback() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('lang') !== 'en') return;
    params.delete('lang');
    navigate({ pathname: legacyEnglishPath(location.pathname), search: params.toString(), hash: location.hash }, { replace: true });
  }, [location.pathname, location.search, location.hash, navigate]);
  return null;
}

function EnglishRedirect() {
  const location = useLocation();
  const normalized = location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`;
  const target = `${localizedPath(normalized, 'en')}${location.search}${location.hash}`;
  return <Navigate to={target} replace />;
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
const render = () => root.render(
  <React.StrictMode>
    <BrowserRouter>
      <LegacyLanguageFallback />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<LeonardoHome />} />
          <Route path="/es" element={<LeonardoHome />} />
          <Route path="/es/" element={<LeonardoHome />} />
          <Route path="/en" element={<EnglishRedirect />} />
          <Route path="/en/" element={<EnglishRedirect />} />
          <Route path="/web" element={<pages.web />} />
          <Route path="/web/" element={<pages.web />} />
          <Route path="/portfolio" element={<pages.portfolio />} />
          <Route path="/portfolio/" element={<pages.portfolio />} />
          <Route path="/es/portfolio" element={<pages.portfolio />} />
          <Route path="/es/portfolio/" element={<pages.portfolio />} />
          <Route path="/en/web" element={<pages.web />} />
          <Route path="/en/web/" element={<pages.web />} />
          <Route path="/en/portfolio" element={<EnglishRedirect />} />
          <Route path="/en/portfolio/" element={<EnglishRedirect />} />
          <Route path="/servicios" element={<pages.hub />} />
          <Route path="/servicios/" element={<pages.hub />} />
          <Route path="/en/services" element={<pages.hub />} />
          <Route path="/en/services/" element={<pages.hub />} />
          <Route path="/servicios/:slug" element={<pages.service />} />
          <Route path="/servicios/:slug/" element={<pages.service />} />
          <Route path="/en/services/:slug" element={<pages.service />} />
          <Route path="/en/services/:slug/" element={<pages.service />} />
          <Route path="/guias/:slug" element={<pages.guide />} />
          <Route path="/guias/:slug/" element={<pages.guide />} />
          <Route path="/en/guides/:slug" element={<pages.guide />} />
          <Route path="/en/guides/:slug/" element={<pages.guide />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </React.StrictMode>
);

// React replaces the prerendered HTML on its first render, so the chunk of this page has to be here
// before that or the visitor sees the page go blank while it downloads.
const first = FIRST_PAGE.find(([path]) => path.test(window.location.pathname))?.[1];
if (first) load[first]().then((module) => { pages[first] = module.default; }).finally(render);
else render();
