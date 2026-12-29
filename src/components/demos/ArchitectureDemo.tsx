import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Compass,
  Heart,
  Layers,
  MapPin,
  MessageCircle,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../../lib/analytics';
import {
  MoraVideoCallScheduler,
  type MoraPrefillData,
} from './MoraVideoCallScheduler';
import { MoraGeminiAssistant } from './MoraGeminiAssistant';

interface ArchGalleryItem {
  src: string;
  caption: string;
}

interface ArchWork {
  id: string;
  title: string;
  location: string;
  category: 'Residencial' | 'Hospitalidad' | 'Interiores';
  area: string;
  lotArea: string;
  year: string;
  budget: string;
  structure: string;
  sustainability: string;
  materials: string;
  summary: string;
  images: ArchGalleryItem[];
  catalogSpaces: Array<{ space: string; area: string; finish: string }>;
}

// 24 fotografías únicas: cero repeticiones entre portada, obras, galerías, proceso y perfil de firma
const ARCH_IMAGES = {
  heroBanner: '/src/assets/images/mora_hero_banner_1798135761286.jpg',

  // Obra 1: Casa Loma Pacífica
  lomaExterior: '/src/assets/images/mora_casa_loma_1798127597449.jpg',
  lomaSala: '/src/assets/images/mora_loma_sala_1798135775770.jpg',
  lomaSuite: '/src/assets/images/mora_loma_suite_1798135776210.jpg',

  // Obra 2: Casa Nube
  nubeExterior: '/src/assets/images/portfolio_arquitectura_1798008865836.jpg',
  nubePatio: '/src/assets/images/mora_nube_patio_1798135777630.jpg',
  nubeEstudio: '/src/assets/images/mora_nube_estudio_1798135778033.jpg',

  // Obra 3: Pabellón Bruma
  brumaExterior: '/src/assets/images/mora_pabellon_bruma_1798127597799.jpg',
  brumaLounge: '/src/assets/images/mora_bruma_lounge_1798135777237.jpg',
  brumaDeck: '/src/assets/images/mora_bruma_deck_1798135792062.jpg',

  // Obra 4: Villa Sol Courtyard
  solExterior: '/src/assets/images/mora_villa_sol_1798127598403.jpg',
  solTerraza: '/src/assets/images/mora_sol_terraza_1798135792041.jpg',
  solSuite: '/src/assets/images/mora_sol_suite_1798135792893.jpg',

  // Obra 5: Oficina Atrio Corporativo
  atrioCentral: '/src/assets/images/mora_oficina_atrio_1798127597985.jpg',
  atrioSala: '/src/assets/images/mora_atrio_sala_1798135794875.jpg',
  atrioCafe: '/src/assets/images/mora_atrio_cafe_1798135792556.jpg',

  // Obra 6: Estudio & Galería Escalante
  escalanteGaleria: '/src/assets/images/mora_escalante_galeria_1798135762963.jpg',
  escalanteMaterioteca: '/src/assets/images/mora_escalante_materioteca_1798135763770.jpg',
  escalantePatio: '/src/assets/images/mora_escalante_patio_1798135763282.jpg',

  // Proceso (4 etapas dedicadas)
  procesoTerreno: '/src/assets/images/mora_proceso_terreno_1798135762133.jpg',
  procesoMaqueta: '/src/assets/images/mora_proceso_maqueta_1798127598029.jpg',
  planosDigital: '/src/assets/images/mora_planos_digital_1798127612692.jpg',
  obraSupervision: '/src/assets/images/mora_obra_supervision_1798127611720.jpg',

  // Perfil de la firma
  perfilFirma: '/src/assets/images/mora_perfil_firma_1798127598714.jpg',
};

const ARCH_WORKS: ArchWork[] = [
  {
    id: 'casa-loma',
    title: 'Casa Loma Pacífica',
    location: 'Santa Ana, San José',
    category: 'Residencial',
    area: '540 m²',
    lotArea: '1,420 m²',
    year: '2026',
    budget: '$620k – $740k',
    structure: 'Concreto aparente + acero estructural',
    sustainability: 'Captación pluvial + aleros solares pasivos',
    materials: 'Concreto entablado, cedro amargo, piedra pizarra',
    summary:
      'Residencia escalonada en ladera con piscina infinita y terraza mirador orientada hacia el Valle Central al atardecer.',
    images: [
      { src: ARCH_IMAGES.lomaExterior, caption: 'Fachada y piscina infinita' },
      { src: ARCH_IMAGES.lomaSala, caption: 'Sala y comedor panorámico' },
      { src: ARCH_IMAGES.lomaSuite, caption: 'Suite principal con vista' },
    ],
    catalogSpaces: [
      { space: 'Sala y comedor panorámico', area: '115 m²', finish: 'Piso travertino mate y cielos en cedro' },
      { space: 'Terraza y piscina infinita', area: '92 m²', finish: 'Deck de teca y revestimiento piedra verde' },
      { space: 'Suite principal con vista', area: '64 m²', finish: 'Ventanales piso-cielo y baño en microcemento' },
      { space: 'Cocina social + alacena oculta', area: '48 m²', finish: 'Cuarcita natural y ebanistería en nogal' },
    ],
  },
  {
    id: 'casa-nube',
    title: 'Casa Nube',
    location: 'Escazú, San José',
    category: 'Residencial',
    area: '420 m²',
    lotArea: '980 m²',
    year: '2026',
    budget: '$480k – $560k',
    structure: 'Pórticos de concreto y vidrio templado',
    sustainability: 'Ventilación cruzada sin aire acondicionado central',
    materials: 'Concreto expuesto, cedro amargo, vidrio bajo emisivo',
    summary:
      'Vivienda en doble altura abierta hacia un patio central de vegetación nativa que regula la temperatura todo el año.',
    images: [
      { src: ARCH_IMAGES.nubeExterior, caption: 'Volumetría exterior' },
      { src: ARCH_IMAGES.nubePatio, caption: 'Patio central bioclimático' },
      { src: ARCH_IMAGES.nubeEstudio, caption: 'Estudio y biblioteca' },
    ],
    catalogSpaces: [
      { space: 'Patio central bioclimático', area: '70 m²', finish: 'Gravilla volcánica y especies nativas' },
      { space: 'Estudio y biblioteca', area: '34 m²', finish: 'Paneles acústicos de madera clara' },
      { space: 'Habitaciones secundarias (3)', area: '110 m²', finish: 'Pisos de ingeniería en roble' },
      { space: 'Cochera y cuarto técnico', area: '56 m²', finish: 'Concreto pulido sellado' },
    ],
  },
  {
    id: 'pabellon-bruma',
    title: 'Pabellón Bruma',
    location: 'Monteverde, Puntarenas',
    category: 'Hospitalidad',
    area: '680 m²',
    lotArea: '3,200 m²',
    year: '2025',
    budget: '$790k – $920k',
    structure: 'Pilotes metálicos elevados sobre bosque',
    sustainability: 'Impacto mínimo en suelo y energía solar híbrida',
    materials: 'Madera carbonizada, piedra volcánica, vidrio térmico',
    summary:
      'Suite y pabellón boutique elevado sobre el dosel del bosque nuboso para preservar la escorrentía natural.',
    images: [
      { src: ARCH_IMAGES.brumaExterior, caption: 'Pabellón en bosque nuboso' },
      { src: ARCH_IMAGES.brumaLounge, caption: 'Lounge con chimenea' },
      { src: ARCH_IMAGES.brumaDeck, caption: 'Pasarela y deck mirador' },
    ],
    catalogSpaces: [
      { space: 'Deck mirador suspendido', area: '84 m²', finish: 'Madera certificada FSC tratada' },
      { space: 'Lounge con chimenea', area: '95 m²', finish: 'Muro en piedra volcánica local' },
      { space: 'Villas de huéspedes (4)', area: '260 m²', finish: 'Revestimiento Shou Sugi Ban' },
      { space: 'Senderos y pasarelas', area: '120 m²', finish: 'Acero galvanizado y tablón antideslizante' },
    ],
  },
  {
    id: 'villa-sol',
    title: 'Villa Sol Courtyard',
    location: 'Nosara, Guanacaste',
    category: 'Hospitalidad',
    area: '390 m²',
    lotArea: '1,150 m²',
    year: '2025',
    budget: '$460k – $530k',
    structure: 'Muros de caliza y pérgolas en madera tropical',
    sustainability: 'Recirculación solar de espejo de agua y luz filtrada',
    materials: 'Piedra caliza coralina, teca, lino crudo',
    summary:
      'Villa de descanso organizada en torno a un patio de agua y sombra geométrica que protege del sol guanacasteco.',
    images: [
      { src: ARCH_IMAGES.solExterior, caption: 'Patio de agua y caliza' },
      { src: ARCH_IMAGES.solTerraza, caption: 'Terraza y pérgola de teca' },
      { src: ARCH_IMAGES.solSuite, caption: 'Suite abierta al jardín' },
    ],
    catalogSpaces: [
      { space: 'Espejo de agua y pérgola', area: '88 m²', finish: 'Piedra natural antideslizante y celosía de teca' },
      { space: 'Sala exterior cubierta', area: '52 m²', finish: 'Mobiliario a medida en madera maciza' },
      { space: 'Suites independientes (3)', area: '145 m²', finish: 'Estuco mineral y baños abiertos al jardín' },
      { space: 'Bodega surf y lavandería', area: '28 m²', finish: 'Enchape rústico y ventilación natural' },
    ],
  },
  {
    id: 'oficina-atrio',
    title: 'Oficina Atrio Corporativo',
    location: 'La Sabana, San José',
    category: 'Interiores',
    area: '610 m²',
    lotArea: 'Interiores piso 2 y 3',
    year: '2026',
    budget: '$210k – $280k',
    structure: 'Mezzanine en acero negro y escalera escultórica',
    sustainability: 'Iluminación circadiana LED y confort acústico',
    materials: 'Roble europeo, acero negro mate, travertino',
    summary:
      'Atrio corporativo luminoso diseñado para colaboración tranquila, salas de consejo acristaladas y biofilia interior.',
    images: [
      { src: ARCH_IMAGES.atrioCentral, caption: 'Atrio central y recepción' },
      { src: ARCH_IMAGES.atrioSala, caption: 'Sala de juntas acristalada' },
      { src: ARCH_IMAGES.atrioCafe, caption: 'Lounge café ejecutivo' },
    ],
    catalogSpaces: [
      { space: 'Atrio central y recepción', area: '185 m²', finish: 'Travertino claro y árbol de olivo interior' },
      { space: 'Salas de juntas acristaladas (4)', area: '120 m²', finish: 'Perfilería acero negro y vidrio acústico' },
      { space: 'Estaciones de trabajo abiertas', area: '240 m²', finish: 'Lamas de roble para absorción sonora' },
      { space: 'Lounge café ejecutivo', area: '65 m²', finish: 'Barra en piedra natural e iluminación cálida' },
    ],
  },
  {
    id: 'taller-escalante',
    title: 'Estudio & Galería Escalante',
    location: 'Barrio Escalante, San José',
    category: 'Interiores',
    area: '240 m²',
    lotArea: 'Remodelación integral',
    year: '2025',
    budget: '$135k – $175k',
    structure: 'Refuerzo sismorresistente + cubierta translúcida',
    sustainability: 'Aprovechamiento de estructura histórica existente',
    materials: 'Madera reciclada, concreto lavado, latón cepillado',
    summary:
      'Transformación de una vivienda de 1958 en un taller de diseño contemporáneo, sala de maquetas y galería privada.',
    images: [
      { src: ARCH_IMAGES.escalanteGaleria, caption: 'Galería y taller central' },
      { src: ARCH_IMAGES.escalanteMaterioteca, caption: 'Materioteca técnica' },
      { src: ARCH_IMAGES.escalantePatio, caption: 'Patio de café y clientes' },
    ],
    catalogSpaces: [
      { space: 'Mesa central de maquetas', area: '68 m²', finish: 'Tablero de roble macizo y luz cenital' },
      { space: 'Materioteca técnica', area: '36 m²', finish: 'Estantería modular en acero y abedul' },
      { space: 'Galería de exposiciones', area: '90 m²', finish: 'Muros galería blanco hueso' },
      { space: 'Patio de café y clientes', area: '46 m²', finish: 'Adocreto permeable y banca continua' },
    ],
  },
];

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Análisis de terreno, clima y programa',
    duration: 'Semanas 1 – 2',
    image: ARCH_IMAGES.procesoTerreno,
    summary:
      'Recorremos el lote para estudiar topografía, asoleamiento, vientos dominantes, vistas clave y normativa municipal.',
    deliverables: [
      'Levantamiento de requerimientos y presupuesto objetivo',
      'Diagrama solar, vientos y emplazamiento óptimo',
      'Estudio preliminar de retiros y viabilidad CFIA',
    ],
  },
  {
    num: '02',
    title: 'Anteproyecto y maqueta volumétrica 3D',
    duration: 'Semanas 3 – 6',
    image: ARCH_IMAGES.procesoMaqueta,
    summary:
      'Traducimos el brief en maquetas físicas, recorridos 3D y paletas de materiales para que sientas el espacio antes de construir.',
    deliverables: [
      'Plantas arquitectónicas, cortes y fachadas conceptuales',
      'Maqueta de estudio y renders fotorrealistas',
      'Curaduría de maderas, piedras, pisos y carpintería',
    ],
  },
  {
    num: '03',
    title: 'Planos constructivos BIM y permisos',
    duration: 'Semanas 7 – 12',
    image: ARCH_IMAGES.planosDigital,
    summary:
      'Coordinamos todas las ingenierías en un modelo digital BIM para evitar sorpresas en obra y tramitar permisos ágilmente.',
    deliverables: [
      'Planos estructurales, eléctricos, mecánicos y sanitarios',
      'Catálogo de especificaciones y presupuesto detallado',
      'Tramitación completa ante CFIA y municipalidad',
    ],
  },
  {
    num: '04',
    title: 'Dirección técnica, inspección y entrega',
    duration: 'Durante construcción',
    image: ARCH_IMAGES.obraSupervision,
    summary:
      'Acompañamos la ejecución semana a semana validando calidad estructural, acabados, carpintería y presupuesto hasta la entrega.',
    deliverables: [
      'Minutas semanales con avance fotográfico',
      'Aprobación en sitio de acabados e iluminación',
      'Revisión final llave en mano y manual de mantenimiento',
    ],
  },
];

export function ArchitectureDemo({
  isMobile,
  whatsappNumber = '50670255586',
}: {
  image?: string;
  isMobile: boolean;
  whatsappNumber?: string;
}) {
  const [navTab, setNavTab] = useState<'obras' | 'proceso' | 'firma' | 'videollamada' | 'asistente'>('obras');
  const [filter, setFilter] = useState<'Todos' | 'Residencial' | 'Hospitalidad' | 'Interiores'>('Todos');
  const [savedIds, setSavedIds] = useState<string[]>(['casa-loma']);
  const [catalogWork, setCatalogWork] = useState<ArchWork | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [schedulerPrefill, setSchedulerPrefill] = useState<MoraPrefillData | undefined>(undefined);
  const [prefillKey, setPrefillKey] = useState(0);

  const visible =
    filter === 'Todos' ? ARCH_WORKS : ARCH_WORKS.filter((w) => w.category === filter);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const openCatalog = (work: ArchWork) => {
    setCatalogWork(work);
    setActiveImgIdx(0);
  };

  const openSchedulerWithPrefill = (prefill?: MoraPrefillData) => {
    setSchedulerPrefill(prefill);
    setPrefillKey((k) => k + 1);
    setNavTab('videollamada');
  };

  return (
    <div className="bg-[#FAF9F6] text-stone-900 min-h-[640px] relative">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setNavTab('obras')}
            className="font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap text-stone-900"
          >
            Estudio Mora & Asociados
          </button>
          <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-0.5 text-[10px] sm:text-xs overflow-x-auto max-w-full">
            {(
              [
                ['obras', 'Obras'],
                ['proceso', 'Proceso'],
                ['firma', 'La Firma'],
                ['videollamada', 'Videollamada'],
                ['asistente', 'Gemini 24/7'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setNavTab(id)}
                className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                  navTab === id
                    ? id === 'videollamada'
                      ? 'bg-amber-700 text-white'
                      : 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* OBRAS */}
      {navTab === 'obras' && (
        <>
          <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-12'} bg-white border-b border-stone-200`}>
            <div className={`${isMobile ? 'p-5' : 'col-span-6 p-10'} flex flex-col justify-center`}>
              <p className="text-xs font-medium text-stone-500">
                Arquitectura contemporánea · Escazú, Costa Rica
              </p>
              <h2
                className={`mt-2 font-display font-bold tracking-tight leading-[1.06] text-stone-900 ${
                  isMobile ? 'text-2xl' : 'text-4xl'
                }`}
              >
                Espacios concebidos para la luz, el clima y el paso del tiempo
              </h2>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-stone-600">
                Explora nuestro catálogo de residencias, proyectos de hospitalidad e interiorismo corporativo con fichas técnicas y acabados por obra.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openSchedulerWithPrefill(undefined)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-800 transition-colors"
                >
                  <Video className="h-3.5 w-3.5 text-amber-300" />
                  <span>Videollamada sin costo</span>
                </button>
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    'Hola Estudio Mora & Asociados, quiero consultar sobre un proyecto arquitectónico o agendar una videollamada sin costo.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setNavTab('asistente')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                  <span>Asistente IA 24/7</span>
                </button>
              </div>
            </div>
            <div className={`${isMobile ? 'h-52' : 'col-span-6 min-h-[320px]'} relative bg-stone-900`}>
              <img
                src={ARCH_IMAGES.heroBanner}
                alt="Residencia contemporánea en ladera al atardecer — Estudio Mora & Asociados"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-lg bg-stone-950/75 px-3.5 py-2 text-xs text-white backdrop-blur-sm">
                <span>Arquitectura contemporánea en ladera</span>
                <button
                  type="button"
                  onClick={() => setNavTab('proceso')}
                  className="font-semibold text-amber-300 hover:underline whitespace-nowrap"
                >
                  Ver proceso
                </button>
              </div>
            </div>
          </div>

          <div className={`p-5 ${isMobile ? '' : 'max-w-6xl mx-auto py-10'}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900">
                  Portafolio y catálogos por proyecto
                </h3>
                <p className="text-xs text-stone-500">
                  {visible.length} obras mostradas · {savedIds.length} guardadas en tu selección
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['Todos', 'Residencial', 'Hospitalidad', 'Interiores'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      filter === cat
                        ? 'bg-stone-900 text-white'
                        : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
              {visible.map((work) => {
                const isSaved = savedIds.includes(work.id);
                return (
                  <article
                    key={work.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white hover:shadow-md transition-shadow"
                  >
                    <button
                      type="button"
                      onClick={() => openCatalog(work)}
                      className="relative aspect-[16/10] w-full overflow-hidden bg-stone-900 text-left"
                    >
                      <img
                        src={work.images[0].src}
                        alt={`${work.title} — ${work.images[0].caption}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>
                    <div className="p-4 flex flex-col flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[11px] text-stone-500">
                            {work.category} · {work.year}
                          </p>
                          <h4 className="mt-0.5 text-sm sm:text-base font-bold text-stone-900">
                            {work.title}
                          </h4>
                          <p className="text-xs text-stone-500 inline-flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3" /> {work.location}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSave(work.id)}
                          aria-label="Guardar obra"
                          className="p-1.5 rounded-lg hover:bg-stone-100"
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              isSaved ? 'fill-amber-500 text-amber-500' : 'text-stone-400'
                            }`}
                          />
                        </button>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-stone-600 line-clamp-2">
                        {work.summary}
                      </p>

                      <div className="mt-auto pt-4 flex items-center justify-between border-t border-stone-100 text-xs">
                        <span className="font-mono font-semibold text-stone-800 tabular-nums">
                          {work.area}
                        </span>
                        <button
                          type="button"
                          onClick={() => openCatalog(work)}
                          className="font-semibold text-stone-900 hover:text-amber-700 inline-flex items-center gap-1"
                        >
                          <span>Abrir catálogo</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* PROCESO */}
      {navTab === 'proceso' && (
        <div className={`p-5 ${isMobile ? 'space-y-5' : 'max-w-5xl mx-auto py-10 space-y-8'}`}>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-stone-500">Metodología paso a paso</p>
            <h2 className={`mt-1 font-display font-bold text-stone-900 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
              Cómo llevamos tu proyecto del terreno a la llave en mano
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-600">
              Cada etapa incluye entregables tangibles, revisiones presenciales o virtuales y control técnico de costos.
            </p>
          </div>

          <div className="space-y-6">
            {PROCESS_STEPS.map((st, idx) => (
              <div
                key={st.num}
                className={`grid overflow-hidden rounded-2xl border border-stone-200 bg-white ${
                  isMobile ? 'grid-cols-1' : 'grid-cols-12 items-stretch'
                }`}
              >
                <div
                  className={`${
                    isMobile
                      ? 'h-48'
                      : idx % 2 === 1
                        ? 'col-span-5 order-2'
                        : 'col-span-5'
                  } relative bg-stone-900`}
                >
                  <img
                    src={st.image}
                    alt={st.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div
                  className={`${
                    isMobile
                      ? 'p-5'
                      : idx % 2 === 1
                        ? 'col-span-7 order-1 p-7'
                        : 'col-span-7 p-7'
                  } flex flex-col justify-center`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-amber-700">Etapa {st.num}</span>
                    <span className="font-mono text-stone-500">{st.duration}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg sm:text-xl font-bold text-stone-900">
                    {st.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-stone-600">
                    {st.summary}
                  </p>
                  <ul className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-xs text-stone-700">
                    {st.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-stone-900 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PERFIL DE LA FIRMA */}
      {navTab === 'firma' && (
        <div className={`p-5 ${isMobile ? 'space-y-6' : 'max-w-5xl mx-auto py-10 space-y-8'}`}>
          <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-center'}`}>
            <div className={`${isMobile ? 'h-64' : 'col-span-5 aspect-[4/3]'} overflow-hidden rounded-2xl bg-stone-900`}>
              <img
                src={ARCH_IMAGES.perfilFirma}
                alt="Arq. Diego Mora — Socio fundador"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className={`${isMobile ? '' : 'col-span-7'} space-y-3`}>
              <p className="text-xs font-semibold text-amber-700">Perfil de la firma</p>
              <h2 className={`font-display font-bold text-stone-900 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
                Arq. Diego Mora & Equipo Multidisciplinario
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-stone-600">
                Fundado en 2014 en San José, Estudio Mora & Asociados integra arquitectura bioclimática, diseño de interiores y dirección técnica de obra. Creemos en espacios honestos que dialogan con la topografía, el clima tropical y las rutinas reales de cada familia o marca.
              </p>
              <p className="font-mono text-xs text-stone-500">
                Colegio Federado de Ingenieros y Arquitectos · CFIA #14892
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openSchedulerWithPrefill(undefined)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  <Video className="h-3.5 w-3.5 text-amber-300" />
                  <span>Videollamada sin costo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNavTab('asistente')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                  <span>Asistente Gemini 24/7</span>
                </button>
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    'Hola Arq. Diego Mora, vi el perfil de Estudio Mora & Asociados y me gustaría agendar una videollamada sin costo.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp directo</span>
                </a>
              </div>
            </div>
          </div>

          <div className={`grid gap-4 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
            {[
              ['12+', 'Años de práctica'],
              ['46', 'Obras construidas'],
              ['100%', 'Modelado BIM / 3D'],
              ['6', 'Menciones de diseño'],
            ].map(([num, lbl]) => (
              <div key={lbl} className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="font-mono text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
                  {num}
                </p>
                <p className="mt-1 text-xs text-stone-500">{lbl}</p>
              </div>
            ))}
          </div>

          <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
            {[
              { icon: Compass, title: 'Diseño bioclimático', desc: 'Orientación solar, ventilación pasiva y manejo eficiente del agua de lluvia.' },
              { icon: Layers, title: 'Interiorismo integrado', desc: 'Cocinas, ebanistería a medida, iluminación arquitectónica y acústica.' },
              { icon: Award, title: 'Acompañamiento real', desc: 'Desde la compra o análisis del lote hasta la recepción final de obra.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border border-stone-200 bg-white p-5 space-y-2">
                  <Icon className="h-5 w-5 text-amber-700" />
                  <h3 className="text-sm font-bold text-stone-900">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-stone-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AGENDAMIENTO DE VIDEOLLAMADA SIN COSTO + CAPTURA DE LEADS */}
      {navTab === 'videollamada' && (
        <MoraVideoCallScheduler
          key={prefillKey}
          isMobile={isMobile}
          whatsappNumber={whatsappNumber}
          prefill={schedulerPrefill}
          onOpenAssistant={() => setNavTab('asistente')}
          onBackToWorks={() => setNavTab('obras')}
        />
      )}

      {/* ASISTENTE 24/7 CON GOOGLE GEMINI Y EMBUDO DE VENTAS */}
      {navTab === 'asistente' && (
        <MoraGeminiAssistant
          isMobile={isMobile}
          whatsappNumber={whatsappNumber}
          onScheduleWithFunnel={(prefill) => openSchedulerWithPrefill(prefill)}
        />
      )}

      {/* Botón rápido flotante dentro del demo hacia Asistente Gemini 24/7 */}
      {navTab !== 'asistente' && !catalogWork && (
        <div className="sticky bottom-3 flex justify-end px-4 pb-3 pointer-events-none">
          <button
            type="button"
            onClick={() => setNavTab('asistente')}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 hover:bg-amber-800 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Asistente Gemini 24/7</span>
          </button>
        </div>
      )}

      {/* MODAL: Catálogo completo de cada proyecto */}
      {catalogWork && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-3 sm:p-6"
          onClick={() => setCatalogWork(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-5 py-3.5">
              <div>
                <p className="font-mono text-[11px] text-stone-500">
                  Catálogo de proyecto · {catalogWork.category} / {catalogWork.year}
                </p>
                <h3 className="text-base sm:text-lg font-bold text-stone-900">
                  {catalogWork.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCatalogWork(null)}
                aria-label="Cerrar catálogo"
                className="h-8 w-8 rounded-lg border border-stone-200 inline-flex items-center justify-center text-stone-600 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-6">
              {/* Galería multi-ángulo */}
              <div className="space-y-2.5">
                <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-stone-900">
                  <img
                    src={(catalogWork.images[activeImgIdx] || catalogWork.images[0]).src}
                    alt={`${catalogWork.title} — ${(catalogWork.images[activeImgIdx] || catalogWork.images[0]).caption}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute bottom-3 left-3 rounded-lg bg-stone-950/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                    {(catalogWork.images[activeImgIdx] || catalogWork.images[0]).caption}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {catalogWork.images.map((item, i) => (
                    <button
                      key={item.src}
                      type="button"
                      onClick={() => setActiveImgIdx(i)}
                      className={`group text-left overflow-hidden rounded-lg border-2 transition-colors ${
                        activeImgIdx === i ? 'border-stone-900' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="aspect-[16/9] w-full overflow-hidden bg-stone-900">
                        <img
                          src={item.src}
                          alt={`${catalogWork.title} — ${item.caption}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="truncate bg-stone-50 px-2 py-1 text-[10px] font-medium text-stone-700">
                        {item.caption}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-stone-700">{catalogWork.summary}</p>

              {/* Ficha técnica */}
              <div className={`grid gap-3 border-y border-stone-200 py-4 text-xs ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
                <div>
                  <p className="text-stone-500">Área construida</p>
                  <p className="mt-1 font-mono font-semibold text-stone-900">{catalogWork.area}</p>
                </div>
                <div>
                  <p className="text-stone-500">Terreno</p>
                  <p className="mt-1 font-mono font-semibold text-stone-900">{catalogWork.lotArea}</p>
                </div>
                <div>
                  <p className="text-stone-500">Inversión ref.</p>
                  <p className="mt-1 font-mono font-semibold text-stone-900">{catalogWork.budget}</p>
                </div>
                <div>
                  <p className="text-stone-500">Ubicación</p>
                  <p className="mt-1 font-medium text-stone-900">{catalogWork.location}</p>
                </div>
              </div>

              {/* Catálogo de espacios y acabados */}
              <div>
                <h4 className="text-xs font-bold text-stone-900 mb-3">
                  Catálogo de espacios y especificaciones de acabado
                </h4>
                <div className="overflow-x-auto rounded-xl border border-stone-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500 border-b border-stone-200">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Ambiente / espacio</th>
                        <th className="px-4 py-2.5 font-medium">Área</th>
                        <th className="px-4 py-2.5 font-medium">Materiales y acabados</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {catalogWork.catalogSpaces.map((row) => (
                        <tr key={row.space}>
                          <td className="px-4 py-2.5 font-semibold text-stone-900">{row.space}</td>
                          <td className="px-4 py-2.5 font-mono text-stone-600 tabular-nums whitespace-nowrap">{row.area}</td>
                          <td className="px-4 py-2.5 text-stone-600">{row.finish}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`grid gap-3 text-xs ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                  <p className="font-semibold text-stone-900">Sistema estructural</p>
                  <p className="mt-1 text-stone-600">{catalogWork.structure}</p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                  <p className="font-semibold text-stone-900">Sostenibilidad pasiva</p>
                  <p className="mt-1 text-stone-600">{catalogWork.sustainability}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const scaleMap =
                      catalogWork.category === 'Hospitalidad'
                        ? 'Proyecto de hospitalidad / hotel boutique'
                        : catalogWork.category === 'Interiores'
                          ? 'Remodelación e interiorismo corporativo'
                          : 'Residencia nueva (250 – 500 m²)';
                    const loc = catalogWork.location;
                    const title = catalogWork.title;
                    setCatalogWork(null);
                    openSchedulerWithPrefill({
                      location: loc,
                      projectScale: scaleMap,
                      funnelTag: `Interesado en obra: ${title}`,
                      notes: `Referencia de diseño: ${title} (${catalogWork.area}, ${catalogWork.budget}).`,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  <Video className="h-3.5 w-3.5 text-amber-300" />
                  <span>Videollamada sin costo</span>
                </button>
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    `Hola Estudio Mora & Asociados, vi el catálogo de ${catalogWork.title} (${catalogWork.area}) y deseo más información o agendar una videollamada sin costo.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Consultar por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
