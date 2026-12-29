export type FloorTypology = 'lobby' | 'hotel-suites' | 'residence-2br' | 'corner-suite' | 'penthouse';

export type LightingMood = 'dia' | 'atardecer' | 'noche';

export type MaquetteViewMode = 'tower' | 'floor' | 'rooftop';

export type ViewerEngineMode = 'render' | 'orbit3d';

export interface FloorRoomHotspot {
  id: string;
  label: string;
  areaM2: number;
  finishes: string;
  description: string;
  /** Local normalized floor coordinates (X, Z) within Three.js tower footprint */
  x: number;
  z: number;
  /** Percentage coordinates aligned directly onto maquette_floorplan_cutaway render */
  renderX: number;
  renderY: number;
  image: string;
}

export interface RooftopHotspot {
  id: string;
  label: string;
  areaM2: number;
  description: string;
  finishes: string;
  renderX: number;
  renderY: number;
  image: string;
}

export interface IsometricBand {
  /** Percentage Y of slab edges on maquette_isometric_tower render */
  topSideY: number;
  topCenterY: number;
  botSideY: number;
  botCenterY: number;
}

export interface MaquetteFloor {
  level: number;
  code: string;
  title: string;
  subtitle: string;
  typology: FloorTypology;
  layoutName: string;
  interiorM2: number;
  terraceM2: number;
  orientation: string;
  viewLabel: string;
  status: 'Disponible' | 'Reservado' | 'Amenidad';
  band: IsometricBand;
  highlights: string[];
  rooms: FloorRoomHotspot[];
}

export interface ClientSegmentCard {
  id: string;
  audience: string;
  title: string;
  description: string;
  deliverables: string[];
}

export interface GalleryPair {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  primaryImage: string;
  primaryAlt: string;
  primaryCaption: string;
  secondaryImage: string;
  secondaryAlt: string;
  secondaryCaption: string;
}

/**
 * Renders arquitectónicos fotorrealistas de estudio (estética Cycles / Corona)
 * complementados con fotografía interior editorial local.
 */
export const MAQUETTE_IMAGES = {
  heroSunset: '/src/assets/images/maquette_hero_sunset_1798360254871.jpg',
  isometricTower: '/src/assets/images/maquette_isometric_tower_1798360255386.jpg',
  floorplanCutaway: '/src/assets/images/maquette_floorplan_cutaway_1798360256959.jpg',
  rooftopPergola: '/src/assets/images/maquette_rooftop_pergola_1798360257388.jpg',
  facadeDetail: '/src/assets/images/maquette_facade_detail_1798360259375.jpg',
  lobbyEvening: '/src/assets/images/maquette_lobby_evening_1798360258833.jpg',
  heroFacade: '/src/assets/images/maquette_hero_sunset_1798360254871.jpg',
  livingWarm: '/src/assets/images/bh_living_salon_1798360582389.jpg',
  suiteOak: '/src/assets/images/bh_master_suite_1798360582894.jpg',
  kitchenIsland: '/src/assets/images/bh_kitchen_island_1798360583332.jpg',
  spaBathroom: '/src/assets/images/bh_spa_bathroom_1798360583390.jpg',
  terraceSunset: '/src/assets/images/bh_terrace_lounge_1798360585132.jpg',
  courtyard: '/src/assets/images/bh_courtyard_plaza_1798360584872.jpg',
  suiteSea: '/src/assets/images/bh_master_suite_1798360582894.jpg',
  timberDeck: '/src/assets/images/bh_terrace_lounge_1798360585132.jpg',
  loungeWarm: '/src/assets/images/bh_kitchen_island_1798360583332.jpg',
  lobbyGallery: '/src/assets/images/maquette_lobby_evening_1798360258833.jpg',
  lobbyCafe: '/src/assets/images/bh_courtyard_plaza_1798360584872.jpg',
  lobbyLounge: '/src/assets/images/bh_living_salon_1798360582389.jpg',
  materialsBoard: '/src/assets/images/bh_spa_bathroom_1798360583390.jpg',
  maquetteProcess: '/src/assets/images/maquette_isometric_tower_1798360255386.jpg',
  plansDigital: '/src/assets/images/maquette_floorplan_cutaway_1798360256959.jpg',
  hotelResort: '/src/assets/images/drone_hotel_resort_1798181759719.jpg',
  villaNight: '/src/assets/images/drone_casa_moderna_1798181759006.jpg',
};

/**
 * Coordenadas exactas alineadas al render isométrico `maquette_isometric_tower`:
 * - Podio lobby en cedro: 74% -> 84.5% (centro)
 * - 6 niveles tipo/suite con jardineras y barandas alternadas
 * - Nivel 07 Penthouse bajo la losa de azotea con pérgola
 */
export const MAQUETTE_FLOORS: MaquetteFloor[] = [
  {
    level: 1,
    code: '01',
    title: 'Nivel 01 · Lobby & Atrio',
    subtitle: 'Recepción de doble altura, concierge y plaza peatonal revestida en cedro',
    typology: 'lobby',
    layoutName: 'Atrio Social + Concierge',
    interiorM2: 245,
    terraceM2: 96,
    orientation: 'Acceso Principal · Norte',
    viewLabel: 'Jardín interior iluminado',
    status: 'Amenidad',
    band: { topSideY: 64.2, topCenterY: 74.0, botSideY: 73.2, botCenterY: 84.2 },
    highlights: [
      'Mostrador de concierge en mármol travertino apomazado',
      'Cielo y muros acústicos en listones de roble natural',
      'Ventanales de doble altura integrados al jardín nocturno',
    ],
    rooms: [
      {
        id: 'n1-recepcion',
        label: 'Lobby & Concierge',
        areaM2: 92,
        finishes: 'Travertino mate, roble vertical y bronce anodizado',
        description: 'Área de bienvenida de doble altura diseñada para hoteles boutique y torres residenciales.',
        x: -1.1,
        z: 1.4,
        renderX: 49,
        renderY: 55,
        image: MAQUETTE_IMAGES.lobbyEvening,
      },
      {
        id: 'n1-lounge',
        label: 'Atrio Lounge',
        areaM2: 78,
        finishes: 'Piso de concreto pulido, cuero cognac y bouclé',
        description: 'Salón social integrado con iluminación indirecta cálida y vista al patio.',
        x: 1.8,
        z: -0.6,
        renderX: 37,
        renderY: 44,
        image: MAQUETTE_IMAGES.lobbyLounge,
      },
      {
        id: 'n1-cafe',
        label: 'Terraza Jardín',
        areaM2: 54,
        finishes: 'Adoquín arquitectónico, deck de teca y jardineras',
        description: 'Transición exterior rodeada de vegetación tropical controlada.',
        x: -0.2,
        z: 3.1,
        renderX: 26,
        renderY: 63,
        image: MAQUETTE_IMAGES.courtyard,
      },
    ],
  },
  {
    level: 2,
    code: '02',
    title: 'Nivel 02 · Suites Jardín',
    subtitle: 'Residencia y suites ejecutivas rodeadas de jardineras perimetrales',
    typology: 'hotel-suites',
    layoutName: '2 Suites Boutique',
    interiorM2: 188,
    terraceM2: 46,
    orientation: 'Este – Oeste',
    viewLabel: 'Copa de árboles y plaza',
    status: 'Disponible',
    band: { topSideY: 57.5, topCenterY: 67.2, botSideY: 64.2, botCenterY: 74.0 },
    highlights: [
      'Ventanales de piso a techo con celosía de control solar',
      'Balcones privados con jardineras de hormigón visto',
      'Distribución dual ideal para renta ejecutiva u hotelería',
    ],
    rooms: [
      {
        id: 'n2-sala',
        label: 'Sala & Lounge',
        areaM2: 58,
        finishes: 'Roble europeo, sofá bouclé y cortinería de lino',
        description: 'Área de estar iluminada con apertura directa hacia el balcón.',
        x: 0.9,
        z: 1.1,
        renderX: 37,
        renderY: 44,
        image: MAQUETTE_IMAGES.livingWarm,
      },
      {
        id: 'n2-suite-a',
        label: 'Suite Este',
        areaM2: 66,
        finishes: 'Madera de teca natural, piedra caliza y lino cálido',
        description: 'Dormitorio king con vista al follaje verde y escritorio integrado.',
        x: -1.8,
        z: -0.5,
        renderX: 54,
        renderY: 28,
        image: MAQUETTE_IMAGES.suiteOak,
      },
      {
        id: 'n2-suite-b',
        label: 'Suite Oeste',
        areaM2: 60,
        finishes: 'Estuco mineral arena, roble lavado y cancelería negra',
        description: 'Suite independiente para huéspedes o estancias prolongadas.',
        x: 1.8,
        z: -0.4,
        renderX: 61,
        renderY: 67,
        image: MAQUETTE_IMAGES.suiteSea,
      },
      {
        id: 'n2-terraza',
        label: 'Terraza Verde',
        areaM2: 46,
        finishes: 'Deck de teca exterior y maceteros arquitectónicos',
        description: 'Borde verde exterior que brinda frescura y privacidad acústica.',
        x: 0.4,
        z: 2.6,
        renderX: 26,
        renderY: 63,
        image: MAQUETTE_IMAGES.timberDeck,
      },
    ],
  },
  {
    level: 3,
    code: '03',
    title: 'Nivel 03 · Planta Tipo Clásica',
    subtitle: 'Distribución eficiente de dos habitaciones con cocina isla integrada',
    typology: 'residence-2br',
    layoutName: '2BR Classic Layout',
    interiorM2: 196,
    terraceM2: 48,
    orientation: 'Norte – Sur',
    viewLabel: 'Jardines y perfil urbano',
    status: 'Disponible',
    band: { topSideY: 50.6, topCenterY: 60.2, botSideY: 57.5, botCenterY: 67.2 },
    highlights: [
      'Isla monolítica de mármol blanco integrada al área social',
      'Dormitorio principal en esquina con baño tipo spa',
      'Ventilación cruzada natural en todas las estancias',
    ],
    rooms: [
      {
        id: 'n3-sala',
        label: 'Sala Principal',
        areaM2: 62,
        finishes: 'Tablón de roble, concreto visto y luz indirecta',
        description: 'Corazón social abierto hacia la terraza mediante ventanales corredizos.',
        x: 0.6,
        z: 1.1,
        renderX: 37,
        renderY: 44,
        image: MAQUETTE_IMAGES.livingWarm,
      },
      {
        id: 'n3-cocina',
        label: 'Cocina Isla',
        areaM2: 28,
        finishes: 'Mármol veteado blanco mate y carpintería en nogal',
        description: 'Módulo gastronómico minimalista listo para exhibición en preventa.',
        x: -1.6,
        z: 0.8,
        renderX: 49,
        renderY: 55,
        image: MAQUETTE_IMAGES.loungeWarm,
      },
      {
        id: 'n3-master',
        label: 'Suite Principal',
        areaM2: 38,
        finishes: 'Cabecero en roble y textiles neutros en lino',
        description: 'Habitación tranquila orientada al amanecer con vestidor integrado.',
        x: -1.7,
        z: -1.6,
        renderX: 54,
        renderY: 28,
        image: MAQUETTE_IMAGES.suiteOak,
      },
      {
        id: 'n3-bano',
        label: 'Baño Spa',
        areaM2: 18,
        finishes: 'Travertino natural, mampara de vidrio y tina exenta',
        description: 'Cuarto de baño de especificación hotelera con iluminación cálida.',
        x: 1.9,
        z: 0.1,
        renderX: 79,
        renderY: 44,
        image: MAQUETTE_IMAGES.materialsBoard,
      },
    ],
  },
  {
    level: 4,
    code: '04',
    title: 'Nivel 04 · Suites Panorama',
    subtitle: 'Módulo premium con terrazas profundas y celosías móviles en cedro',
    typology: 'hotel-suites',
    layoutName: '2 Corner Hotel Suites',
    interiorM2: 194,
    terraceM2: 52,
    orientation: 'Sur – Oeste',
    viewLabel: 'Vista despejada al atardecer',
    status: 'Reservado',
    band: { topSideY: 43.8, topCenterY: 53.5, botSideY: 50.6, botCenterY: 60.2 },
    highlights: [
      'Celosías corredizas de madera para graduar la luz tropical',
      'Acabados minerales de bajo mantenimiento en zonas húmedas',
      'Configuración ideal para inversores hoteleros y resorts',
    ],
    rooms: [
      {
        id: 'n4-suite-sur',
        label: 'Suite Mirador',
        areaM2: 72,
        finishes: 'Piedra coralina, cedro certificado y bronce cepillado',
        description: 'Ambiente diseñado para maximizar la experiencia del huésped.',
        x: 1.7,
        z: 0.2,
        renderX: 54,
        renderY: 28,
        image: MAQUETTE_IMAGES.suiteSea,
      },
      {
        id: 'n4-suite-norte',
        label: 'Suite Estudio',
        areaM2: 64,
        finishes: 'Microcemento arena e iluminación dimmable',
        description: 'Configuración versátil con zona de descanso y baño completo.',
        x: -1.9,
        z: -0.9,
        renderX: 61,
        renderY: 67,
        image: MAQUETTE_IMAGES.suiteOak,
      },
      {
        id: 'n4-terraza',
        label: 'Terraza Sunset',
        areaM2: 52,
        finishes: 'Deck de teca natural y baranda en vidrio templado',
        description: 'Frente continuo hacia las vistas del oeste.',
        x: 0.9,
        z: 2.3,
        renderX: 26,
        renderY: 63,
        image: MAQUETTE_IMAGES.terraceSunset,
      },
    ],
  },
  {
    level: 5,
    code: '05',
    title: 'Nivel 05 · Residencia Galería',
    subtitle: 'Planta abierta con eje visual longitudinal y gran balcón corrido',
    typology: 'residence-2br',
    layoutName: '2BR Gallery Suite',
    interiorM2: 204,
    terraceM2: 54,
    orientation: 'Suroeste',
    viewLabel: 'Montañas y ciudad iluminada',
    status: 'Disponible',
    band: { topSideY: 36.9, topCenterY: 46.6, botSideY: 43.8, botCenterY: 53.5 },
    highlights: [
      'Recorrido continuo entre sala, cocina isla y comedor exterior',
      'Jardinería nativa integrada en las esquinas de fachada',
      'Núcleo central compacto que libera las vistas panorámicas',
    ],
    rooms: [
      {
        id: 'n5-living',
        label: 'Gran Salón',
        areaM2: 68,
        finishes: 'Piso de roble ahumado, techos cálidos y piedra natural',
        description: 'Sala principal con continuidad directa hacia la fachada de balcones.',
        x: 0.9,
        z: 1.2,
        renderX: 37,
        renderY: 44,
        image: MAQUETTE_IMAGES.livingWarm,
      },
      {
        id: 'n5-cocina',
        label: 'Cocina Galería',
        areaM2: 32,
        finishes: 'Mármol blanco mate, herrajes ocultos y nogal',
        description: 'Eje social elegante conectado al comedor y terraza.',
        x: -1.6,
        z: 0.9,
        renderX: 49,
        renderY: 55,
        image: MAQUETTE_IMAGES.loungeWarm,
      },
      {
        id: 'n5-master',
        label: 'Dormitorio Principal',
        areaM2: 40,
        finishes: 'Panelado en cedro y textiles neutros de lino',
        description: 'Refugio privado con vestidor y baño de doble lavamanos.',
        x: -1.9,
        z: -1.4,
        renderX: 54,
        renderY: 28,
        image: MAQUETTE_IMAGES.suiteOak,
      },
      {
        id: 'n5-terraza',
        label: 'Terraza Lounge',
        areaM2: 54,
        finishes: 'Deck exterior antideslizante y jardinería nativa',
        description: 'Espacio exterior amplio para sillones lounge y reuniones.',
        x: 2.3,
        z: 2.2,
        renderX: 26,
        renderY: 63,
        image: MAQUETTE_IMAGES.terraceSunset,
      },
    ],
  },
  {
    level: 6,
    code: '06',
    title: 'Nivel 06 · Corner Sky Suite',
    subtitle: 'Tres fachadas libres con iluminación natural desde el amanecer hasta el ocaso',
    typology: 'corner-suite',
    layoutName: '3BR Corner Residence',
    interiorM2: 214,
    terraceM2: 58,
    orientation: 'Oeste – Norte',
    viewLabel: 'Atardeceres y horizonte limpio',
    status: 'Disponible',
    band: { topSideY: 30.0, topCenterY: 39.8, botSideY: 36.9, botCenterY: 46.6 },
    highlights: [
      'Vista panorámica de 270° sin obstrucciones frontales',
      'Baño tipo spa con ducha de lluvia y tina exenta en travertino',
      'Aislamiento térmico y acústico de especificación internacional',
    ],
    rooms: [
      {
        id: 'n6-corner',
        label: 'Sala Esquinera',
        areaM2: 74,
        finishes: 'Ventanal continuo low-E, piso roble y madera de teca',
        description: 'Doble orientación solar que llena el espacio de calidez vespertina.',
        x: 1.3,
        z: 1.3,
        renderX: 37,
        renderY: 44,
        image: MAQUETTE_IMAGES.loungeWarm,
      },
      {
        id: 'n6-cocina',
        label: 'Cocina Gourmet',
        areaM2: 32,
        finishes: 'Isla en piedra sinterizada y grifería en bronce mate',
        description: 'Diseño limpio sin tiradores conectado a terraza lateral.',
        x: -1.5,
        z: 1.1,
        renderX: 49,
        renderY: 55,
        image: MAQUETTE_IMAGES.livingWarm,
      },
      {
        id: 'n6-suite',
        label: 'Master Suite',
        areaM2: 42,
        finishes: 'Cabecero integrado en roble y walk-in closet',
        description: 'Suite con salida independiente al balcón norte.',
        x: -1.8,
        z: -1.5,
        renderX: 54,
        renderY: 28,
        image: MAQUETTE_IMAGES.suiteSea,
      },
      {
        id: 'n6-bano',
        label: 'Baño Travertino',
        areaM2: 22,
        finishes: 'Piedra travertino, tina escultórica y grifería negra',
        description: 'Espacio de relajación con ventilación e iluminación indirecta.',
        x: 1.9,
        z: 0.1,
        renderX: 79,
        renderY: 44,
        image: MAQUETTE_IMAGES.materialsBoard,
      },
    ],
  },
  {
    level: 7,
    code: '07',
    title: 'Nivel 07 · Penthouse Suite',
    subtitle: 'Nivel cumbre con terraza envolvente, dos suites y acceso directo a la azotea',
    typology: 'penthouse',
    layoutName: 'A1 Corner Penthouse',
    interiorM2: 238,
    terraceM2: 78,
    orientation: '360° · Sol de mañana y tarde',
    viewLabel: 'Panorámica completa 360°',
    status: 'Disponible',
    band: { topSideY: 23.2, topCenterY: 32.8, botSideY: 30.0, botCenterY: 39.8 },
    highlights: [
      'La mayor terraza privada de la torre con comedor exterior',
      'Acabados premium concebidos para preventa a inversionistas',
      'Conexión privada hacia la pérgola y piscina en azotea',
    ],
    rooms: [
      {
        id: 'n7-living',
        label: 'Salón Penthouse',
        areaM2: 86,
        finishes: 'Roble europeo, travertino romano y bronce cepillado',
        description: 'Espacio principal de concepto abierto enmarcado por ventanales continuos.',
        x: 0.7,
        z: 0.9,
        renderX: 37,
        renderY: 44,
        image: MAQUETTE_IMAGES.loungeWarm,
      },
      {
        id: 'n7-cocina',
        label: 'Cocina de Autor',
        areaM2: 36,
        finishes: 'Isla monolítica en mármol blanco e iluminación lineal',
        description: 'Eje gastronómico para anfitriones con barra para 3–4 plazas.',
        x: -1.6,
        z: 1.0,
        renderX: 49,
        renderY: 55,
        image: MAQUETTE_IMAGES.livingWarm,
      },
      {
        id: 'n7-master',
        label: 'Suite Presidencial',
        areaM2: 48,
        finishes: 'Roble natural, lino crudo y walk-in closet iluminado',
        description: 'Dormitorio principal de esquina con vista ininterrumpida.',
        x: -1.8,
        z: -1.5,
        renderX: 54,
        renderY: 28,
        image: MAQUETTE_IMAGES.suiteSea,
      },
      {
        id: 'n7-guest',
        label: 'Suite Invitados',
        areaM2: 34,
        finishes: 'Carpintería a medida y luz natural sur',
        description: 'Segunda suite completa con closet independiente.',
        x: 1.7,
        z: -1.2,
        renderX: 61,
        renderY: 67,
        image: MAQUETTE_IMAGES.suiteOak,
      },
      {
        id: 'n7-bano',
        label: 'Spa & Tina Exenta',
        areaM2: 24,
        finishes: 'Mármol travertino, ducha de lluvia y espejo retroiluminado',
        description: 'Baño principal con estética de hotel boutique 5 estrellas.',
        x: 2.0,
        z: 0.2,
        renderX: 79,
        renderY: 44,
        image: MAQUETTE_IMAGES.materialsBoard,
      },
      {
        id: 'n7-terraza',
        label: 'Terraza Envolvente',
        areaM2: 78,
        finishes: 'Deck de teca, jardineras esculturales y lounge exterior',
        description: 'Terraza panorámica conectada al cielo y al paisaje circundante.',
        x: 2.2,
        z: 2.2,
        renderX: 26,
        renderY: 63,
        image: MAQUETTE_IMAGES.terraceSunset,
      },
    ],
  },
];

export const ROOFTOP_HOTSPOTS: RooftopHotspot[] = [
  {
    id: 'roof-pergola',
    label: 'Pérgola & Solárium',
    areaM2: 74,
    finishes: 'Listones de cedro termotratado y camastros en lino',
    description: 'Estructura arquitectónica que proyecta luz filtrada durante todo el día sobre el deck principal.',
    renderX: 36,
    renderY: 46,
    image: MAQUETTE_IMAGES.timberDeck,
  },
  {
    id: 'roof-pool',
    label: 'Plunge Pool',
    areaM2: 28,
    finishes: 'Piedra volcánica oscura y deck antideslizante en teca',
    description: 'Espejo de agua climatizado orientado hacia las puestas de sol.',
    renderX: 57,
    renderY: 56,
    image: MAQUETTE_IMAGES.hotelResort,
  },
  {
    id: 'roof-core',
    label: 'Núcleo & Lounge Bar',
    areaM2: 32,
    finishes: 'Concreto arquitectónico y celosía en bronce oscuro',
    description: 'Acceso vertical desde el ascensor con barra de apoyo para eventos privados.',
    renderX: 56,
    renderY: 26,
    image: MAQUETTE_IMAGES.lobbyCafe,
  },
  {
    id: 'roof-garden',
    label: 'Jardín Perimetral',
    areaM2: 76,
    finishes: 'Olivos, palmas nativas y jardineras continuas con riego',
    description: 'Barrera vegetal perimetral que aporta privacidad, sombra y frescura natural.',
    renderX: 73,
    renderY: 64,
    image: MAQUETTE_IMAGES.courtyard,
  },
];

export const CLIENT_SEGMENTS: ClientSegmentCard[] = [
  {
    id: 'arquitectos',
    audience: 'Estudios de arquitectura',
    title: 'Presenta planos y renders como una experiencia viva',
    description:
      'Convierte tus modelos de Blender, Revit, ArchiCAD o SketchUp en una maqueta web fotorrealista donde tus clientes exploran fachadas, niveles y acabados desde cualquier dispositivo.',
    deliverables: [
      'Renders fotorrealistas de fachada, cortes 3D y azotea',
      'Selector interactivo por nivel con planos amueblados',
      'Exportación de imágenes y videos de recorrido desde la maqueta',
    ],
  },
  {
    id: 'constructoras',
    audience: 'Empresas constructoras y desarrolladoras',
    title: 'Acelera preventas antes de terminar la obra gris',
    description:
      'Permite que compradores e inversionistas remotos seleccionen unidades disponibles, comparen áreas interiores y terrazas, y soliciten cotización directa conectada al CRM.',
    deliverables: [
      'Estado comercial por nivel (Disponible / Reservado)',
      'Fichas de plano técnico y cuadro de áreas en m²',
      'Integración directa con WhatsApp, agenda y CRM comercial',
    ],
  },
  {
    id: 'hoteles',
    audience: 'Hoteles de lujo y resorts boutique',
    title: 'Muestra tus suites, amenidades y vistas en alta fidelidad',
    description:
      'Diferencia tu motor de reservas con una experiencia arquitectónica elegante que permite recorrer villas, piscinas infinitas, azoteas y habitaciones antes de reservar.',
    deliverables: [
      'Recorridos guiados cinematográficos para portada web',
      'Puntos de interés interactivos en suites y amenidades',
      'Compatible con campañas digitales, drones 4K y video IA',
    ],
  },
];

export const GALLERY_PAIRS: GalleryPair[] = [
  {
    id: 'materialidad',
    eyebrow: 'Naturalmente integrada',
    title: 'Celosías de cedro, concreto visto y vegetación real en cada nivel',
    description:
      'Cada maqueta virtual combina visualización arquitectónica de estudio con renders exclusivos de fachada y paisaje para transmitir textura real, sombra solar y proporción antes de construir.',
    primaryImage: MAQUETTE_IMAGES.facadeDetail,
    primaryAlt: 'Detalle de celosías en cedro natural, concreto y jardinera tropical',
    primaryCaption: 'Detalle exterior · Cedro, concreto y paisaje',
    secondaryImage: MAQUETTE_IMAGES.courtyard,
    secondaryAlt: 'Plaza de ingreso con espejo de agua reflejando la fachada en cedro',
    secondaryCaption: 'Plaza de acceso · Espejo de agua y olivos',
  },
  {
    id: 'interiores',
    eyebrow: 'Del plano al ambiente real',
    title: 'Planos en corte 3D conectados con interiores de nivel editorial',
    description:
      'Cada punto interactivo de la maqueta enlaza vistas exclusivas de sala, cocina isla, suites, baños spa y terrazas para cerrar aprobaciones de diseño y preventas con total claridad.',
    primaryImage: MAQUETTE_IMAGES.livingWarm,
    primaryAlt: 'Sala contemporánea bañada en luz natural cálida con vista a celosías',
    primaryCaption: 'Sala principal · Vista oeste',
    secondaryImage: MAQUETTE_IMAGES.suiteOak,
    secondaryAlt: 'Suite principal minimalista con acabados en roble y terracota',
    secondaryCaption: 'Suite principal · Roble, lino y terracota',
  },
  {
    id: 'gastronomia-bienestar',
    eyebrow: 'Materiales y bienestar',
    title: 'Cocinas monolíticas en mármol y baños spa en piedra travertino',
    description:
      'Cada espacio interior de la torre fue renderizado con la misma línea arquitectónica para ofrecer coherencia visual en todo el recorrido interactivo y en las piezas de venta.',
    primaryImage: MAQUETTE_IMAGES.kitchenIsland,
    primaryAlt: 'Cocina abierta con isla de mármol blanco veteado y gabinetes en nogal',
    primaryCaption: 'Cocina isla · Mármol y nogal',
    secondaryImage: MAQUETTE_IMAGES.spaBathroom,
    secondaryAlt: 'Baño spa en travertino con tina exenta y ducha en vidrio templado',
    secondaryCaption: 'Baño spa · Travertino y bronce',
  },
];
