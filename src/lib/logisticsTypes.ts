import type { Timestamp } from 'firebase/firestore';

export type ClientType = 'independiente' | 'emprendedor' | 'empresa';
export type ShippingFrequency = 'ocasional' | 'semanal' | 'varias-semana' | 'diaria' | 'mensual-corp';
export type PaymentScope = 'viaje-completo' | 'por-parada';

export interface LogisticsProfileDoc {
  id: string;
  ownerUid: string;
  email: string;
  clientType: ClientType;
  businessName: string;
  contactName: string;
  taxId: string;
  whatsapp: string;
  baseZone: string;
  baseAddress: string;
  baseGps: string;
  productTypes: string[];
  customProduct: string;
  frequency: ShippingFrequency;
  monthlyPackagesEst: number;
  preferredPaymentScope: PaymentScope;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LogisticsStopRecord {
  id: string;
  label: string;
  zone: string;
  recipientName: string;
  recipientPhone: string;
  deliveryNotes: string;
  gps: string;
  pkgLabel: string;
  legKm: number;
  stopPriceCrc: number;
  codProductCrc: number;
  delivered: boolean;
  deliveredAt?: string;
  nearAlertSent?: boolean;
}

export interface LogisticsShipmentDoc {
  id: string;
  ownerUid: string;
  ownerEmail: string;
  code: string;
  route: string;
  productCategory: string;
  senderZone: string;
  senderName: string;
  senderPhone: string;
  pickupGps: string;
  scheduledDate: string;
  scheduledWindow: string;
  status: string;
  step: number;
  distanceRemainingKm: number;
  totalRouteKm: number;
  totalTripCostCrc: number;
  perPackageAvgCrc: number;
  packagesCount: number;
  deliveredCount: number;
  paymentScope: PaymentScope;
  paymentMethod: 'tarjeta' | 'efectivo';
  paymentStatus: string;
  stops: LogisticsStopRecord[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LogisticsNotificationDoc {
  id: string;
  ownerUid: string;
  shipmentCode: string;
  target: 'remitente' | 'destinatario';
  recipientLabel: string;
  phone: string;
  kind: 'alerta-1km' | 'entregado' | 'agendado';
  message: string;
  createdAt?: Timestamp | null;
}

export const LOGISTICS_ZONE_COORDS: Record<string, string> = {
  'San José Centro': '9.93330, -84.08330',
  'Escazú / Santa Ana': '9.92780, -84.14220',
  'Heredia / Belén': '9.97810, -84.18460',
  'Curridabat / Tres Ríos': '9.91460, -84.03650',
  'Alajuela Centro': '10.01620, -84.21160',
  'Cartago Centro': '9.86440, -83.91940',
  'Tibás / Moravia': '9.96120, -84.07280',
  'Desamparados': '9.89810, -84.06160',
};

export const LOGISTICS_ZONES = Object.keys(LOGISTICS_ZONE_COORDS);

export const LOGISTICS_PRODUCT_CATALOG = [
  'Ropa y calzado',
  'Alimentos / Repostería',
  'Tecnología / Accesorios',
  'Documentos y contratos',
  'Cosméticos / Salud',
  'Repuestos / Ferretería',
  'Artesanías / Regalos',
  'Carga frágil',
];

export const LOGISTICS_FREQUENCY_OPTIONS: Array<{
  id: ShippingFrequency;
  label: string;
  hint: string;
}> = [
  { id: 'ocasional', label: 'Ocasional', hint: '1–3 envíos al mes' },
  { id: 'semanal', label: 'Semanal', hint: '1 ruta por semana' },
  { id: 'varias-semana', label: '2–3 por semana', hint: 'Comercio activo' },
  { id: 'diaria', label: 'Diaria', hint: 'Alta rotación' },
  { id: 'mensual-corp', label: 'Corporativo', hint: 'Rutas programadas' },
];

export const LOGISTICS_CLIENT_LABELS: Record<ClientType, string> = {
  independiente: 'Independiente',
  emprendedor: 'Emprendedor',
  empresa: 'Empresa',
};

export const LOGISTICS_CRC_RATE = 510;

export function formatShortDateEs(iso?: string): string {
  if (!iso) return 'Por confirmar';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export interface DemoDriverRouteStop {
  id: string;
  label: string;
  zone: string;
  recipientName: string;
  recipientPhone: string;
  deliveryNotes: string;
  gps: string;
  legKm: number;
  pkgLabel: string;
  chargeCrc: number;
  paymentLabel: string;
  paymentPending: boolean;
  delivered: boolean;
  deliveredAt?: string;
  nearAlertSent?: boolean;
}

export interface DemoDriverAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicle: string;
  plate: string;
  zone: string;
  status: 'en-ruta' | 'alerta-1km' | 'disponible';
  rating: number;
  pickupLabel: string;
  pickupGps: string;
  senderName: string;
  senderPhone: string;
  routeCode: string;
  totalKm: number;
  earningsTodayCrc: number;
  stops: DemoDriverRouteStop[];
}

export const DEMO_DRIVERS: DemoDriverAccount[] = [
  {
    id: 'drv-jason',
    name: 'Jason Ramírez',
    email: 'jason.ramirez@logisticapacificosur.com',
    phone: '8824-1905',
    vehicle: 'Panel Hyundai H1',
    plate: 'BTP-482',
    zone: 'GAM Oeste (Heredia – Escazú)',
    status: 'alerta-1km',
    rating: 4.9,
    pickupLabel: 'Heredia / Belén · Atelier Botánico CR',
    pickupGps: '9.97810, -84.18460',
    senderName: 'Camila Navarro',
    senderPhone: '8842-1930',
    routeCode: 'RUT-402',
    totalKm: 23.4,
    earningsTodayCrc: 18450,
    stops: [
      {
        id: 'j-1',
        label: 'Parada 1',
        zone: 'San José Centro',
        recipientName: 'Luis Fernando Mora',
        recipientPhone: '8715-6420',
        deliveryNotes: 'Barrio Escalante, caseta sur',
        gps: '9.93330, -84.08330',
        legKm: 15.2,
        pkgLabel: 'Caja pequeña S',
        chargeCrc: 6790,
        paymentLabel: 'Efectivo al entregar',
        paymentPending: true,
        delivered: true,
        deliveredAt: '10:42 a.m.',
        nearAlertSent: true,
      },
      {
        id: 'j-2',
        label: 'Parada 2',
        zone: 'Escazú / Santa Ana',
        recipientName: 'Valeria Jiménez',
        recipientPhone: '8609-2218',
        deliveryNotes: 'San Rafael, frente al supermercado',
        gps: '9.92780, -84.14220',
        legKm: 8.2,
        pkgLabel: 'Sobre / XS',
        chargeCrc: 6340,
        paymentLabel: 'Efectivo al entregar',
        paymentPending: true,
        delivered: false,
        nearAlertSent: true,
      },
    ],
  },
  {
    id: 'drv-esteban',
    name: 'Esteban Vargas',
    email: 'esteban.vargas@logisticapacificosur.com',
    phone: '8712-4430',
    vehicle: 'Moto eléctrica',
    plate: 'M-88241',
    zone: 'GAM Este (Curridabat – San José)',
    status: 'en-ruta',
    rating: 4.8,
    pickupLabel: 'San José Centro · Oficentro La Sabana',
    pickupGps: '9.93690, -84.10450',
    senderName: 'Diego Castro Rojas',
    senderPhone: '8834-9120',
    routeCode: 'RUT-418',
    totalKm: 19.6,
    earningsTodayCrc: 14200,
    stops: [
      {
        id: 'e-1',
        label: 'Parada 1',
        zone: 'Curridabat / Tres Ríos',
        recipientName: 'Daniel Solano',
        recipientPhone: '8604-3192',
        deliveryNotes: 'Pinares, torre B apto 402',
        gps: '9.91460, -84.03650',
        legKm: 10.4,
        pkgLabel: 'Sobre documental',
        chargeCrc: 4900,
        paymentLabel: 'Pagado con tarjeta',
        paymentPending: false,
        delivered: false,
        nearAlertSent: false,
      },
      {
        id: 'e-2',
        label: 'Parada 2',
        zone: 'Desamparados',
        recipientName: 'Karla Rodríguez',
        recipientPhone: '8734-9088',
        deliveryNotes: '100 m sur de la iglesia',
        gps: '9.89810, -84.06160',
        legKm: 9.2,
        pkgLabel: 'Caja pequeña S',
        chargeCrc: 5450,
        paymentLabel: 'Cobrar efectivo + COD',
        paymentPending: true,
        delivered: false,
        nearAlertSent: false,
      },
    ],
  },
  {
    id: 'drv-marcos',
    name: 'Marcos Salazar',
    email: 'marcos.salazar@logisticapacificosur.com',
    phone: '8904-7781',
    vehicle: 'Camión 2.5 ton',
    plate: 'CL-21904',
    zone: 'Alajuela – Heredia – Tibás',
    status: 'en-ruta',
    rating: 5.0,
    pickupLabel: 'Alajuela Centro · Bodega Industrial #3',
    pickupGps: '10.01620, -84.21160',
    senderName: 'Grupo AgroSur S.A.',
    senderPhone: '2551-0098',
    routeCode: 'RUT-389',
    totalKm: 36.7,
    earningsTodayCrc: 26800,
    stops: [
      {
        id: 'm-1',
        label: 'Parada 1',
        zone: 'Heredia / Belén',
        recipientName: 'Mariana Quesada',
        recipientPhone: '8512-3041',
        deliveryNotes: 'Plaza Real, local 5',
        gps: '9.97810, -84.18460',
        legKm: 11.4,
        pkgLabel: 'Caja mediana M',
        chargeCrc: 7160,
        paymentLabel: 'Pagado en viaje completo',
        paymentPending: false,
        delivered: true,
        deliveredAt: '09:18 a.m.',
        nearAlertSent: true,
      },
      {
        id: 'm-2',
        label: 'Parada 2',
        zone: 'Tibás / Moravia',
        recipientName: 'Andrés Vega',
        recipientPhone: '8890-1124',
        deliveryNotes: 'Lincoln Plaza, entrada norte',
        gps: '9.96120, -84.07280',
        legKm: 16.5,
        pkgLabel: 'Caja mediana M',
        chargeCrc: 6850,
        paymentLabel: 'Pagado en viaje completo',
        paymentPending: false,
        delivered: true,
        deliveredAt: '10:05 a.m.',
        nearAlertSent: true,
      },
      {
        id: 'm-3',
        label: 'Parada 3',
        zone: 'San José Centro',
        recipientName: 'Elena Vargas Soto',
        recipientPhone: '8611-4520',
        deliveryNotes: 'Av. Central, tienda #18',
        gps: '9.93330, -84.08330',
        legKm: 8.8,
        pkgLabel: 'Caja pequeña S',
        chargeCrc: 5850,
        paymentLabel: 'Cobrar efectivo',
        paymentPending: true,
        delivered: false,
        nearAlertSent: false,
      },
    ],
  },
];

function extractLatLngString(raw?: string): string | null {
  if (!raw) return null;
  const match = raw.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  if (!match) return null;
  return `${match[1]},${match[2]}`;
}

export function buildWazeUrl(gps?: string): string {
  const ll = extractLatLngString(gps);
  if (ll) {
    return `https://waze.com/ul?ll=${encodeURIComponent(ll)}&navigate=yes`;
  }
  return `https://waze.com/ul?q=${encodeURIComponent(gps || 'San José, Costa Rica')}&navigate=yes`;
}

export function buildGoogleMapsDirectionsUrl(gps?: string): string {
  const ll = extractLatLngString(gps);
  const dest = ll || gps || 'San José, Costa Rica';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}

export function buildMultiStopGoogleMapsUrl(originGps: string, stopGpsList: string[]): string {
  const origin = extractLatLngString(originGps) || originGps;
  const cleaned = stopGpsList.map((g) => extractLatLngString(g) || g).filter(Boolean);
  if (cleaned.length === 0) return buildGoogleMapsDirectionsUrl(origin);
  const destination = cleaned[cleaned.length - 1];
  const waypoints = cleaned.slice(0, -1);
  const base = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;
  return waypoints.length > 0 ? `${base}&waypoints=${encodeURIComponent(waypoints.join('|'))}` : base;
}

export function formatCrPhoneForWa(raw: string | undefined, fallback = '50670255586'): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 8) return `506${digits}`;
  if (digits.length >= 10) return digits;
  return fallback;
}
