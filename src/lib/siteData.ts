export type PortfolioCategory =
  | 'Todos'
  | 'Bienes Raíces'
  | 'Tiendas Online'
  | 'Corporativo y B2B'
  | 'Arquitectura y 3D'
  | 'Profesionales y Salud';

export interface PortfolioItem {
  id: string;
  domain: string;
  name: string;
  category: Exclude<PortfolioCategory, 'Todos'>;
  tier: string;
  summary: string;
  challenge: string;
  solution: string;
  outcomeMetric: string;
  features: string[];
  accentColor: string;
  image?: string;
  imageAlt?: string;
  svgTheme?: 'health' | 'dental' | 'logistics';
  externalUrl?: string;
  hasLiveDemo?: boolean;
  sampleHighlights: string[];
}

export interface ServiceItem {
  index: string;
  title: string;
  subtitle: string;
  description: string;
  startingPriceUsd: number;
  delivery: string;
  deliverables: string[];
  idealFor: string;
  highlight?: boolean;
  image: string;
  imageAlt: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  result: string;
  projectRef: string;
  avatar: string;
  avatarAlt: string;
  avatarClassName?: string;
}

export type FaqCategory =
  | 'Todas'
  | 'Plazos'
  | 'Costos y pagos'
  | 'Requisitos'
  | 'Soporte y alcance';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'Todas'>;
  question: string;
  answer: string;
}

export interface QuoteProjectType {
  id: string;
  label: string;
  description: string;
  baseUsd: number;
  baseWeeks: string;
  includedPages: number;
}

export interface QuoteExtra {
  id: string;
  label: string;
  detail: string;
  priceUsd: number;
  weeksDelta: number;
}

export type MaintenanceBillingCycle = 'mensual' | 'trimestral' | 'anual';

export interface MaintenancePlan {
  id: string;
  name: string;
  subtitle: string;
  monthlyUsd: number;
  changesIncluded: string;
  responseTime: string;
  features: string[];
  idealFor: string;
  recommended?: boolean;
}

export interface BillingCycleOption {
  id: MaintenanceBillingCycle;
  label: string;
  months: number;
  discountRate: number;
  note: string;
}

export const HOURLY_SUPPORT_RATE_USD = 45;

export const MAINTENANCE_BILLING_CYCLES: BillingCycleOption[] = [
  {
    id: 'mensual',
    label: 'Mensual',
    months: 1,
    discountRate: 0,
    note: 'Sin permanencia',
  },
  {
    id: 'trimestral',
    label: 'Trimestral (-5%)',
    months: 3,
    discountRate: 0.05,
    note: '5% de descuento',
  },
  {
    id: 'anual',
    label: 'Anual (-15%)',
    months: 12,
    discountRate: 0.15,
    note: '15% de descuento',
  },
];

export const MAINTENANCE_PLANS: MaintenancePlan[] = [
  {
    id: 'esencial',
    name: 'Plan Esencial',
    subtitle: 'Respaldo y cambios básicos mensuales',
    monthlyUsd: 65,
    changesIncluded: 'Hasta 2 cambios al mes',
    responseTime: 'Respuesta en 24 – 48 h hábiles',
    features: [
      'Hasta 2 cambios de texto, precios, teléfonos o imágenes al mes',
      'Respaldo mensual completo y monitoreo de disponibilidad',
      'Revisión de enlaces, formularios de contacto y botón WhatsApp',
      'Actualizaciones básicas de seguridad y rendimiento móvil',
    ],
    idealFor: 'Páginas sencillas y profesionales independientes',
  },
  {
    id: 'profesional',
    name: 'Plan Profesional',
    subtitle: 'Actualizaciones frecuentes, SEO y analítica',
    monthlyUsd: 135,
    changesIncluded: 'Hasta 6 cambios o ajustes al mes',
    responseTime: 'Respuesta prioritaria < 24 h hábiles',
    features: [
      'Hasta 6 cambios, carga de propiedades, uniformes o productos al mes',
      'Ajustes de nuevas secciones informativas, banners o promociones',
      'Revisión mensual de SEO técnico y métricas de visitas / tiempo en página',
      'Respaldos semanales y soporte directo por WhatsApp y correo',
    ],
    idealFor: 'Bienes raíces, tiendas online y sitios corporativos',
    recommended: true,
  },
  {
    id: 'empresarial',
    name: 'Plan Empresarial + CRM / IA',
    subtitle: 'Soporte evolutivo para apps, tiendas y chatbots',
    monthlyUsd: 240,
    changesIncluded: 'Cambios menores ilimitados',
    responseTime: 'Atención prioritaria el mismo día hábil',
    features: [
      'Cambios menores ilimitados de contenido, catálogo, banners y textos',
      'Mantenimiento de CRM, reglas de seguridad, panel admin y chatbot Gemini',
      'Hasta 3 horas mensuales de mejoras evolutivas o nuevas vistas',
      'Reporte mensual ejecutivo de tráfico, leads y conversiones',
    ],
    idealFor: 'Empresas en operación continua con CRM o IA',
  },
];

export const DEFAULT_CONTACT_SETTINGS = {
  whatsappNumber: '50670255586',
  contactEmail: 'bermanlopezparrales@gmail.com',
  agencyLocation: 'Guanacaste, Costa Rica · Atención remota internacional',
  usdToCrc: 510,
};

export type PromoDisplayMode = 'barra' | 'barra_y_destacado';

export interface PromoSettings {
  active: boolean;
  badge: string;
  title: string;
  description: string;
  bonusText: string;
  promoCode: string;
  validUntilLabel: string;
  ctaLabel: string;
  displayMode: PromoDisplayMode;
}

export const DEFAULT_PROMO_SETTINGS: PromoSettings = {
  active: true,
  badge: 'Promoción Inicio de Año 2027',
  title: '3 primeros meses de administración web GRATIS',
  description:
    'Beneficio exclusivo para clientes nuevos que desarrollen su página web, tienda online o aplicación con Berman Estudio Digital.',
  bonusText:
    'Bono adicional recomendado: auditoría SEO inicial, configuración de analítica de origen y flujos de WhatsApp prellenados sin costo ($260 USD de valor).',
  promoCode: 'INICIO2027',
  validUntilLabel: 'Válida para nuevos proyectos hasta el 31 de enero de 2027',
  ctaLabel: 'Agendar cita gratis',
  displayMode: 'barra_y_destacado',
};

export const PROMO_BONUS_PRESETS = [
  {
    label: 'SEO + Analítica + WhatsApp ($260 USD gratis)',
    text: 'Bono adicional recomendado: auditoría SEO inicial, configuración de analítica de origen y flujos de WhatsApp prellenados sin costo ($260 USD de valor).',
  },
  {
    label: '10% de descuento en primer pago + SSL guiado',
    text: 'Bono adicional: 10% de descuento en el primer pago del proyecto y acompañamiento gratuito en configuración de dominio, SSL y correo corporativo.',
  },
  {
    label: 'Carga inicial de catálogo + capacitación',
    text: 'Bono adicional: carga inicial de hasta 12 productos o propiedades y sesión de capacitación en vivo para tu equipo sin costo adicional.',
  },
];

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  area: string;
  location: string;
  bio: string;
  focus: string[];
  photo: string;
  photoAlt: string;
  photoClassName: string;
  whatsappNumber: string;
  phoneDisplay: string;
  email: string;
  waMessage: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'berman-lopez',
    name: 'Berman López',
    role: 'Fundador y CEO · Arquitecto y Diseñador Web',
    area: 'Dirección Creativa y Desarrollo',
    location: 'Guanacaste, Costa Rica',
    bio: 'Arquitecto y diseñador web radicado en Guanacaste, con amplia experiencia en el desarrollo de aplicaciones, plataformas con CRM y páginas para marca personal alineadas con los proyectos de este portafolio.',
    focus: ['Arquitectura y diseño web', 'Desarrollo de aplicaciones', 'Marca personal y sitios 3D'],
    photo: '/assets/aistudio/Berman_Lopez_db2fe7af.jpg',
    photoAlt: 'Retrato de Berman López, Fundador y CEO de Berman Estudio Digital',
    photoClassName: 'object-cover object-center grayscale contrast-105',
    whatsappNumber: '50670255586',
    phoneDisplay: '+506 7025 5586',
    email: 'bermanlopezparrales@gmail.com',
    waMessage: 'Hola Berman, visité Berman Estudio Digital y quiero conversar sobre un proyecto web o aplicación.',
  },
  {
    id: 'lissethe-ortega',
    name: 'Lissethe Ortega',
    role: 'Encargada de Ventas y Administración',
    area: 'Comercial y Operaciones',
    location: 'Costa Rica',
    bio: 'Lidera la atención comercial, elaboración de cotizaciones y seguimiento administrativo para garantizar comunicación clara, tiempos ordenados y acompañamiento cercano durante cada etapa del proyecto.',
    focus: ['Asesoría comercial y ventas', 'Cotizaciones y propuestas', 'Coordinación administrativa'],
    photo: '/assets/aistudio/img_1532_0e80a6e6.png',
    photoAlt: 'Retrato de Lissethe Ortega, Encargada de Ventas y Administración',
    photoClassName: 'object-cover object-[50%_18%] scale-[1.2] origin-[50%_18%] grayscale contrast-105',
    whatsappNumber: '50672118008',
    phoneDisplay: '+506 7211 8008',
    email: 'lissetheortega02@gmail.com',
    waMessage: 'Hola Lissethe, visité Berman Estudio Digital y me gustaría solicitar información comercial o una cotización.',
  },
];

export const STORE_DEMO_IMAGES = {
  fashionHero: '/src/assets/images/store_ropa_hero_1798010339928.jpg',
  fashionShirt: '/src/assets/images/store_ropa_camisa_1798010339498.jpg',
  fashionDress: '/src/assets/images/store_ropa_vestido_1798010339956.jpg',
  fashionPants: '/src/assets/images/ropa_pantalon_lino_1798011098498.jpg',
  fashionBag: '/src/assets/images/ropa_cartera_cuero_1798011098819.jpg',
  fashionJacket: '/src/assets/images/ropa_chaqueta_denim_1798011099270.jpg',
  uniforms: '/src/assets/images/portfolio_uniformes_1798008865941.jpg',
  techPhone: '/src/assets/images/store_tech_phone_1798010341457.jpg',
  techLaptop: '/src/assets/images/store_tech_laptop_1798010341061.jpg',
  techAudio: '/src/assets/images/store_tech_audio_1798010341936.jpg',
  techTablet: '/src/assets/images/tech_tablet_pro_1798011099506.jpg',
  techWatch: '/src/assets/images/tech_smartwatch_1798011099679.jpg',
  techEarbuds: '/src/assets/images/tech_earbuds_1798011099334.jpg',
};

export const HERO_STUDIO_IMAGE = '/src/assets/images/hero_studio_3d_1798008864342.jpg';

export const SERVICES_OVERVIEW_IMAGE =
  '/src/assets/images/servicios_digitales_banner_1798260347284.jpg';
export const SERVICES_OVERVIEW_IMAGE_ALT =
  'Estudio de diseño web y desarrollo digital frente a la costa en Guanacaste con planos, laptop y tablet';

export const MAINTENANCE_BANNER_IMAGES = {
  monitoring: '/src/assets/images/soporte_monitoreo_web_1798334185314.jpg',
  monitoringAlt:
    'Monitor minimalista mostrando gráficas de estabilidad y monitoreo web continuo en escritorio de concreto',
  updates: '/src/assets/images/soporte_actualizaciones_codigo_1798334185893.jpg',
  updatesAlt:
    'Laptop abierta sobre mesa de roble con esquema wireframe de página web para actualizaciones y mejoras',
  support: '/src/assets/images/soporte_atencion_directa_1798334185643.jpg',
  supportAlt:
    'Escritorio minimalista con teléfono, audífonos y taza representando atención técnica directa',
};

export const SERVICES: ServiceItem[] = [
  {
    index: '01',
    title: 'Páginas web sencillas con WhatsApp y leads',
    subtitle: 'Presencia directa que convierte visitas en mensajes',
    description:
      'Ideal para profesionales independientes, enfermeros que atienden extranjeros, consultorios, abogados y pequeños negocios que necesitan credibilidad, velocidad en móvil y contacto inmediato.',
    startingPriceUsd: 390,
    delivery: '1 a 2 semanas',
    deliverables: [
      'Diseño adaptable a celular, tablet y escritorio',
      'Botón y formulario conectados a WhatsApp y correo',
      'Registro de clientes potenciales (leads) en base de datos',
      'Optimización SEO básica e indexación Google',
    ],
    idealFor: 'Profesionales independientes, salud, servicios locales',
    image: '/src/assets/images/servicio_web_whatsapp_1798260348093.jpg',
    imageAlt:
      'Smartphone mostrando mensajería directa tipo WhatsApp junto a laptop en escritorio minimalista',
  },
  {
    index: '02',
    title: 'Experiencias web interactivas con efectos 3D',
    subtitle: 'Presentación visual de alto impacto para diferenciarte',
    description:
      'Integramos perspectiva 3D, transiciones fluidas y recorridos interactivos para proyectos inmobiliarios, firmas de arquitectura y marcas que venden a través de la estética.',
    startingPriceUsd: 950,
    delivery: '2 a 4 semanas',
    deliverables: [
      'Escenas y tarjetas interactivas con profundidad 3D',
      'Galería filtrable de proyectos o planos arquitectónicos',
      'Cotizador o agendamiento integrado',
      'Rendimiento optimizado para móvil sin sacrificar fluidez',
    ],
    idealFor: 'Arquitectos, desarrolladoras, marcas de diseño',
    highlight: true,
    image: '/src/assets/images/servicio_web_3d_1798260348280.jpg',
    imageAlt:
      'Monitor de estudio mostrando un modelo arquitectónico interactivo en 3D sobre plano digital',
  },
  {
    index: '03',
    title: 'Portales de bienes raíces y aplicaciones con CRM',
    subtitle: 'Gestiona propiedades, clientes y seguimientos en un solo lugar',
    description:
      'Aplicaciones en línea hechas a la medida para corredores independientes, firmas de correduría y empresas de servicios que requieren controlar inventarios, leads y estados de cierre.',
    startingPriceUsd: 1450,
    delivery: '3 a 5 semanas',
    deliverables: [
      'Catálogo filtrable por zona, precio, tipo y moneda',
      'CRM propio con embudo (nuevo, contactado, cotizado, cerrado)',
      'Panel de estadísticas en tiempo real (origen y tiempo en página)',
      'Roles de administrador seguros en la nube',
    ],
    idealFor: 'Corredores independientes, firmas inmobiliarias, B2B',
    image: '/src/assets/images/servicio_portal_crm_1798260348964.jpg',
    imageAlt:
      'Laptop y tablet en oficina inmobiliaria mostrando catálogo de propiedades y panel de estadísticas CRM',
  },
  {
    index: '04',
    title: 'Chatbots y automatización con Gemini',
    subtitle: 'Atención inteligente 24/7 conectada a tu operación',
    description:
      'Entrenamos asistentes en línea potenciados por Gemini que responden preguntas frecuentes, califican clientes en español o inglés y dirigen cada oportunidad hacia WhatsApp o tu CRM.',
    startingPriceUsd: 2200,
    delivery: '4 a 8 semanas',
    deliverables: [
      'Aplicación web completa + CRM + Chatbot Gemini integrado',
      'Recomendaciones automáticas y calificación de prospectos',
      'Seguimiento analítico de conversaciones y conversiones',
      'Soporte multilingüe (ES / EN) para clientes extranjeros',
    ],
    idealFor: 'Empresas en expansión, turismo médico, corredurías',
    image: '/src/assets/images/servicio_automatizacion_ia_1798260350298.jpg',
    imageAlt:
      'Tablet y laptop mostrando flujos automatizados de conversación e inteligencia artificial en escritorio oscuro',
  },
];

export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 'big-broker',
    domain: 'bigbroker-2.pages.dev',
    name: 'Big Broker',
    category: 'Bienes Raíces',
    tier: 'Plataforma de correduría y captación',
    summary:
      'Sitio web moderno para correduría inmobiliaria y servicios de intermediación enfocado en conversión directa, presentación de propiedades y captación ágil de clientes.',
    challenge:
      'Destacar propiedades de alto interés en redes sociales (como Facebook) y convertir ese tráfico en consultas reales con contacto inmediato.',
    solution:
      'Aplicación web rápida optimizada para campañas en redes, diseño visual de alto impacto en móvil y escritorio, y canal directo hacia WhatsApp.',
    outcomeMetric: 'Tráfico orgánico y de Facebook dirigido a consultas directas',
    features: ['Optimizado para móvil y redes', 'Landing de conversión rápida', 'Integración WhatsApp', 'Medición con UTM'],
    accentColor: '#0F172A',
    image: '/src/assets/images/portfolio_bigbroker_1798009852209.jpg',
    imageAlt: 'Oficina de correduría inmobiliaria moderna con vista costera al atardecer para Big Broker',
    externalUrl: 'https://bigbroker-2.pages.dev/',
    sampleHighlights: [
      'Preparado para campañas desde perfil y anuncios de Facebook',
      'Velocidad de carga sobresaliente en Cloudflare Pages',
      'Navegación enfocada en captación de compradores y propietarios',
    ],
  },
  {
    id: 'berman-bienes-raices',
    domain: 'bermanbienesraices.com',
    name: 'Berman Bienes Raíces',
    category: 'Bienes Raíces',
    tier: 'Portal inmobiliario + CRM',
    summary:
      'Plataforma web de intermediación inmobiliaria con búsqueda avanzada de propiedades, fichas técnicas y captación directa hacia WhatsApp.',
    challenge:
      'Unificar un inventario diverso de lotes, casas y propiedades comerciales con respuesta rápida para compradores locales y extranjeros.',
    solution:
      'Portal rápido con filtros por provincia y presupuesto, integración a CRM de prospectos y formularios vinculados por propiedad.',
    outcomeMetric: 'Captación directa desde móvil y escritorio por propiedad',
    features: ['Filtros por zona y precio', 'Ficha con galería HD', 'Botón WhatsApp contextual', 'SEO local Costa Rica'],
    accentColor: '#0F172A',
    image: '/src/assets/images/portfolio_berman_re_1798008864497.jpg',
    imageAlt: 'Residencia tropical moderna en Costa Rica para Berman Bienes Raíces',
    externalUrl: 'https://bermanbienesraices.com',
    sampleHighlights: [
      'Selector interactivo Venta / Alquiler / Inversión',
      'Registro automático del inmueble consultado en el CRM',
      'Optimizado para búsquedas inmobiliarias en Google',
    ],
  },
  {
    id: 'terravia-cr',
    domain: 'terraviacr.org',
    name: 'Terravia CR',
    category: 'Corporativo y B2B',
    tier: 'Portal institucional bilingüe',
    summary:
      'Sitio web institucional orientado a proyectos de sostenibilidad, impacto ambiental y cooperación en Costa Rica con alcance internacional.',
    challenge:
      'Comunicar programas ecológicos, transparencia y proyectos comunitarios a donantes y aliados tanto en español como en inglés.',
    solution:
      'Arquitectura editorial limpia con navegación clara, galería de proyectos en campo, formulario de alianzas y rendimiento móvil sobresaliente.',
    outcomeMetric: 'Mayor alcance a aliados y consultores internacionales',
    features: ['Estructura bilingüe ES / EN', 'Sección de proyectos activos', 'Formulario de alianzas', 'SEO semántico'],
    accentColor: '#166534',
    image: '/src/assets/images/portfolio_terravia_1798008864863.jpg',
    imageAlt: 'Pabellón sostenible de madera en bosque nuboso de Costa Rica para Terravia CR',
    externalUrl: 'https://terraviacr.org',
    sampleHighlights: [
      'Diseño editorial que prioriza lectura y confianza',
      'Páginas rápidas incluso con conexión móvil rural',
      'Recolección de origen de visitas y país/zona horaria',
    ],
  },
  {
    id: 'prosperidad-inmobiliaria',
    domain: 'prosperidadinmobiliaria.com',
    name: 'Prosperidad Inmobiliaria',
    category: 'Bienes Raíces',
    tier: 'Firma de correduría + Cotizador',
    summary:
      'Sitio corporativo para firma de correduría enfocada en inversión residencial y comercial con presentación ejecutiva de oportunidades.',
    challenge:
      'Transmitir respaldo empresarial a inversionistas y centralizar consultas que antes se dispersaban entre llamadas y mensajes.',
    solution:
      'Plataforma de catálogo curado, ficha financiera por proyecto, captura de inversionistas y seguimiento de estado en panel administrativo.',
    outcomeMetric: 'Pipeline de inversionistas ordenado desde la primera visita',
    features: ['Catálogo residencial y comercial', 'Formulario calificado de inversión', 'Seguimiento en CRM', 'Diseño responsive'],
    accentColor: '#1D4ED8',
    image: '/src/assets/images/portfolio_prosperidad_1798008864514.jpg',
    imageAlt: 'Torre residencial y comercial moderna para Prosperidad Inmobiliaria',
    externalUrl: 'https://prosperidadinmobiliaria.com',
    sampleHighlights: [
      'Resumen financiero claro por desarrollo',
      'Registro de tiempo de permanencia por proyecto',
      'Aviso inmediato por WhatsApp al asesor asignado',
    ],
  },
  {
    id: 'uniformes-le-fabrique',
    domain: 'uniformeslefabrique.com',
    name: 'Uniformes Le Fabrique',
    category: 'Corporativo y B2B',
    tier: 'Catálogo B2B + Pedidos por volumen',
    summary:
      'Catálogo digital especializado en uniformes corporativos, médicos e industriales con solicitud rápida de cotizaciones por cantidad.',
    challenge:
      'Facilitar que gerentes de compras y clínicas revisen estilos, telas y tallas sin depender de catálogos PDF pesados.',
    solution:
      'Catálogo web veloz por categoría (clínico, ejecutivo, hospitalidad), ficha técnica y cotizador rápido conectado a WhatsApp.',
    outcomeMetric: 'Cotizaciones por volumen recibidas con datos completos',
    features: ['Categorías por industria', 'Solicitud de pedido por talla', 'Galería fotográfica limpia', 'Integración WhatsApp'],
    accentColor: '#334155',
    image: '/src/assets/images/portfolio_uniformes_1798008865941.jpg',
    imageAlt: 'Colección de uniformes corporativos, médicos y de hospitalidad para Uniformes Le Fabrique',
    externalUrl: 'https://uniformeslefabrique.com',
    sampleHighlights: [
      'Navegación pensada para pedidos de empresas y hoteles',
      'Comparativa clara de líneas corporativas y médicas',
      'Optimización para Google en búsquedas de uniformes',
    ],
  },
  {
    id: 'estudio-mora-arquitectos',
    domain: 'estudiomora-arq.com',
    name: 'Estudio Mora & Asociados',
    category: 'Arquitectura y 3D',
    tier: 'Portafolio editorial + Catálogo por obra',
    summary:
      'Sitio web interactivo con 6 obras completas, catálogo técnico de espacios y acabados por proyecto, proceso ilustrado paso a paso y perfil de la firma.',
    challenge:
      'Mostrar la materialidad, luz natural y planos de obra de forma memorable en navegadores móviles y monitores de alta resolución.',
    solution:
      'Showcase con galería multi-ángulo por proyecto, tabla de espacios y acabados, proceso en 4 etapas ilustradas y perfil del arquitecto fundador.',
    outcomeMetric: 'Catálogo detallado por obra con consulta directa y WhatsApp',
    features: ['6 obras con galería', 'Catálogo por proyecto', 'Proceso ilustrado 4 etapas', 'Perfil de la firma'],
    accentColor: '#44403C',
    image: '/src/assets/images/mora_casa_loma_1798127597449.jpg',
    imageAlt: 'Casa Loma Pacífica en concreto y madera al atardecer — Estudio Mora y Asociados',
    hasLiveDemo: true,
    sampleHighlights: [
      'Abre el catálogo de cada obra con fotos, áreas y acabados',
      'Sección de proceso constructivo con maquetas, BIM y obra',
      'Perfil del Arq. Diego Mora y formulario de consulta',
    ],
  },
  {
    id: 'enfermeria-care-cr',
    domain: 'enfermeriacarecr.com',
    name: 'Enfermería Care CR',
    category: 'Profesionales y Salud',
    tier: 'Marca personal bilingüe + Agenda 50%',
    summary:
      'Sitio bilingüe ES/EN con marca personal de la Lic. Mariana Solís, sección Nuestro Equipo, calendario de disponibilidad por enfermero y reserva con depósito del 50%.',
    challenge:
      'Generar confianza inmediata en pacientes internacionales y sus familias, mostrando disponibilidad real y opciones claras de adelanto y cancelación.',
    solution:
      'Perfil profesional con equipo a cargo, contacto directo por WhatsApp, calendario interactivo con horarios por enfermero y pago del 50% por SINPE o pasarela.',
    outcomeMetric: 'Reservas organizadas con calendario real y política clara de 50%',
    features: ['Marca personal + Equipo', 'Calendario por enfermero', 'Depósito 50% SINPE / Tarjeta', 'Bilingüe ES / EN + WhatsApp'],
    accentColor: '#0369A1',
    image: '/src/assets/images/enfermeria_perfil_mariana_1798127618264.jpg',
    imageAlt: 'Lic. Mariana Solís, enfermera profesional de Enfermería Care CR',
    hasLiveDemo: true,
    sampleHighlights: [
      'Calendario y horarios independientes por cada enfermero',
      'Pago de adelanto del 50% vía SINPE Móvil o pasarela',
      'Botón directo de WhatsApp y perfil del equipo completo',
    ],
  },
  {
    id: 'dra-valeria-salas',
    domain: 'valeriasalasdental.com',
    name: 'Dra. Valeria Salas',
    category: 'Profesionales y Salud',
    tier: 'Marca personal dental + Agenda 50%',
    summary:
      'Web de marca personal para odontología estética con retrato y perfil profesional, precios en USD/CRC, calendario por profesional y reserva con depósito del 50%.',
    challenge:
      'Permitir que pacientes locales e internacionales revisen precios, elijan horario real y aseguren su cita con transparencia.',
    solution:
      'Diseño sereno en tonos teal y marfil, contacto directo por WhatsApp, agenda interactiva por especialista y opciones de depósito del 50% vía SINPE o tarjeta.',
    outcomeMetric: 'Agenda filtrada con adelanto del 50% y menos inasistencias',
    features: ['Marca personal odontóloga', 'Calendario y horarios', 'Depósito 50% SINPE / Tarjeta', 'Tarifas USD / CRC + WhatsApp'],
    accentColor: '#0F766E',
    image: '/src/assets/images/dental_perfil_valeria_1798127613443.jpg',
    imageAlt: 'Dra. Valeria Salas en su consultorio dental moderno',
    hasLiveDemo: true,
    sampleHighlights: [
      'Perfil de la Dra. Valeria Salas y tratamientos en USD / CRC',
      'Agenda interactiva presencial o videollamada con horarios',
      'Política de cancelación y reserva del 50% por SINPE o tarjeta',
    ],
  },
  {
    id: 'logistica-pacifico-sur',
    domain: 'logisticapacificosur.com',
    name: 'Logística Pacífico Sur',
    category: 'Corporativo y B2B',
    tier: 'Cuentas Gmail + Rutas GPS + Panel propietario',
    summary:
      'Plataforma para empresas, emprendedores e independientes con acceso privado por Gmail, rutas GPS multi-parada, avisos WhatsApp y panel global exclusivo para el propietario.',
    challenge:
      'Garantizar privacidad total para que cada cliente vea únicamente sus propios envíos mientras el propietario analiza todos los usuarios y estadísticas.',
    solution:
      'Autenticación real con Google/Gmail, reglas de aislamiento por cuenta, notificaciones WhatsApp duales y panel administrativo con métricas globales y exportación CSV.',
    outcomeMetric: 'Cuentas privadas aisladas por Gmail y analítica central para decisiones',
    features: ['Acceso privado con Gmail', 'Aislamiento por usuario', 'GPS único + Avisos WA', 'Panel exclusivo propietario'],
    accentColor: '#1E293B',
    image: '/src/assets/images/portfolio_logistica_1798009853844.jpg',
    imageAlt: 'Centro de distribución logístico moderno con flota corporativa al atardecer',
    hasLiveDemo: true,
    sampleHighlights: [
      'Cada empresa, emprendedor o independiente ingresa con su Gmail',
      'Ve únicamente sus rutas GPS, km contratados y total acumulado',
      'El propietario accede al directorio global de usuarios y reportes CSV',
    ],
  },
  {
    id: 'app-repartidor-lps',
    domain: 'app.logisticapacificosur.com',
    name: 'App Móvil de Repartidor',
    category: 'Corporativo y B2B',
    tier: 'App conductor + Waze / Google Maps',
    summary:
      'Aplicación celular para repartidores con usuario independiente, control de turno, navegación paso a paso en Waze o Google Maps y avisos WhatsApp a remitentes y destinatarios.',
    challenge:
      'Dar al conductor una herramienta móvil simple para seguir cada parada sin desvíos de kilometraje, cobrar en efectivo o verificar pago y reportarse con la central.',
    solution:
      'Interfaz tipo app celular con selector de repartidor o acceso Gmail, enlaces directos a Waze y Google Maps para cada parada y la ruta completa, alerta de 1 km por WhatsApp y cierre de entrega.',
    outcomeMetric: 'Navegación Waze / Maps parada por parada y control de turno en tiempo real',
    features: ['Usuario independiente / Gmail', 'Navegación Waze y Google Maps', 'Alerta 1 km por WhatsApp', 'Control de efectivo y entregas'],
    accentColor: '#0F172A',
    image: '/src/assets/images/portfolio_logistica_1798009853844.jpg',
    imageAlt: 'Aplicación móvil de conductor para rutas GPS y entregas de Logística Pacífico Sur',
    hasLiveDemo: true,
    sampleHighlights: [
      'Cambia de repartidor demo o inicia sesión con Google',
      'Abre cada parada o la ruta completa directo en Waze o Google Maps',
      'Envía alertas de llegada a 1 km por WhatsApp y registra cada entrega',
    ],
  },
  {
    id: 'boutique-aura-wear',
    domain: 'aurawearcr.com',
    name: 'Aura Wear Boutique',
    category: 'Tiendas Online',
    tier: 'Tienda digital de ropa + Carrito',
    summary:
      'E-commerce contemporáneo de moda con filtros por prenda, selector de tallas y colores, lista de favoritos, código promocional y checkout simulado.',
    challenge:
      'Brindar una experiencia de compra ágil desde el celular que reduzca dudas de tallas y permita cerrar pedidos por SINPE Móvil, tarjeta o WhatsApp.',
    solution:
      'Tienda interactiva con carrito en tiempo real, cálculo automático de envío gratis, descuentos promocionales y confirmación de orden.',
    outcomeMetric: 'Flujo completo de catálogo, tallas, carrito y pedido listo para pruebas',
    features: ['Selector de talla y color', 'Carrito y cupón BERMAN10', 'Favoritos interactivos', 'Checkout simulado (SINPE / Tarjeta)'],
    accentColor: '#78350F',
    image: '/src/assets/images/store_ropa_hero_1798010339928.jpg',
    imageAlt: 'Boutique de moda minimalista con colección de lino y sastrería para Aura Wear',
    hasLiveDemo: true,
    sampleHighlights: [
      'Agrega prendas, cambia cantidades y aplica el cupón BERMAN10',
      'Vista adaptable real tanto en celular como en escritorio',
      'Listo para integrar con SINPE Móvil, Tilopay o Stripe',
    ],
  },
  {
    id: 'techzone-cr',
    domain: 'techzonecr.com',
    name: 'TechZone CR',
    category: 'Tiendas Online',
    tier: 'Tienda de tecnología + Comparador',
    summary:
      'Tienda virtual de teléfonos, laptops y audio inalámbrico con selector de almacenamiento, comparador de especificaciones, cuotas mensuales y carrito.',
    challenge:
      'Ayudar al comprador a elegir capacidad, garantía extendida y método de pago sin abandonar la página del producto.',
    solution:
      'Catálogo filtrable con comparativa lado a lado, cálculo de cuotas a 6 o 12 meses, garantía opcional y flujo de compra completo simulado.',
    outcomeMetric: 'Experiencia de compra tecnológica con cuotas y comparador en vivo',
    features: ['Variantes 128GB / 256GB / 512GB', 'Comparador de equipos', 'Cuotas 0% y garantía', 'Checkout simulado + WhatsApp'],
    accentColor: '#1D4ED8',
    image: '/src/assets/images/store_tech_phone_1798010341457.jpg',
    imageAlt: 'Teléfono inteligente de titanio mate sobre base oscura para TechZone CR',
    hasLiveDemo: true,
    sampleHighlights: [
      'Compara equipos, elige almacenamiento y usa el cupón TECH5',
      'Calcula cuotas mensuales y envío o retiro en tienda',
      'Optimizado para compras desde móvil y campañas en redes',
    ],
  },
  {
    id: 'horizonte-aereo-cr',
    domain: 'bhorizontearquitectura.com',
    name: 'B Horizonte Arquitectura CR',
    category: 'Arquitectura y 3D',
    tier: 'Maquetas Virtuales 3D + Drones 4K + IA + LiDAR',
    summary:
      'Plataforma integral de maquetas interactivas virtuales para arquitectos, empresas constructoras y hoteles de lujo, junto a producción aérea 4K, video conceptual IA y nube de puntos LiDAR.',
    challenge:
      'Permitir que arquitectos, desarrolladoras y hoteles muestren proyectos no construidos desde una maqueta 3D interactiva con planos, galerías y recorridos en video, además de servicios técnicos con dron.',
    solution:
      'Maqueta 3D interactiva por niveles con cortes de plano amueblados, pins de ambiente, iluminación día/atardecer/noche, exportación de video, comparador LiDAR, simulador IA y cotizador USD/CRC.',
    outcomeMetric: '5 líneas especializadas con maqueta 3D interactiva y exportación de video',
    features: [
      'Maquetas virtuales 3D con planos',
      'Videos y recorridos desde la maqueta',
      'Drones 4K, hoteles e IA conceptual',
      'Nube de puntos LiDAR (.LAS/.DXF)',
    ],
    accentColor: '#B86B3B',
    image: '/src/assets/images/drone_hero_villa_1798181758022.jpg',
    imageAlt: 'Villa de lujo frente al Pacífico para B Horizonte Arquitectura CR',
    hasLiveDemo: true,
    sampleHighlights: [
      'Explora una maqueta 3D real nivel por nivel con planos amueblados e iluminación dinámica',
      'Genera un recorrido guiado, captura imágenes PNG y descarga video directo de la maqueta',
      'Compara ortofoto vs. nube de puntos LiDAR y cotiza cualquiera de las 5 líneas en línea',
    ],
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 't1',
    quote:
      'Necesitábamos un portal profesional que mostrara propiedades con claridad en el celular y trajera clientes listos a WhatsApp. Desde el lanzamiento, cada consulta llega con el enlace exacto del inmueble.',
    author: 'Roberto López',
    role: 'Asesor de inversión',
    company: 'Prosperidad Inmobiliaria',
    result: 'Mayor orden y rapidez en cada seguimiento comercial',
    projectRef: 'prosperidadinmobiliaria.com',
    avatar: '/assets/aistudio/image_4313c849.png',
    avatarAlt: 'Roberto López, asesor de inversión en Prosperidad Inmobiliaria',
    avatarClassName: 'object-[60%_28%] scale-[1.18] origin-[60%_28%]',
  },
  {
    id: 't2',
    quote:
      'Pasamos de enviar PDFs pesados por correo a tener un catálogo claro y elegante. Nuestros clientes corporativos cotizan uniformes médicos y hoteleros en minutos.',
    author: 'Jacqui Vindas',
    role: 'Directora comercial',
    company: 'Uniformes Le Fabrique',
    result: 'Cotizaciones B2B con tallas y cantidades desde el primer mensaje',
    projectRef: 'uniformeslefabrique.com',
    avatar: '/assets/aistudio/image_b6c01dd4.png',
    avatarAlt: 'Jacqui Vindas, directora comercial en Uniformes Le Fabrique',
    avatarClassName: 'object-[50%_26%] scale-[1.35] origin-[50%_26%]',
  },
  {
    id: 't3',
    quote:
      'Como enfermera independiente que atiende extranjeros en recuperación, tener una página sencilla en español e inglés me dio el respaldo que mis pacientes necesitaban para reservar con confianza.',
    author: 'Lic. Mariana Solís',
    role: 'Enfermería domiciliaria bilingüe',
    company: 'Enfermería Care CR',
    result: 'Consultas organizadas por WhatsApp y correo antes de cada viaje',
    projectRef: 'enfermeriacarecr.com',
    avatar: '/src/assets/images/enfermeria_perfil_mariana_1798127618264.jpg',
    avatarAlt: 'Lic. Mariana Solís, enfermera profesional de Enfermería Care CR',
    avatarClassName: 'object-[50%_18%]',
  },
  {
    id: 't4',
    quote:
      'La presentación interactiva con perspectiva limpia y la estructura editorial elevaron cómo perciben nuestros planos residenciales. Además ahora medimos qué obras despiertan más interés.',
    author: 'Arq. Diego Mora',
    role: 'Socio fundador',
    company: 'Estudio Mora & Asociados',
    result: 'Reuniones iniciales más calificadas con clientes residenciales',
    projectRef: 'estudiomora-arq.com',
    avatar: '/src/assets/images/mora_perfil_firma_1798127598714.jpg',
    avatarAlt: 'Arq. Diego Mora, socio fundador en Estudio Mora y Asociados',
    avatarClassName: 'object-[50%_20%]',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-costos',
    category: 'Costos y pagos',
    question: '¿Cuánto cuesta una página web o aplicación con CRM?',
    answer:
      'El presupuesto depende del alcance y los módulos: las páginas sencillas con WhatsApp y captura de leads inician desde $390 USD; las experiencias interactivas con efectos 3D desde $950 USD; los portales inmobiliarios y aplicaciones con CRM desde $1,450 USD; y las soluciones con chatbots y automatización Gemini desde $2,200 USD. Puedes calcular un estimado exacto al instante en nuestro cotizador automático.',
  },
  {
    id: 'faq-plazos',
    category: 'Plazos',
    question: '¿Cuánto tiempo toma desarrollar y lanzar mi proyecto?',
    answer:
      'Los plazos promedio son de 1 a 2 semanas para páginas sencillas, de 2 a 4 semanas para sitios interactivos 3D, de 3 a 5 semanas para portales inmobiliarios o sistemas con CRM, y de 4 a 8 semanas para plataformas completas con automatización e IA. Si requieres un lanzamiento acelerado, disponemos de modalidad prioritaria.',
  },
  {
    id: 'faq-pagos',
    category: 'Costos y pagos',
    question: '¿Cómo funcionan las formas de pago y el adelanto?',
    answer:
      'Trabajamos con un esquema transparente de 50% al iniciar el proyecto (para reservar agenda y arrancar diseño) y 50% contra entrega antes de la publicación definitiva. Aceptamos SINPE Móvil, transferencia bancaria en colones o dólares y enlace de pago con tarjeta según convenga.',
  },
  {
    id: 'faq-requisitos',
    category: 'Requisitos',
    question: '¿Qué necesito tener listo para empezar?',
    answer:
      'Basta con tener claro el objetivo de tu sitio, el nombre o logotipo de tu marca (si ya cuentas con uno), la lista principal de servicios o productos, los datos de contacto (WhatsApp y correo) y las fotos que desees incluir. Si aún no tienes textos pulidos o fotografía completa, te orientamos con la estructura y podemos ayudarte a preparar material visual.',
  },
  {
    id: 'faq-dominio',
    category: 'Requisitos',
    question: '¿El dominio y el alojamiento (hosting) van incluidos?',
    answer:
      'Recomendamos que el dominio propio quede siempre registrado a nombre de tu empresa para que conserves el control total. Te asesoramos en la compra y nos encargamos de toda la configuración técnica, certificado SSL y publicación. Además, puedes agregar un plan de mantenimiento mensual para monitoreo, copias de respaldo y ajustes continuos.',
  },
  {
    id: 'faq-revisiones',
    category: 'Plazos',
    question: '¿Cómo reviso los avances antes de publicar la página?',
    answer:
      'Compartimos un enlace de pruebas privado donde puedes navegar tu sitio real desde celular y computadora antes del lanzamiento. Realizamos rondas de ajustes acordadas en cada etapa hasta validar textos, diseño, formularios, velocidad y enlaces a WhatsApp o correo.',
  },
  {
    id: 'faq-soporte',
    category: 'Soporte y alcance',
    question: '¿Qué ocurre si después necesito cambios o nuevas funciones?',
    answer:
      'Puedes contratar un plan mensual de mantenimiento y soporte continuo para actualizaciones, seguridad y cambios frecuentes, o bien solicitar horas sueltas para ajustes puntuales sin mensualidad. Los sitios nuevos también pueden aplicar a promociones vigentes de administración gratuita durante los primeros meses.',
  },
  {
    id: 'faq-remoto-idioma',
    category: 'Soporte y alcance',
    question: '¿Atienden proyectos fuera de Guanacaste y en inglés?',
    answer:
      'Sí. Aunque nuestra sede está en Guanacaste, trabajamos de forma 100% remota con clientes en toda Costa Rica y el extranjero mediante videollamada y WhatsApp. También desarrollamos sitios bilingües (español e inglés), muy utilizados por firmas de bienes raíces, arquitectura, turismo y servicios de salud.',
  },
];

export const QUOTE_PROJECT_TYPES: QuoteProjectType[] = [
  {
    id: 'sencilla',
    label: 'Página web sencilla',
    description: 'Ideal para profesionales independientes, enfermeros, consultorios y emprendedores.',
    baseUsd: 390,
    baseWeeks: '1 – 2 semanas',
    includedPages: 3,
  },
  {
    id: 'interactiva-3d',
    label: 'Sitio interactivo con efectos 3D',
    description: 'Portafolios de arquitectura, lanzamientos de marca y presentaciones visuales premium.',
    baseUsd: 950,
    baseWeeks: '2 – 4 semanas',
    includedPages: 5,
  },
  {
    id: 'inmobiliaria',
    label: 'Portal de bienes raíces',
    description: 'Catálogo de propiedades con filtros, fichas completas y captación por WhatsApp.',
    baseUsd: 1450,
    baseWeeks: '3 – 5 semanas',
    includedPages: 8,
  },
  {
    id: 'webapp-crm',
    label: 'Aplicación web + CRM + Panel',
    description: 'Operación en línea para empresas, gestión de clientes, métricas y automatización.',
    baseUsd: 2100,
    baseWeeks: '4 – 7 semanas',
    includedPages: 10,
  },
  {
    id: 'catalogo-b2b',
    label: 'Catálogo corporativo B2B',
    description: 'Líneas de productos, uniformes o servicios con solicitud de cotizaciones por volumen.',
    baseUsd: 1150,
    baseWeeks: '3 – 4 semanas',
    includedPages: 6,
  },
  {
    id: 'tienda-online',
    label: 'Tienda digital (E-commerce)',
    description: 'Venta en línea de ropa, tecnología o productos con carrito, cupones y checkout.',
    baseUsd: 1550,
    baseWeeks: '3 – 6 semanas',
    includedPages: 8,
  },
  {
    id: 'mantenimiento',
    label: 'Solo mantenimiento y soporte',
    description: 'Para un sitio o app existente. Incluye auditoría técnica inicial y respaldo de seguridad.',
    baseUsd: 120,
    baseWeeks: '3 – 5 días',
    includedPages: 5,
  },
];

export const QUOTE_EXTRAS: QuoteExtra[] = [
  {
    id: 'gemini-chatbot',
    label: 'Chatbot potenciado por Gemini',
    detail: 'Asistente 24/7 que orienta, responde dudas y captura prospectos.',
    priceUsd: 450,
    weeksDelta: 1,
  },
  {
    id: 'crm-leads',
    label: 'Módulo CRM y registro de leads',
    detail: 'Base de datos en tiempo real con estados de seguimiento.',
    priceUsd: 380,
    weeksDelta: 1,
  },
  {
    id: 'efectos-3d',
    label: 'Escenas e interacciones 3D avanzadas',
    detail: 'Tarjetas en perspectiva, parallax y recorridos visuales.',
    priceUsd: 420,
    weeksDelta: 1,
  },
  {
    id: 'bilingue',
    label: 'Versión bilingüe (Español / Inglés)',
    detail: 'Recomendado para bienes raíces, arquitectura y atención a extranjeros.',
    priceUsd: 280,
    weeksDelta: 0.5,
  },
  {
    id: 'seo-analytics',
    label: 'SEO técnico + Panel de estadísticas',
    detail: 'Medición de procedencia, tiempo en página, WhatsApp y correo.',
    priceUsd: 260,
    weeksDelta: 0.5,
  },
  {
    id: 'whatsapp-auto',
    label: 'Flujos de WhatsApp y correo',
    detail: 'Mensajes prellenados por servicio, propiedad o cotización.',
    priceUsd: 160,
    weeksDelta: 0,
  },
];
