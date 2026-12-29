import { useMemo, useState, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  ArrowRight,
  Box,
  Building2,
  Camera,
  Check,
  Compass,
  Film,
  Layers,
  Loader2,
  MapPin,
  MessageCircle,
  Play,
  ScanLine,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  X,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { buildWhatsAppUrl, getAnalyticsContext, trackEvent } from '../../lib/analytics';
import { VirtualMaquetteViewer } from './VirtualMaquetteViewer';
import { CLIENT_SEGMENTS, GALLERY_PAIRS, MAQUETTE_IMAGES } from './VirtualMaquetteData';
import { useLanguage } from '../../lib/i18n';
import {
  BH_AI_MOODS_EN,
  BH_CAMERA_PATHS_EN,
  BH_CATEGORIES_EN,
  BH_PRODUCTIONS_EN,
  BH_QUOTE_EXTRAS_EN,
  BH_QUOTE_SERVICES_EN,
  BH_SPECIALIZED_LINES_EN,
  CLIENT_SEGMENTS_EN,
  GALLERY_PAIRS_EN,
} from './bhI18n';

interface DroneServicesDemoProps {
  isMobile: boolean;
  whatsappNumber?: string;
}

type DroneCategory =
  | 'Todos'
  | 'Maquetas Virtuales'
  | 'Bienes Raíces'
  | 'Lotes y Fincas'
  | 'Hoteles'
  | 'Arquitectura IA'
  | 'Nube de Puntos';

interface DroneProduction {
  id: string;
  title: string;
  location: string;
  category: Exclude<DroneCategory, 'Todos'>;
  image: string;
  formatTag: string;
  resolution: string;
  durationOrOutput: string;
  turnaround: string;
  summary: string;
  deliverables: string[];
  marketingUse: string;
}

const DRONE_IMAGES = {
  heroVilla: '/src/assets/images/drone_hero_villa_1798181758022.jpg',
  casaModerna: '/src/assets/images/drone_casa_moderna_1798181759006.jpg',
  loteCostero: '/src/assets/images/drone_lote_costero_1798181758089.jpg',
  hotelResort: '/src/assets/images/drone_hotel_resort_1798181759719.jpg',
  hotelAmenidades: '/src/assets/images/drone_hotel_amenidades_1798181776481.jpg',
  conceptoIa: '/src/assets/images/drone_concepto_ia_arq_1798181776154.jpg',
  lidarTerreno: '/src/assets/images/drone_lidar_terreno_1798181776100.jpg',
  lidarPuntos: '/src/assets/images/drone_lidar_nube_puntos_1798181776760.jpg',
};

const PRODUCTIONS: DroneProduction[] = [
  {
    id: 'torre-mirador-maqueta',
    title: 'Torre Mirador Pacífica · Maqueta 3D',
    location: 'Guanacaste & GAM',
    category: 'Maquetas Virtuales',
    image: MAQUETTE_IMAGES.isometricTower,
    formatTag: 'Renders 3D + WebGL + Video',
    resolution: 'Estudio HD + Órbita 3D',
    durationOrOutput: '7 niveles + Azotea + Planos 3D',
    turnaround: '7 – 12 días hábiles',
    summary:
      'Maqueta arquitectónica virtual fotorrealista con selector por piso, planos amueblados en corte 3D, iluminación día/atardecer/noche y generación directa de video HD e imagen para preventa.',
    deliverables: [
      'Renders fotorrealistas de fachada, torre isométrica, cortes 3D y azotea',
      'Selector de niveles con estado comercial (Disponible / Reservado)',
      'Planos 3D renderizados con pins de ambientes y fichas en m²',
      'Recorrido guiado, órbita 3D y exportación de video HD/PNG para ventas',
    ],
    marketingUse: 'Ideal para estudios de arquitectura, constructoras en preventa y hoteles de lujo.',
  },
  {
    id: 'residencia-santa-ana',
    title: 'Residencia Luz Nocturna',
    location: 'Santa Ana, San José',
    category: 'Bienes Raíces',
    image: DRONE_IMAGES.casaModerna,
    formatTag: '4K 60fps + FPV',
    resolution: '5.1K HDR RAW',
    durationOrOutput: 'Video 2:15 min + 28 fotos',
    turnaround: '4 días hábiles',
    summary:
      'Producción crepuscular para catálogo inmobiliario de alto valor combinando órbitas suaves exteriores y paso continuo por espejos de agua y terraza.',
    deliverables: [
      'Master 4K 60fps horizontal para web y YouTube',
      '3 Reels verticales (9:16) editados para Instagram y TikTok',
      '28 fotografías HDR corregidas para catálogo de propiedades',
      'Clips limpios sin texto para portadas y campañas pagadas',
    ],
    marketingUse: 'Ideal para corredurías y fichas de casas de lujo en catálogos web.',
  },
  {
    id: 'lote-mirador-bahia',
    title: 'Lote Mirador Bahía',
    location: 'Guanacaste Norte',
    category: 'Lotes y Fincas',
    image: DRONE_IMAGES.loteCostero,
    formatTag: 'Linderos 3D + 360°',
    resolution: '4K ProRes + 48 MP',
    durationOrOutput: 'Video 1:50 min + Panorama 360°',
    turnaround: '5 días hábiles',
    summary:
      'Vuelo de altura para lotes de inversión con marcado animado de linderos, accesos, proximidad a playa y vistas potenciales desde distintos niveles.',
    deliverables: [
      'Video con trazado animado de linderos y puntos de interés',
      'Fotografía panorámica interactiva 360° del frente marítimo',
      'Mapa aéreo con distancias a carreteras, playas y servicios',
      'Paquete ligero optimizado para WhatsApp y catálogos PDF',
    ],
    marketingUse: 'Potencia la venta de lotes y desarrollos ante inversionistas remotos.',
  },
  {
    id: 'eco-resort-nicoya',
    title: 'Eco-Resort Playa Dorada',
    location: 'Península de Nicoya',
    category: 'Hoteles',
    image: DRONE_IMAGES.hotelResort,
    formatTag: 'Campaña Hotelera',
    resolution: '5.1K D-Log M',
    durationOrOutput: 'Film 3:00 min + 45 fotos',
    turnaround: '6 días hábiles',
    summary:
      'Banco audiovisual integral al amanecer destacando ubicación frente al mar, piscina laguna y privacidad de villas para campañas de reservación directa.',
    deliverables: [
      'Spot principal de marca para portada web y Booking/Expedia',
      '5 piezas cortas verticales para temporada alta y pauta digital',
      '45 fotografías editoriales HDR de villas, playa y jardines',
      'Derechos comerciales globales de uso en web y redes',
    ],
    marketingUse: 'Aumenta reservas directas mostrando la experiencia real del resort.',
  },
  {
    id: 'hotel-pool-deck',
    title: 'Campaña Amenidades & Pool Deck',
    location: 'Costa del Pacífico Central',
    category: 'Hoteles',
    image: DRONE_IMAGES.hotelAmenidades,
    formatTag: 'Reels & Mercadeo',
    resolution: '4K HDR + Cenital',
    durationOrOutput: '6 Reels + 32 fotos',
    turnaround: '4 días hábiles',
    summary:
      'Serie aérea cenital y oblicua enfocada en piscina infinita, cabañas flotantes, restaurante y experiencia de huésped para redes y brochures.',
    deliverables: [
      '6 videos verticales 9:16 listos para pauta en Meta Ads',
      'Tomas cenitales geométricas para catálogos y web banners',
      'Corrección de color editorial para identidad visual del hotel',
      'Entrega en nube privada organizada por canal de mercadeo',
    ],
    marketingUse: 'Diseñado para departamentos de mercadeo hotelero y agencias de viaje.',
  },
  {
    id: 'pabellon-ia-dominical',
    title: 'Pabellón Orgánico · Concept Film IA',
    location: 'Dominical, Puntarenas',
    category: 'Arquitectura IA',
    image: DRONE_IMAGES.conceptoIa,
    formatTag: 'Video Conceptual IA',
    resolution: '4K Cinematográfico',
    durationOrOutput: 'Film 1:30 min + 12 keyframes',
    turnaround: '5 días hábiles',
    summary:
      'Transformamos planos, bocetos o renders preliminares en un video conceptual cinematográfico potenciado con IA antes de iniciar la construcción.',
    deliverables: [
      'Secuencia conceptual generada a partir de planos o modelo 3D',
      'Variaciones atmosféricas: día dorado, atardecer y noche',
      '12 cuadros cinematográficos en alta resolución para concursos',
      'Versión subtitulada lista para inversionistas o preventa',
    ],
    marketingUse: 'Para estudios de arquitectura y desarrolladoras en etapa de preventa.',
  },
  {
    id: 'topografia-lidar-sur',
    title: 'Levantamiento LiDAR · Terrazas Sur',
    location: 'Pérez Zeledón, San José',
    category: 'Nube de Puntos',
    image: DRONE_IMAGES.lidarTerreno,
    formatTag: 'RTK / LiDAR 3D',
    resolution: 'Densidad 180 pts/m²',
    durationOrOutput: '.LAS / .OBJ / Curvas DXF',
    turnaround: '3 – 5 días hábiles',
    summary:
      'Captura topográfica con dron RTK y nube de puntos clasificada para terreno y vegetación, lista para diseño en Civil 3D, Revit y BIM.',
    deliverables: [
      'Nube de puntos densa georreferenciada (.LAS / .LAZ / .XYZ)',
      'Modelo Digital de Terreno (DTM) y Superficie (DSM)',
      'Ortomosaico de alta resolución (GSD 1.5 cm/píxel)',
      'Curvas de nivel cada 0.5 m / 1 m exportadas a .DXF',
    ],
    marketingUse: 'Reduce errores y costos en arquitectura, movimiento de tierras e ingeniería.',
  },
];

const QUOTE_SERVICES = [
  { id: 'maqueta-virtual', label: 'Maqueta interactiva virtual (3D + Planos + Video)', baseUsd: 1450, unit: 'niveles / suites', min: 1, max: 20, step: 1, def: 4, perUnitUsd: 210, days: '7 – 12 días' },
  { id: 'casa-lujo', label: 'Casa de lujo (catálogo inmobiliario)', baseUsd: 490, unit: 'm² construcción', min: 200, max: 1500, step: 50, def: 450, perUnitUsd: 0.45, days: '4 días' },
  { id: 'lote-finca', label: 'Lote / finca de alto valor', baseUsd: 540, unit: 'hectáreas', min: 1, max: 50, step: 1, def: 5, perUnitUsd: 65, days: '4 – 5 días' },
  { id: 'hotel-resort', label: 'Paquete Hotel / Resort + mercadeo', baseUsd: 1180, unit: 'habitaciones/villas', min: 5, max: 80, step: 5, def: 20, perUnitUsd: 18, days: '6 días' },
  { id: 'video-ia', label: 'Video conceptual arquitectura (IA)', baseUsd: 780, unit: 'segundos de film', min: 30, max: 150, step: 15, def: 60, perUnitUsd: 9, days: '5 días' },
  { id: 'nube-puntos', label: 'Levantamiento dron nube de puntos (LiDAR)', baseUsd: 690, unit: 'hectáreas', min: 1, max: 80, step: 1, def: 8, perUnitUsd: 58, days: '3 – 5 días' },
];

const QUOTE_EXTRAS = [
  { id: 'video-maqueta', label: 'Paquete de videos de recorrido 4K desde maqueta 3D', usd: 280 },
  { id: 'linderos', label: 'Linderos 3D y puntos de interés en video', usd: 140 },
  { id: 'reels', label: 'Paquete de 5 Reels verticales (9:16) para redes', usd: 210 },
  { id: 'fpv', label: 'Recorrido FPV estabilizado interior / terraza', usd: 260 },
  { id: 'curvas', label: 'Curvas de nivel DXF + Ortomosaico RTK', usd: 190 },
  { id: 'express', label: 'Edición y entrega prioritaria en 48 horas', usd: 180 },
];

const AI_MOODS = [
  {
    id: 'dia',
    label: 'Día dorado',
    icon: Sun,
    filterClass: 'brightness-105 saturate-110 contrast-105',
    overlayClass: 'bg-amber-300/10',
    desc: 'Iluminación matinal nítida que resalta texturas de concreto, madera y vegetación natural.',
  },
  {
    id: 'atardecer',
    label: 'Blue Hour',
    icon: Sunset,
    filterClass: 'brightness-90 saturate-125 contrast-110 hue-rotate-[-8deg]',
    overlayClass: 'bg-gradient-to-t from-indigo-950/55 via-amber-500/15 to-slate-900/20',
    desc: 'Contraste cálido-frío preferido para portadas de lujo, preventa y firmas de arquitectura.',
  },
  {
    id: 'noche',
    label: 'Noche arq.',
    icon: Moon,
    filterClass: 'brightness-70 saturate-110 contrast-125',
    overlayClass: 'bg-gradient-to-t from-[#050B16]/85 via-sky-950/35 to-[#050B16]/55',
    desc: 'Enfatiza la iluminación arquitectónica interior, senderos y fachadas de alto impacto.',
  },
] as const;

const CAMERA_PATHS = [
  'Órbita panorámica 360°',
  'Acercamiento cinematográfico',
  'FPV fluido interior–terraza',
  'Timelapse solar 24 h',
];

const CRC_RATE = 510;

export function DroneServicesDemo({
  isMobile,
  whatsappNumber = '50670255586',
}: DroneServicesDemoProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [tab, setTab] = useState<'servicios' | 'maquetas' | 'tecnologia' | 'cotizador' | 'contacto'>('servicios');
  const [catFilter, setCatFilter] = useState<DroneCategory>('Todos');
  const [selectedProd, setSelectedProd] = useState<DroneProduction | null>(null);

  // Interactive LiDAR slider & AI concept simulator
  const [lidarSplit, setLidarSplit] = useState(52);
  const [aiMood, setAiMood] = useState<'dia' | 'atardecer' | 'noche'>('dia');
  const [cameraPath, setCameraPath] = useState(CAMERA_PATHS[0]);

  // Quote calculator state
  const [serviceId, setServiceId] = useState(QUOTE_SERVICES[0].id);
  const [scaleVal, setScaleVal] = useState(QUOTE_SERVICES[0].def);
  const [extras, setExtras] = useState<string[]>(['reels']);

  // Booking / lead form state
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [company, setCompany] = useState('');
  const [locationText, setLocationText] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const getProdLocalized = (p: DroneProduction): DroneProduction => {
    if (!isEn) return p;
    const ov = BH_PRODUCTIONS_EN[p.id];
    return ov ? { ...p, ...ov } : p;
  };

  const getServiceLocalized = (s: (typeof QUOTE_SERVICES)[number]) => {
    if (!isEn) return s;
    const ov = BH_QUOTE_SERVICES_EN[s.id];
    return ov ? { ...s, ...ov } : s;
  };

  const activeServiceRaw = useMemo(
    () => QUOTE_SERVICES.find((s) => s.id === serviceId) || QUOTE_SERVICES[0],
    [serviceId]
  );

  const activeService = useMemo(
    () => getServiceLocalized(activeServiceRaw),
    [activeServiceRaw, isEn]
  );

  const visibleProductions = useMemo(() => {
    const list =
      catFilter === 'Todos'
        ? PRODUCTIONS
        : PRODUCTIONS.filter((p) => p.category === catFilter);
    return list.map((p) => getProdLocalized(p));
  }, [catFilter, isEn]);

  const quoteMath = useMemo(() => {
    const scaleCost = Math.round(scaleVal * activeService.perUnitUsd);
    const extrasCost = extras.reduce(
      (sum, id) => sum + (QUOTE_EXTRAS.find((e) => e.id === id)?.usd || 0),
      0
    );
    const totalUsd = activeService.baseUsd + scaleCost + extrasCost;
    const totalCrc = Math.round(totalUsd * CRC_RATE);
    return { scaleCost, extrasCost, totalUsd, totalCrc };
  }, [activeService, scaleVal, extras]);

  const activeMoodObjRaw = AI_MOODS.find((m) => m.id === aiMood) || AI_MOODS[0];
  const activeMoodObj = isEn
    ? { ...activeMoodObjRaw, ...BH_AI_MOODS_EN[activeMoodObjRaw.id] }
    : activeMoodObjRaw;

  const localizedSelectedProd = selectedProd ? getProdLocalized(selectedProd) : null;

  const handleServiceChange = (id: string) => {
    const svc = QUOTE_SERVICES.find((s) => s.id === id);
    if (!svc) return;
    setServiceId(id);
    setScaleVal(svc.def);
  };

  const toggleExtra = (id: string) => {
    setExtras((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (clientName.trim().length < 2) {
      setErrorMsg(isEn ? 'Please enter your full name.' : 'Ingresa tu nombre completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setErrorMsg(isEn ? 'Please enter a valid email address.' : 'Ingresa un correo electrónico válido.');
      return;
    }

    setSubmitting(true);
    const refCode = `AERO-${Math.floor(1000 + Math.random() * 8999)}`;
    const { sessionId, meta } = getAnalyticsContext();
    const extrasLabels = extras
      .map((id) => {
        const ex = QUOTE_EXTRAS.find((x) => x.id === id);
        if (!ex) return '';
        return isEn ? BH_QUOTE_EXTRAS_EN[ex.id] || ex.label : ex.label;
      })
      .filter(Boolean)
      .join(', ');

    try {
      await addDoc(collection(db, 'leads'), {
        name: clientName.trim().slice(0, 120),
        email: clientEmail.trim().slice(0, 160),
        phone: clientPhone.trim().slice(0, 40),
        company: (company.trim() || 'B Horizonte Arquitectura CR').slice(0, 120),
        serviceInterest: `Arquitectura/3D: ${activeServiceRaw.label}`.slice(0, 120),
        message: [
          `Solicitud ${refCode} — B Horizonte Arquitectura CR`,
          `Servicio: ${activeService.label} (${scaleVal} ${activeService.unit})`,
          `Extras: ${extrasLabels || (isEn ? 'None' : 'Ninguno')}`,
          `Estimación: $${quoteMath.totalUsd} USD (₡${quoteMath.totalCrc.toLocaleString()} CRC)`,
          `Ubicación: ${locationText.trim() || (isEn ? 'TBD' : 'Por definir')}`,
          notes.trim() ? `Notas: ${notes.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n')
          .slice(0, 1200),
        source: `${meta.source} · ${meta.deviceType} · B Horizonte Arquitectura`.slice(0, 80),
        sessionId,
        status: 'nuevo',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      void trackEvent('lead_submit', `B Horizonte Arquitectura ${refCode}: ${activeService.id}`);
      setSubmittedRef(refCode);
    } catch {
      setErrorMsg(
        isEn
          ? 'Could not save your request. You can send it directly on WhatsApp.'
          : 'No se pudo guardar tu solicitud. Puedes enviarla directo por WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const extraLabelFor = (id: string) => {
    const ex = QUOTE_EXTRAS.find((x) => x.id === id);
    if (!ex) return '';
    return isEn ? BH_QUOTE_EXTRAS_EN[ex.id] || ex.label : ex.label;
  };

  const quoteWaUrl = buildWhatsAppUrl(
    whatsappNumber,
    isEn
      ? `Hi B Horizonte Arquitectura CR, I would like a quote for: ${activeService.label} (${scaleVal} ${activeService.unit}). Web estimate: $${quoteMath.totalUsd} USD (₡${quoteMath.totalCrc.toLocaleString()} CRC). Extras: ${extras.length > 0 ? extras.map(extraLabelFor).join(', ') : 'None'}.`
      : `Hola B Horizonte Arquitectura CR, quiero cotizar: ${activeService.label} (${scaleVal} ${activeService.unit}). Estimado en web: $${quoteMath.totalUsd} USD (₡${quoteMath.totalCrc.toLocaleString()} CRC). Extras: ${extras.length > 0 ? extras.map(extraLabelFor).join(', ') : 'Ninguno'}.`
  );

  return (
    <div className="bg-[#070B12] text-slate-100 min-h-[640px]">
      {/* Navegación principal */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070B12]/95 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setTab('servicios')}
            className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap"
          >
            <Camera className="h-4 w-4 text-amber-400 shrink-0" />
            <span>B Horizonte Arquitectura CR</span>
          </button>

          <nav className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5 text-[10px] sm:text-xs overflow-x-auto max-w-full">
            {(
              [
                ['servicios', isEn ? 'Catalog & Services' : 'Catálogo y Servicios'],
                ['maquetas', isEn ? 'Virtual Maquettes' : 'Maquetas Virtuales'],
                ['tecnologia', isEn ? 'AI & Point Cloud' : 'IA y Nube de Puntos'],
                ['cotizador', isEn ? 'Quote' : 'Cotizador'],
                ['contacto', isEn ? 'Book Project' : 'Agendar Proyecto'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* ==================== PESTAÑA 1: SERVICIOS Y CATÁLOGO ==================== */}
      {tab === 'servicios' && (
        <div>
          {/* Hero cinematográfico */}
          <section className="relative overflow-hidden border-b border-white/10">
            <img
              src={DRONE_IMAGES.heroVilla}
              alt={
                isEn
                  ? 'Aerial sunset shot of a luxury villa overlooking the Pacific'
                  : 'Toma aérea de villa de lujo frente al Pacífico al atardecer'
              }
              fetchPriority="high"
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover ${isMobile ? 'opacity-50' : 'opacity-65'}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070B12] via-[#070B12]/55 to-[#070B12]/40" />

            <div className={`relative z-10 max-w-6xl mx-auto px-5 ${isMobile ? 'py-12' : 'py-20'}`}>
              <p className="font-mono text-[11px] uppercase tracking-wider text-amber-300">
                {isEn
                  ? '3D Virtual Maquettes · 4K Drones · Architectural AI · LiDAR Topography'
                  : 'Maquetas Virtuales 3D · Drones 4K · IA Arquitectónica · Topografía LiDAR'}
              </p>
              <h2
                className={`mt-2 max-w-3xl font-display font-extrabold tracking-tight leading-[1.06] text-white ${
                  isMobile ? 'text-2xl' : 'text-5xl'
                }`}
              >
                {isEn
                  ? 'Interactive virtual maquettes, aerial production & 3D technology for architecture'
                  : 'Maquetas virtuales interactivas, producción aérea y tecnología 3D para arquitectura'}
              </h2>
              <p className="mt-4 max-w-2xl text-xs sm:text-base leading-relaxed text-slate-200">
                {isEn
                  ? 'We build interactive virtual maquettes with floor plans, walkthroughs, and videos for architects, developers, and luxury hotels—integrated with 4K drone cinema, AI concept films, and LiDAR surveys.'
                  : 'Desarrollamos maquetas interactivas virtuales con planos, recorridos y videos para arquitectos, constructoras y hoteles de lujo, integradas con tomas 4K con dron, video conceptual IA y levantamientos LiDAR.'}
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setTab('maquetas')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
                >
                  <Box className="h-4 w-4" />
                  <span>{isEn ? 'Explore 3D virtual maquette' : 'Explorar maqueta virtual 3D'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('cotizador')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 backdrop-blur-sm"
                >
                  <span>{isEn ? 'Quote project' : 'Cotizar proyecto'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href={quoteWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackEvent('whatsapp_click', 'B Horizonte Arquitectura Hero', 'whatsappClicks')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className={`mt-10 grid gap-4 border-t border-white/15 pt-5 text-xs ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
                <div>
                  <p className="font-mono text-sm font-bold text-amber-300 tabular-nums">WebGL 3D</p>
                  <p className="text-slate-300">{isEn ? 'Maquettes, plans & tours' : 'Maquetas, planos y tours'}</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-white tabular-nums">5.1K / 60fps</p>
                  <p className="text-slate-300">{isEn ? 'Aerial cinema & indoor FPV' : 'Cine aéreo y FPV interior'}</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-white tabular-nums">AI 4K</p>
                  <p className="text-slate-300">{isEn ? 'Concepts before breaking ground' : 'Conceptos antes de construir'}</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-bold text-sky-300 tabular-nums">±2 cm RTK</p>
                  <p className="text-slate-300">{isEn ? 'Point cloud .LAS / .DXF' : 'Nube de puntos .LAS / .DXF'}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Destacado interactivo hacia la nueva sección de Maquetas Virtuales */}
          <section className="border-b border-[#DDD5C5] bg-[#F5F2EB] text-[#1B1917]">
            <div className={`max-w-6xl mx-auto px-5 grid gap-6 ${isMobile ? 'py-8 grid-cols-1' : 'py-12 grid-cols-12 items-center'}`}>
              <div className={isMobile ? '' : 'col-span-7 space-y-3'}>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9E562E]">
                  {isEn
                    ? 'Featured line · Architects, Developers & Luxury Hotels'
                    : 'Nueva línea destacada · Arquitectos, Constructoras y Hoteles de Lujo'}
                </p>
                <h3 className={`font-display font-bold leading-tight ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                  {isEn
                    ? 'Interactive virtual maquettes with per-level plans and live exported video'
                    : 'Maquetas virtuales interactivas con planos por nivel y videos generados en vivo'}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-stone-600 max-w-2xl">
                  {isEn
                    ? 'Explore our demo 3D maquette crafted for residential towers and boutique hotels: select each floor, open its furnished 3D cutaway plan, toggle day/sunset/night lighting, and export images or walkthrough video.'
                    : 'Recorre nuestra maqueta 3D de demostración inspirada en torres residenciales y hoteles boutique: selecciona cada piso, abre el plano amueblado en corte 3D, cambia la luz entre día, atardecer y noche, y exporta imágenes o videos del recorrido.'}
                </p>
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('maquetas')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#B86B3B] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#9E562E] transition-colors"
                  >
                    <Box className="h-4 w-4" />
                    <span>{isEn ? 'Open interactive maquette' : 'Abrir maqueta interactiva'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleServiceChange('maqueta-virtual');
                      setTab('cotizador');
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#CFC5B4] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#1B1917] hover:bg-[#EFECE4]"
                  >
                    <span>{isEn ? 'Quote my maquette' : 'Cotizar mi maqueta'}</span>
                  </button>
                </div>
              </div>
              <div className={`${isMobile ? '' : 'col-span-5'} relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#DDD5C5] bg-[#F3EFE6] shadow-sm`}>
                <img
                  src={MAQUETTE_IMAGES.isometricTower}
                  alt={
                    isEn
                      ? 'Photorealistic virtual maquette by B Horizonte Arquitectura CR'
                      : 'Maqueta virtual fotorrealista para B Horizonte Arquitectura CR'
                  }
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1B1917]/60 via-transparent to-transparent" />
                <button
                  type="button"
                  onClick={() => setTab('maquetas')}
                  className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#1B1917] shadow-md hover:bg-[#B86B3B] hover:text-white transition-colors"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{isEn ? 'Explore realistic maquette' : 'Explorar maqueta realista'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* 5 Líneas principales de servicio */}
          <section className={`max-w-6xl mx-auto px-5 ${isMobile ? 'py-10' : 'py-14'}`}>
            <div className="max-w-2xl mb-8">
              <p className="text-xs font-semibold text-amber-400">
                {isEn ? 'Specialized lines' : 'Líneas especializadas'}
              </p>
              <h3 className={`mt-1 font-display font-bold text-white ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                {isEn
                  ? 'Five solutions built to design, visualize, and sell'
                  : 'Cinco soluciones diseñadas para proyectar, visualizar y vender'}
              </h3>
            </div>

            <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {[
                {
                  icon: Box,
                  title: 'Maquetas Interactivas Virtuales 3D',
                  desc: 'Desarrollamos gemelos digitales interactivos para arquitectos, empresas constructoras y hoteles de lujo: navegación por pisos, planos amueblados en corte 3D, galerías editoriales y videos generados desde la maqueta.',
                  points: ['Cortes 3D por nivel y pins interactivos', 'Exportación de imágenes PNG y video WebM'],
                  accent: 'text-amber-300',
                  filter: 'Maquetas Virtuales' as DroneCategory,
                  featured: true,
                },
                {
                  icon: Building2,
                  title: 'Bienes Raíces: Casas de Lujo y Lotes',
                  desc: 'Eleva tus catálogos inmobiliarios con recorridos aéreos 4K, tomas al atardecer, marcado animado de linderos para lotes y fotografías listas para fichas web.',
                  points: ['Videos horizontales y Reels 9:16', 'Linderos 3D y puntos de interés'],
                  accent: 'text-amber-400',
                  filter: 'Bienes Raíces' as DroneCategory,
                },
                {
                  icon: Film,
                  title: 'Hoteles: Videos, Imagen y Mercadeo',
                  desc: 'Bancos visuales editoriales para sitios web, Booking, agencias de viajes y redes sociales: amenidades, playa, arquitectura y narrativa de huésped.',
                  points: ['Fotografía HDR de temporada', 'Campañas listas para pauta digital'],
                  accent: 'text-amber-400',
                  filter: 'Hoteles' as DroneCategory,
                },
                {
                  icon: Sparkles,
                  title: 'Videos Conceptuales IA para Arquitectura',
                  desc: 'Convierte renders, bocetos o modelos BIM en películas conceptuales realistas con transiciones de luz diurna, blue hour y noche antes de poner un bloque.',
                  points: ['Simulación atmosférica realista', 'Piezas de preventa e inversionistas'],
                  accent: 'text-sky-300',
                  filter: 'Arquitectura IA' as DroneCategory,
                },
                {
                  icon: ScanLine,
                  title: 'Levantamiento con Dron por Nube de Puntos',
                  desc: 'Fotogrametría y LiDAR con precisión RTK para obtener nubes de puntos densas, curvas de nivel, ortomosaicos y modelos DTM/DSM listos para ingeniería.',
                  points: ['Exportación .LAS, .LAZ, .OBJ y .DXF', 'Compatible con Revit y Civil 3D'],
                  accent: 'text-sky-300',
                  filter: 'Nube de Puntos' as DroneCategory,
                },
              ].map((svc) => {
                const Icon = svc.icon;
                const ov = isEn ? BH_SPECIALIZED_LINES_EN[svc.filter] : undefined;
                const title = ov?.title || svc.title;
                const desc = ov?.desc || svc.desc;
                const points = ov?.points || svc.points;
                return (
                  <div
                    key={svc.filter}
                    className="rounded-2xl border border-white/10 bg-[#0D131F] p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-amber-400/40 transition-colors"
                  >
                    <div>
                      <Icon className={`h-5 w-5 ${svc.accent}`} />
                      <h4 className="mt-3 text-base font-bold text-white">{title}</h4>
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-300">
                        {desc}
                      </p>
                      <ul className="mt-3 space-y-1 text-xs text-slate-400">
                        {points.map((pt) => (
                          <li key={pt} className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        svc.filter === 'Maquetas Virtuales'
                          ? setTab('maquetas')
                          : setCatFilter(svc.filter)
                      }
                      className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
                    >
                      <span>
                        {svc.filter === 'Maquetas Virtuales'
                          ? isEn ? 'Open interactive 3D maquette' : 'Abrir maqueta interactiva 3D'
                          : isEn ? 'See examples from this line' : 'Ver ejemplos de esta línea'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Catálogo filtrable de producciones */}
          <section className="bg-[#F6F8FA] text-slate-900 border-t border-slate-200">
            <div className={`max-w-6xl mx-auto px-5 ${isMobile ? 'py-10' : 'py-14'}`}>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-semibold text-amber-700">
                    {isEn ? 'Production catalog' : 'Catálogo de producciones'}
                  </p>
                  <h3 className={`mt-1 font-display font-bold text-slate-900 ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                    {isEn
                      ? 'Examples ready for catalogs, hotels, and engineering teams'
                      : 'Ejemplos listos para catálogos, hoteles y proyectos técnicos'}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'Todos',
                      'Maquetas Virtuales',
                      'Bienes Raíces',
                      'Lotes y Fincas',
                      'Hoteles',
                      'Arquitectura IA',
                      'Nube de Puntos',
                    ] as DroneCategory[]
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatFilter(cat)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        catFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {isEn ? BH_CATEGORIES_EN[cat] || cat : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                {visibleProductions.map((item) => (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white hover:shadow-md transition-shadow"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProd(item)}
                      className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950 text-left"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                      <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                        <Play className="h-3 w-3 text-amber-400 fill-amber-400" />
                        {item.formatTag}
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col p-4">
                      <p className="font-mono text-[11px] text-amber-700 font-semibold">
                        {isEn ? BH_CATEGORIES_EN[item.category] || item.category : item.category}
                      </p>
                      <h4 className="mt-0.5 text-sm sm:text-base font-bold text-slate-900">
                        {item.title}
                      </h4>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" />
                        {item.location}
                      </p>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-600 line-clamp-2">
                        {item.summary}
                      </p>

                      <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="font-mono text-[11px] font-semibold text-slate-700">
                          {item.resolution}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedProd(item)}
                          className="font-semibold text-slate-900 hover:text-amber-700 inline-flex items-center gap-1"
                        >
                          <span>{isEn ? 'Deliverables' : 'Entregables'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== PESTAÑA 2: MAQUETAS VIRTUALES INTERACTIVAS ==================== */}
      {tab === 'maquetas' && (
        <div className="bg-[#F5F2EB] text-[#1B1917]">
          {/* Hero editorial estilo arquitectura contemporánea (atardecer dorado) */}
          <section className="relative overflow-hidden border-b border-[#DDD5C5] bg-[#B86B3B] text-white">
            <img
              src={MAQUETTE_IMAGES.heroSunset}
              alt={
                isEn
                  ? 'Contemporary cedar and glass facade at sunset for B Horizonte Arquitectura CR'
                  : 'Fachada contemporánea en cedro y cristal al atardecer para B Horizonte Arquitectura CR'
              }
              referrerPolicy="no-referrer"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#211812]/88 via-[#59341E]/55 to-transparent" />
            <div className={`relative z-10 max-w-6xl mx-auto px-5 ${isMobile ? 'py-12' : 'py-24'}`}>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#F5C5A3]">
                {isEn
                  ? 'B Horizonte Arquitectura CR · Photorealistic Virtual Maquettes'
                  : 'B Horizonte Arquitectura CR · Maquetas Virtuales Fotorrealistas'}
              </p>
              <h2
                className={`mt-2 max-w-xl font-display font-extrabold tracking-tight leading-[1.03] ${
                  isMobile ? 'text-3xl' : 'text-5xl'
                }`}
              >
                {isEn
                  ? 'A new perspective before breaking ground'
                  : 'Una nueva perspectiva antes de construir'}
              </h2>
              <p className="mt-3 max-w-lg text-xs sm:text-base leading-relaxed text-stone-100/95">
                {isEn
                  ? 'We combine studio architectural visualization (Blender Cycles aesthetic), furnished 3D cutaway floor plans, interactive orbit, and HD walkthrough videos in one web experience.'
                  : 'Combinamos visualización arquitectónica de estudio (estilo Blender Cycles), planos en corte 3D amueblados, órbita interactiva y videos de recorrido HD en una sola experiencia web.'}
              </p>
            </div>
          </section>

          {/* Escenario principal interactivo 3D */}
          <section className={`max-w-6xl mx-auto px-5 ${isMobile ? 'py-8' : 'py-12'} space-y-5`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9E562E]">
                  {isEn
                    ? 'Interactive demo · Torre Mirador Pacífica'
                    : 'Demostración interactiva · Torre Mirador Pacífica'}
                </p>
                <h3 className={`mt-1 font-display font-bold text-[#1B1917] ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                  {isEn
                    ? 'Explore the 3D maquette, floor plans, rooftop & live video'
                    : 'Explora la maqueta 3D, planos por nivel, azotea y video en vivo'}
                </h3>
              </div>
              <p className="text-xs text-stone-600 max-w-sm">
                {isEn ? (
                  <>
                    Click <strong>Generate video</strong> to download a real walkthrough clip from the maquette or tap any floor to view its interior plan.
                  </>
                ) : (
                  <>
                    Usa el botón <strong>Generar video</strong> para descargar un clip real del recorrido desde la maqueta o toca cualquier nivel para ver su plano interior.
                  </>
                )}
              </p>
            </div>

            <VirtualMaquetteViewer
              isMobile={isMobile}
              onRequestQuoteForFloor={(floor) => {
                handleServiceChange('maqueta-virtual');
                setNotes(
                  isEn
                    ? `Interested in a virtual maquette similar to Torre Mirador (ref Level ${floor.code} · ${floor.layoutName}).`
                    : `Interesado en maqueta virtual similar a Torre Mirador (referencia Nivel ${floor.code} · ${floor.layoutName}).`
                );
                setTab('cotizador');
              }}
            />
          </section>

          {/* Galería editorial conectada con la maqueta */}
          <section className="border-t border-[#DDD5C5] bg-white">
            <div className={`max-w-6xl mx-auto px-5 ${isMobile ? 'py-10 space-y-10' : 'py-14 space-y-14'}`}>
              {GALLERY_PAIRS.map((pairRaw) => {
                const pair = isEn
                  ? { ...pairRaw, ...GALLERY_PAIRS_EN[pairRaw.id] }
                  : pairRaw;
                return (
                <div
                  key={pair.id}
                  className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-center'}`}
                >
                  <div className={`${isMobile ? '' : 'col-span-4'} space-y-2.5`}>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9E562E]">
                      {pair.eyebrow}
                    </p>
                    <h4 className="font-display text-xl sm:text-2xl font-bold text-[#1B1917] leading-tight">
                      {pair.title}
                    </h4>
                    <p className="text-xs sm:text-sm leading-relaxed text-stone-600">
                      {pair.description}
                    </p>
                  </div>
                  <div className={`${isMobile ? '' : 'col-span-8'} grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <figure className="space-y-1.5">
                      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#EFECE4]">
                        <img
                          src={pair.primaryImage}
                          alt={pair.primaryAlt}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                        />
                      </div>
                      <figcaption className="text-[11px] font-medium text-stone-500">
                        {pair.primaryCaption}
                      </figcaption>
                    </figure>
                    <figure className="space-y-1.5">
                      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#EFECE4]">
                        <img
                          src={pair.secondaryImage}
                          alt={pair.secondaryAlt}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                        />
                      </div>
                      <figcaption className="text-[11px] font-medium text-stone-500">
                        {pair.secondaryCaption}
                      </figcaption>
                    </figure>
                  </div>
                </div>
                );
              })}
            </div>
          </section>

          {/* 3 segmentos objetivo: Arquitectos, Constructoras, Hoteles de Lujo */}
          <section className="border-t border-[#DDD5C5] bg-[#F5F2EB]">
            <div className={`max-w-6xl mx-auto px-5 ${isMobile ? 'py-10' : 'py-14'} space-y-8`}>
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9E562E]">
                  {isEn ? 'Tailored development' : 'Desarrollo a medida'}
                </p>
                <h3 className={`mt-1 font-display font-bold text-[#1B1917] ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                  {isEn
                    ? 'Designed for architects, construction firms, and luxury hotels'
                    : 'Pensado para arquitectos, empresas constructoras y hoteles de lujo'}
                </h3>
              </div>

              <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                {CLIENT_SEGMENTS.map((segRaw) => {
                  const seg = isEn
                    ? { ...segRaw, ...CLIENT_SEGMENTS_EN[segRaw.id] }
                    : segRaw;
                  return (
                  <div
                    key={seg.id}
                    className="rounded-2xl border border-[#DDD5C5] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm"
                  >
                    <div className="space-y-2.5">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9E562E]">
                        {seg.audience}
                      </p>
                      <h4 className="font-display text-lg font-bold text-[#1B1917] leading-snug">
                        {seg.title}
                      </h4>
                      <p className="text-xs leading-relaxed text-stone-600">{seg.description}</p>
                      <ul className="pt-2 space-y-1.5 text-xs text-stone-700">
                        {seg.deliverables.map((d) => (
                          <li key={d} className="flex items-start gap-2">
                            <Check className="h-3.5 w-3.5 text-[#B86B3B] shrink-0 mt-0.5" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleServiceChange('maqueta-virtual');
                        setTab('cotizador');
                      }}
                      className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#9E562E] hover:text-[#1B1917]"
                    >
                      <span>
                        {isEn
                          ? `Quote for ${seg.audience.toLowerCase()}`
                          : `Cotizar para ${seg.audience.toLowerCase()}`}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  );
                })}
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-[#1B1917] text-white shadow-lg">
                <img
                  src={MAQUETTE_IMAGES.lobbyEvening}
                  alt={
                    isEn
                      ? 'Double-height illuminated lobby at sunset for B Horizonte Arquitectura CR'
                      : 'Lobby de doble altura iluminado al atardecer en B Horizonte Arquitectura CR'
                  }
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-70"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#161310]/92 via-[#161310]/70 to-[#161310]/45" />
                <div className="relative z-10 p-6 sm:p-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
                  <div className="max-w-xl">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#F0B48A]">
                      {isEn
                        ? 'Have CAD, Revit, ArchiCAD, or Blender files?'
                        : '¿Tienes planos CAD, Revit, ArchiCAD o Blender?'}
                    </p>
                    <h4 className="mt-1 font-display text-2xl sm:text-3xl font-bold leading-tight">
                      {isEn
                        ? 'A place to captivate buyers before the first stone is laid'
                        : 'Un espacio para enamorar a tus clientes antes de la primera piedra'}
                    </h4>
                    <p className="mt-2 text-xs sm:text-sm text-stone-200">
                      {isEn
                        ? 'We deliver photorealistic web maquettes with per-level selectors, rendered 3D floor plans, rooftop views, and ready-to-present HD sales videos.'
                        : 'Entregamos maquetas web fotorrealistas con selector por nivel, planos 3D renderizados, azotea y video comercial HD listo para presentar.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleServiceChange('maqueta-virtual');
                        setTab('cotizador');
                      }}
                      className="rounded-xl bg-[#B86B3B] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#9E562E] transition-colors"
                    >
                      {isEn ? 'Quote virtual maquette' : 'Cotizar maqueta virtual'}
                    </button>
                    <a
                      href={quoteWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== PESTAÑA 3: IA Y NUBE DE PUNTOS ==================== */}
      {tab === 'tecnologia' && (
        <div className={`max-w-6xl mx-auto px-5 space-y-12 ${isMobile ? 'py-8' : 'py-12'}`}>
          {/* Comparador interactivo Fotogrametría vs Nube de Puntos LiDAR */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-xs text-sky-300">
                  <ScanLine className="h-3.5 w-3.5" />
                  {isEn ? 'RTK / LiDAR drone survey' : 'Levantamiento por dron RTK / LiDAR'}
                </p>
                <h2 className={`mt-1 font-display font-bold text-white ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                  {isEn
                    ? 'From raw aerial capture to georeferenced 3D point cloud'
                    : 'De captura aérea real a nube de puntos 3D georreferenciada'}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl">
                  {isEn
                    ? 'Drag the slider to compare the raw terrain orthophoto against the classified point cloud model by elevation and vegetation.'
                    : 'Desliza la barra para comparar la ortofoto cruda del terreno frente al modelo de nube de puntos clasificada por elevación y vegetación.'}
                </p>
              </div>
              <span className="font-mono text-xs text-sky-300 tabular-nums">
                {isEn ? `Split view: ${lidarSplit}%` : `División visual: ${lidarSplit}%`}
              </span>
            </div>

            <div className="relative aspect-[16/9] max-h-[480px] w-full overflow-hidden rounded-2xl border border-white/15 bg-black select-none">
              <img
                src={DRONE_IMAGES.lidarPuntos}
                alt={
                  isEn
                    ? '3D LiDAR point cloud classified by elevation'
                    : 'Nube de puntos LiDAR 3D clasificada por elevación'
                }
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${lidarSplit}%` }}
              >
                <img
                  src={DRONE_IMAGES.lidarTerreno}
                  alt={
                    isEn
                      ? 'Original aerial photogrammetry of the terrain'
                      : 'Fotogrametría aérea original del terreno'
                  }
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full max-w-none object-cover"
                  style={{ width: `${10000 / Math.max(lidarSplit, 1)}%` }}
                />
              </div>
              {/* Línea divisoria */}
              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.8)]"
                style={{ left: `${lidarSplit}%` }}
              />
              <span className="absolute top-3 left-3 rounded-md bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                {isEn ? 'Aerial Photo / Orthomosaic' : 'Foto aérea / Ortomosaico'}
              </span>
              <span className="absolute top-3 right-3 rounded-md bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-sky-300 backdrop-blur-sm">
                {isEn ? 'LiDAR Point Cloud (.LAS)' : 'Nube de Puntos LiDAR (.LAS)'}
              </span>
            </div>

            <input
              type="range"
              min={5}
              max={95}
              value={lidarSplit}
              onChange={(e) => setLidarSplit(Number(e.target.value))}
              aria-label={
                isEn
                  ? 'Compare aerial photo and LiDAR point cloud'
                  : 'Comparar foto aérea y nube de puntos LiDAR'
              }
              className="w-full accent-sky-400 cursor-pointer"
            />

            <div className={`grid gap-3 text-xs ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
              {(isEn
                ? [
                    ['180 – 300 pts/m²', 'Point density'],
                    ['±2 cm horizontal', 'RTK / PPK accuracy'],
                    ['.LAS · .LAZ · .XYZ', 'Point cloud formats'],
                    ['.DXF · .OBJ · DTM', 'BIM & Civil 3D'],
                  ]
                : [
                    ['180 – 300 pts/m²', 'Densidad de puntos'],
                    ['±2 cm horizontal', 'Precisión RTK / PPK'],
                    ['.LAS · .LAZ · .XYZ', 'Nube de puntos'],
                    ['.DXF · .OBJ · DTM', 'BIM y Civil 3D'],
                  ]
              ).map(([num, lbl]) => (
                <div key={lbl} className="rounded-xl border border-white/10 bg-[#0D131F] p-4">
                  <p className="font-mono text-sm font-bold text-sky-300 tabular-nums">{num}</p>
                  <p className="mt-0.5 text-slate-400">{lbl}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Simulador de videos conceptuales con IA para arquitectura */}
          <div className="border-t border-white/10 pt-10 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-xs text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isEn
                    ? 'AI-powered concept film preview'
                    : 'Previsualización de video conceptual potenciado con IA'}
                </p>
                <h3 className={`mt-1 font-display font-bold text-white ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                  {isEn
                    ? 'Atmospheres & camera paths for unbuilt projects'
                    : 'Atmósferas y trayectorias de cámara para proyectos no construidos'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleServiceChange('video-ia');
                  setTab('cotizador');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <span>{isEn ? 'Quote AI concept video' : 'Cotizar video conceptual IA'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-stretch'}`}>
              <div className={`${isMobile ? '' : 'col-span-8'} relative aspect-[16/9] overflow-hidden rounded-2xl border border-white/15 bg-black`}>
                <img
                  src={DRONE_IMAGES.conceptoIa}
                  alt={
                    isEn
                      ? 'Architectural AI concept video simulation'
                      : 'Simulación de video conceptual arquitectónico con IA'
                  }
                  loading="lazy"
                  decoding="async"
                  className={`h-full w-full object-cover transition-all duration-500 ${activeMoodObj.filterClass}`}
                />
                <div className={`absolute inset-0 transition-all duration-500 ${activeMoodObj.overlayClass}`} />
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/75 px-3.5 py-2 text-xs text-white backdrop-blur-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <Compass className="h-3.5 w-3.5 text-amber-400" />
                    {isEn ? 'Path:' : 'Trayectoria:'}{' '}
                    <strong>{isEn ? BH_CAMERA_PATHS_EN[cameraPath] || cameraPath : cameraPath}</strong>
                  </span>
                  <span className="font-mono text-amber-300">{activeMoodObj.label}</span>
                </div>
              </div>

              <div className={`${isMobile ? '' : 'col-span-4'} rounded-2xl border border-white/10 bg-[#0D131F] p-5 flex flex-col justify-between gap-5`}>
                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                      {isEn ? 'AI atmospheric lighting' : 'Iluminación atmosférica IA'}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {AI_MOODS.map((mRaw) => {
                        const Icon = mRaw.icon;
                        const label = isEn ? BH_AI_MOODS_EN[mRaw.id]?.label || mRaw.label : mRaw.label;
                        const active = aiMood === mRaw.id;
                        return (
                          <button
                            key={mRaw.id}
                            type="button"
                            onClick={() => setAiMood(mRaw.id)}
                            className={`flex flex-col items-center gap-1 rounded-lg border py-2.5 text-[11px] font-semibold transition-colors ${
                              active
                                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {activeMoodObj.desc}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                      {isEn ? 'Camera trajectory' : 'Trayectoria de cámara'}
                    </p>
                    <div className="space-y-1.5">
                      {CAMERA_PATHS.map((cp) => (
                        <button
                          key={cp}
                          type="button"
                          onClick={() => setCameraPath(cp)}
                          className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            cameraPath === cp
                              ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {isEn ? BH_CAMERA_PATHS_EN[cp] || cp : cp}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 border-t border-white/10 pt-3">
                  {isEn
                    ? 'Compatible with SketchUp, Revit, ArchiCAD, Lumion, or hand-drawn architectural sketches.'
                    : 'Compatible con entradas en SketchUp, Revit, ArchiCAD, Lumion o bocetos arquitectónicos.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PESTAÑA 4: COTIZADOR ==================== */}
      {tab === 'cotizador' && (
        <div className="bg-[#F6F8FA] text-slate-900 min-h-[600px]">
          <div className={`max-w-5xl mx-auto px-5 ${isMobile ? 'py-8' : 'py-12'}`}>
            <div className="max-w-2xl mb-6">
              <p className="text-xs font-semibold text-amber-700">
                {isEn ? 'Instant estimator' : 'Cotizador instantáneo'}
              </p>
              <h2 className={`mt-1 font-display font-bold text-slate-900 ${isMobile ? 'text-xl' : 'text-3xl'}`}>
                {isEn
                  ? 'Estimate your virtual maquette, aerial film, or LiDAR survey'
                  : 'Calcula tu producción aérea, campaña hotelera o levantamiento LiDAR'}
              </h2>
            </div>

            <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-start'}`}>
              <div className={`${isMobile ? '' : 'col-span-7'} rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5`}>
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-2">
                    {isEn ? '1. Select main service' : '1. Selecciona el servicio principal'}
                  </label>
                  <div className="space-y-2">
                    {QUOTE_SERVICES.map((svcRaw) => {
                      const svc = getServiceLocalized(svcRaw);
                      return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => handleServiceChange(svc.id)}
                        className={`w-full rounded-xl border px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                          serviceId === svc.id
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-xs sm:text-sm font-semibold">{svc.label}</span>
                        <span
                          className={`font-mono text-xs tabular-nums shrink-0 ${
                            serviceId === svc.id ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          {isEn ? `From $${svc.baseUsd}` : `Desde $${svc.baseUsd}`}
                        </span>
                      </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-bold text-slate-900">
                      {isEn ? `2. Scale (${activeService.unit})` : `2. Escala (${activeService.unit})`}
                    </span>
                    <span className="font-mono font-bold text-amber-700 tabular-nums">
                      {scaleVal} {activeService.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={activeService.min}
                    max={activeService.max}
                    step={activeService.step}
                    value={scaleVal}
                    onChange={(e) => setScaleVal(Number(e.target.value))}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <div className="flex justify-between font-mono text-[10px] text-slate-400 mt-1">
                    <span>{activeService.min}</span>
                    <span>{activeService.max}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-2">
                    {isEn ? '3. Optional add-ons' : '3. Entregables adicionales'}
                  </label>
                  <div className="space-y-2">
                    {QUOTE_EXTRAS.map((ex) => {
                      const checked = extras.includes(ex.id);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => toggleExtra(ex.id)}
                          className={`w-full rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left text-xs transition-colors ${
                            checked
                              ? 'border-amber-600 bg-amber-50 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Check className={`h-3.5 w-3.5 ${checked ? 'text-amber-700' : 'text-slate-300'}`} />
                            {isEn ? BH_QUOTE_EXTRAS_EN[ex.id] || ex.label : ex.label}
                          </span>
                          <span className="font-mono font-semibold text-slate-700 tabular-nums shrink-0">
                            +${ex.usd}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className={`${isMobile ? '' : 'col-span-5'} rounded-2xl bg-[#070B12] text-white p-6 space-y-5`}>
                <div>
                  <p className="font-mono text-[11px] text-amber-300">
                    {isEn ? 'Reference estimate' : 'Estimación referencial'}
                  </p>
                  <p className="mt-1 font-mono text-4xl font-bold text-white tabular-nums">
                    ${quoteMath.totalUsd.toLocaleString()}
                    <span className="text-sm font-normal text-slate-400"> USD</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                    ≈ ₡{quoteMath.totalCrc.toLocaleString()} CRC ·{' '}
                    {isEn ? `Est. delivery ${activeService.days}` : `Entrega est. ${activeService.days}`}
                  </p>
                </div>

                <div className="space-y-2 border-y border-white/10 py-4 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>
                      {isEn ? `Base fee (${activeService.label})` : `Tarifa base (${activeService.label})`}
                    </span>
                    <span className="font-mono tabular-nums">${activeService.baseUsd}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>
                      {isEn
                        ? `Coverage (${scaleVal} ${activeService.unit})`
                        : `Cobertura (${scaleVal} ${activeService.unit})`}
                    </span>
                    <span className="font-mono tabular-nums">${quoteMath.scaleCost}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>
                      {isEn ? `Selected add-ons (${extras.length})` : `Extras seleccionados (${extras.length})`}
                    </span>
                    <span className="font-mono tabular-nums">${quoteMath.extrasCost}</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('contacto')}
                    className="w-full rounded-lg bg-amber-500 py-2.5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
                  >
                    {isEn ? 'Book project with this quote' : 'Agendar proyecto con esta cotización'}
                  </button>
                  <a
                    href={quoteWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{isEn ? 'Send quote on WhatsApp' : 'Enviar cotización por WhatsApp'}</span>
                  </a>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isEn
                    ? 'WebGL interactive maquettes, insured licensed drone operators, and deliverables ready for pre-sales, hotels, and engineering.'
                    : 'Desarrollo de maquetas web WebGL, operadores certificados de dron con seguro y entregables listos para preventa, hoteles e ingeniería.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PESTAÑA 5: AGENDAR PROYECTO ==================== */}
      {tab === 'contacto' && (
        <div className="bg-[#F6F8FA] text-slate-900 min-h-[600px]">
          <div className={`max-w-3xl mx-auto px-5 ${isMobile ? 'py-8' : 'py-12'}`}>
            {submittedRef ? (
              <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center space-y-4 shadow-sm">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#15803D] text-white">
                  <Check className="h-6 w-6" />
                </span>
                <p className="font-mono text-xs font-semibold text-[#15803D]">
                  {isEn ? `Request saved · ${submittedRef}` : `Solicitud registrada · ${submittedRef}`}
                </p>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {isEn ? 'We received your project request' : 'Recibimos tu solicitud de proyecto'}
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {isEn ? (
                    <>
                      We will review scope, available plans, or airspace to confirm your quote for{' '}
                      <strong>{activeService.label}</strong> (${quoteMath.totalUsd} USD est.).
                    </>
                  ) : (
                    <>
                      Revisaremos alcance, planos disponibles o espacio aéreo para confirmar tu cotización de{' '}
                      <strong>{activeService.label}</strong> (${quoteMath.totalUsd} USD est.).
                    </>
                  )}
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <a
                    href={quoteWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{isEn ? 'Confirm on WhatsApp' : 'Confirmar por WhatsApp'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRef(null);
                      setTab('servicios');
                    }}
                    className="rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    {isEn ? 'Back to catalog' : 'Volver al catálogo'}
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleBookingSubmit(e)}
                className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-amber-700">
                      {isEn ? 'Project coordination' : 'Coordinación operativa'}
                    </p>
                    <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-slate-900">
                      {isEn
                        ? 'Book a virtual maquette, flight, or AI concept film'
                        : 'Agendar maqueta virtual, vuelo o video conceptual IA'}
                    </h2>
                  </div>
                  <div className="rounded-lg bg-slate-100 px-3 py-1.5 text-right">
                    <p className="text-[10px] text-slate-500">
                      {isEn ? 'Current estimate' : 'Cotización actual'}
                    </p>
                    <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      ${quoteMath.totalUsd} USD
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isEn ? 'Full name *' : 'Nombre completo *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder={isEn ? 'e.g. Carolina Méndez' : 'Ej. Carolina Méndez'}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isEn ? 'Email address *' : 'Correo electrónico *'}
                    </label>
                    <input
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder={isEn ? 'email@company.com' : 'correo@tuempresa.com'}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isEn ? 'WhatsApp / Phone' : 'WhatsApp / Teléfono'}
                    </label>
                    <input
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="+506 8888 0000"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isEn
                        ? 'Company (Real Estate / Hotel / Studio)'
                        : 'Empresa (Inmobiliaria / Hotel / Estudio)'}
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={isEn ? 'e.g. Costa Pacific Realty' : 'Ej. Costa Pacific Realty'}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isEn
                      ? 'Project, lot, or hotel location *'
                      : 'Ubicación del proyecto, lote u hotel *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. Tamarindo, Santa Ana, Manuel Antonio...'
                        : 'Ej. Tamarindo, Santa Ana, Manuel Antonio...'
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isEn ? 'Technical notes or preferred dates' : 'Notas técnicas o fechas ideales'}
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. Sunrise shots and .LAS export for Civil 3D...'
                        : 'Ej. Requerimos tomas al amanecer y exportación .LAS para Civil 3D...'
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-amber-600 hover:text-slate-950 transition-colors disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{isEn ? 'Submit project request' : 'Registrar solicitud de vuelo'}</span>
                  </button>
                  <a
                    href={quoteWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{isEn ? 'Direct WhatsApp' : 'WhatsApp directo'}</span>
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: Ficha de entregables por producción */}
      {localizedSelectedProd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
          onClick={() => setSelectedProd(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
              <div>
                <p className="font-mono text-[11px] font-semibold text-amber-700">
                  {isEn
                    ? BH_CATEGORIES_EN[localizedSelectedProd.category] || localizedSelectedProd.category
                    : localizedSelectedProd.category}{' '}
                  · {localizedSelectedProd.formatTag}
                </p>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {localizedSelectedProd.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProd(null)}
                aria-label={isEn ? 'Close sheet' : 'Cerrar ficha'}
                className="h-8 w-8 rounded-lg border border-slate-200 inline-flex items-center justify-center text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-slate-950">
                <img
                  src={localizedSelectedProd.image}
                  alt={localizedSelectedProd.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <div className="absolute bottom-3 left-3 rounded-md bg-slate-950/75 px-3 py-1 font-mono text-xs text-white backdrop-blur-sm">
                  {localizedSelectedProd.durationOrOutput}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">{localizedSelectedProd.summary}</p>

              <div className={`grid gap-3 border-y border-slate-200 py-3.5 text-xs ${isMobile ? 'grid-cols-2' : 'grid-cols-3'}`}>
                <div>
                  <p className="text-slate-500">{isEn ? 'Resolution / density' : 'Resolución / densidad'}</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900">{localizedSelectedProd.resolution}</p>
                </div>
                <div>
                  <p className="text-slate-500">{isEn ? 'Ref. location' : 'Ubicación ref.'}</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{localizedSelectedProd.location}</p>
                </div>
                <div>
                  <p className="text-slate-500">{isEn ? 'Est. turnaround' : 'Entrega estimada'}</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900">{localizedSelectedProd.turnaround}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 mb-2 inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-amber-700" />
                  {isEn ? 'Included deliverables' : 'Entregables incluidos'}
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {localizedSelectedProd.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
                <strong>{isEn ? 'Commercial use:' : 'Aplicación comercial:'}</strong>{' '}
                {localizedSelectedProd.marketingUse}
              </div>

              <div className="flex flex-wrap gap-2">
                {localizedSelectedProd.category === 'Maquetas Virtuales' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProd(null);
                      setTab('maquetas');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#B86B3B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#9E562E]"
                  >
                    <Box className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Open 3D maquette' : 'Abrir maqueta 3D'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const mapId =
                      localizedSelectedProd.category === 'Maquetas Virtuales'
                        ? 'maqueta-virtual'
                        : localizedSelectedProd.category === 'Lotes y Fincas'
                          ? 'lote-finca'
                          : localizedSelectedProd.category === 'Hoteles'
                            ? 'hotel-resort'
                            : localizedSelectedProd.category === 'Arquitectura IA'
                              ? 'video-ia'
                              : localizedSelectedProd.category === 'Nube de Puntos'
                                ? 'nube-puntos'
                                : 'casa-lujo';
                    handleServiceChange(mapId);
                    setSelectedProd(null);
                    setTab('cotizador');
                  }}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-600 hover:text-slate-950"
                >
                  {isEn ? 'Quote similar service' : 'Cotizar servicio similar'}
                </button>
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    isEn
                      ? `Hi B Horizonte Arquitectura CR, I saw "${localizedSelectedProd.title}" (${BH_CATEGORIES_EN[localizedSelectedProd.category] || localizedSelectedProd.category}) and would like a quote for a similar service.`
                      : `Hola B Horizonte Arquitectura CR, vi el ejemplo "${localizedSelectedProd.title}" (${localizedSelectedProd.category}) y deseo cotizar un servicio similar.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Direct WhatsApp' : 'WhatsApp directo'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
