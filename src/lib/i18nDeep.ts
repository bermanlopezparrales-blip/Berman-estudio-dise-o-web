export const QUOTE_PROJECT_TYPES_EN: Record<
  string,
  { label: string; description: string; baseWeeks: string }
> = {
  sencilla: {
    label: 'Simple website',
    description: 'Ideal for independent professionals, nurses, clinics, and entrepreneurs.',
    baseWeeks: '1 – 2 weeks',
  },
  'interactiva-3d': {
    label: 'Interactive 3D website',
    description: 'Architecture portfolios, brand launches, and premium visual showcases.',
    baseWeeks: '2 – 4 weeks',
  },
  inmobiliaria: {
    label: 'Real estate portal',
    description: 'Property catalog with filters, detailed listings, and WhatsApp lead capture.',
    baseWeeks: '3 – 5 weeks',
  },
  'webapp-crm': {
    label: 'Web app + CRM + Admin',
    description: 'Online business operations, client tracking, metrics, and automation.',
    baseWeeks: '4 – 7 weeks',
  },
  'catalogo-b2b': {
    label: 'Corporate B2B catalog',
    description: 'Product lines, uniforms, or services with bulk quote requests.',
    baseWeeks: '3 – 4 weeks',
  },
  'tienda-online': {
    label: 'Online store (E-commerce)',
    description: 'Sell apparel, tech, or products online with cart, coupons, and checkout.',
    baseWeeks: '3 – 6 weeks',
  },
  mantenimiento: {
    label: 'Maintenance & support only',
    description: 'For an existing site or app. Includes initial technical audit and backup.',
    baseWeeks: '3 – 5 days',
  },
};

export const QUOTE_EXTRAS_EN: Record<string, { label: string; detail: string }> = {
  'gemini-chatbot': {
    label: 'Gemini-powered chatbot',
    detail: '24/7 assistant that guides visitors, answers FAQs, and captures leads.',
  },
  'crm-leads': {
    label: 'CRM & lead database module',
    detail: 'Real-time database with sales pipeline statuses and notes.',
  },
  'efectos-3d': {
    label: 'Advanced 3D scenes & motion',
    detail: 'Perspective cards, parallax depth, and interactive showcases.',
  },
  bilingue: {
    label: 'Bilingual version (ES / EN)',
    detail: 'Recommended for real estate, architecture, and international clients.',
  },
  'seo-analytics': {
    label: 'Technical SEO + Analytics panel',
    detail: 'Track traffic source, time on page, WhatsApp, and email clicks.',
  },
  'whatsapp-auto': {
    label: 'WhatsApp & email flows',
    detail: 'Pre-filled messages per service, property, or quote estimate.',
  },
};

export const BILLING_CYCLES_EN: Record<string, { label: string; note: string }> = {
  mensual: { label: 'Monthly', note: 'No lock-in' },
  trimestral: { label: 'Quarterly (-5%)', note: '5% discount' },
  anual: { label: 'Annual (-15%)', note: '15% discount' },
};

export const QUOTE_COLLAGE_LABELS_EN: Record<string, string> = {
  inmobiliaria: 'Real estate',
  'interactiva-3d': '3D architecture',
  sencilla: 'Pro website',
  'tienda-online': 'Online store',
  'webapp-crm': 'Apps & CRM',
};

export const SCHEDULER_PROJECT_OPTIONS_EN: Record<string, string> = {
  'Página web sencilla con WhatsApp': 'Simple website with WhatsApp',
  'Sitio interactivo 3D / Drone': 'Interactive 3D / Drone website',
  'Portal de bienes raíces + CRM': 'Real estate portal + CRM',
  'Tienda digital (E-commerce)': 'Online store (E-commerce)',
  'Aplicación empresarial + CRM + IA': 'Business web app + CRM + AI',
  'Mantenimiento y mejoras web': 'Website maintenance & upgrades',
};

export const SCHEDULER_COPY = {
  es: {
    weekdaysShort: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    months: [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
    ],
    step1: '1. Elige la modalidad',
    step2: '2. Fecha disponible',
    step3: '3. Horario disponible (Costa Rica, UTC-6)',
    step4: '4. Tus datos para confirmar la cita',
    modVideo: 'Videollamada',
    modCall: 'Llamada / WA',
    modInPerson: 'Guanacaste',
    modVideoLong: 'Videollamada (Google Meet / Zoom)',
    modCallLong: 'Llamada telefónica / WhatsApp',
    modInPersonLong: 'Reunión presencial (Guanacaste)',
    prevMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    scheduleNote: 'Los días no laborables y horarios ya ocupados aparecen bloqueados automáticamente.',
    busyTag: 'Ocupado',
    unavailableTag: 'No disp.',
    noSlotsLeft: 'No quedan horarios libres en esta fecha. Por favor elige otro día en el calendario.',
    slotTakenErr: 'Este horario acaba de ser reservado. Por favor selecciona otro horario disponible.',
    nameLabel: 'Nombre completo *',
    namePh: 'Ej. María Fernández',
    emailLabel: 'Correo electrónico *',
    emailPh: 'nombre@tuempresa.com',
    phoneLabel: 'WhatsApp / Teléfono',
    companyLabel: 'Empresa o marca (opcional)',
    companyPh: 'Ej. Clínica / Desarrolladora',
    projectLabel: '¿Qué proyecto deseas desarrollar?',
    notesLabel: 'Cuéntanos brevemente tu idea (opcional)',
    notesPh: 'Objetivo principal, fecha meta de lanzamiento o enlace a tu web actual...',
    classifyLabel: 'Clasificación de tu solicitud',
    withPromo: 'Con promoción',
    noPromo: 'Trabajo sin promoción',
    noPromoSub: 'Cotización o soporte regular',
    noPromoInfoPrefix: 'Esta reunión se registrará como ',
    submitBtn: 'Confirmar cita para mi proyecto',
    nameErr: 'Por favor ingresa tu nombre completo.',
    emailErr: 'Por favor ingresa un correo electrónico válido.',
    saveErr: 'No pudimos guardar la cita en línea en este momento. Puedes confirmarla directamente por WhatsApp.',
    confirmTag: 'Cita registrada',
    confirmTitle: 'Tu reunión quedó solicitada correctamente',
    confirmThanks1: 'Gracias, ',
    confirmThanks2: '. Registramos tu solicitud y enviaremos los detalles al correo ',
    confirmEmailSent: 'Te enviamos un correo automático de confirmación a tu bandeja (revisa spam si no lo ves).',
    confirmEmailPending: 'El correo automático al cliente está pendiente de configuración SMTP; mientras tanto, puedes descargar tu invitación o confirmar por WhatsApp.',
    dateTimeLabel: 'Fecha y hora (Costa Rica)',
    modalityLabel: 'Modalidad',
    projectSummaryLabel: 'Proyecto a desarrollar',
    categoryLabel: 'Clasificación',
    privacyLead: 'Al confirmar aceptas nuestra ',
    privacyLink: 'Política de Privacidad',
    emailPrefix: 'Sesión inicial de 45 min sin compromiso · También puedes escribirnos a ',
  },
  en: {
    weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    months: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ],
    step1: '1. Choose meeting format',
    step2: '2. Available date',
    step3: '3. Available time (Costa Rica, UTC-6)',
    step4: '4. Your details to confirm',
    modVideo: 'Video call',
    modCall: 'Call / WA',
    modInPerson: 'Guanacaste',
    modVideoLong: 'Video call (Google Meet / Zoom)',
    modCallLong: 'Phone call / WhatsApp',
    modInPersonLong: 'In-person meeting (Guanacaste)',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    scheduleNote: 'Non-working days and already booked time slots are blocked automatically.',
    busyTag: 'Booked',
    unavailableTag: 'Off',
    noSlotsLeft: 'No open slots remain on this date. Please pick another day on the calendar.',
    slotTakenErr: 'This time slot was just reserved. Please pick another available time.',
    nameLabel: 'Full name *',
    namePh: 'e.g. Sarah Johnson',
    emailLabel: 'Email address *',
    emailPh: 'name@company.com',
    phoneLabel: 'WhatsApp / Phone',
    companyLabel: 'Company or brand (optional)',
    companyPh: 'e.g. Clinic / Real Estate Firm',
    projectLabel: 'Which project are you planning?',
    notesLabel: 'Briefly tell us about your idea (optional)',
    notesPh: 'Main goal, target launch date, or link to your current website...',
    classifyLabel: 'Request classification',
    withPromo: 'With promotion',
    noPromo: 'Standard inquiry',
    noPromoSub: 'Regular quote or support',
    noPromoInfoPrefix: 'This meeting will be logged as a ',
    submitBtn: 'Confirm project meeting',
    nameErr: 'Please enter your full name.',
    emailErr: 'Please enter a valid email address.',
    saveErr: 'We could not save your booking online right now. You can confirm directly on WhatsApp.',
    confirmTag: 'Booking registered',
    confirmTitle: 'Your meeting request is confirmed',
    confirmThanks1: 'Thank you, ',
    confirmThanks2: '. We logged your request and will send details to ',
    confirmEmailSent: 'We sent an automated confirmation email to your inbox (check spam if you do not see it).',
    confirmEmailPending: 'Automated client email requires SMTP setup; meanwhile, download your invite or confirm on WhatsApp.',
    dateTimeLabel: 'Date & time (Costa Rica)',
    modalityLabel: 'Format',
    projectSummaryLabel: 'Project scope',
    categoryLabel: 'Classification',
    privacyLead: 'By confirming you agree to our ',
    privacyLink: 'Privacy Policy',
    emailPrefix: 'Free 45-min discovery call · You can also email us at ',
  },
} as const;

export const PORTFOLIO_ITEMS_EN: Record<
  string,
  {
    name?: string;
    tier: string;
    summary: string;
    challenge: string;
    solution: string;
    outcomeMetric: string;
    features: string[];
    sampleHighlights: string[];
  }
> = {
  'big-broker': {
    tier: 'Brokerage & lead-gen platform',
    summary:
      'Modern real estate brokerage website focused on direct conversion, featured properties, and agile client acquisition.',
    challenge:
      'Highlight high-interest listings on social media (such as Facebook) and turn that traffic into immediate qualified inquiries.',
    solution:
      'Fast web app tuned for social ad campaigns, sharp mobile & desktop design, and one-tap WhatsApp routing.',
    outcomeMetric: 'Organic and Facebook traffic routed directly to inquiries',
    features: ['Mobile & social ad ready', 'Fast conversion landing', 'WhatsApp integration', 'UTM tracking'],
    sampleHighlights: [
      'Ready for Facebook profile and paid ad campaigns',
      'Outstanding load speed on Cloudflare Pages',
      'Navigation built for buyers and property owners',
    ],
  },
  'berman-bienes-raices': {
    tier: 'Real estate portal + CRM',
    summary:
      'Real estate brokerage platform with advanced property search, technical specs, and direct WhatsApp lead capture.',
    challenge:
      'Unify a diverse inventory of lots, homes, and commercial listings with fast replies for local and foreign buyers.',
    solution:
      'High-speed portal with location and budget filters, CRM lead pipeline, and property-linked inquiry forms.',
    outcomeMetric: 'Direct mobile & desktop capture tagged per property',
    features: ['Location & price filters', 'HD gallery listings', 'Contextual WhatsApp CTA', 'Local Costa Rica SEO'],
    sampleHighlights: [
      'Interactive Buy / Rent / Investment selector',
      'Automatic property reference saved inside the CRM',
      'Optimized for Google real estate searches',
    ],
  },
  'terravia-cr': {
    tier: 'Bilingual institutional portal',
    summary:
      'Institutional website focused on sustainability, environmental impact, and cooperation projects in Costa Rica with global reach.',
    challenge:
      'Communicate ecological programs, transparency, and community work to donors and partners in both Spanish and English.',
    solution:
      'Clean editorial architecture with clear navigation, field-project gallery, partnership form, and fast mobile performance.',
    outcomeMetric: 'Broader reach to international partners and consultants',
    features: ['Bilingual ES / EN layout', 'Active projects hub', 'Partnership inquiry form', 'Semantic SEO'],
    sampleHighlights: [
      'Editorial layout focused on readability and trust',
      'Fast load times even on rural mobile networks',
      'Traffic source and timezone attribution',
    ],
  },
  'prosperidad-inmobiliaria': {
    tier: 'Brokerage firm + Quote flow',
    summary:
      'Corporate site for a real estate investment firm featuring executive residential and commercial listings.',
    challenge:
      'Project institutional credibility to investors and centralize inquiries previously scattered across calls and chats.',
    solution:
      'Curated catalog with financial summaries per project, investor intake form, and admin pipeline tracking.',
    outcomeMetric: 'Structured investor pipeline from the very first visit',
    features: ['Residential & commercial catalog', 'Qualified investor form', 'CRM tracking', 'Responsive design'],
    sampleHighlights: [
      'Clear financial overview per development',
      'Dwell-time tracking per property listing',
      'Instant WhatsApp routing to assigned advisors',
    ],
  },
  'uniformes-le-fabrique': {
    tier: 'B2B catalog + Bulk orders',
    summary:
      'Digital catalog for corporate, medical, and industrial uniforms with quick volume-quote requests.',
    challenge:
      'Help procurement teams and clinics browse styles, fabrics, and sizes without heavy PDF catalogs.',
    solution:
      'Fast web catalog by industry (medical, executive, hospitality) with spec sheets and WhatsApp bulk quoting.',
    outcomeMetric: 'Complete bulk quote requests received on the first message',
    features: ['Industry categories', 'Size-breakdown quote form', 'Clean photo gallery', 'WhatsApp integration'],
    sampleHighlights: [
      'Built for fast company and hotel procurement',
      'Clear comparison of corporate and clinical lines',
      'SEO-ready for local uniform searches',
    ],
  },
  'estudio-mora-arquitectos': {
    tier: 'Editorial portfolio + Project catalog',
    summary:
      'Interactive architecture showcase featuring 6 full builds, technical finishes catalog, illustrated 4-step process, and firm profile.',
    challenge:
      'Showcase materiality, natural light, and blueprints memorably on both phones and wide desktop displays.',
    solution:
      'Multi-angle project galleries, room & finish schedules, illustrated 4-stage workflow, and founder profile.',
    outcomeMetric: 'Detailed catalog per project with direct consultation & WhatsApp',
    features: ['6 projects with galleries', 'Per-project spec sheet', '4-stage illustrated process', 'Firm profile'],
    sampleHighlights: [
      'Open each project catalog with photos, areas & finishes',
      'Construction workflow covering models, BIM, and site builds',
      'Lead architect profile and consultation form',
    ],
  },
  'enfermeria-care-cr': {
    tier: 'Bilingual personal brand + 50% booking',
    summary:
      'Bilingual ES/EN personal-brand site for Lic. Mariana Solís featuring team profiles, per-nurse availability calendars, and 50% deposit booking.',
    challenge:
      'Build instant trust with international patients and families while showing real availability and clear deposit terms.',
    solution:
      'Personal brand & team profiles, direct WhatsApp button, interactive nurse calendar, and 50% deposit via SINPE or card.',
    outcomeMetric: 'Structured bookings with live calendar and clear 50% deposit policy',
    features: ['Personal brand + Team', 'Per-nurse calendar', '50% deposit SINPE / Card', 'Bilingual ES / EN + WA'],
    sampleHighlights: [
      'Independent schedule and time slots per nurse',
      '50% advance deposit via SINPE Móvil or card gateway',
      'Direct WhatsApp button and complete team directory',
    ],
  },
  'dra-valeria-salas': {
    tier: 'Dental personal brand + 50% booking',
    summary:
      'Personal-brand website for cosmetic dentistry with founder profile, USD/CRC pricing, live calendar, and 50% deposit scheduling.',
    challenge:
      'Let local and international patients review pricing, pick real slots, and reserve transparently.',
    solution:
      'Calm teal-and-ivory visual system, direct WhatsApp contact, specialist booking calendar, and 50% deposit flow.',
    outcomeMetric: 'Pre-qualified schedule with fewer no-shows',
    features: ['Dentist personal brand', 'Interactive calendar', '50% deposit SINPE / Card', 'USD / CRC rates + WA'],
    sampleHighlights: [
      'Doctor profile and treatment rates in USD / CRC',
      'In-person or video-call scheduling',
      'Clear cancellation terms with 50% deposit',
    ],
  },
  'logistica-pacifico-sur': {
    tier: 'Gmail accounts + GPS routes + Owner panel',
    summary:
      'Platform for businesses and entrepreneurs with private Gmail login, multi-stop GPS routes, WhatsApp alerts, and an owner-only dashboard.',
    challenge:
      'Ensure strict data privacy so every client sees only their shipments while the owner tracks global stats.',
    solution:
      'Real Google/Gmail auth, per-account isolation rules, dual WhatsApp notifications, and CSV-exportable owner analytics.',
    outcomeMetric: 'Strictly isolated Gmail accounts and centralized executive reporting',
    features: ['Private Gmail login', 'Per-user isolation', 'GPS route + WA alerts', 'Owner-only dashboard'],
    sampleHighlights: [
      'Each business or sender logs in privately with Google',
      'Sees only their GPS routes, distance, and totals',
      'Owner accesses global user directory and CSV exports',
    ],
  },
  'app-repartidor-lps': {
    name: 'Mobile Driver App',
    tier: 'Driver app + Waze / Google Maps',
    summary:
      'Mobile courier web app with individual driver profiles, shift tracking, Waze/Maps navigation, and automated WhatsApp ETA alerts.',
    challenge:
      'Give drivers a simple mobile tool to follow every stop accurately, track cash payments, and sync with dispatch.',
    solution:
      'Phone-first driver interface with Gmail login, one-tap Waze & Google Maps links, 1 km arrival alert, and delivery sign-off.',
    outcomeMetric: 'Stop-by-stop Waze/Maps guidance and live shift control',
    features: ['Independent / Gmail login', 'Waze & Google Maps nav', '1 km WhatsApp alert', 'Cash & delivery tracking'],
    sampleHighlights: [
      'Switch demo driver profiles or sign in with Google',
      'Launch any stop or full route directly in Waze or Maps',
      'Send 1 km arrival alerts and record completed drops',
    ],
  },
  'boutique-aura-wear': {
    tier: 'Fashion e-commerce + Cart',
    summary:
      'Contemporary apparel online store with category filters, size & color selectors, wishlist, promo codes, and simulated checkout.',
    challenge:
      'Deliver a smooth mobile shopping flow that clears sizing doubts and closes orders via SINPE Móvil, card, or WhatsApp.',
    solution:
      'Interactive store with live cart, free-shipping progress, discount coupons, and order confirmation screen.',
    outcomeMetric: 'Complete catalog, size selector, cart & checkout flow',
    features: ['Size & color selector', 'Cart & coupon BERMAN10', 'Interactive wishlist', 'Simulated checkout'],
    sampleHighlights: [
      'Add items, update quantities, and test coupon BERMAN10',
      'Responsive experience across phone and desktop',
      'Ready to wire with SINPE Móvil, Tilopay, or Stripe',
    ],
  },
  'techzone-cr': {
    tier: 'Tech store + Spec comparator',
    summary:
      'Electronics storefront for phones, laptops, and audio with storage variants, side-by-side comparison, installments, and cart.',
    challenge:
      'Help shoppers pick storage tiers, extended warranty, and payment plans without leaving the product page.',
    solution:
      'Filterable catalog with live spec comparison, 6/12-month installment math, optional warranty, and checkout demo.',
    outcomeMetric: 'Tech retail experience with live installments and comparison',
    features: ['128GB / 256GB / 512GB variants', 'Device comparator', '0% installments & warranty', 'Checkout demo + WA'],
    sampleHighlights: [
      'Compare devices, pick storage, and apply coupon TECH5',
      'Estimate monthly payments and delivery or pickup',
      'Built for mobile traffic from social campaigns',
    ],
  },
  'horizonte-aereo-cr': {
    name: 'B Horizonte Arquitectura CR',
    tier: '3D Virtual Maquettes + 4K Drones + AI + LiDAR',
    summary:
      'Interactive 3D virtual maquette platform for architects, builders, and luxury hotels—alongside 4K drone cinema, AI concept films, and LiDAR point clouds.',
    challenge:
      'Let architects, developers, and luxury hotels showcase unbuilt projects through an interactive 3D maquette with floor plans, galleries, and video tours plus aerial mapping.',
    solution:
      'Real-time 3D tower with per-floor cutaway plans, room hotspots, day/sunset/night lighting, video export, LiDAR slider, AI lighting simulator, and USD/CRC quote flow.',
    outcomeMetric: '5 specialized lines featuring an interactive 3D virtual maquette & video export',
    features: [
      'Interactive 3D maquettes & plans',
      'Guided tours & video export',
      '4K drones, hotels & AI concepts',
      'LiDAR point clouds (.LAS/.DXF)',
    ],
    sampleHighlights: [
      'Explore a real 3D tower floor by floor with furnished cutaway plans',
      'Play guided camera tours, capture PNG stills, and export WebM video',
      'Compare aerial orthophoto vs. LiDAR point cloud and quote online',
    ],
  },
};

export const CHATBOT_COPY = {
  es: {
    welcome:
      'Hola, soy el asistente de Berman Estudio Digital potenciado por Gemini. ¿Qué tipo de página web o aplicación necesitas para tu negocio?',
    suggestions: [
      '¿Cuánto cuesta una página sencilla con WhatsApp?',
      '¿Qué incluye un portal de bienes raíces con CRM?',
      'Necesito un sitio para servicios de enfermería a extranjeros',
    ],
    dialogAria: 'Asistente virtual con Gemini',
    headerTitle: 'Asistente Berman',
    headerSub: 'Potenciado por Gemini',
    leaveDetails: 'Dejar datos',
    closeAria: 'Cerrar asistente',
    saveCta: 'Guardar mis datos para recibir cotización',
    formTitle: 'Recibir cotización personalizada',
    cancel: 'Cancelar',
    namePh: 'Tu nombre',
    emailPh: 'Correo electrónico',
    phonePh: 'WhatsApp (ej. 50670255586)',
    detailPh: '¿Qué deseas cotizar?',
    submitBtn: 'Enviar al equipo',
    thinking: 'Consultando a Gemini...',
    inputPh: 'Escribe tu consulta...',
    sendAria: 'Enviar mensaje',
    toggleOpen: 'Ocultar chat',
    toggleClosed: 'Asistente Gemini',
    errName: 'Ingresa tu nombre completo.',
    errEmail: 'Ingresa un correo electrónico válido.',
    errSave: 'No se pudo guardar tu solicitud. Intenta nuevamente.',
    errFetch: 'No se pudo obtener respuesta de Gemini.',
    errConnect: 'Error al conectar con el asistente virtual.',
    savedPrefix: 'Listo ',
    savedSuffix:
      '. Registramos tu solicitud en nuestro panel para enviarte una cotización personalizada.',
  },
  en: {
    welcome:
      "Hi! I'm the Berman Estudio Digital assistant powered by Gemini. What kind of website or web app do you need for your business?",
    suggestions: [
      'How much does a simple website with WhatsApp cost?',
      'What is included in a real estate portal with CRM?',
      'I need a bilingual site for nursing care serving expats',
    ],
    dialogAria: 'Gemini virtual assistant',
    headerTitle: 'Berman Assistant',
    headerSub: 'Powered by Gemini',
    leaveDetails: 'Leave info',
    closeAria: 'Close assistant',
    saveCta: 'Save my details to get a quote',
    formTitle: 'Get a personalized quote',
    cancel: 'Cancel',
    namePh: 'Your name',
    emailPh: 'Email address',
    phonePh: 'WhatsApp (e.g. +50670255586)',
    detailPh: 'What would you like to quote?',
    submitBtn: 'Send to team',
    thinking: 'Asking Gemini...',
    inputPh: 'Write your question...',
    sendAria: 'Send message',
    toggleOpen: 'Hide chat',
    toggleClosed: 'Gemini Assistant',
    errName: 'Please enter your full name.',
    errEmail: 'Please enter a valid email address.',
    errSave: 'Could not save your request. Please try again.',
    errFetch: 'Could not get a response from Gemini.',
    errConnect: 'Could not connect to the virtual assistant.',
    savedPrefix: 'All set, ',
    savedSuffix:
      '. We saved your request in our panel and will send you a tailored quote shortly.',
  },
} as const;
