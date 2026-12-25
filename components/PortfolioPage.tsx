import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import WhatsAppButton from './WhatsAppButton';
import { ServicesLayout, ServiceActions } from '../leonardo/ServicesLayout';
import { MarkerNote, MarkerStroke } from '../leonardo/Marker';
import { dragNote } from '../leonardo/dragNote';
import '../leonardo/office.css';
import './portfolio.css';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { getLangFromPath, localizedPath, pairedAlternates } from '../utils/i18nRoutes';
import { trackPageView } from '../utils/analytics';

export type CategoryId = 'all' | 'ai-automation' | 'operations-bi' | 'web-apps' | 'corporate-sites' | 'health-wellness' | 'gastronomy' | 'retail' | 'architecture';

export type Project = {
  id: number;
  categoryId: CategoryId;
  title: string;
  category: string;
  description: string;
  image: string;
  alt: string;
  tall: boolean;
  link: string;
  linkLabel: string;
};

export const portfolioContent = {
  es: {
    meta: {
      title: 'Proyectos de dashboards y automatización | Sagepoint',
      description: 'Dashboards, reportes automatizados, apps y páginas web que hemos hecho para clientes en Guatemala y Estados Unidos, con capturas de cada proyecto.',
    },
    nav: {
      home: 'Inicio',
      portfolio: 'Portafolio',
      contact: 'Agendar diagnóstico',
    },
    hero: {
      title_lead: 'Nuestro portafolio.',
      title_sub: 'Prueba, no promesas.',
      description: 'Dashboards, reportes automatizados, apps y páginas web que hemos hecho para clientes, más un dashboard de demostración con datos de muestra.',
    },
    evidence: [
      { value: 'Python + Playwright', label: 'Automatización de portales con MFA, sesiones y capturas.' },
      { value: '11,327', label: 'Llamadas reconciliadas entre Zendesk Explore y la API.' },
      { value: '33,370', label: 'Filas consolidadas en los reportes operativos de un BPO.' },
      { value: 'Slack + Sheets', label: 'Alertas, registro y seguimiento de procesos operativos.' },
    ],
    filterHeader: {
      title: 'Explora por especialidad.',
      showing: 'Mostrando',
      of: 'de',
      projectsSuffix: 'proyectos',
    },
    categories: {
      all: 'Todos',
      'ai-automation': 'IA & Automatización',
      'operations-bi': 'Operaciones & BI',
      'web-apps': 'Aplicaciones Web',
      'corporate-sites': 'Sitios Corporativos',
      'health-wellness': 'Salud & Bienestar',
      gastronomy: 'Gastronomía',
      retail: 'Comercio & Catálogos',
      architecture: 'Arquitectura en 3D',
    } as Record<CategoryId, string>,
    projects: [
      {
        id: 8,
        categoryId: 'operations-bi' as CategoryId,
        title: 'Zendesk Talk API Reporting',
        category: 'Operaciones & BI',
        description:
          'Flujo de Google Apps Script y Google Sheets conectado a Zendesk Talk para reemplazar exportaciones manuales, refrescar reportes por rango de fechas y reconciliar 11,327 llamadas entre la API y Explore.',
        image: '/projects/zendesk-talk-reporting.jpg',
        alt: 'Dos columnas, API de Zendesk Talk y Zendesk Explore, con el mismo total: 11,327 llamadas',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=Zendesk%20Talk%20API%20Reporting',
        linkLabel: 'Solicitar Caso',
      },
      {
        id: 9,
        categoryId: 'operations-bi' as CategoryId,
        title: 'BPO Production Reporting',
        category: 'Operaciones & BI',
        description:
          'Actualización y estabilización de un libro de Excel ejecutivo con 33,370 filas, 20 meses, 79 semanas de producción, 14 sistemas y sincronización de tablas y gráficos semanales para revisión gerencial.',
        image: '/projects/bpo-production-reporting.jpg',
        alt: 'Catorce hojas de sistemas distintos que llegan a un solo libro con 33,370 filas en orden',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=BPO%20Production%20Reporting',
        linkLabel: 'Solicitar Caso',
      },
      {
        id: 17,
        categoryId: 'architecture' as CategoryId,
        title: 'Domus del Pacífico',
        category: 'Arquitectura en 3D',
        description:
          'Anteproyecto de una casa en Monterrico inspirada en la domus romana. La casa se arma en 3D al bajar por la página, se camina por dentro, y se puede mover la hora del sol, quitar los techos o subir el agua de la calle. Incluye planos a escala, renders y videos.',
        image: '/projects/domus-del-pacifico.jpg',
        alt: 'Patio con piscina, columnas y buganvilia de la casa Domus del Pacífico, visto desde el vestíbulo',
        tall: false,
        link: '/projects/domus-del-pacifico/',
        linkLabel: 'Recorrer la casa',
      },
      {
        id: 11,
        categoryId: 'operations-bi' as CategoryId,
        title: 'Demo: cockpit para concesionarios',
        category: 'Operaciones & BI',
        description:
          'Demo con datos de muestra de un dashboard ejecutivo en Power BI para una red de 12 concesionarios: ventas vs. meta, utilidad bruta por región, mezcla de vehículos eléctricos/híbridos e inventario envejecido, con modelo estelar y medidas DAX documentadas.',
        image: '/projects/apex-auto.jpg',
        alt: 'Demo de dashboard ejecutivo con datos de muestra: ventas, utilidad, mezcla de powertrain e inventario por concesionario',
        tall: false,
        link: '/projects/apex-auto-dashboard.html',
        linkLabel: 'Ver Dashboard',
      },
      {
        id: 12,
        categoryId: 'retail' as CategoryId,
        title: 'JKS Mobiliario para Oficina',
        category: 'Comercio & Catálogos',
        description:
          'Catálogo en línea para un fabricante guatemalteco de muebles de oficina: 70 productos en 12 categorías, carrito de cotización que envía el pedido completo por WhatsApp, páginas listas para Google y un panel donde el cliente publica sus propios productos.',
        image: '/projects/jks-mobiliario.jpg',
        alt: 'Sitio de JKS Mobiliario para Oficina con catálogo y botón de cotización por WhatsApp',
        tall: false,
        link: 'https://www.muebles-jks.com/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 4,
        categoryId: 'web-apps' as CategoryId,
        title: 'In Motion Dance Academy',
        category: 'Aplicaciones Web',
        description:
          'Varios proyectos para la misma academia: catálogo de videos de clases conectado a Google Sheets y Google Drive, prototipo de app de gestión (alumnos, pagos, asistencia con QR y portal para encargados), landing del Festival In Motion y un selector de planes.',
        image: '/projects/inmotion-academia.jpg',
        alt: 'Panel de administración de la app de In Motion Dance Academy con datos de demostración',
        tall: false,
        link: 'https://inmotion-tan.vercel.app/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 13,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'GPPX, S.A.',
        category: 'Sitios Corporativos',
        description:
          'Sitio corporativo para una firma guatemalteca de arquitectura, planificación paramétrica e ingeniería, con animación de entrada a la medida, servicios y portafolio de proyectos.',
        image: '/projects/gppx.jpg',
        alt: 'Página de inicio del sitio de GPPX, firma de arquitectura e ingeniería paramétrica',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=Proyecto%20GPPX',
        linkLabel: 'Solicitar Demo',
      },
      {
        id: 18,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'ADYNCO, S.A.',
        category: 'Sitios Corporativos',
        description:
          'Sitio para una empresa guatemalteca de diseño y construcción: proyectos con filtros por especialidad, un comparador que se arrastra del trazo al render, las cinco etapas de trabajo y solicitud de cotización por formulario o WhatsApp.',
        image: '/projects/adynco.jpg',
        alt: 'Portada del sitio de ADYNCO con el titular Del plano a la obra terminada',
        tall: false,
        link: 'https://adynco-web.vercel.app/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 19,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'Grafi Artes Imprenta',
        category: 'Sitios Corporativos',
        description:
          'Sitio para una imprenta fundada en 2004. Cuenta su historia como un collage de papel rasgado y cinta, muestra desde tarjetas hasta rótulos luminosos en 3D, y arma la solicitud de cotización lista para enviar por WhatsApp.',
        image: '/projects/grafi-artes.jpg',
        alt: 'Portada del sitio de Grafi Artes con fotos pegadas sobre papel rojo',
        tall: false,
        link: 'https://grafiartes-sitio.vercel.app/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 14,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'Plomeros Rapi2',
        category: 'Sitios Corporativos',
        description:
          'Rediseño completo del sitio de una empresa de plomería y electricidad 24 horas: 206 páginas reconstruidas con el diseño nuevo sin perder las que ya estaban en Google, botones de llamada y WhatsApp siempre visibles y una sección de emergencias eléctricas.',
        image: '/projects/plomeros-rapi2.jpg',
        alt: 'Sitio de Plomeros Rapi2 con servicios de calentadores, plomería y electricidad 24 horas',
        tall: false,
        link: 'https://plomerosrapid2.com.gt/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 1,
        categoryId: 'ai-automation' as CategoryId,
        title: 'GravityClaw',
        category: 'IA & Automatización',
        description:
          'Plataforma de IA con bot de Telegram, publicación automática en Facebook e Instagram, generación de cotizaciones en PDF y dashboard de control en tiempo real con Next.js.',
        image: '/projects/gravityclaw.jpg',
        alt: 'Dashboard de la plataforma de IA GravityClaw con métricas en tiempo real',
        tall: true,
        link: '/projects/gravityclaw-report.pdf',
        linkLabel: 'Ver Reporte',
      },
      {
        id: 2,
        categoryId: 'web-apps' as CategoryId,
        title: 'CRM Empresarial',
        category: 'Aplicaciones Web',
        description:
          'CRM full-stack con tablero Kanban, directorio de 98+ clientes y empresas, reportes de asignaciones por agente y automatización de correos con plantillas. Construido con Next.js y TypeScript.',
        image: '/projects/crm.jpg',
        alt: 'Tablero Kanban del CRM empresarial con tarjetas de clientes',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=Demostracion%20CRM%20Empresarial',
        linkLabel: 'Solicitar Demo',
      },
      {
        id: 3,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'Dicoma S.A.',
        category: 'Sitios Corporativos',
        description:
          'Sitio web corporativo para empresa guatemalteca de ingeniería eléctrica y energía solar. Diseño oscuro con sistema de grilla de marca.',
        image: '/projects/dicoma.jpg',
        alt: 'Página de inicio del sitio corporativo de Dicoma S.A., empresa de ingeniería eléctrica',
        tall: false,
        link: '/projects/dicoma.pdf',
        linkLabel: 'Ver Presentación',
      },
      {
        id: 15,
        categoryId: 'health-wellness' as CategoryId,
        title: 'Clínica Psicológica Jardín Interior',
        category: 'Salud & Bienestar',
        description:
          'Sitio web para una clínica psicológica que atiende a niños, adolescentes, adultos y familias, en persona y en línea. Presenta sus servicios y lleva a agendar cita por WhatsApp.',
        image: '/projects/jardin-interior.jpg',
        alt: 'Sitio web de la Clínica Psicológica Jardín Interior con botón para agendar cita',
        tall: false,
        link: 'https://jardin-interior.vercel.app/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 5,
        categoryId: 'health-wellness' as CategoryId,
        title: 'Saludable – Nutricionista Meylin Sic',
        category: 'Salud & Bienestar',
        description:
          'Sitio web para nutricionista guatemalteca. Incluye servicios, precios, horarios, agendamiento de citas y branding completo. Diseño cálido y profesional enfocado en familias.',
        image: '/projects/saludable.jpg',
        alt: 'Sitio web de la nutricionista Meylin Sic con agendamiento de citas',
        tall: false,
        link: 'https://saludable-indol.vercel.app/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 6,
        categoryId: 'gastronomy' as CategoryId,
        title: "Jen's Desserts GT",
        category: 'Gastronomía',
        description:
          'Sitio web para repostería artesanal guatemalteca. Incluye catálogo de especialidades, sección de eventos, pedidos por WhatsApp y diseño premium con identidad de marca propia.',
        image: '/projects/jens-desserts.jpg',
        alt: "Sitio web de la repostería artesanal Jen's Desserts GT con catálogo de postres",
        tall: false,
        link: 'https://jens-desserts.vercel.app/',
        linkLabel: 'Ver Sitio',
      },
      {
        id: 16,
        categoryId: 'retail' as CategoryId,
        title: 'Box Sunshine',
        category: 'Comercio & Catálogos',
        description:
          'Catálogo de regalos para una tienda de desayunos sorpresa, globos y flores, con páginas por categoría, modo oscuro y pedidos directos por WhatsApp.',
        image: '/projects/box-sunshine.jpg',
        alt: 'Catálogo web de Box Sunshine con globos, flores y regalos personalizados',
        tall: false,
        link: 'https://box-sunshine.vercel.app/',
        linkLabel: 'Ver Sitio',
      },
    ],
    cta: {
      title: '¿Quieres un resultado así para tu empresa?',
      description: 'Agenda un diagnóstico gratuito y te diremos exactamente qué paquete encaja con tu negocio.',
      button: 'Agendar diagnóstico gratuito',
    },
    footer: {
      tagline: 'Datos claros, automatización útil y acompañamiento humano para decisiones que sí mueven el negocio.',
      home: 'Inicio',
      portfolio: 'Portfolio',
      rights: `© ${new Date().getFullYear()} Sagepoint Analytics. Todos los derechos reservados.`,
    },
  },

  en: {
    meta: {
      title: 'Dashboard and Automation Projects | Sagepoint',
      description: 'Real dashboards, report automations and websites we have delivered, with screenshots and results. Projects in the United States and Guatemala.',
    },
    nav: {
      home: 'Home',
      portfolio: 'Portfolio',
      contact: 'Book a free call',
    },
    hero: {
      title_lead: 'Our portfolio.',
      title_sub: 'Proof, not promises.',
      description: 'Dashboards, automated reports, apps and websites we have built for clients, plus one dashboard demo with sample data.',
    },
    evidence: [
      { value: 'Python + Playwright', label: 'Portal automation with MFA handling, persistent sessions & screenshots.' },
      { value: '11,327', label: 'Calls reconciled between Zendesk Explore and the API.' },
      { value: '33,370', label: 'Rows consolidated in executive BPO operational reporting.' },
      { value: 'Slack + Sheets', label: 'Alerts, logging, and audit trails for critical operational workflows.' },
    ],
    filterHeader: {
      title: 'Explore by specialty.',
      showing: 'Showing',
      of: 'of',
      projectsSuffix: 'projects',
    },
    categories: {
      all: 'All',
      'ai-automation': 'AI & Automation',
      'operations-bi': 'Operations & BI',
      'web-apps': 'Web Applications',
      'corporate-sites': 'Corporate Sites',
      'health-wellness': 'Health & Wellness',
      gastronomy: 'Food & Hospitality',
      retail: 'Retail & Catalogs',
      architecture: '3D Architecture',
    } as Record<CategoryId, string>,
    projects: [
      {
        id: 8,
        categoryId: 'operations-bi' as CategoryId,
        title: 'Zendesk Talk API Reporting',
        category: 'Operations & BI',
        description:
          'Google Apps Script & Sheets automated pipeline connected to Zendesk Talk REST API, eliminating manual CSV exports and reconciling 11,327 call records against Explore.',
        image: '/projects/zendesk-talk-reporting-en.jpg',
        alt: 'Two columns, Zendesk Talk API and Zendesk Explore, with the same total: 11,327 calls',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=Zendesk%20Talk%20API%20Reporting%20Case%20Study',
        linkLabel: 'Request Case Study',
      },
      {
        id: 9,
        categoryId: 'operations-bi' as CategoryId,
        title: 'BPO Production Reporting',
        category: 'Operations & BI',
        description:
          'Stabilization and overhaul of an executive master workbook with 33,370 rows, 20 months, 79 production weeks, and 14 PM systems with synchronized weekly management KPI charts.',
        image: '/projects/bpo-production-reporting-en.jpg',
        alt: 'Fourteen sheets from different systems feeding one workbook with 33,370 rows in order',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=BPO%20Production%20Reporting%20Case%20Study',
        linkLabel: 'Request Case Study',
      },
      {
        id: 17,
        categoryId: 'architecture' as CategoryId,
        title: 'Domus del Pacífico',
        category: '3D Architecture',
        description:
          'Concept design for a house in Monterrico, Guatemala, modeled on the Roman domus. The house builds itself in 3D as you scroll, you can walk through it, and you can move the sun, lift off the roofs or flood the street. With scale plans, renders and videos. The tour is in Spanish.',
        image: '/projects/domus-del-pacifico.jpg',
        alt: 'Courtyard with pool, columns and bougainvillea of the Domus del Pacífico house, seen from the entrance hall',
        tall: false,
        link: '/projects/domus-del-pacifico/',
        linkLabel: 'Walk the house',
      },
      {
        id: 11,
        categoryId: 'operations-bi' as CategoryId,
        title: 'Demo: Dealer Group Cockpit',
        category: 'Operations & BI',
        description:
          'Demo built on sample data: an executive Power BI dashboard for a 12-dealership network: sales vs. targets, gross margin by region, EV/hybrid powertrain mix, and aging inventory tracking with star-schema DAX models.',
        image: '/projects/apex-auto.jpg',
        alt: 'Executive dashboard demo with sample data: sales, margins, powertrain mix, and dealership inventory',
        tall: false,
        link: '/projects/apex-auto-dashboard.html',
        linkLabel: 'View Dashboard',
      },
      {
        id: 12,
        categoryId: 'retail' as CategoryId,
        title: 'JKS Office Furniture',
        category: 'Retail & Catalogs',
        description:
          'Online catalog for a Guatemalan office furniture maker: 70 products in 12 categories, a quote cart that sends the whole order through WhatsApp, search-ready product pages and an admin panel where the client publishes their own products.',
        image: '/projects/jks-mobiliario.jpg',
        alt: 'JKS office furniture website with product catalog and WhatsApp quote button',
        tall: false,
        link: 'https://www.muebles-jks.com/',
        linkLabel: 'Visit Site',
      },
      {
        id: 4,
        categoryId: 'web-apps' as CategoryId,
        title: 'In Motion Dance Academy',
        category: 'Web Applications',
        description:
          'Several projects for one dance academy: a class video catalog connected to Google Sheets and Google Drive, a management app prototype (students, payments, QR attendance and a parent portal), the Festival In Motion landing page and a plan picker.',
        image: '/projects/inmotion-academia.jpg',
        alt: 'Admin dashboard of the In Motion Dance Academy app with demo data',
        tall: false,
        link: 'https://inmotion-tan.vercel.app/',
        linkLabel: 'Visit Site',
      },
      {
        id: 13,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'GPPX, S.A.',
        category: 'Corporate Sites',
        description:
          'Corporate website for a Guatemalan architecture, parametric planning and engineering firm, with a custom intro animation, services and a project portfolio.',
        image: '/projects/gppx.jpg',
        alt: 'Homepage of the GPPX architecture and parametric engineering firm website',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=GPPX%20Project',
        linkLabel: 'Request Demo',
      },
      {
        id: 18,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'ADYNCO, S.A.',
        category: 'Corporate Sites',
        description:
          'Website for a Guatemalan design and construction firm: projects filtered by specialty, a slider that drags from line drawing to render, their five work stages and quote requests by form or WhatsApp.',
        image: '/projects/adynco.jpg',
        alt: 'ADYNCO homepage with a construction site behind the headline',
        tall: false,
        link: 'https://adynco-web.vercel.app/',
        linkLabel: 'Visit Site',
      },
      {
        id: 19,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'Grafi Artes Print Shop',
        category: 'Corporate Sites',
        description:
          'Website for a print shop founded in 2004. It tells their story as a collage of torn paper and tape, shows work from business cards to lit 3D signs, and writes the quote request so the customer only has to send it on WhatsApp.',
        image: '/projects/grafi-artes.jpg',
        alt: 'Grafi Artes homepage with photos taped over red paper',
        tall: false,
        link: 'https://grafiartes-sitio.vercel.app/',
        linkLabel: 'Visit Site',
      },
      {
        id: 14,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'Plomeros Rapi2',
        category: 'Corporate Sites',
        description:
          'Full redesign for a 24-hour plumbing and electrical company: 206 pages rebuilt in the new design without losing the ones already ranking on Google, call and WhatsApp buttons always in view, and an electrical emergency section.',
        image: '/projects/plomeros-rapi2.jpg',
        alt: 'Plomeros Rapi2 website with water heater, plumbing and 24-hour electrical services',
        tall: false,
        link: 'https://plomerosrapid2.com.gt/',
        linkLabel: 'Visit Site',
      },
      {
        id: 1,
        categoryId: 'ai-automation' as CategoryId,
        title: 'GravityClaw',
        category: 'AI & Automation',
        description:
          'AI operational platform featuring Telegram bot integration, automated social publishing across Meta APIs, dynamic PDF quote generation, and a real-time Next.js command dashboard.',
        image: '/projects/gravityclaw.jpg',
        alt: 'GravityClaw AI platform dashboard with real-time analytics and controls',
        tall: true,
        link: '/projects/gravityclaw-report.pdf',
        linkLabel: 'View Executive Report',
      },
      {
        id: 2,
        categoryId: 'web-apps' as CategoryId,
        title: 'Enterprise CRM Platform',
        category: 'Web Applications',
        description:
          'Full-stack custom CRM with Kanban pipeline, directory of 98+ corporate accounts, agent assignment analytics, and automated templated email dispatch. Built with Next.js and TypeScript.',
        image: '/projects/crm.jpg',
        alt: 'Enterprise CRM Kanban board with client deal cards',
        tall: false,
        link: 'mailto:info@sagepoint-analytics.com?subject=Enterprise%20CRM%20Demo%20Request',
        linkLabel: 'Request Demo',
      },
      {
        id: 3,
        categoryId: 'corporate-sites' as CategoryId,
        title: 'Dicoma S.A.',
        category: 'Corporate Sites',
        description:
          'Corporate web platform for a Guatemalan electrical engineering and solar energy leader. Modern dark aesthetic with custom brand grid system and lead generation funnel.',
        image: '/projects/dicoma.jpg',
        alt: 'Homepage of Dicoma S.A. corporate website, electrical engineering firm',
        tall: false,
        link: '/projects/dicoma.pdf',
        linkLabel: 'View Overview',
      },
      {
        id: 15,
        categoryId: 'health-wellness' as CategoryId,
        title: 'Jardín Interior Psychology Clinic',
        category: 'Health & Wellness',
        description:
          'Website for a psychology clinic serving children, teens, adults and families, in person and online. It presents their services and leads to booking an appointment on WhatsApp.',
        image: '/projects/jardin-interior.jpg',
        alt: 'Jardín Interior psychology clinic website with appointment booking button',
        tall: false,
        link: 'https://jardin-interior.vercel.app/',
        linkLabel: 'Visit Site',
      },
      {
        id: 5,
        categoryId: 'health-wellness' as CategoryId,
        title: 'Saludable – Nutrition Clinic',
        category: 'Health & Wellness',
        description:
          'Clinical website and booking platform for a clinical nutritionist in Guatemala. Includes service tier breakdowns, appointment scheduling, and patient-first branding.',
        image: '/projects/saludable.jpg',
        alt: 'Nutrition clinic website with online appointment scheduling',
        tall: false,
        link: 'https://saludable-indol.vercel.app/',
        linkLabel: 'Visit Site',
      },
      {
        id: 6,
        categoryId: 'gastronomy' as CategoryId,
        title: "Jen's Desserts GT",
        category: 'Food & Hospitality',
        description:
          'E-commerce showcase for a premium artisanal bakery in Guatemala. Features specialty item catalogs, catering/events module, direct WhatsApp checkout, and custom brand identity.',
        image: '/projects/jens-desserts.jpg',
        alt: "Artisanal bakery website for Jen's Desserts GT with pastry catalog",
        tall: false,
        link: 'https://jens-desserts.vercel.app/',
        linkLabel: 'Visit Site',
      },
      {
        id: 16,
        categoryId: 'retail' as CategoryId,
        title: 'Box Sunshine',
        category: 'Retail & Catalogs',
        description:
          'Gift catalog for a surprise breakfast, balloon and flower shop, with category pages, dark mode and direct orders on WhatsApp.',
        image: '/projects/box-sunshine.jpg',
        alt: 'Box Sunshine web catalog with balloons, flowers and custom gifts',
        tall: false,
        link: 'https://box-sunshine.vercel.app/',
        linkLabel: 'Visit Site',
      },
    ],
    cta: {
      title: 'Want measurable results like these for your business?',
      description: 'On a free 30 to 45 minute call we look at your numbers and tell you which package fits, with the price in writing.',
      button: 'Book a free call',
    },
    footer: {
      tagline: 'Clear data, high-impact automation, and human expertise for decisions that drive real revenue.',
      home: 'Home',
      portfolio: 'Portfolio',
      rights: `© ${new Date().getFullYear()} Sagepoint Analytics. All rights reserved.`,
    },
  },
};

/** The one fact worth writing by hand on each print. Always something its description backs up. */
const INK_FACTS: Record<number, { es: string; en: string }> = {
  8: { es: '11,327 llamadas reconciliadas', en: '11,327 calls reconciled' },
  9: { es: '33,370 filas en orden', en: '33,370 rows in order' },
  11: { es: 'demo con datos de muestra', en: 'demo on sample data' },
  12: { es: '70 productos, cotizan por WhatsApp', en: '70 products, quotes on WhatsApp' },
  4: { es: 'cuatro proyectos, una academia', en: 'four projects, one academy' },
  13: { es: 'con entrada animada propia', en: 'with its own intro animation' },
  14: { es: '206 páginas rehechas', en: '206 pages rebuilt' },
  1: { es: 'bot, redes y cotizaciones', en: 'bot, social posts and quotes' },
  2: { es: '98+ clientes en el directorio', en: '98+ accounts in the directory' },
  3: { es: 'ingeniería eléctrica y solar', en: 'electrical and solar' },
  15: { es: 'la cita se pide por WhatsApp', en: 'booking happens on WhatsApp' },
  5: { es: 'precios y citas a la vista', en: 'prices and booking up front' },
  6: { es: 'pedidos directo a WhatsApp', en: 'orders go to WhatsApp' },
  17: { es: 'se camina antes de construirla', en: 'walk it before it is built' },
  18: { es: 'del trazo al render, arrastrando', en: 'drag from drawing to render' },
  19: { es: 'en papel, como su oficio', en: 'made of paper, like their trade' },
  16: { es: 'desayunos, globos y flores', en: 'breakfasts, balloons, flowers' },
};

/** Prints on the wall behind the headline: client sites that are live today. */
const WALL: [number, string][] = [[14, 'Plomeros Rapi2'], [5, 'Saludable'], [12, 'JKS Mobiliario'], [6, "Jen's Desserts"]];

export default function PortfolioPage() {
  const location = useLocation();
  const lang: 'es' | 'en' = getLangFromPath(location.pathname);
  const t = portfolioContent[lang];
  const es = lang === 'es';
  const [activeFilterId, setActiveFilterId] = useState<CategoryId>('all');

  useDocumentMeta(
    t.meta.title,
    t.meta.description,
    localizedPath('/portfolio/', lang),
    pairedAlternates('/portfolio/')
  );

  useEffect(() => {
    trackPageView(localizedPath('/portfolio/', lang), t.meta.title, lang);
  }, [lang, t.meta.title]);

  const projects = t.projects;
  // Only offer filters that have at least one project, in the order the projects appear.
  const categoryKeys: CategoryId[] = ['all', ...Array.from(new Set(projects.map((project) => project.categoryId)))];
  const inCategory = (key: CategoryId) => (key === 'all' ? projects : projects.filter((project) => project.categoryId === key));
  const filteredProjects = inCategory(activeFilterId);
  const external = (link: string) => !link.startsWith('mailto:') && !link.startsWith('/');

  /** The prints slide to their new place where the browser can do it (View Transitions). */
  const filter = (key: CategoryId) => {
    const doc = document as Document & { startViewTransition?: (update: () => void) => unknown };
    if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) setActiveFilterId(key);
    else doc.startViewTransition(() => flushSync(() => setActiveFilterId(key)));
  };

  return (
    <>
      <ServicesLayout lang={lang} source="portfolio" switchPath="/portfolio/">
        <div className="pf">
          <header className="wrap service-hero service-hero--split">
            <div>
              <nav className="service-breadcrumb" aria-label={es ? 'Ruta de navegación' : 'Breadcrumb'}>
                <Link to={localizedPath('/', lang)}>{t.nav.home}</Link>
                <span aria-hidden="true">›</span>
                <span aria-current="page">{t.nav.portfolio}</span>
              </nav>
              <h1>
                {t.hero.title_lead}{' '}
                <span className="mk-wrap">
                  {t.hero.title_sub}
                  <MarkerStroke shape="under" eager delay={900} />
                </span>
              </h1>
              <p className="service-lede">{t.hero.description}</p>
              <ServiceActions lang={lang} source="portfolio_hero" />
            </div>
            <div className="pf-wall" aria-hidden="true">
              {WALL.map(([id, name]) => {
                const project = projects.find((item) => item.id === id)!;
                return (
                  <figure key={id} className="print" onPointerDown={dragNote}>
                    <img src={project.image} alt="" width={1280} height={720} draggable={false} decoding="async" />
                    <figcaption>{name}</figcaption>
                  </figure>
                );
              })}
              <MarkerNote text={es ? 'las cuatro están en línea' : 'all four are live'} eager delay={1700} className="pf-live" />
            </div>
          </header>

          <section id="project-grid" className="wrap service-section">
            <h2>{t.filterHeader.title}</h2>
            <div className="pf-tabs" role="group" aria-label={es ? 'Filtrar proyectos por sector' : 'Filter projects by sector'}>
              {categoryKeys.map((catKey) => (
                <button key={catKey} type="button" onClick={() => filter(catKey)} aria-pressed={activeFilterId === catKey}>
                  {t.categories[catKey]} <small>{inCategory(catKey).length}</small>
                </button>
              ))}
            </div>
            <p className="vh" aria-live="polite">
              {t.filterHeader.showing} {filteredProjects.length} {t.filterHeader.of} {projects.length} {t.filterHeader.projectsSuffix}
            </p>
            <div className="pf-grid">
              {filteredProjects.map((project, index) => (
                <article className="print pf-card" key={project.id} style={{ viewTransitionName: `project-${project.id}` } as React.CSSProperties}>
                  <img src={project.image} alt={project.alt} width={1280} height={720} loading={index < 3 ? 'eager' : 'lazy'} decoding="async" />
                  <MarkerNote text={INK_FACTS[project.id][lang]} tone="green" delay={(index % 3) * 260} />
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <a
                    href={project.link}
                    target={external(project.link) ? '_blank' : undefined}
                    rel={external(project.link) ? 'noopener noreferrer' : undefined}
                  >
                    {project.linkLabel} <span aria-hidden="true">{external(project.link) ? '↗' : '→'}</span>
                    <span className="vh">: {project.title}</span>
                  </a>
                </article>
              ))}
            </div>
          </section>

          <section className="wrap service-section" aria-label={es ? 'Evidencia operativa' : 'Operational evidence'}>
            <ul className="pf-evidence">
              {t.evidence.map((metric) => (
                <li key={metric.value}>
                  <strong>{metric.value}</strong>
                  <span>{metric.label}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="wrap service-section service-close">
            <h2>{t.cta.title}</h2>
            <p>{t.cta.description}</p>
            <ServiceActions lang={lang} source="portfolio_close" />
          </section>
        </div>
      </ServicesLayout>
      <WhatsAppButton lang={lang} />
    </>
  );
}
