import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SERVICES } from './servicesData';
import { STORIES } from './serviceStories';
import './sheetTabs.css';

/** The services are one workbook: every service is a sheet, one click away at the bottom of the screen (large screens). */
export default function BookTabs({ lang }: { lang: 'es' | 'en' }) {
  const { pathname } = useLocation();
  // Slides in after mount, so the prerendered page does not start with a bar over its text.
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(true), []);
  const here = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const tabs = [
    { path: lang === 'es' ? '/servicios/' : '/en/services/', label: lang === 'es' ? 'Todos' : 'All services' },
    ...SERVICES.filter((s) => s.lang === lang).map((s) => ({ path: s.path, label: STORIES[s.slug].tab })),
  ];
  return (
    <nav className="stabs" aria-label={lang === 'es' ? 'Servicios' : 'Services'} data-open={open ? '' : undefined}>
      <div className="stabs-in">
        {tabs.map(({ path, label }) => (
          <Link key={path} to={path} aria-current={here === path ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
