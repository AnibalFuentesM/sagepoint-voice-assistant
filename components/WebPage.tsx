import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import WhatsAppButton from './WhatsAppButton';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { getLangFromPath, localizedPath, pairedAlternates } from '../utils/i18nRoutes';
import { trackPageView, trackScheduleCall, trackSelectPackage, trackWhatsAppClick } from '../utils/analytics';
import { getEnglishBookingUrl } from '../leonardo/booking';
import { ServicesLayout } from '../leonardo/ServicesLayout';
import { MarkerNote, MarkerStroke } from '../leonardo/Marker';
import SiteStory from '../leonardo/SiteStory';
import '../leonardo/office.css';
import './webPage.css';

const WHATSAPP_PHONE = '50240464716';

export type WebPackageId = 'web-esencial' | 'web-panel' | 'web-custom' | 'web-care' | 'web-general';

/**
 * US website prices (English page). PROPOSED on Nov 10 2026, pending Mariano's approval:
 * change them here and every mention on the page follows.
 */
export const US_WEB_PRICES = {
  essential: '$1,200',
  dashboard: '$2,400',
  custom: '$4,500',
  care: '$75 / $150 / $250',
  renewal: '$150',
};

/**
 * Two audiences on purpose. Spanish (/web/) is aimed at Guatemalan SMBs and quotes
 * quetzales, like every local competitor that publishes pricing. English (/en/web/)
 * is aimed at US small businesses: US dollars, "Book a free call" as the action and
 * no Guatemala-only statistics.
 */
export const webContent = {
  es: {
    meta: {
      title: 'Páginas web con panel de clientes | Sagepoint',
      description:
        'Páginas web para negocios en Guatemala con dominio, hosting, WhatsApp y un panel para medir visitas y contactos. Precio y plazo definidos.',
    },
    nav: {
      home: 'Inicio',
      web: 'Páginas web',
      portfolio: 'Portfolio',
      contact: 'Contáctanos',
    },
    hero: {
      eyebrow: 'Páginas web con panel de clientes · Guatemala',
      title_lead: 'Ya tienes Facebook.',
      title_sub: 'Te falta lo que cierra la venta.',
      description:
        'En Guatemala, 61% de los compradores en línea cerró su última compra en una página web y solo 14% en redes sociales. Te armamos el sitio con dominio, hosting y WhatsApp, y te dejamos un panel donde ves cuántos clientes entraron y de dónde vinieron.',
      cta_primary: 'Ver paquetes y precios',
      cta_whatsapp: 'Escríbenos por WhatsApp',
      proof: [
        'Entrega desde 7 días hábiles',
        'Precio cerrado en quetzales',
        'El dominio queda a tu nombre',
      ],
      card: {
        label: 'Panel de clientes · vista de ejemplo',
        updated: 'Actualizado hace 4 min',
        rows: [
          { label: 'Visitas este mes', value: '1,284', delta: '+18%' },
          { label: 'Mensajes de WhatsApp', value: '73', delta: '+31%' },
          { label: 'De búsqueda en Google', value: '46%', delta: '' },
          { label: 'De Facebook e Instagram', value: '38%', delta: '' },
        ],
        note: 'Números de ejemplo. Tu panel se arma con los datos reales de tu sitio.',
      },
    },
    proof: {
      eyebrow: 'El dato que cambió el juego',
      title: 'En dos años, la compra se mudó a la web.',
      description:
        'Esto no es opinión nuestra. Es el 7º Estudio Nacional de Comercio Electrónico de la Cámara de Comercio de Guatemala: dónde el guatemalteco cerró su última compra.',
      col_2024: '2024',
      col_2026: '2026',
      rows: [
        { label: 'Página web propia', a: 36, b: 61, tone: 'up' as const },
        { label: 'Redes sociales', a: 26, b: 14, tone: 'down' as const },
        { label: 'App de la marca', a: 20, b: 8, tone: 'down' as const },
      ],
      source:
        'Fuente: 7º Estudio Nacional de Comercio Electrónico, Cámara de Comercio de Guatemala (2026). 748 encuestas en línea y 66 empresas. Web propia suma móvil (38%) y escritorio (23%).',
      kicker: 'Tu cliente ya no cierra la compra donde lo estás esperando.',
    },
    diff: {
      eyebrow: 'Lo que nadie más te da',
      title: 'Todos te venden una página. Nosotros te decimos si está funcionando.',
      description:
        'Somos una consultora de analítica que también construye sitios, no una agencia de diseño que aprendió a poner gráficas. El panel no es un extra: es la razón de contratarnos.',
      items: [
        {
          title: 'Cuántas visitas y de dónde',
          desc: 'Google, Facebook, Instagram, WhatsApp o alguien que escribió tu dirección. Sabes qué canal te está trayendo gente de verdad.',
        },
        {
          title: 'Cuántos escribieron',
          desc: 'Cada clic al botón de WhatsApp y cada formulario enviado queda contado, con la página desde donde salió.',
        },
        {
          title: 'Qué página convierte y cuál no',
          desc: 'Si tu página de servicios recibe 400 visitas y genera 2 mensajes, hay algo que arreglar. El panel te lo muestra.',
        },
        {
          title: 'Reporte mensual a tu correo',
          desc: 'Un resumen en español, sin jerga, con lo que cambió respecto al mes anterior y qué recomendamos hacer.',
        },
      ],
    },
    always: {
      title: 'Esto va incluido en todos los paquetes',
      items: [
        'El dominio y el hosting quedan a tu nombre, no al nuestro',
        'Certificado SSL y correo con tu propio dominio',
        'Diseñado primero para celular (75% de las compras en Guatemala son móviles)',
        'Carga en menos de 2.5 segundos en datos móviles',
        'Botón de WhatsApp con mensaje preescrito según la página',
        'Precio cerrado y por escrito antes de empezar',
      ],
    },
    packages: {
      eyebrow: 'Paquetes y precios',
      title: 'Precio cerrado, plazo definido, en quetzales.',
      description:
        'Sin “depende”, sin cotizaciones infladas y sin amarrarte el dominio. Lo que ves es lo que cuesta.',
      timeline_label: 'Entrega',
      excludes_label: 'No incluye',
      cards: [
        {
          id: 'web-esencial' as WebPackageId,
          title: 'Esencial',
          price: 'Q4,500',
          period: 'pago único',
          timeline: '7 días hábiles',
          desc: 'Para el negocio que necesita existir en Google y dejar de perder al cliente que busca precio.',
          features: [
            'Sitio de 1 a 3 páginas con diseño a medida',
            'Dominio y hosting del primer año incluidos',
            'WhatsApp y formulario de contacto conectados',
            'Optimizado para celular y para búsquedas en Google',
            'Panel básico: visitas y mensajes recibidos',
            '1 ronda de cambios',
          ],
          excludes: 'Tienda en línea, blog y versión en inglés.',
          cta: 'Empezar con el Esencial',
        },
        {
          id: 'web-panel' as WebPackageId,
          title: 'Sitio + Panel de Clientes',
          price: 'Q8,500',
          period: 'pago único',
          timeline: '14 días hábiles',
          tag: 'Más popular',
          desc: 'El paquete completo: el sitio que vende y el panel que te dice si está vendiendo.',
          features: [
            'Sitio de 4 a 6 páginas con diseño a medida',
            'Todo lo del paquete Esencial',
            'Panel de clientes completo: visitas, origen, conversaciones y conversión por página',
            'Perfil de Empresa en Google configurado (SEO local)',
            'Catálogo o galería de hasta 30 productos o servicios',
            '1 sesión de capacitación para tu equipo',
            '2 rondas de cambios',
          ],
          excludes: 'Pasarela de pago en línea e integración con inventario.',
          cta: 'Quiero el sitio con panel',
        },
        {
          id: 'web-custom' as WebPackageId,
          title: 'Tienda o A Medida',
          pricePrefix: 'desde',
          price: 'Q15,000',
          period: 'según alcance',
          timeline: '4 a 6 semanas',
          desc: 'Para vender en línea, conectar con tus sistemas o atender clientes en dos idiomas.',
          features: [
            'Tienda en línea con pagos en línea',
            'Integraciones con facturación, inventario o CRM',
            'Sitio bilingüe español e inglés',
            'Panel conectado a tus datos de venta reales',
            'Alcance y precio definidos en cotización formal',
          ],
          excludes: '',
          cta: 'Cotizar mi proyecto',
        },
      ],
      care: {
        id: 'web-care' as WebPackageId,
        tag: 'Add-on mensual',
        title: 'Mantenimiento',
        price: 'Q450 / Q900 / Q1,500',
        period: 'al mes',
        desc: 'Hosting y dominio, respaldos, cambios de contenido, el reporte mensual del panel y WhatsApp prioritario. Los tres niveles se diferencian por cantidad de cambios al mes.',
        cta: 'Agregar mantenimiento',
      },
      renewal:
        'Después del primer año, dominio y hosting cuestan alrededor de Q1,200 al año si lo manejas tú. Te lo decimos desde el principio para que no sea sorpresa.',
      payment: 'Pago en dos partes: 50% para empezar y 50% contra entrega.',
    },
    compare: {
      eyebrow: 'Comparación honesta',
      title: '¿Y si mejor uso Wix o me quedo solo en Facebook?',
      description:
        'Son opciones legítimas y para algunos negocios son la correcta. Esta es la comparación sin maquillaje.',
      headers: ['', 'Solo Facebook', 'Wix o Shopify (tú lo armas)', 'Sagepoint'],
      rows: [
        { label: 'Costo del primer año', a: 'Q0', b: '~Q3,600 al año', c: 'Q4,500–8,500 una vez' },
        { label: 'Tu tiempo invertido', a: 'Constante', b: '20 a 40 horas', c: '2 reuniones' },
        { label: 'Aparece en búsquedas de Google', a: 'no', b: 'si lo configuras', c: 'yes' },
        { label: 'Te dice cuántos clientes entraron', a: 'no', b: 'parcial', c: 'yes' },
        { label: 'El dominio es tuyo', a: 'no aplica', b: 'yes', c: 'yes' },
        { label: 'Sigues necesitando Facebook', a: '—', b: 'yes', c: 'yes' },
      ],
      kicker:
        'Un sitio propio no reemplaza tus redes: hace que el tráfico que ya generas termine en una venta en vez de en un comentario sin responder.',
    },
    process: {
      eyebrow: 'Cómo trabajamos',
      title: 'Cuatro pasos, sin misterio.',
      steps: [
        { n: '01', title: 'Llamada de 20 minutos', desc: 'Vemos tu negocio, qué vendes y a quién. Sin costo y sin compromiso.' },
        { n: '02', title: 'Propuesta con precio cerrado', desc: 'Te mandamos por escrito qué incluye, cuánto cuesta y cuándo se entrega.' },
        { n: '03', title: 'Construcción', desc: 'Nos das textos, fotos y logo. Nosotros hacemos el resto y te mostramos avances.' },
        { n: '04', title: 'Entrega y capacitación', desc: 'Sitio en línea, panel funcionando y tu equipo capacitado para actualizarlo.' },
      ],
    },
    faq: {
      eyebrow: 'Preguntas frecuentes',
      title: 'Lo que nos preguntan antes de decidir.',
      items: [
        {
          q: '¿Por qué Q8,500 si hay quien lo hace en Q1,350?',
          a: 'Porque no es el mismo producto. En Q1,350 recibes una plantilla con tu logo encima, y en muchos casos el dominio queda a nombre del proveedor. Nuestro precio incluye diseño a medida, SEO local configurado y el panel de clientes, que ningún proveedor en Guatemala está ofreciendo hoy. Si tu presupuesto real es Q1,350, contratar la plantilla es una decisión correcta y te lo vamos a decir en la llamada.',
        },
        {
          q: '¿El dominio y el hosting quedan a mi nombre?',
          a: 'Sí, siempre. La cuenta del dominio y la del hosting se crean con tu correo y tu nombre. Si mañana quieres irte con otro proveedor, te llevas todo sin pedirnos permiso.',
        },
        {
          q: '¿Cuánto cuesta mantenerlo después del primer año?',
          a: 'Alrededor de Q1,200 al año entre dominio y hosting si lo administras tú. Si prefieres no ocuparte, el add-on de Mantenimiento arranca en Q450 al mes e incluye respaldos, cambios de contenido y el reporte del panel.',
        },
        {
          q: 'Ya tengo página web. ¿Me sirve algo de esto?',
          a: 'Probablemente el panel. Revisamos tu sitio actual sin costo y te decimos con honestidad si vale la pena rehacerlo o si con instrumentarlo y arreglar dos o tres cosas es suficiente.',
        },
        {
          q: '¿Trabajan fuera de la capital?',
          a: 'Sí. Todo el proceso es remoto, así que atendemos igual en Quetzaltenango, Antigua, Escuintla, Cobán o Petén. También trabajamos con clientes en Estados Unidos en español o inglés.',
        },
        {
          q: '¿Tengo que dejar Facebook?',
          a: 'No, y sería un error. Facebook te sigue trayendo gente; el sitio es donde esa gente encuentra precio, catálogo y un botón para escribirte. El panel además te muestra cuánto de tu tráfico viene de tus redes, que es la mejor forma de saber si vale la pena la pauta.',
        },
        {
          q: '¿Puedo pagar en partes?',
          a: 'Sí: 50% para arrancar y 50% contra entrega. Sin intereses y sin contrato de permanencia.',
        },
      ],
    },
    cta: {
      eyebrow: 'Siguiente paso',
      title: 'Veinte minutos y sabes si te conviene.',
      description:
        'Escríbenos por WhatsApp y te decimos qué necesita tu negocio, cuánto costaría y en cuánto tiempo. Si la respuesta honesta es que todavía no lo necesitas, también te la damos.',
      whatsapp: 'Escribir por WhatsApp',
      email: 'Escribir un correo',
    },
    footer: {
      tagline: 'Sistemas útiles, evidencia visible y decisiones con contexto humano.',
      home: 'Inicio',
      web: 'Páginas web',
      portfolio: 'Portfolio',
      rights: '© 2026 Sagepoint Analytics. Guatemala y Estados Unidos.',
    },
    wa_messages: {
      'web-general': 'Hola, vi la página de sitios web y me interesa saber más.',
      'web-esencial': 'Hola, me interesa el paquete Esencial de Q4,500 para mi página web.',
      'web-panel': 'Hola, me interesa el paquete Sitio + Panel de Clientes de Q8,500.',
      'web-custom': 'Hola, necesito una tienda en línea o un sitio a medida. ¿Me pueden cotizar?',
      'web-care': 'Hola, me interesa el mantenimiento mensual para mi sitio web.',
    } as Record<WebPackageId, string>,
  },

  en: {
    meta: {
      title: 'Small Business Websites with a Dashboard | Sagepoint',
      description:
        'Small business websites with domain, hosting and a dashboard that shows visits and leads. Live in 7 business days, fixed price in US dollars.',
    },
    nav: {
      home: 'Home',
      web: 'Websites',
      portfolio: 'Portfolio',
      contact: 'Book a free call',
    },
    hero: {
      eyebrow: 'Websites with a customer dashboard · US small businesses',
      title_lead: 'A website that brings customers,',
      title_sub: 'and tells you if it is working.',
      description:
        'Most small business websites get built and then nobody knows whether they work. We build yours with domain, hosting and contact buttons included, and hand you a dashboard that shows how many people visited, where they came from and how many contacted you.',
      cta_primary: 'See packages and pricing',
      cta_whatsapp: 'Book a free call',
      proof: ['Live in 7 business days', 'Fixed price in US dollars', 'The domain stays in your name'],
      card: {
        label: 'Customer dashboard · sample view',
        updated: 'Updated 4 min ago',
        rows: [
          { label: 'Visits this month', value: '1,284', delta: '+18%' },
          { label: 'Calls and messages', value: '73', delta: '+31%' },
          { label: 'From Google search', value: '46%', delta: '' },
          { label: 'From Facebook and Instagram', value: '38%', delta: '' },
        ],
        note: 'Sample numbers. Your dashboard is built from your own site data.',
      },
    },
    /** The Spanish page shows a Guatemalan e-commerce study here. There is no verified US equivalent, so the English page skips the section. */
    proof: null,
    diff: {
      eyebrow: 'What nobody else gives you',
      title: 'Everyone sells you a website. We tell you whether it works.',
      description:
        'We are an analytics firm that also builds sites, not a design agency that learned to add charts. The dashboard is not an extra: it is the reason to hire us.',
      items: [
        {
          title: 'How many visits and from where',
          desc: 'Google, Facebook, Instagram or someone typing your address. You know which channel actually brings people.',
        },
        {
          title: 'How many people contacted you',
          desc: 'Every tap on your phone number and every form submission is counted, along with the page it came from.',
        },
        {
          title: 'Which page converts and which does not',
          desc: 'If your services page gets 400 visits and produces 2 messages, something needs fixing. The dashboard shows it.',
        },
        {
          title: 'Monthly report to your inbox',
          desc: 'A plain-language summary of what changed since last month and what we recommend doing about it.',
        },
      ],
    },
    always: {
      title: 'Included in every package',
      items: [
        'Domain and hosting stay in your name, not ours',
        'SSL certificate and email on your own domain',
        'Mobile-first design',
        'Loads in under 2.5 seconds on mobile data',
        'Click-to-call button and contact form on every page',
        'Fixed price in writing before we start',
      ],
    },
    packages: {
      eyebrow: 'Packages and pricing',
      title: 'Fixed price, defined timeline, in US dollars.',
      description: 'No "it depends", no inflated quotes and no holding your domain hostage.',
      timeline_label: 'Delivery',
      excludes_label: 'Not included',
      cards: [
        {
          id: 'web-esencial' as WebPackageId,
          title: 'Essential',
          price: US_WEB_PRICES.essential,
          period: 'one-time',
          timeline: '7 business days',
          desc: 'For the business that needs to show up on Google and stop losing the customer who is comparing options.',
          features: [
            '1 to 3 page site with custom design',
            'First year of domain and hosting included',
            'Click-to-call button and contact form connected',
            'Optimized for mobile and Google search',
            'Basic dashboard: visits and contacts received',
            '1 round of revisions',
          ],
          excludes: 'Online store, blog and Spanish version.',
          cta: 'Start with Essential',
        },
        {
          id: 'web-panel' as WebPackageId,
          title: 'Site + Customer Dashboard',
          price: US_WEB_PRICES.dashboard,
          period: 'one-time',
          timeline: '14 business days',
          tag: 'Most popular',
          desc: 'The full package: the site that sells and the dashboard that tells you whether it is selling.',
          features: [
            '4 to 6 page site with custom design',
            'Everything in Essential',
            'Full customer dashboard: visits, sources, contacts and per-page conversion',
            'Google Business Profile configured (local SEO)',
            'Catalog or gallery of up to 30 products or services',
            '1 training session for your team',
            '2 rounds of revisions',
          ],
          excludes: 'Online payments and inventory integration.',
          cta: 'I want the site with dashboard',
        },
        {
          id: 'web-custom' as WebPackageId,
          title: 'Store or Custom',
          pricePrefix: 'from',
          price: US_WEB_PRICES.custom,
          period: 'by scope',
          timeline: '4 to 6 weeks',
          desc: 'To sell online, connect to your systems or serve customers in two languages.',
          features: [
            'Online store with online payments',
            'Integrations with billing, inventory or CRM',
            'Bilingual English and Spanish site',
            'Dashboard connected to your real sales data',
            'Scope and price defined in a written quote',
          ],
          excludes: '',
          cta: 'Quote my project',
        },
      ],
      care: {
        id: 'web-care' as WebPackageId,
        tag: 'Monthly add-on',
        title: 'Maintenance',
        price: US_WEB_PRICES.care,
        period: 'per month',
        desc: 'Hosting and domain, backups, content changes, the monthly dashboard report and priority replies. The three tiers differ by number of monthly changes.',
        cta: 'Add maintenance',
      },
      renewal:
        `After the first year, domain and hosting cost around ${US_WEB_PRICES.renewal} per year if you manage them yourself. We tell you upfront so it is never a surprise.`,
      payment: 'Paid in two parts: 50% to start and 50% on delivery.',
    },
    compare: {
      eyebrow: 'Honest comparison',
      title: 'What about Wix, or just staying on Facebook?',
      description: 'Both are legitimate, and for some businesses they are the right call. Here is the comparison without makeup.',
      headers: ['', 'Facebook only', 'Wix or Squarespace (DIY)', 'Sagepoint'],
      rows: [
        { label: 'First year cost', a: '$0', b: 'A monthly plan, every year', c: `${US_WEB_PRICES.essential}–${US_WEB_PRICES.dashboard.replace('$', '')} once` },
        { label: 'Your time invested', a: 'Constant', b: '20 to 40 hours', c: '2 meetings' },
        { label: 'Shows up in Google search', a: 'no', b: 'if you configure it', c: 'yes' },
        { label: 'Tells you how many customers came in', a: 'no', b: 'partial', c: 'yes' },
        { label: 'You own the domain', a: 'n/a', b: 'yes', c: 'yes' },
        { label: 'You still need Facebook', a: '—', b: 'yes', c: 'yes' },
      ],
      kicker:
        'Your own site does not replace social media: it makes the traffic you already generate end in a sale instead of an unanswered comment.',
    },
    process: {
      eyebrow: 'How we work',
      title: 'Four steps, no mystery.',
      steps: [
        { n: '01', title: 'Free call', desc: 'We look at your business, what you sell and to whom. No commitment.' },
        { n: '02', title: 'Proposal with fixed price', desc: 'You get in writing what is included, what it costs and when it ships.' },
        { n: '03', title: 'Build', desc: 'You give us copy, photos and logo. We do the rest and show you progress.' },
        { n: '04', title: 'Delivery and training', desc: 'Site live, dashboard running and your team trained to update it.' },
      ],
    },
    faq: {
      eyebrow: 'Frequently asked',
      title: 'What people ask before deciding.',
      items: [
        {
          q: `Why ${US_WEB_PRICES.dashboard} when a template site costs a few hundred dollars?`,
          a: 'Because it is not the same product. A template gives you a standard layout with your logo on it, and you set up the rest yourself. Our price includes custom design, your Google Business Profile configured and the customer dashboard that shows whether the site brings you customers. If a template is all your business needs right now, we will tell you so on the call.',
        },
        {
          q: 'Do the domain and hosting stay in my name?',
          a: 'Always. Both accounts are created with your email and your name. If you want to move to another provider tomorrow, you take everything without asking us.',
        },
        {
          q: 'What does it cost to keep after the first year?',
          a: `Around ${US_WEB_PRICES.renewal} per year for domain and hosting if you manage it. If you would rather not, the Maintenance add-on starts at ${US_WEB_PRICES.care.split(' / ')[0]} per month and includes backups, content changes and the dashboard report.`,
        },
        {
          q: 'I already have a website. Is any of this useful?',
          a: 'Probably the dashboard. We review your current site at no cost and tell you honestly whether it is worth rebuilding or whether adding tracking and fixing two or three things is enough.',
        },
        {
          q: 'Where are you based, and do you work with businesses anywhere in the US?',
          a: 'We are based in Guatemala and work remotely, in English or Spanish, with businesses in any state. Our workday overlaps US business hours, calls happen on video and you approve every step in writing.',
        },
        {
          q: 'Do I have to leave Facebook?',
          a: 'No, and it would be a mistake. Facebook keeps bringing you people; the site is where those people find pricing, a catalog and a way to contact you. The dashboard also shows how much of your traffic comes from social media, which is the best way to know whether the ad spend is worth it.',
        },
        {
          q: 'Can I pay in installments?',
          a: 'Yes: 50% to start and 50% on delivery. No interest and no lock-in contract.',
        },
      ],
    },
    cta: {
      eyebrow: 'Next step',
      title: 'One call and you will know.',
      description:
        'Book a free call and we will tell you what your business needs, what it would cost and how long it takes. If the honest answer is that you do not need it yet, we will say that too.',
      whatsapp: 'Book a free call',
      email: 'Send an email',
    },
    footer: {
      tagline: 'Useful systems, visible evidence and decisions with human context.',
      home: 'Home',
      web: 'Websites',
      portfolio: 'Portfolio',
      rights: '© 2026 Sagepoint Analytics. Guatemala and United States.',
    },
    wa_messages: {
      'web-general': 'Hi, I saw the websites page and would like to know more.',
      'web-esencial': 'Hi, I am interested in the Essential website package.',
      'web-panel': 'Hi, I am interested in the Site + Customer Dashboard package.',
      'web-custom': 'Hi, I need an online store or a custom site. Can you quote it?',
      'web-care': 'Hi, I am interested in monthly maintenance for my website.',
    } as Record<WebPackageId, string>,
  },
};

type Lang = 'es' | 'en';

function waHref(lang: Lang, pkg: WebPackageId) {
  const message = webContent[lang].wa_messages[pkg];
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}

/** English visitors book on the calendar, like the rest of the English site; Spanish visitors write on WhatsApp. */
function contactHref(lang: Lang, pkg: WebPackageId) {
  return getEnglishBookingUrl(lang) ?? waHref(lang, pkg);
}

function trackContact(lang: Lang, section: string, pkg: WebPackageId) {
  if (getEnglishBookingUrl(lang)) trackScheduleCall({ source_section: section, package_id: pkg, method: 'booking_link', language: lang });
  else trackWhatsAppClick({ source_section: section, package_id: pkg, language: lang });
}

export default function WebPage() {
  const location = useLocation();
  const lang: Lang = getLangFromPath(location.pathname);
  const t = webContent[lang];
  const path = localizedPath('/web/', lang);

  useDocumentMeta(t.meta.title, t.meta.description, path, pairedAlternates('/web/'));

  useEffect(() => {
    trackPageView(path, t.meta.title, lang);
  }, [path, t.meta.title, lang]);

  return (
    <>
      <ServicesLayout lang={lang} source="web" switchPath="/web/">
        <div className="wb">
          <Hero lang={lang} />
          <ProofSection lang={lang} />
          <DiffSection lang={lang} />
          <ExamplesSection lang={lang} />
          <PackagesSection lang={lang} />
          <CompareSection lang={lang} />
          <ProcessSection lang={lang} />
          <FaqSection lang={lang} />
          <FinalCta lang={lang} />
        </div>
      </ServicesLayout>
      <WhatsAppButton lang={lang} />
    </>
  );
}

function Hero({ lang }: { lang: Lang }) {
  const t = webContent[lang].hero;

  return (
    <header className="wrap service-hero service-hero--split">
      <div>
        <p className="wb-kind">{t.eyebrow}</p>
        <h1>
          {t.title_lead} {t.title_sub}
        </h1>
        <p className="service-lede">{t.description}</p>
        <div className="service-actions">
          <a className="pill pill--fill" href="#paquetes">
            {t.cta_primary}
          </a>
          <a
            className="pill pill--ghost"
            href={contactHref(lang, 'web-general')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackContact(lang, 'web_hero', 'web-general')}
          >
            {t.cta_whatsapp}
          </a>
        </div>
        <ul className="wb-promises">
          {t.proof.map((item, i) => (
            <li key={item}>
              <MarkerStroke shape="check" eager delay={700 + i * 350} />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <SiteStory lang={lang} card={t.card} />
    </header>
  );
}

/** The national study as a chart on paper: grey was 2024, colour is 2026. */
function ProofSection({ lang }: { lang: Lang }) {
  const t = webContent[lang].proof;
  if (!t) return null;

  return (
    <section className="wrap service-section wb-study">
      <div>
        <h2>{t.title}</h2>
        <p>{t.description}</p>
        <p className="wb-kicker">{t.kicker}</p>
      </div>
      <div className="wb-chart">
        <p className="wb-legend">
          <span>{t.col_2024}</span>
          <span>{t.col_2026}</span>
        </p>
        <dl>
          {t.rows.map((row) => (
            <div key={row.label} data-tone={row.tone}>
              <dt>{row.label}</dt>
              <dd>
                <i style={{ width: `${row.a}%` }} />
                <span className="vh">{t.col_2024}: </span>
                {row.a}%
              </dd>
              <dd>
                <i style={{ width: `${row.b}%` }} />
                <span className="vh">{t.col_2026}: </span>
                <b className="mk-wrap">
                  {row.b}%{row.tone === 'up' ? <MarkerStroke shape="circle" tone="red" delay={900} /> : null}
                </b>
              </dd>
            </div>
          ))}
        </dl>
        <p className="wb-source">{t.source}</p>
      </div>
    </section>
  );
}

function DiffSection({ lang }: { lang: Lang }) {
  const t = webContent[lang].diff;
  const always = webContent[lang].always;

  return (
    <section className="wrap service-section">
      <h2 className="wb-wide">{t.title}</h2>
      <p>{t.description}</p>
      <div className="wb-diff">
        <ul className="service-list">
          {t.items.map((item) => (
            <li key={item.title}>
              <div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="wb-pad">
          <h3>{always.title}</h3>
          <ul>
            {always.items.map((item, i) => (
              <li key={item}>
                <MarkerStroke shape="check" tone="green" delay={i * 220} />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Real client sites, so a visitor can see our work before reading the prices. */
const exampleSites = [
  {
    name: 'JKS Mobiliario',
    url: 'https://www.muebles-jks.com/',
    host: 'muebles-jks.com',
    image: '/projects/jks-mobiliario.jpg',
    es: 'Catálogo de 70 productos con cotización por WhatsApp y un panel para publicar productos.',
    en: '70-product catalog with WhatsApp quotes and a panel to publish new products.',
    tag: { es: 'Fabricante de muebles', en: 'Furniture maker' },
  },
  {
    name: 'Plomeros Rapi2',
    url: 'https://plomerosrapid2.com.gt/',
    host: 'plomerosrapid2.com.gt',
    image: '/projects/plomeros-rapi2.jpg',
    es: 'Rediseño de 206 páginas sin perder posiciones en Google, con llamada y WhatsApp siempre a la vista.',
    en: '206-page redesign that kept its Google rankings, with call and WhatsApp buttons always in view.',
    tag: { es: 'Servicios 24 horas', en: '24-hour home services' },
  },
  {
    name: "Jen's Desserts",
    url: 'https://jens-desserts.vercel.app/',
    host: 'jens-desserts.vercel.app',
    image: '/projects/jens-desserts.jpg',
    es: 'Vitrina de pasteles personalizados con pedidos directos por WhatsApp.',
    en: 'Custom cake showcase with orders sent straight to WhatsApp.',
    tag: { es: 'Pastelería', en: 'Bakery' },
  },
  {
    name: 'Saludable',
    url: 'https://saludable-indol.vercel.app/',
    host: 'saludable-indol.vercel.app',
    image: '/projects/saludable.jpg',
    es: 'Sitio para una nutricionista con servicios, precios y citas por WhatsApp.',
    en: 'Site for a nutritionist with services, pricing and WhatsApp booking.',
    tag: { es: 'Clínica de nutrición', en: 'Nutrition clinic' },
  },
];

function ExamplesSection({ lang }: { lang: Lang }) {
  const es = lang === 'es';
  return (
    <section id="ejemplos" className="wrap service-section">
      <h2>{es ? 'Míralos funcionando antes de decidir.' : 'See them live before you decide.'}</h2>
      <p>
        {es
          ? 'Cuatro sitios reales de clientes. Ábrelos en tu teléfono: así se verá el tuyo.'
          : 'Four real client sites. Open them on your phone: that is how yours will look and feel.'}
      </p>
      <div className="wb-sites">
        {exampleSites.map((site) => (
          <a key={site.url} className="print" href={site.url} target="_blank" rel="noopener noreferrer">
            <img
              src={site.image}
              alt={es ? `Sitio web de ${site.name}` : `${site.name} website`}
              loading="lazy"
              decoding="async"
              width={1280}
              height={720}
            />
            <h3>
              {site.name} <small>{site.tag[lang]}</small>
            </h3>
            <p>{es ? site.es : site.en}</p>
            <span className="wb-visit">
              {es ? 'Ver sitio' : 'Visit site'} <span aria-hidden="true">↗</span> <small>{site.host}</small>
            </span>
          </a>
        ))}
      </div>
      <p>
        <Link to={localizedPath('/portfolio/', lang)} className="service-text-link">
          {es ? 'Ver el portafolio completo →' : 'See the full portfolio →'}
        </Link>
      </p>
    </section>
  );
}

function PackagesSection({ lang }: { lang: Lang }) {
  const t = webContent[lang].packages;

  return (
    <section id="paquetes" className="wrap service-section">
      <h2 className="wb-wide">{t.title}</h2>
      <p>{t.description}</p>

      <div className="wb-plans">
        {t.cards.map((card) => {
          const tag = 'tag' in card ? card.tag : undefined;
          return (
            <article key={card.id} className={tag ? 'wb-plan wb-plan--paper' : 'wb-plan'}>
              {tag ? <span className="vh">{tag}</span> : null}
              {tag ? <MarkerNote text={tag.toLowerCase()} tone="red" delay={1300} className="wb-popular" /> : null}
              <h3>{card.title}</h3>
              <p className="wb-price">
                {'pricePrefix' in card && card.pricePrefix ? <small>{card.pricePrefix} </small> : null}
                <b className="mk-wrap">
                  {card.price}
                  {tag ? <MarkerStroke shape="circle" tone="red" delay={300} /> : null}
                </b>{' '}
                <small>{card.period}</small>
              </p>
              <p className="wb-when">
                {t.timeline_label}: {card.timeline}
              </p>
              <p>{card.desc}</p>
              <ul>
                {card.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              {card.excludes ? (
                <p className="wb-excludes">
                  {t.excludes_label}: {card.excludes}
                </p>
              ) : null}
              <a
                className={tag ? 'pill wb-pill-ink' : 'pill pill--ghost'}
                href={contactHref(lang, card.id)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  trackSelectPackage({
                    package_id: card.id,
                    package_name: card.title,
                    price: card.price,
                    currency: lang === 'en' ? 'USD' : 'GTQ',
                    language: lang,
                  });
                  trackContact(lang, 'web_packages', card.id);
                }}
              >
                {card.cta}
              </a>
            </article>
          );
        })}
      </div>

      <div className="wb-care">
        <div>
          <h3>
            {t.care.title} <small>{t.care.tag}</small>
          </h3>
          <p className="wb-price">
            <b>{t.care.price}</b> <small>{t.care.period}</small>
          </p>
        </div>
        <div>
          <p>{t.care.desc}</p>
          <a
            className="service-text-link"
            href={contactHref(lang, t.care.id)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackContact(lang, 'web_care', t.care.id)}
          >
            {t.care.cta} →
          </a>
        </div>
        <div>
          <p>
            <strong>{t.payment}</strong>
          </p>
          <p>{t.renewal}</p>
        </div>
      </div>
    </section>
  );
}

function CompareCell({ value, lang }: { value: string; lang: Lang }) {
  if (value === 'yes') return <b className="yes">{lang === 'es' ? 'Sí' : 'Yes'}</b>;
  if (value === 'no') return <b className="no">No</b>;
  return <>{value}</>;
}

/** The comparison as the sheet it would be in real life, with our column selected. */
function CompareSection({ lang }: { lang: Lang }) {
  const t = webContent[lang].compare;

  return (
    <section className="wrap service-section">
      <h2 className="wb-wide">{t.title}</h2>
      <p>{t.description}</p>
      <div className="wb-sheet">
        <table>
          <caption className="vh">{t.title}</caption>
          <thead>
            <tr className="wb-letters" aria-hidden="true">
              <td />
              {['A', 'B', 'C', 'D'].map((letter) => (
                <td key={letter}>{letter}</td>
              ))}
            </tr>
            <tr>
              <td className="wb-n" aria-hidden="true">1</td>
              {t.headers.map((header, i) => (
                <th key={header || 'concept'} scope="col">
                  {i === 3 ? (
                    <span className="mk-wrap">
                      {header}
                      <MarkerStroke shape="circle" tone="green" delay={500} />
                    </span>
                  ) : (
                    header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((row, i) => (
              <tr key={row.label}>
                <td className="wb-n" aria-hidden="true">{i + 2}</td>
                <th scope="row">{row.label}</th>
                {[row.a, row.b, row.c].map((value, col) => (
                  <td key={col}>
                    <CompareCell value={value} lang={lang} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{t.kicker}</p>
    </section>
  );
}

function ProcessSection({ lang }: { lang: Lang }) {
  const t = webContent[lang].process;

  return (
    <section className="wrap service-section">
      <h2>{t.title}</h2>
      <ol className="service-steps">
        {t.steps.map((step, i) => (
          <li key={step.n}>
            <span className="service-step-number" aria-hidden="true">
              {i + 1}
              <MarkerStroke shape="circle" delay={i * 350} />
            </span>
            <h3 className="wb-step">{step.title}</h3>
            <p>{step.desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FaqSection({ lang }: { lang: Lang }) {
  const t = webContent[lang].faq;

  return (
    <section className="wrap service-section service-split">
      <h2>{t.title}</h2>
      <div className="service-faq">
        {t.items.map((item, i) => (
          <details key={item.q} name="web-faq" open={i === 0}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function FinalCta({ lang }: { lang: Lang }) {
  const t = webContent[lang].cta;

  return (
    <section className="wrap service-section service-close">
      <h2>{t.title}</h2>
      <p>{t.description}</p>
      <div className="service-actions">
        <a
          className="pill pill--fill"
          href={contactHref(lang, 'web-general')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackContact(lang, 'web_final_cta', 'web-general')}
        >
          {t.whatsapp}
        </a>
        <a className="pill pill--ghost" href="mailto:info@sagepoint-analytics.com">
          {t.email}
        </a>
      </div>
    </section>
  );
}
