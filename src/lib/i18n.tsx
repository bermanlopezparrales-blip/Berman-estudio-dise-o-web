import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type SiteLang = 'es' | 'en';

interface LanguageContextValue {
  lang: SiteLang;
  setLang: (next: SiteLang) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'es',
  setLang: () => {},
  toggleLang: () => {},
});

const STORAGE_KEY = 'berman_estudio_lang';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<SiteLang>(() => {
    if (typeof window === 'undefined') return 'es';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'es';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors inside restricted iframes
    }
  }, [lang]);

  const setLang = (next: SiteLang) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'es' ? 'en' : 'es'));

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageToggle({
  className = '',
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={lang === 'es' ? 'Cambiar idioma' : 'Switch language'}
      className={`inline-flex items-center rounded-lg border p-0.5 text-[11px] font-semibold shrink-0 ${
        dark
          ? 'border-white/20 bg-white/10 text-slate-300'
          : 'border-slate-200 bg-slate-100 text-slate-600'
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('es')}
        aria-pressed={lang === 'es'}
        className={`rounded-md px-2 py-1 transition-colors whitespace-nowrap ${
          lang === 'es'
            ? dark
              ? 'bg-white text-[#0B1220]'
              : 'bg-white text-[#0B1220] shadow-sm'
            : dark
              ? 'hover:text-white'
              : 'hover:text-slate-900'
        }`}
      >
        ES
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`rounded-md px-2 py-1 transition-colors whitespace-nowrap ${
          lang === 'en'
            ? dark
              ? 'bg-white text-[#0B1220]'
              : 'bg-white text-[#0B1220] shadow-sm'
            : dark
              ? 'hover:text-white'
              : 'hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
}

export const SERVICE_TRANSLATIONS_EN: Record<
  string,
  {
    title: string;
    subtitle: string;
    description: string;
    delivery: string;
    deliverables: string[];
    idealFor: string;
  }
> = {
  '01': {
    title: 'Simple websites with WhatsApp & leads',
    subtitle: 'Direct web presence that turns visits into messages',
    description:
      'Ideal for independent professionals, bilingual nurses serving expats, clinics, attorneys, and small businesses needing credibility, mobile speed, and instant contact.',
    delivery: '1 to 2 weeks',
    deliverables: [
      'Responsive design for phone, tablet, and desktop',
      'Button & form connected to WhatsApp and email',
      'Lead capture stored in a cloud database',
      'Basic SEO setup and Google indexing',
    ],
    idealFor: 'Independent pros, healthcare, local services',
  },
  '02': {
    title: 'Interactive 3D web experiences',
    subtitle: 'High-impact visual storytelling to stand out',
    description:
      'We craft 3D perspective depth, smooth motion, and interactive showcases for real estate projects, architecture studios, and design-driven brands.',
    delivery: '2 to 4 weeks',
    deliverables: [
      'Interactive cards and scenes with 3D depth',
      'Filterable gallery of projects or blueprints',
      'Integrated quote calculator or booking flow',
      'Mobile-optimized performance and smooth motion',
    ],
    idealFor: 'Architects, developers, design brands',
  },
  '03': {
    title: 'Real estate portals & custom CRM apps',
    subtitle: 'Manage listings, leads, and follow-ups in one place',
    description:
      'Tailor-made web apps for independent brokers, brokerage firms, and service companies needing inventory control, lead pipelines, and closing status tracking.',
    delivery: '3 to 5 weeks',
    deliverables: [
      'Filterable catalog by location, price, type & currency',
      'Custom CRM pipeline (new, contacted, quoted, closed)',
      'Real-time analytics dashboard (source & time on page)',
      'Secure cloud-based admin roles',
    ],
    idealFor: 'Independent brokers, real estate firms, B2B',
  },
  '04': {
    title: 'Gemini chatbots & automation',
    subtitle: 'Intelligent 24/7 service connected to your operation',
    description:
      'We train Gemini-powered web assistants that answer common questions, qualify prospects in Spanish or English, and route every opportunity to WhatsApp or your CRM.',
    delivery: '4 to 8 weeks',
    deliverables: [
      'Full web app + CRM + embedded Gemini chatbot',
      'Automated recommendations & lead qualification',
      'Conversation & conversion analytics tracking',
      'Bilingual ES / EN support for international clients',
    ],
    idealFor: 'Growing firms, medical tourism, brokerages',
  },
};

export const MAINTENANCE_TRANSLATIONS_EN: Record<
  string,
  {
    name: string;
    subtitle: string;
    responseTime: string;
    changesIncluded: string;
    features: string[];
    idealFor: string;
  }
> = {
  esencial: {
    name: 'Essential Care',
    subtitle: 'Security, backups & minor monthly text/image tweaks',
    responseTime: '24–48 business hours',
    changesIncluded: 'Up to 2 small changes / month',
    features: [
      'Monthly security updates & SSL check',
      'Automated cloud backup',
      'Up to 2 text or photo adjustments per month',
      'Uptime monitoring and link checks',
    ],
    idealFor: 'Independent pros & simple sites',
  },
  profesional: {
    name: 'Growth Support',
    subtitle: 'Continuous improvements, new sections & priority care',
    responseTime: '12–24 business hours',
    changesIncluded: 'Up to 5 changes / month',
    features: [
      'Everything in Essential Care',
      'Up to 5 content, banner or catalog updates/mo',
      'Ongoing speed & technical SEO tuning',
      'Direct WhatsApp support & monthly report',
    ],
    idealFor: 'Real estate portals, stores & active firms',
  },
  empresarial: {
    name: 'Full Operation',
    subtitle: 'Dedicated maintenance for apps, CRM & AI automation',
    responseTime: 'Same-day priority',
    changesIncluded: 'Ongoing changes + 4 dev hours/mo',
    features: [
      'Everything in Growth Support',
      '4 hours of new features or integrations monthly',
      'CRM, database & Gemini prompt tuning',
      'Weekly backups & priority recovery',
    ],
    idealFor: 'Custom web apps, brokerages & B2B operations',
  },
};

export const FAQ_TRANSLATIONS_EN: Record<string, { category: string; question: string; answer: string }> = {
  'faq-costos': {
    category: 'Pricing & payments',
    question: 'How much does a website or custom CRM app cost?',
    answer:
      'Budget depends on scope and modules: simple sites with WhatsApp & lead capture start at $390 USD; interactive 3D experiences from $950 USD; real estate portals and CRM apps from $1,450 USD; and Gemini chatbot & automation platforms from $2,200 USD. Calculate an instant estimate in our quote calculator.',
  },
  'faq-plazos': {
    category: 'Timelines',
    question: 'How long does it take to build and launch my project?',
    answer:
      'Average turnaround is 1–2 weeks for simple sites, 2–4 weeks for interactive 3D websites, 3–5 weeks for real estate portals or CRM systems, and 4–8 weeks for full AI automation platforms. Priority delivery is available when you need a faster launch.',
  },
  'faq-pagos': {
    category: 'Pricing & payments',
    question: 'How do payments and deposits work?',
    answer:
      'We work with a transparent 50% upfront deposit (to reserve your slot and start design) and 50% on final delivery before going live. We accept SINPE Móvil, bank transfer in USD or CRC, and card payment links.',
  },
  'faq-requisitos': {
    category: 'Requirements',
    question: 'What do I need ready to get started?',
    answer:
      'Just your site goal, brand name or logo (if you have one), list of core services or products, contact channels (WhatsApp & email), and any photos you want included. If copy or photos are still missing, we guide the structure and help create clean visual assets.',
  },
  'faq-dominio': {
    category: 'Requirements',
    question: 'Are the domain and hosting included?',
    answer:
      'We recommend keeping your custom domain registered under your business name so you retain full ownership. We guide the purchase and handle full DNS, SSL certificate, and launch setup. You can also add a monthly care plan for backups, monitoring, and ongoing updates.',
  },
  'faq-revisiones': {
    category: 'Timelines',
    question: 'How do we review progress before launch?',
    answer:
      'We share a private staging link so you can navigate the real site on mobile and desktop before going live. We complete agreed revision rounds at each milestone to verify copy, visuals, forms, speed, and WhatsApp/email connections.',
  },
  'faq-soporte': {
    category: 'Support & scope',
    question: 'What if I need changes or new features later?',
    answer:
      'You can choose a monthly maintenance plan for ongoing updates, security, and support, or book hourly support for occasional tweaks with no monthly commitment. New sites also qualify for active promos such as free initial administration months.',
  },
  'faq-remoto-idioma': {
    category: 'Support & scope',
    question: 'Do you work outside Guanacaste and in English?',
    answer:
      'Yes. While based in Guanacaste, Costa Rica, we collaborate 100% remotely across Costa Rica and internationally via video call and WhatsApp. We also build bilingual ES / EN sites tailored to real estate, architecture, tourism, and healthcare.',
  },
};

export const TEAM_TRANSLATIONS_EN: Record<
  string,
  { role: string; area: string; bio: string; focus: string[] }
> = {
  'berman-lopez': {
    role: 'Founder & CEO · Architect & Web Designer',
    area: 'Creative Direction & Engineering',
    bio: 'Architect and web designer based in Guanacaste with extensive experience building applications, CRM-powered platforms, and personal brand websites aligned with this portfolio.',
    focus: ['Architecture & web design', 'App development', 'Personal brand & 3D sites'],
  },
  'lissethe-ortega': {
    role: 'Head of Sales & Administration',
    area: 'Commercial & Operations',
    bio: 'Leads client onboarding, custom proposals, and administrative coordination to ensure clear communication, reliable timelines, and close guidance through every stage.',
    focus: ['Commercial advisory & sales', 'Quotes & proposals', 'Administrative coordination'],
  },
};

export const PORTFOLIO_CATEGORY_EN: Record<string, string> = {
  Todos: 'All',
  'Bienes Raíces': 'Real Estate',
  'Tiendas Online': 'Online Stores',
  'Corporativo y B2B': 'Corporate & B2B',
  'Arquitectura y 3D': 'Architecture & 3D',
  'Profesionales y Salud': 'Pros & Healthcare',
};

export const UI_COPY = {
  es: {
    brand: 'Berman Estudio',
    nav: {
      services: 'Servicios',
      portfolio: 'Portafolio',
      quote: 'Cotizador',
      about: 'Nosotros',
      testimonials: 'Testimonios',
      faq: 'Preguntas frecuentes',
      admin: 'Panel Admin',
      book: 'Agendar cita',
      contact: 'Contacto',
      aboutFull: 'Sobre nosotros y equipo',
      quoteFull: 'Cotizador automático',
    },
    hero: {
      eyebrow: 'Estudio Berman Creaciones · Desarrollo web y aplicaciones en línea',
      title: 'Páginas web, experiencias 3D y apps con CRM y Gemini',
      description:
        'Creamos soluciones digitales para empresas, corredores de bienes raíces, firmas de arquitectos y profesionales independientes: desde sitios sencillos conectados a WhatsApp hasta aplicaciones completas con chatbot inteligente y estadísticas en tiempo real.',
      primaryCta: 'Agendar cita gratis',
      secondaryCta: 'Calcular cotización',
      whatsappCta: 'WhatsApp directo',
      trust1: '100% adaptable a móvil',
      trust2: 'Optimizado para SEO',
      trust3: 'Analítica de origen y tiempo en página',
      hint3d: 'Mueve el cursor para rotar la estructura 3D',
      sectorsLabel: 'Sectores',
      sectors: [
        'Bienes raíces y corredurías',
        'Firmas de arquitectura',
        'Enfermería y salud',
        'Tiendas y catálogos B2B',
        'Logística y plataformas CRM',
      ],
    },
    services: {
      eyebrow: 'Servicios digitales',
      title: 'Desde una página clara con WhatsApp hasta tu aplicación con CRM e IA',
      description:
        'Elegimos la arquitectura adecuada para tu etapa: sin sobrecostos innecesarios y lista para escalar cuando tu cartera crezca.',
      meta1: '4 niveles escalables',
      meta2: 'Diseño responsive',
      meta3: 'Soporte continuo',
      ctaCalc: 'Calcular mi proyecto',
      ctaCases: 'Ver casos publicados',
      fromLabel: 'Desde',
      forLabel: 'Para:',
      quotePlan: 'Cotizar plan',
    },
    maintenance: {
      eyebrow: 'Mantenimiento y soporte continuo',
      title: 'Planes de soporte para cambios y actualizaciones',
      description:
        'Mantén tu página o aplicación segura, rápida y actualizada después del lanzamiento. Disponible para sitios creados con nosotros y para páginas existentes.',
      mostPopular: 'Más elegido',
      approxLabel: 'Aprox.',
      monthUnit: 'USD / mes',
      idealFor: 'Ideal para:',
      quoteBtn: 'Cotizar este plan',
      hourlyTitle: 'Soporte por hora para cambios puntuales',
      hourlyDesc:
        '¿Solo necesitas un ajuste ocasional de texto, imágenes, formulario o corrección sin mensualidad? Contrata horas sueltas cuando lo requieras.',
      hourlyBtn: 'Cotizar horas de soporte',
      waBtn: 'Consultar por WhatsApp',
      collageMonitoring: 'Monitoreo continuo',
      collageUpdates: 'Cambios y ajustes',
      collageSecurity: 'Respaldos y seguridad',
      collageSpeed: 'Velocidad web',
      collageSupport: 'Soporte directo',
      collageOpt: 'Optimización',
    },
    portfolio: {
      eyebrow: 'Portafolio y ejemplos interactivos',
      title: 'Sitios reales y soluciones listas para cada industria',
      description:
        'Desde portales de bienes raíces y catálogos B2B hasta páginas claras para arquitectos, enfermeros y profesionales independientes. Haz clic en cualquier ejemplo para explorar su estructura.',
      openDemo: 'Abrir demo',
      visitSite: 'Visitar sitio',
      viewDetails: 'Ver detalles',
      similarBtn: 'Cotizar similar',
    },
    quote: {
      eyebrow: 'Cotizador automático',
      title: 'Calcula tu inversión y mantenimiento en tiempo real',
      description:
        'Cotiza un sitio nuevo, una aplicación con CRM o solo un plan de mantenimiento y soporte para cambios en tu página actual. Guarda tu estimado o envíalo por WhatsApp y correo.',
      collageHint: 'Haz clic en cualquier imagen del collage para preseleccionar el tipo de proyecto.',
      printBtn: 'Ver resumen PDF / Imprimir',
      downloadBtn: 'Descargar resumen',
      promoNote: 'Promoción activa disponible al agendar tu reunión:',
      promoCta: 'Aplicar promoción y agendar',
    },
    testimonials: {
      eyebrow: 'Testimonios',
      title: 'Resultados reales para firmas y profesionales independientes',
    },
    about: {
      eyebrow: 'Sobre nosotros · Nuestro equipo',
      title: 'Un estudio nacido en Guanacaste con trato directo de sus fundadores',
      descriptionPrefix: 'En ',
      descriptionSuffix:
        ' (línea profesional de Estudio Berman Creaciones) unimos visión arquitectónica, desarrollo de aplicaciones y acompañamiento comercial para construir sitios web claros, rápidos y enfocados en generar consultas reales.',
      hqLabel: 'Sede',
      hqVal: 'Guanacaste',
      hqSub: 'Costa Rica',
      focusLabel: 'Enfoque',
      focusVal: 'Apps & Web',
      focusSub: 'Marca personal',
      careLabel: 'Atención',
      careVal: 'Directa',
      careSub: 'Remota global',
      directCall: 'Llamar directo',
      writeEmail: 'Escribir',
      bannerText:
        '¿Quieres ver el estilo de páginas, aplicaciones y marcas personales que lideramos desde Guanacaste?',
      viewPortfolio: 'Ver portafolio',
      quoteWithUs: 'Cotizar con nosotros',
    },
    scheduler: {
      eyebrow: 'Agenda tu reunión inicial',
      title: 'Hablemos de tu proyecto en una cita sin costo',
      description:
        'Elige fecha, hora y modalidad para revisar tus objetivos, alcance y tiempos estimados directamente con Berman López y nuestro equipo comercial.',
      waBtn: 'Coordinar por WhatsApp',
      gcalBtn: 'Agregar a Google Calendar',
      icsBtn: 'Descargar invitación (.ics)',
      anotherBtn: 'Agendar otra fecha',
      confirmWaBtn: 'Confirmar por WhatsApp',
    },
    faq: {
      eyebrow: 'Preguntas frecuentes',
      title: 'Dudas comunes sobre plazos, costos y requisitos',
      description:
        'Respuestas directas para que planifiques tu proyecto web o aplicación con claridad desde el primer día.',
      all: 'Todas',
      boxTitle: '¿Tienes otra pregunta sobre tu proyecto?',
      boxDescPrefix:
        'Escríbenos directamente o agenda una reunión corta sin costo. Para cambios puntuales, también ofrecemos soporte desde $',
      boxDescSuffix: ' USD/hora.',
      waBtn: 'Consultar por WhatsApp',
      bookBtn: 'Agendar cita',
    },
    contact: {
      eyebrow: 'Contacto directo',
      title: 'Hablemos de tu próximo proyecto web o aplicación',
      description:
        'Si prefieres atención inmediata, escríbenos por WhatsApp o correo. También puedes dejar tus datos para registrarlos en nuestro CRM y recibir una propuesta clara.',
      waTitle: 'WhatsApp directo',
      waAction: 'Abrir chat',
      emailTitle: 'Correo electrónico',
      emailAction: 'Escribir',
      formTitle: 'Registro rápido de proyecto (Lead CRM)',
      nameLabel: 'Nombre completo',
      emailLabel: 'Correo electrónico',
      phoneLabel: 'WhatsApp o teléfono',
      companyLabel: 'Empresa o profesión',
      interestLabel: '¿Qué solución te interesa?',
      messageLabel: 'Cuéntanos brevemente tu objetivo',
      submitBtn: 'Enviar solicitud',
      successTitle: 'Recibimos tu solicitud',
      successDesc:
        'Tus datos quedaron registrados en nuestro CRM. Nos pondremos en contacto contigo a la brevedad.',
      sendAnother: 'Enviar otra consulta',
    },
    footer: {
      taglinePrefix: 'Línea profesional de Estudio Berman Creaciones · ',
      email: 'Correo',
    },
    mobileBar: {
      whatsapp: 'WhatsApp',
      book: 'Agendar cita',
    },
  },
  en: {
    brand: 'Berman Estudio',
    nav: {
      services: 'Services',
      portfolio: 'Portfolio',
      quote: 'Quote',
      about: 'About',
      testimonials: 'Reviews',
      faq: 'FAQ',
      admin: 'Admin',
      book: 'Book a call',
      contact: 'Contact',
      aboutFull: 'About us & team',
      quoteFull: 'Instant quote calculator',
    },
    hero: {
      eyebrow: 'Estudio Berman Creaciones · Web design & custom cloud apps',
      title: 'Websites, 3D experiences & CRM apps with Gemini AI',
      description:
        'We build digital solutions for businesses, real estate brokers, architecture studios, and independent professionals: from simple WhatsApp-first sites to full apps with smart chatbots and real-time analytics.',
      primaryCta: 'Book a free call',
      secondaryCta: 'Calculate quote',
      whatsappCta: 'Direct WhatsApp',
      trust1: '100% mobile responsive',
      trust2: 'SEO ready',
      trust3: 'Source & dwell-time analytics',
      hint3d: 'Move cursor to rotate the 3D structure',
      sectorsLabel: 'Industries',
      sectors: [
        'Real estate & brokerages',
        'Architecture studios',
        'Nursing & healthcare',
        'Stores & B2B catalogs',
        'Logistics & CRM platforms',
      ],
    },
    services: {
      eyebrow: 'Digital services',
      title: 'From a clean WhatsApp site to a full CRM & AI application',
      description:
        'We match the right architecture to your current stage: no unnecessary overhead, ready to scale as your business grows.',
      meta1: '4 scalable tiers',
      meta2: 'Responsive design',
      meta3: 'Ongoing support',
      ctaCalc: 'Estimate my project',
      ctaCases: 'View live projects',
      fromLabel: 'From',
      forLabel: 'For:',
      quotePlan: 'Quote plan',
    },
    maintenance: {
      eyebrow: 'Maintenance & ongoing care',
      title: 'Support plans for updates and changes',
      description:
        'Keep your website or application secure, fast, and up to date after launch. Available for sites built with us and existing websites.',
      mostPopular: 'Most popular',
      approxLabel: 'Approx.',
      monthUnit: 'USD / mo',
      idealFor: 'Best for:',
      quoteBtn: 'Quote this plan',
      hourlyTitle: 'Hourly support for one-off edits',
      hourlyDesc:
        'Just need an occasional copy, photo, form, or bug fix with no monthly plan? Book single support hours whenever you need them.',
      hourlyBtn: 'Quote support hours',
      waBtn: 'Ask on WhatsApp',
      collageMonitoring: 'Continuous monitoring',
      collageUpdates: 'Edits & updates',
      collageSecurity: 'Backups & SSL',
      collageSpeed: 'Web speed',
      collageSupport: 'Direct support',
      collageOpt: 'Optimization',
    },
    portfolio: {
      eyebrow: 'Portfolio & live interactive demos',
      title: 'Real sites and tailored solutions for every industry',
      description:
        'From real estate portals and B2B catalogs to clear personal sites for architects, nurses, and independent pros. Click any item to explore its structure.',
      openDemo: 'Open demo',
      visitSite: 'Visit site',
      viewDetails: 'Details',
      similarBtn: 'Quote similar',
    },
    quote: {
      eyebrow: 'Instant quote calculator',
      title: 'Estimate your investment & care plan in real time',
      description:
        'Price a new website, a CRM web app, or a standalone support plan for your current site. Save your estimate or share it via WhatsApp and email.',
      collageHint: 'Click any photo in the collage to preselect that project type.',
      printBtn: 'Print / Save PDF summary',
      downloadBtn: 'Download summary',
      promoNote: 'Active promotion available when booking your call:',
      promoCta: 'Claim promo & book call',
    },
    testimonials: {
      eyebrow: 'Testimonials',
      title: 'Real outcomes for firms and independent professionals',
    },
    about: {
      eyebrow: 'About us · Our team',
      title: 'A Guanacaste studio with direct access to its founders',
      descriptionPrefix: 'At ',
      descriptionSuffix:
        ' (a division of Estudio Berman Creaciones) we combine architectural vision, app engineering, and commercial guidance to build fast, clear websites focused on real client inquiries.',
      hqLabel: 'Location',
      hqVal: 'Guanacaste',
      hqSub: 'Costa Rica',
      focusLabel: 'Focus',
      focusVal: 'Apps & Web',
      focusSub: 'Personal brand',
      careLabel: 'Support',
      careVal: 'Direct',
      careSub: 'Remote global',
      directCall: 'Call directly',
      writeEmail: 'Email',
      bannerText:
        'Want to explore the websites, apps, and personal brands we build from Guanacaste?',
      viewPortfolio: 'View portfolio',
      quoteWithUs: 'Request a quote',
    },
    scheduler: {
      eyebrow: 'Schedule your discovery call',
      title: 'Discuss your project in a free consultation',
      description:
        'Pick a date, time, and format to review goals, scope, and timeline directly with Berman López and our sales team.',
      waBtn: 'Coordinate on WhatsApp',
      gcalBtn: 'Add to Google Calendar',
      icsBtn: 'Download invite (.ics)',
      anotherBtn: 'Book another slot',
      confirmWaBtn: 'Confirm on WhatsApp',
    },
    faq: {
      eyebrow: 'Frequently asked questions',
      title: 'Common questions on timelines, pricing & requirements',
      description:
        'Clear answers so you can plan your website or application confidently from day one.',
      all: 'All',
      boxTitle: 'Have another question about your project?',
      boxDescPrefix:
        'Message us directly or schedule a short free call. For occasional tweaks, we also offer support from $',
      boxDescSuffix: ' USD/hour.',
      waBtn: 'Ask on WhatsApp',
      bookBtn: 'Book a call',
    },
    contact: {
      eyebrow: 'Direct contact',
      title: "Let's talk about your next website or app",
      description:
        'If you prefer an immediate reply, message us on WhatsApp or email. You can also submit your project details to receive a clear proposal.',
      waTitle: 'Direct WhatsApp',
      waAction: 'Open chat',
      emailTitle: 'Email address',
      emailAction: 'Write',
      formTitle: 'Quick project inquiry (Lead CRM)',
      nameLabel: 'Full name',
      emailLabel: 'Email address',
      phoneLabel: 'WhatsApp or phone',
      companyLabel: 'Company or profession',
      interestLabel: 'Which solution interests you?',
      messageLabel: 'Briefly tell us your goal',
      submitBtn: 'Send inquiry',
      successTitle: 'We received your request',
      successDesc:
        'Your details are saved in our CRM. We will get back to you shortly.',
      sendAnother: 'Send another inquiry',
    },
    footer: {
      taglinePrefix: 'Professional division of Estudio Berman Creaciones · ',
      email: 'Email',
    },
    mobileBar: {
      whatsapp: 'WhatsApp',
      book: 'Book a call',
    },
  },
} as const;
