import type {
  ClientSegmentCard,
  FloorRoomHotspot,
  GalleryPair,
  MaquetteFloor,
  RooftopHotspot,
} from './VirtualMaquetteData';

export interface FloorEnOverride {
  title: string;
  subtitle: string;
  layoutName: string;
  orientation: string;
  viewLabel: string;
  status: 'Available' | 'Reserved' | 'Amenity';
  highlights: string[];
  rooms: Record<string, { label: string; finishes: string; description: string }>;
}

export const MAQUETTE_FLOORS_EN: Record<number, FloorEnOverride> = {
  1: {
    title: 'Level 01 · Lobby & Atrium',
    subtitle: 'Double-height reception, concierge desk, and cedar-clad pedestrian plaza',
    layoutName: 'Social Atrium + Concierge',
    orientation: 'Main Entrance · North',
    viewLabel: 'Illuminated interior garden',
    status: 'Amenity',
    highlights: [
      'Concierge desk in honed travertine marble',
      'Acoustic ceiling and walls in natural oak slats',
      'Double-height glazing opening onto the evening garden',
    ],
    rooms: {
      'n1-recepcion': {
        label: 'Lobby & Concierge',
        finishes: 'Matte travertine, vertical oak, and anodized bronze',
        description: 'Double-height welcome area crafted for boutique hotels and residential towers.',
      },
      'n1-lounge': {
        label: 'Atrium Lounge',
        finishes: 'Polished concrete floor, cognac leather, and bouclé',
        description: 'Integrated social lounge with warm indirect lighting and courtyard views.',
      },
      'n1-cafe': {
        label: 'Garden Terrace',
        finishes: 'Architectural pavers, teak deck, and planters',
        description: 'Outdoor transition framed by curated tropical landscaping.',
      },
    },
  },
  2: {
    title: 'Level 02 · Garden Suites',
    subtitle: 'Residences and executive suites wrapped in perimeter planters',
    layoutName: '2 Boutique Suites',
    orientation: 'East – West',
    viewLabel: 'Tree canopy and plaza',
    status: 'Available',
    highlights: [
      'Floor-to-ceiling glazing with solar-control louvers',
      'Private balconies with board-formed concrete planters',
      'Dual layout ideal for executive rentals or hospitality',
    ],
    rooms: {
      'n2-sala': {
        label: 'Living & Lounge',
        finishes: 'European oak, bouclé sofa, and linen drapery',
        description: 'Bright living area opening directly onto the balcony.',
      },
      'n2-suite-a': {
        label: 'East Suite',
        finishes: 'Natural teak wood, limestone, and warm linen',
        description: 'King bedroom overlooking lush foliage with an integrated desk.',
      },
      'n2-suite-b': {
        label: 'West Suite',
        finishes: 'Sand mineral stucco, whitewashed oak, and black frames',
        description: 'Independent suite for guests or extended stays.',
      },
      'n2-terraza': {
        label: 'Green Terrace',
        finishes: 'Outdoor teak decking and architectural planters',
        description: 'Lush exterior edge delivering coolness and acoustic privacy.',
      },
    },
  },
  3: {
    title: 'Level 03 · Classic Floor Plan',
    subtitle: 'Efficient two-bedroom layout featuring an integrated island kitchen',
    layoutName: '2BR Classic Layout',
    orientation: 'North – South',
    viewLabel: 'Gardens and urban skyline',
    status: 'Available',
    highlights: [
      'Monolithic white marble island integrated with living space',
      'Corner primary bedroom with spa-inspired bathroom',
      'Natural cross ventilation across every room',
    ],
    rooms: {
      'n3-sala': {
        label: 'Main Living Room',
        finishes: 'Oak plank flooring, exposed concrete, and indirect lighting',
        description: 'Social heart opening onto the terrace through sliding glass walls.',
      },
      'n3-cocina': {
        label: 'Island Kitchen',
        finishes: 'Matte white veined marble and walnut millwork',
        description: 'Minimalist culinary module staged for pre-sale presentations.',
      },
      'n3-master': {
        label: 'Primary Suite',
        finishes: 'Oak headboard and neutral linen textiles',
        description: 'Quiet sunrise-facing bedroom with integrated walk-in closet.',
      },
      'n3-bano': {
        label: 'Spa Bathroom',
        finishes: 'Natural travertine, glass enclosure, and freestanding tub',
        description: 'Hospitality-grade bath with warm architectural lighting.',
      },
    },
  },
  4: {
    title: 'Level 04 · Panorama Suites',
    subtitle: 'Premium module with deep terraces and sliding cedar louvers',
    layoutName: '2 Corner Hotel Suites',
    orientation: 'South – West',
    viewLabel: 'Unobstructed sunset view',
    status: 'Reserved',
    highlights: [
      'Sliding timber louvers to filter tropical sunlight',
      'Low-maintenance mineral finishes in wet areas',
      'Ideal configuration for hotel investors and resorts',
    ],
    rooms: {
      'n4-suite-sur': {
        label: 'Mirador Suite',
        finishes: 'Coral stone, certified cedar, and brushed bronze',
        description: 'Environment designed to elevate the guest experience.',
      },
      'n4-suite-norte': {
        label: 'Studio Suite',
        finishes: 'Sand microcement and dimmable lighting',
        description: 'Versatile configuration with lounge area and full bathroom.',
      },
      'n4-terraza': {
        label: 'Sunset Terrace',
        finishes: 'Natural teak deck and tempered glass railing',
        description: 'Continuous frontage capturing western sunset vistas.',
      },
    },
  },
  5: {
    title: 'Level 05 · Gallery Residence',
    subtitle: 'Open-plan layout with a longitudinal sightline and wide balcony',
    layoutName: '2BR Gallery Suite',
    orientation: 'Southwest',
    viewLabel: 'Mountains and illuminated city',
    status: 'Available',
    highlights: [
      'Seamless flow between living room, island kitchen, and outdoor dining',
      'Native landscaping integrated into the facade corners',
      'Compact central core freeing up panoramic views',
    ],
    rooms: {
      'n5-living': {
        label: 'Grand Salon',
        finishes: 'Smoked oak flooring, warm ceilings, and natural stone',
        description: 'Main living space flowing directly onto the balcony facade.',
      },
      'n5-cocina': {
        label: 'Gallery Kitchen',
        finishes: 'Matte white marble, concealed hardware, and walnut',
        description: 'Refined social axis linked to dining and terrace.',
      },
      'n5-master': {
        label: 'Primary Bedroom',
        finishes: 'Cedar paneling and neutral linen textiles',
        description: 'Private retreat with walk-in closet and double-vanity bath.',
      },
      'n5-terraza': {
        label: 'Lounge Terrace',
        finishes: 'Slip-resistant outdoor deck and native greenery',
        description: 'Generous outdoor room suited for lounge seating and gatherings.',
      },
    },
  },
  6: {
    title: 'Level 06 · Corner Sky Suite',
    subtitle: 'Three open facades with natural daylight from sunrise to sunset',
    layoutName: '3BR Corner Residence',
    orientation: 'West – North',
    viewLabel: 'Sunsets and open horizon',
    status: 'Available',
    highlights: [
      '270° panoramic views with zero front obstructions',
      'Spa bathroom with rain shower and freestanding travertine tub',
      'International-grade thermal and acoustic insulation',
    ],
    rooms: {
      'n6-corner': {
        label: 'Corner Living Room',
        finishes: 'Continuous low-E glazing, oak floor, and teak accents',
        description: 'Dual solar exposure filling the space with warm afternoon light.',
      },
      'n6-cocina': {
        label: 'Gourmet Kitchen',
        finishes: 'Sintered stone island and matte bronze fixtures',
        description: 'Handleless clean design opening to the side terrace.',
      },
      'n6-suite': {
        label: 'Master Suite',
        finishes: 'Integrated oak headboard and walk-in closet',
        description: 'Suite with direct private access to the north balcony.',
      },
      'n6-bano': {
        label: 'Travertine Bath',
        finishes: 'Travertine stone, sculptural tub, and matte black fixtures',
        description: 'Restorative space with cross ventilation and indirect lighting.',
      },
    },
  },
  7: {
    title: 'Level 07 · Penthouse Suite',
    subtitle: 'Crown level with wrap-around terrace, two suites, and direct rooftop access',
    layoutName: 'A1 Corner Penthouse',
    orientation: '360° · Morning & afternoon sun',
    viewLabel: 'Full 360° panorama',
    status: 'Available',
    highlights: [
      'Largest private terrace in the tower with outdoor dining',
      'Premium finishes crafted for investor pre-sales',
      'Private connection to the rooftop pergola and plunge pool',
    ],
    rooms: {
      'n7-living': {
        label: 'Penthouse Salon',
        finishes: 'European oak, Roman travertine, and brushed bronze',
        description: 'Open-concept main space framed by floor-to-ceiling glass.',
      },
      'n7-cocina': {
        label: 'Signature Kitchen',
        finishes: 'Monolithic white marble island and linear lighting',
        description: 'Chef-ready social island with bar seating for 3–4 guests.',
      },
      'n7-master': {
        label: 'Presidential Suite',
        finishes: 'Natural oak, raw linen, and illuminated walk-in closet',
        description: 'Corner primary bedroom with uninterrupted horizon views.',
      },
      'n7-guest': {
        label: 'Guest Suite',
        finishes: 'Bespoke millwork and natural southern light',
        description: 'Second full suite featuring an independent closet.',
      },
      'n7-bano': {
        label: 'Spa & Freestanding Tub',
        finishes: 'Travertine marble, rain shower, and backlit mirror',
        description: 'Primary bath styled to 5-star boutique hotel standards.',
      },
      'n7-terraza': {
        label: 'Wrap-Around Terrace',
        finishes: 'Teak decking, sculptural planters, and outdoor lounge',
        description: 'Panoramic terrace connected directly to sky and landscape.',
      },
    },
  },
};

export function localizeMaquetteFloor(floor: MaquetteFloor, isEn: boolean) {
  if (!isEn) {
    return {
      ...floor,
      statusLabel: floor.status as string,
    };
  }
  const ov = MAQUETTE_FLOORS_EN[floor.level];
  if (!ov) return { ...floor, statusLabel: floor.status as string };
  return {
    ...floor,
    title: ov.title,
    subtitle: ov.subtitle,
    layoutName: ov.layoutName,
    orientation: ov.orientation,
    viewLabel: ov.viewLabel,
    statusLabel: ov.status,
    highlights: ov.highlights,
    rooms: floor.rooms.map((rm): FloorRoomHotspot => {
      const rOv = ov.rooms[rm.id];
      return rOv ? { ...rm, ...rOv } : rm;
    }),
  };
}

export const ROOFTOP_HOTSPOTS_EN: Record<string, { label: string; finishes: string; description: string }> = {
  'roof-pergola': {
    label: 'Pergola & Solarium',
    finishes: 'Thermally modified cedar slats and linen loungers',
    description: 'Architectural canopy casting filtered daylight across the main deck.',
  },
  'roof-pool': {
    label: 'Plunge Pool',
    finishes: 'Dark volcanic stone and slip-resistant teak deck',
    description: 'Heated reflecting pool aligned toward evening sunsets.',
  },
  'roof-core': {
    label: 'Core & Lounge Bar',
    finishes: 'Architectural concrete and dark bronze louver screen',
    description: 'Vertical elevator access with a service bar for private events.',
  },
  'roof-garden': {
    label: 'Perimeter Garden',
    finishes: 'Olive trees, native palms, and irrigated continuous planters',
    description: 'Living perimeter buffer delivering privacy, shade, and natural cooling.',
  },
};

export function localizeRooftopHotspot(rf: RooftopHotspot, isEn: boolean): RooftopHotspot {
  if (!isEn) return rf;
  const ov = ROOFTOP_HOTSPOTS_EN[rf.id];
  return ov ? { ...rf, ...ov } : rf;
}

export const CLIENT_SEGMENTS_EN: Record<string, Omit<ClientSegmentCard, 'id'>> = {
  arquitectos: {
    audience: 'Architecture studios',
    title: 'Present plans and renders as a living experience',
    description:
      'Turn your Blender, Revit, ArchiCAD, or SketchUp models into a photorealistic web maquette where clients explore facades, floors, and finishes from any device.',
    deliverables: [
      'Photorealistic renders of facades, 3D cutaways, and rooftop',
      'Interactive level selector with furnished floor plans',
      'On-demand image and walkthrough video export from the maquette',
    ],
  },
  constructoras: {
    audience: 'Construction & development firms',
    title: 'Accelerate pre-sales before the shell is finished',
    description:
      'Allow remote buyers and investors to select available units, compare interior and terrace areas, and request direct quotes connected to your CRM.',
    deliverables: [
      'Live commercial status per floor (Available / Reserved)',
      'Technical floor plan sheets and area breakdowns in m²',
      'Direct integration with WhatsApp, booking, and commercial CRM',
    ],
  },
  hoteles: {
    audience: 'Luxury hotels & boutique resorts',
    title: 'Showcase suites, amenities, and views in high fidelity',
    description:
      'Stand out with an architectural web experience that lets guests tour villas, infinity pools, rooftops, and suites before booking directly.',
    deliverables: [
      'Guided cinematic walkthroughs for website hero sections',
      'Interactive points of interest inside suites and amenities',
      'Ready for digital ad campaigns, 4K drones, and AI film',
    ],
  },
};

export const GALLERY_PAIRS_EN: Record<
  string,
  Omit<GalleryPair, 'id' | 'primaryImage' | 'secondaryImage'>
> = {
  materialidad: {
    eyebrow: 'Naturally integrated',
    title: 'Cedar louvers, exposed concrete, and living greenery on every level',
    description:
      'Each virtual maquette blends studio architectural visualization with exclusive facade and landscape renders to convey authentic texture, solar shadow, and proportion before breaking ground.',
    primaryAlt: 'Exterior detail of natural cedar louvers, concrete, and tropical planter',
    primaryCaption: 'Exterior detail · Cedar, concrete, and landscape',
    secondaryAlt: 'Entry plaza with reflecting pool mirroring the cedar facade',
    secondaryCaption: 'Entry plaza · Reflecting pool and olive trees',
  },
  interiores: {
    eyebrow: 'From blueprint to living space',
    title: '3D cutaway plans connected to editorial-grade interiors',
    description:
      'Every interactive pin on the maquette links exclusive views of living rooms, island kitchens, suites, spa baths, and terraces to close design approvals and pre-sales clearly.',
    primaryAlt: 'Contemporary living room bathed in warm daylight overlooking louvers',
    primaryCaption: 'Main living room · West view',
    secondaryAlt: 'Minimalist primary suite with oak and terracotta finishes',
    secondaryCaption: 'Primary suite · Oak, linen, and terracotta',
  },
  'gastronomia-bienestar': {
    eyebrow: 'Materials & wellness',
    title: 'Monolithic marble kitchens and travertine spa bathrooms',
    description:
      'Every interior space in the tower is rendered under one cohesive architectural direction to maintain visual consistency across the entire tour and sales collateral.',
    primaryAlt: 'Open kitchen with veined white marble island and walnut cabinetry',
    primaryCaption: 'Island kitchen · Marble and walnut',
    secondaryAlt: 'Travertine spa bathroom with freestanding tub and glass shower',
    secondaryCaption: 'Spa bathroom · Travertine and bronze',
  },
};

export const BH_CATEGORIES_EN: Record<string, string> = {
  Todos: 'All',
  'Maquetas Virtuales': 'Virtual Maquettes',
  'Bienes Raíces': 'Real Estate',
  'Lotes y Fincas': 'Lots & Estates',
  Hoteles: 'Hotels',
  'Arquitectura IA': 'AI Architecture',
  'Nube de Puntos': 'Point Cloud',
};

export const BH_PRODUCTIONS_EN: Record<
  string,
  {
    title: string;
    location: string;
    formatTag: string;
    resolution: string;
    durationOrOutput: string;
    turnaround: string;
    summary: string;
    deliverables: string[];
    marketingUse: string;
  }
> = {
  'torre-mirador-maqueta': {
    title: 'Torre Mirador Pacífica · 3D Maquette',
    location: 'Guanacaste & Central Valley',
    formatTag: '3D Renders + WebGL + Video',
    resolution: 'Studio HD + 3D Orbit',
    durationOrOutput: '7 Levels + Rooftop + 3D Plans',
    turnaround: '7 – 12 business days',
    summary:
      'Photorealistic virtual architectural maquette with floor selector, furnished 3D cutaway plans, day/sunset/night lighting, and direct HD video and image export for pre-sales.',
    deliverables: [
      'Photorealistic renders of facade, isometric tower, 3D cutaways, and rooftop',
      'Level selector with live commercial status (Available / Reserved)',
      'Rendered 3D floor plans with interactive room pins and m² specs',
      'Guided tour, 3D orbit, and HD video/PNG export for sales teams',
    ],
    marketingUse: 'Ideal for architecture studios, pre-sale developers, and luxury hotels.',
  },
  'residencia-santa-ana': {
    title: 'Residencia Luz Nocturna',
    location: 'Santa Ana, San José',
    formatTag: '4K 60fps + FPV',
    resolution: '5.1K HDR RAW',
    durationOrOutput: '2:15 min film + 28 photos',
    turnaround: '4 business days',
    summary:
      'Twilight production for high-value real estate catalogs blending smooth exterior orbits with continuous flights over reflecting pools and terraces.',
    deliverables: [
      '4K 60fps horizontal master for web and YouTube',
      '3 vertical Reels (9:16) edited for Instagram and TikTok',
      '28 color-graded HDR photographs for property listings',
      'Clean textless clips for hero banners and paid ads',
    ],
    marketingUse: 'Ideal for brokerages and luxury home listings on web portals.',
  },
  'lote-mirador-bahia': {
    title: 'Lote Mirador Bahía',
    location: 'Northern Guanacaste',
    formatTag: '3D Boundaries + 360°',
    resolution: '4K ProRes + 48 MP',
    durationOrOutput: '1:50 min video + 360° Panorama',
    turnaround: '5 business days',
    summary:
      'High-altitude aerial flight for investment lots featuring animated boundary overlays, access roads, beach proximity, and elevation view previews.',
    deliverables: [
      'Video with animated lot boundary tracing and points of interest',
      'Interactive 360° panoramic photograph of the oceanfront',
      'Aerial map showing distances to highways, beaches, and services',
      'Lightweight delivery pack optimized for WhatsApp and PDF catalogs',
    ],
    marketingUse: 'Boosts lot and land development sales to remote investors.',
  },
  'eco-resort-nicoya': {
    title: 'Eco-Resort Playa Dorada',
    location: 'Nicoya Peninsula',
    formatTag: 'Hotel Campaign',
    resolution: '5.1K D-Log M',
    durationOrOutput: '3:00 min film + 45 photos',
    turnaround: '6 business days',
    summary:
      'Complete sunrise audiovisual suite highlighting oceanfront setting, lagoon pool, and villa privacy for direct-booking campaigns.',
    deliverables: [
      'Flagship brand film for website hero and Booking/Expedia',
      '5 short vertical cuts for peak season and paid social',
      '45 editorial HDR photographs of villas, beach, and gardens',
      'Global commercial usage rights for web and social media',
    ],
    marketingUse: 'Increases direct bookings by showcasing the authentic resort experience.',
  },
  'hotel-pool-deck': {
    title: 'Amenities & Pool Deck Campaign',
    location: 'Central Pacific Coast',
    formatTag: 'Reels & Marketing',
    resolution: '4K HDR + Top-Down',
    durationOrOutput: '6 Reels + 32 photos',
    turnaround: '4 business days',
    summary:
      'Top-down and oblique aerial series focused on infinity pools, floating cabanas, restaurant, and guest flow for social feeds and brochures.',
    deliverables: [
      '6 vertical 9:16 videos ready for Meta Ads campaigns',
      'Geometric top-down captures for catalogs and web banners',
      'Editorial color grading matching the hotel brand palette',
      'Private cloud delivery organized by marketing channel',
    ],
    marketingUse: 'Tailored for hotel marketing teams and travel agencies.',
  },
  'pabellon-ia-dominical': {
    title: 'Organic Pavilion · AI Concept Film',
    location: 'Dominical, Puntarenas',
    formatTag: 'AI Concept Film',
    resolution: 'Cinematic 4K',
    durationOrOutput: '1:30 min film + 12 keyframes',
    turnaround: '5 business days',
    summary:
      'We transform plans, sketches, or early renders into an AI-enhanced cinematic concept film before construction begins.',
    deliverables: [
      'Concept sequence generated from architectural plans or 3D model',
      'Atmospheric lighting moods: golden day, sunset, and night',
      '12 high-resolution cinematic keyframes for competitions',
      'Subtitled version ready for investors or pre-sales',
    ],
    marketingUse: 'Built for architecture studios and pre-sale developments.',
  },
  'topografia-lidar-sur': {
    title: 'LiDAR Survey · Terrazas Sur',
    location: 'Pérez Zeledón, San José',
    formatTag: 'RTK / LiDAR 3D',
    resolution: 'Density 180 pts/m²',
    durationOrOutput: '.LAS / .OBJ / DXF Contours',
    turnaround: '3 – 5 business days',
    summary:
      'RTK drone topographic capture and classified point cloud separating ground and vegetation, ready for Civil 3D, Revit, and BIM workflows.',
    deliverables: [
      'Georeferenced dense point cloud (.LAS / .LAZ / .XYZ)',
      'Digital Terrain Model (DTM) and Surface Model (DSM)',
      'High-resolution orthomosaic (1.5 cm/pixel GSD)',
      'Contour lines every 0.5 m / 1 m exported to .DXF',
    ],
    marketingUse: 'Cuts errors and costs in architecture, grading, and civil engineering.',
  },
};

export const BH_QUOTE_SERVICES_EN: Record<string, { label: string; unit: string; days: string }> = {
  'maqueta-virtual': {
    label: 'Interactive virtual maquette (3D + Floor Plans + Video)',
    unit: 'levels / suites',
    days: '7 – 12 days',
  },
  'casa-lujo': {
    label: 'Luxury residence (real estate catalog)',
    unit: 'm² built area',
    days: '4 days',
  },
  'lote-finca': {
    label: 'High-value lot / estate',
    unit: 'hectares',
    days: '4 – 5 days',
  },
  'hotel-resort': {
    label: 'Hotel / Resort package + marketing',
    unit: 'rooms / villas',
    days: '6 days',
  },
  'video-ia': {
    label: 'Architectural concept video (AI)',
    unit: 'film seconds',
    days: '5 days',
  },
  'nube-puntos': {
    label: 'Drone point cloud survey (LiDAR)',
    unit: 'hectares',
    days: '3 – 5 days',
  },
};

export const BH_QUOTE_EXTRAS_EN: Record<string, string> = {
  'video-maqueta': '4K walkthrough video pack exported from the 3D maquette',
  linderos: 'Animated 3D boundaries and points of interest overlay',
  reels: 'Pack of 5 vertical Reels (9:16) for social media',
  fpv: 'Stabilized interior / terrace FPV fly-through',
  curvas: 'DXF contour lines + RTK orthomosaic',
  express: 'Priority 48-hour editing and delivery',
};

export const BH_AI_MOODS_EN: Record<string, { label: string; desc: string }> = {
  dia: {
    label: 'Golden day',
    desc: 'Crisp morning sunlight highlighting concrete, timber, and natural greenery textures.',
  },
  atardecer: {
    label: 'Blue Hour',
    desc: 'Warm-cool contrast favored for luxury covers, pre-sales, and architecture studios.',
  },
  noche: {
    label: 'Arch. night',
    desc: 'Accents warm interior architectural lighting, pathways, and high-impact facades.',
  },
};

export const BH_CAMERA_PATHS_EN: Record<string, string> = {
  'Órbita panorámica 360°': '360° panoramic orbit',
  'Acercamiento cinematográfico': 'Cinematic push-in',
  'FPV fluido interior–terraza': 'Smooth interior–terrace FPV',
  'Timelapse solar 24 h': '24-hour solar timelapse',
};

export const BH_SPECIALIZED_LINES_EN: Record<
  string,
  { title: string; desc: string; points: string[] }
> = {
  'Maquetas Virtuales': {
    title: 'Interactive 3D Virtual Maquettes',
    desc: 'We build interactive digital twins for architects, construction firms, and luxury hotels: floor-by-floor navigation, furnished 3D cutaway plans, editorial galleries, and videos generated straight from the maquette.',
    points: ['3D floor cutaways & interactive pins', 'PNG image & WebM video export'],
  },
  'Bienes Raíces': {
    title: 'Real Estate: Luxury Homes & Lots',
    desc: 'Elevate real estate catalogs with 4K aerial tours, sunset flights, animated lot boundary overlays, and photography formatted for property listings.',
    points: ['Horizontal masters & 9:16 Reels', '3D boundaries & points of interest'],
  },
  Hoteles: {
    title: 'Hotels: Film, Photo & Marketing',
    desc: 'Editorial visual banks for websites, Booking, travel agencies, and social channels: amenities, coastline, architecture, and guest storytelling.',
    points: ['Seasonal HDR photography', 'Campaigns ready for paid ads'],
  },
  'Arquitectura IA': {
    title: 'AI Concept Films for Architecture',
    desc: 'Turn renders, sketches, or BIM models into photorealistic concept films featuring daylight, blue hour, and night transitions before breaking ground.',
    points: ['Realistic atmospheric simulation', 'Pre-sale & investor pitch pieces'],
  },
  'Nube de Puntos': {
    title: 'RTK Drone Point Cloud Surveys',
    desc: 'RTK photogrammetry and LiDAR delivering dense point clouds, contour lines, orthomosaics, and DTM/DSM models ready for engineering.',
    points: ['.LAS, .LAZ, .OBJ & .DXF exports', 'Compatible with Revit & Civil 3D'],
  },
};
