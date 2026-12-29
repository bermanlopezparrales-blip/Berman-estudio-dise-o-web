import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Banknote,
  BarChart3,
  Bell,
  Box,
  Building2,
  Calendar,
  Check,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Home,
  Loader2,
  LocateFixed,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  Plus,
  Route,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAdminEmail,
  OperationType,
} from '../../lib/firebase';
import { buildWhatsAppUrl } from '../../lib/analytics';
import {
  escapeCsvCell,
  formatShortDateEs,
  LOGISTICS_CLIENT_LABELS,
  LOGISTICS_CRC_RATE,
  LOGISTICS_FREQUENCY_OPTIONS,
  LOGISTICS_PRODUCT_CATALOG,
  LOGISTICS_ZONE_COORDS,
  LOGISTICS_ZONES,
  type ClientType,
  type LogisticsNotificationDoc,
  type LogisticsProfileDoc,
  type LogisticsShipmentDoc,
  type LogisticsStopRecord,
  type PaymentScope,
  type ShippingFrequency,
} from '../../lib/logisticsTypes';
import { LogisticsOwnerPanel } from '../LogisticsOwnerPanel';
import { DriverAppDemo } from './DriverAppDemo';

interface LatLng {
  lat: number;
  lng: number;
}

interface DeliveryStop {
  id: string;
  zone: string;
  gps: string;
  recipientName: string;
  recipientPhone: string;
  deliveryNotes: string;
  pkgSize: 'xs' | 's' | 'm';
  codProductAmount: string;
  cashTenderedMode: 'exacto' | '5000' | '10000' | '20000';
}

interface PricedStop extends DeliveryStop {
  coords: LatLng | null;
  legKm: number;
  cumulativeKm: number;
  packageCostCrc: number;
  codExtraCrc: number;
  totalStopChargeCrc: number;
}

interface ProfileFormState {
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
}

interface LocalNotificationView {
  id: string;
  shipmentCode: string;
  timeLabel: string;
  target: 'remitente' | 'destinatario';
  recipientLabel: string;
  phone: string;
  kind: 'alerta-1km' | 'entregado' | 'agendado';
  message: string;
}

const PICKUP_WINDOWS = [
  '08:00 – 10:00 a.m.',
  '10:00 a.m. – 12:00 m.d.',
  '01:00 – 03:00 p.m.',
  '03:00 – 05:30 p.m.',
];

const SIZE_RATES: Record<'xs' | 's' | 'm', { label: string; weight: string; extraCrc: number }> = {
  xs: { label: 'Sobre / XS', weight: 'Hasta 1 kg', extraCrc: 0 },
  s: { label: 'Caja pequeña S', weight: '1 a 5 kg', extraCrc: 450 },
  m: { label: 'Caja mediana M', weight: '5 a 10 kg', extraCrc: 950 },
};

const ROAD_FACTOR = 1.28;
const BASE_DISPATCH_CRC = 1200;
const PER_KM_CRC = 480;
const PER_STOP_HANDLING_CRC = 350;

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' });
}

function normalizeWaPhone(raw: string | undefined, fallback: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 8) return `506${digits}`;
  if (digits.length >= 10) return digits;
  return fallback;
}

function parseGpsCoords(raw?: string): LatLng | null {
  if (!raw) return null;
  const text = raw.trim();
  if (!text) return null;
  const patterns = [
    /@(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/,
    /[?&](?:q|ll|destination|center)=(-?\d{1,2}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i,
    /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/,
  ];
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        return { lat, lng };
      }
    }
  }
  return null;
}

function calcGpsRoadKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const straightKm = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Number((straightKm * ROAD_FACTOR).toFixed(2));
}

function getSafeMapsUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const coords = parseGpsCoords(trimmed);
  if (coords) {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${coords.lat},${coords.lng}`)}`;
  }
  return null;
}

function makeStopId(): string {
  return `st-${Date.now()}-${Math.floor(Math.random() * 999)}`;
}

const EMPTY_PROFILE_FORM: ProfileFormState = {
  clientType: 'emprendedor',
  businessName: '',
  contactName: '',
  taxId: '',
  whatsapp: '',
  baseZone: 'Heredia / Belén',
  baseAddress: '',
  baseGps: LOGISTICS_ZONE_COORDS['Heredia / Belén'],
  productTypes: ['Ropa y calzado'],
  customProduct: '',
  frequency: 'semanal',
  monthlyPackagesEst: 20,
  preferredPaymentScope: 'por-parada',
};

const INITIAL_STOPS: DeliveryStop[] = [
  {
    id: 'st-1',
    zone: 'San José Centro',
    gps: LOGISTICS_ZONE_COORDS['San José Centro'],
    recipientName: 'Sofía Arias Herrera',
    recipientPhone: '8721-6044',
    deliveryNotes: 'Oficentro La Sabana, recepción piso 2',
    pkgSize: 's',
    codProductAmount: '',
    cashTenderedMode: '5000',
  },
  {
    id: 'st-2',
    zone: 'Escazú / Santa Ana',
    gps: LOGISTICS_ZONE_COORDS['Escazú / Santa Ana'],
    recipientName: 'Diego Castro Rojas',
    recipientPhone: '8834-9120',
    deliveryNotes: 'Plaza Tempo, local 14',
    pkgSize: 'xs',
    codProductAmount: '',
    cashTenderedMode: '5000',
  },
];

// Envío de muestra visible SOLO mientras el visitante aún no inicia sesión
const GUEST_DEMO_SHIPMENT: LogisticsShipmentDoc = {
  id: 'demo-lps-402',
  ownerUid: 'demo',
  ownerEmail: 'ejemplo@gmail.com',
  code: 'DEMO-402',
  route: 'Heredia → San José → Escazú (2 paradas)',
  productCategory: 'Cosméticos / Salud',
  senderZone: 'Heredia / Belén (Ejemplo)',
  senderName: 'Cliente de ejemplo',
  senderPhone: '50670255586',
  pickupGps: '9.97810, -84.18460',
  scheduledDate: getTomorrowIso(),
  scheduledWindow: '10:00 a.m. – 12:00 m.d.',
  status: 'A punto de llegar a Parada 2 — Menos de 1 km',
  step: 4,
  distanceRemainingKm: 0.8,
  totalRouteKm: 23.4,
  totalTripCostCrc: 13130,
  perPackageAvgCrc: 6565,
  packagesCount: 2,
  deliveredCount: 1,
  paymentScope: 'por-parada',
  paymentMethod: 'efectivo',
  paymentStatus: 'Cobrar en cada parada entregada',
  stops: [
    {
      id: 'demo-1',
      label: 'Parada 1',
      zone: 'San José Centro',
      recipientName: 'Luis Fernando Mora',
      recipientPhone: '8715-6420',
      deliveryNotes: 'Condominio Escalante, caseta sur',
      gps: '9.93330, -84.08330',
      pkgLabel: 'Caja pequeña S',
      legKm: 15.2,
      stopPriceCrc: 6790,
      codProductCrc: 0,
      delivered: true,
      deliveredAt: '10:42 a.m.',
      nearAlertSent: true,
    },
    {
      id: 'demo-2',
      label: 'Parada 2',
      zone: 'Escazú / Santa Ana',
      recipientName: 'Valeria Jiménez',
      recipientPhone: '8609-2218',
      deliveryNotes: 'San Rafael, frente al súper',
      gps: '9.92780, -84.14220',
      pkgLabel: 'Sobre / XS',
      legKm: 8.2,
      stopPriceCrc: 6340,
      codProductCrc: 0,
      delivered: false,
      nearAlertSent: false,
    },
  ],
};

const TRACKING_STEPS = [
  {
    num: 1,
    label: 'Ruta GPS verificada y agendada',
    detail: 'Kilometraje calculado únicamente con coordenadas GPS de recolección y cada parada.',
  },
  {
    num: 2,
    label: 'Recolectado en puerta del remitente',
    detail: 'Mensajero retiró todos los paquetes de la ruta y validó el pin GPS de salida.',
  },
  {
    num: 3,
    label: 'En recorrido multi-parada por GPS',
    detail: 'Secuencia optimizada parada por parada sin kilómetros fuera de cálculo.',
  },
  {
    num: 4,
    label: 'Aviso WhatsApp a 1 km (remitente + destinatario)',
    detail: 'Ambos reciben alerta automática antes de que el repartidor llegue a cada parada.',
  },
  {
    num: 5,
    label: 'Paquetes entregados y paradas liquidadas',
    detail: 'Confirmación enviada por WhatsApp al remitente y a cada cliente que recibió.',
  },
];

export function LogisticsDemo({
  image,
  isMobile,
  whatsappNumber = '50670255586',
}: {
  image?: string;
  isMobile: boolean;
  whatsappNumber?: string;
}) {
  const [tab, setTab] = useState<'paquetes' | 'rastreo' | 'perfil' | 'repartidor' | 'propietario' | 'corporativo'>('paquetes');

  // Autenticación independiente con Gmail (Firebase Auth)
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Datos aislados del usuario autenticado (solo su propia cuenta)
  const [savedProfile, setSavedProfile] = useState<LogisticsProfileDoc | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileFormState>(EMPTY_PROFILE_FORM);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  const [userShipments, setUserShipments] = useState<LogisticsShipmentDoc[]>([]);
  const [userNotifications, setUserNotifications] = useState<LocalNotificationView[]>([]);
  const [guestShipment, setGuestShipment] = useState<LogisticsShipmentDoc>(GUEST_DEMO_SHIPMENT);
  const [guestNotifications, setGuestNotifications] = useState<LocalNotificationView[]>([]);

  // Origen / Recolección (única ubicación GPS obligatoria de salida)
  const [senderZone, setSenderZone] = useState('Heredia / Belén');
  const [pickupGps, setPickupGps] = useState<string>(LOGISTICS_ZONE_COORDS['Heredia / Belén']);
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [productCategory, setProductCategory] = useState(LOGISTICS_PRODUCT_CATALOG[0]);

  // Agenda
  const [scheduledDate, setScheduledDate] = useState<string>(getTomorrowIso);
  const [scheduledWindow, setScheduledWindow] = useState<string>(PICKUP_WINDOWS[1]);
  const [advanceNotice, setAdvanceNotice] = useState<'mismo-dia' | '2h' | '24h'>('24h');

  // Múltiples paradas
  const [stops, setStops] = useState<DeliveryStop[]>(INITIAL_STOPS);

  // Modalidad de pago
  const [paymentScope, setPaymentScope] = useState<PaymentScope>('por-parada');
  const [paymentMethod, setPaymentMethod] = useState<'tarjeta' | 'efectivo'>('tarjeta');
  const [cardHolder, setCardHolder] = useState('');
  const [cardLast4Demo, setCardLast4Demo] = useState('4242');
  const [cardExpiryDemo, setCardExpiryDemo] = useState('08/28');
  const [fullTripCashMode, setFullTripCashMode] = useState<'exacto' | '15000' | '20000' | '50000' | 'otro'>('20000');
  const [fullTripCashCustom, setFullTripCashCustom] = useState('20000');

  // Estado UI
  const [locatingTarget, setLocatingTarget] = useState<string | null>(null);
  const [gpsNotice, setGpsNotice] = useState<{ target: string; text: string } | null>(null);
  const [createdShipment, setCreatedShipment] = useState<LogisticsShipmentDoc | null>(null);
  const [submittingRoute, setSubmittingRoute] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Seguimiento
  const [selectedShipmentId, setSelectedShipmentId] = useState<string>('demo-lps-402');
  const [driverSimKm, setDriverSimKm] = useState<number>(0.8);

  // Fletes B2B
  const [route, setRoute] = useState('San José → Quepos / Manuel Antonio');
  const [cargoType, setCargoType] = useState<'seca' | 'refrigerada' | 'fragil'>('seca');
  const [pallets, setPallets] = useState(4);
  const [insured, setInsured] = useState(false);
  const [quoteCode, setQuoteCode] = useState<string | null>(null);

  const isOwnerAdmin = isAdminEmail(authUser?.email, authUser?.emailVerified);

  // Suscripción al estado de sesión de Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
      if (!u) {
        setSavedProfile(null);
        setUserShipments([]);
        setUserNotifications([]);
        setSelectedShipmentId('demo-lps-402');
      }
    });
    return () => unsub();
  }, []);

  // Carga estrictamente aislada del perfil y envíos del usuario conectado
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;

    const uid = authUser.uid;
    setProfileLoading(true);

    // 1. Perfil propio
    void (async () => {
      try {
        const snap = await getDoc(doc(db, 'logistics_profiles', uid));
        if (snap.exists()) {
          const data = { id: snap.id, ...(snap.data() as Omit<LogisticsProfileDoc, 'id'>) };
          setSavedProfile(data);
          setProfileForm({
            clientType: data.clientType,
            businessName: data.businessName,
            contactName: data.contactName,
            taxId: data.taxId,
            whatsapp: data.whatsapp,
            baseZone: data.baseZone,
            baseAddress: data.baseAddress,
            baseGps: data.baseGps || LOGISTICS_ZONE_COORDS[data.baseZone] || '9.97810, -84.18460',
            productTypes: data.productTypes || [],
            customProduct: data.customProduct || '',
            frequency: data.frequency,
            monthlyPackagesEst: data.monthlyPackagesEst || 10,
            preferredPaymentScope: data.preferredPaymentScope || 'por-parada',
          });
          setSenderZone(data.baseZone || 'Heredia / Belén');
          setPickupGps(data.baseGps || LOGISTICS_ZONE_COORDS[data.baseZone] || '9.97810, -84.18460');
          setSenderName(data.contactName || authUser.displayName || '');
          setSenderPhone(data.whatsapp || '');
          setSenderEmail(authUser.email || '');
          setSenderAddress(data.baseAddress || '');
          setPaymentScope(data.preferredPaymentScope || 'por-parada');
          if (data.productTypes.length > 0) setProductCategory(data.productTypes[0]);
        } else {
          setSavedProfile(null);
          setProfileForm({
            ...EMPTY_PROFILE_FORM,
            contactName: authUser.displayName || '',
            businessName: '',
          });
          setSenderName(authUser.displayName || '');
          setSenderEmail(authUser.email || '');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `logistics_profiles/${uid}`);
      } finally {
        setProfileLoading(false);
      }
    })();

    // 2. Envíos propios únicamente (where ownerUid == uid — verificado en firestore.rules)
    const unsubShipments = onSnapshot(
      query(collection(db, 'logistics_shipments'), where('ownerUid', '==', uid), limit(100)),
      (snap) => {
        const docs = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<LogisticsShipmentDoc, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setUserShipments(docs);
        if (docs.length > 0) {
          setSelectedShipmentId((prev) =>
            docs.some((d) => d.id === prev) ? prev : docs[0].id
          );
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'logistics_shipments');
      }
    );

    // 3. Notificaciones propias únicamente (where ownerUid == uid)
    const unsubNotifs = onSnapshot(
      query(collection(db, 'logistics_notifications'), where('ownerUid', '==', uid), limit(80)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<LogisticsNotificationDoc, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
          .map((n) => ({
            id: n.id,
            shipmentCode: n.shipmentCode,
            timeLabel: n.createdAt?.toDate
              ? n.createdAt.toDate().toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' })
              : nowTimeLabel(),
            target: n.target,
            recipientLabel: n.recipientLabel,
            phone: n.phone,
            kind: n.kind,
            message: n.message,
          }));
        setUserNotifications(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'logistics_notifications');
      }
    );

    return () => {
      unsubShipments();
      unsubNotifs();
    };
  }, [authReady, authUser]);

  // Si un no-admin estaba en la pestaña propietario (tras cerrar sesión), regresar a Mi cuenta
  useEffect(() => {
    if (tab === 'propietario' && !isOwnerAdmin) {
      setTab('perfil');
    }
  }, [isOwnerAdmin, tab]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'No se pudo conectar con tu cuenta de Gmail.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setProfileMessage('');
    setCreatedShipment(null);
    setTab('perfil');
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!authUser || !authUser.email) return;
    if (profileForm.contactName.trim().length < 2) {
      setProfileMessage('Por favor ingresa tu nombre o persona de contacto.');
      return;
    }

    setProfileSaving(true);
    setProfileMessage('');
    const uid = authUser.uid;
    const ref = doc(db, 'logistics_profiles', uid);
    const payloadBase = {
      ownerUid: uid,
      email: authUser.email.slice(0, 160),
      clientType: profileForm.clientType,
      businessName: profileForm.businessName.trim().slice(0, 140),
      contactName: profileForm.contactName.trim().slice(0, 120),
      taxId: profileForm.taxId.trim().slice(0, 40),
      whatsapp: profileForm.whatsapp.trim().slice(0, 40),
      baseZone: profileForm.baseZone.slice(0, 80),
      baseAddress: profileForm.baseAddress.trim().slice(0, 240),
      baseGps: profileForm.baseGps.trim().slice(0, 240),
      productTypes: profileForm.productTypes.slice(0, 10),
      customProduct: profileForm.customProduct.trim().slice(0, 200),
      frequency: profileForm.frequency,
      monthlyPackagesEst: Math.max(1, Math.min(5000, Number(profileForm.monthlyPackagesEst) || 1)),
      preferredPaymentScope: profileForm.preferredPaymentScope,
    };

    try {
      if (savedProfile) {
        await updateDoc(ref, {
          clientType: payloadBase.clientType,
          businessName: payloadBase.businessName,
          contactName: payloadBase.contactName,
          taxId: payloadBase.taxId,
          whatsapp: payloadBase.whatsapp,
          baseZone: payloadBase.baseZone,
          baseAddress: payloadBase.baseAddress,
          baseGps: payloadBase.baseGps,
          productTypes: payloadBase.productTypes,
          customProduct: payloadBase.customProduct,
          frequency: payloadBase.frequency,
          monthlyPackagesEst: payloadBase.monthlyPackagesEst,
          preferredPaymentScope: payloadBase.preferredPaymentScope,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payloadBase,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSavedProfile({
        id: uid,
        ...payloadBase,
        createdAt: savedProfile?.createdAt || null,
        updatedAt: null,
      });
      setSenderZone(payloadBase.baseZone);
      setPickupGps(payloadBase.baseGps || LOGISTICS_ZONE_COORDS[payloadBase.baseZone] || pickupGps);
      setSenderName(payloadBase.contactName);
      setSenderPhone(payloadBase.whatsapp);
      setSenderEmail(payloadBase.email);
      setSenderAddress(payloadBase.baseAddress);
      setPaymentScope(payloadBase.preferredPaymentScope);
      if (payloadBase.productTypes.length > 0) setProductCategory(payloadBase.productTypes[0]);
      setProfileMessage('Perfil guardado de forma privada en tu cuenta Gmail.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `logistics_profiles/${uid}`);
    } finally {
      setProfileSaving(false);
    }
  };

  const resetCreated = () => {
    if (createdShipment) setCreatedShipment(null);
    if (formError) setFormError(null);
  };

  const routeCalc = useMemo(() => {
    const originCoords = parseGpsCoords(pickupGps);
    let prevCoords: LatLng | null = originCoords;
    let totalKm = 0;
    let missingGpsCount = originCoords ? 0 : 1;

    const legDrafts = stops.map((st) => {
      const coords = parseGpsCoords(st.gps);
      if (!coords) {
        missingGpsCount += 1;
        return { stop: st, coords: null, legKm: 0, cumulativeKm: totalKm };
      }
      const legKm = prevCoords ? calcGpsRoadKm(prevCoords, coords) : 0;
      totalKm = Number((totalKm + legKm).toFixed(2));
      prevCoords = coords;
      return { stop: st, coords, legKm, cumulativeKm: totalKm };
    });

    const allGpsValid = missingGpsCount === 0 && stops.length > 0;
    const stopCount = stops.length;
    const distanceChargeCrc = Math.round(totalKm * PER_KM_CRC);
    const stopsHandlingCrc = stopCount * PER_STOP_HANDLING_CRC;
    const baseRouteCostCrc = BASE_DISPATCH_CRC + distanceChargeCrc + stopsHandlingCrc;
    const proratedBasePerStopCrc = stopCount > 0 ? Math.round(baseRouteCostCrc / stopCount) : 0;
    const advanceDiscountRate = advanceNotice === '24h' ? 0.12 : advanceNotice === '2h' ? 0.06 : 0;

    const pricedStops: PricedStop[] = legDrafts.map(({ stop, coords, legKm, cumulativeKm }) => {
      const sizeExtra = SIZE_RATES[stop.pkgSize].extraCrc;
      const rawPackagePrice = proratedBasePerStopCrc + sizeExtra;
      const discountedPackagePrice = Math.max(
        1450,
        Math.round(rawPackagePrice * (1 - advanceDiscountRate))
      );
      const codExtraCrc = Math.max(0, Number(stop.codProductAmount) || 0);
      return {
        ...stop,
        coords,
        legKm,
        cumulativeKm,
        packageCostCrc: discountedPackagePrice,
        codExtraCrc,
        totalStopChargeCrc: discountedPackagePrice + codExtraCrc,
      };
    });

    const totalPackagesCostCrc = pricedStops.reduce((sum, s) => sum + s.packageCostCrc, 0);
    const avgPerPackageCrc = stopCount > 0 ? Math.round(totalPackagesCostCrc / stopCount) : 0;

    const soloSumCrc = originCoords
      ? legDrafts.reduce((acc, item) => {
          if (!item.coords) return acc;
          const directKm = calcGpsRoadKm(originCoords, item.coords);
          return (
            acc +
            BASE_DISPATCH_CRC +
            Math.round(directKm * PER_KM_CRC) +
            PER_STOP_HANDLING_CRC +
            SIZE_RATES[item.stop.pkgSize].extraCrc
          );
        }, 0)
      : totalPackagesCostCrc;

    return {
      originCoords,
      allGpsValid,
      missingGpsCount,
      totalKm,
      distanceChargeCrc,
      stopsHandlingCrc,
      advanceDiscountPct: Math.round(advanceDiscountRate * 100),
      pricedStops,
      totalPackagesCostCrc,
      avgPerPackageCrc,
      avgPerPackageUsd: (avgPerPackageCrc / LOGISTICS_CRC_RATE).toFixed(2),
      savingsVsSoloCrc: Math.max(0, soloSumCrc - totalPackagesCostCrc),
    };
  }, [advanceNotice, pickupGps, stops]);

  // Estadísticas estrictamente propias del usuario conectado
  const clientStats = useMemo(() => {
    const list = userShipments;
    const totalTrips = list.length;
    const totalAmountCrc = list.reduce((sum, r) => sum + r.totalTripCostCrc, 0);
    const totalKm = list.reduce((sum, r) => sum + r.totalRouteKm, 0);
    const totalPackages = list.reduce((sum, r) => sum + r.packagesCount, 0);
    const deliveredPackages = list.reduce((sum, r) => sum + r.deliveredCount, 0);
    const deliveryRatePct =
      totalPackages > 0 ? Math.round((deliveredPackages / totalPackages) * 100) : 0;
    const avgTripAmountCrc = totalTrips > 0 ? Math.round(totalAmountCrc / totalTrips) : 0;
    const avgPackageCostCrc = totalPackages > 0 ? Math.round(totalAmountCrc / totalPackages) : 0;
    const avgKmPerTrip = totalTrips > 0 ? Number((totalKm / totalTrips).toFixed(1)) : 0;
    const maxTripAmount = Math.max(1, ...list.map((r) => r.totalTripCostCrc));
    const maxTripKm = Math.max(1, ...list.map((r) => r.totalRouteKm));

    const byProduct = list.reduce<Record<string, { trips: number; amount: number }>>((acc, r) => {
      const cat = r.productCategory || 'General';
      if (!acc[cat]) acc[cat] = { trips: 0, amount: 0 };
      acc[cat].trips += 1;
      acc[cat].amount += r.totalTripCostCrc;
      return acc;
    }, {});

    return {
      list,
      totalTrips,
      totalAmountCrc,
      totalAmountUsd: (totalAmountCrc / LOGISTICS_CRC_RATE).toFixed(2),
      totalKm: Number(totalKm.toFixed(1)),
      totalPackages,
      deliveredPackages,
      deliveryRatePct,
      avgTripAmountCrc,
      avgPackageCostCrc,
      avgKmPerTrip,
      maxTripAmount,
      maxTripKm,
      byProduct,
    };
  }, [userShipments]);

  const fullTripCashTendered =
    fullTripCashMode === 'exacto'
      ? routeCalc.totalPackagesCostCrc
      : fullTripCashMode === 'otro'
        ? Math.max(0, Number(fullTripCashCustom) || 0)
        : Number(fullTripCashMode);
  const fullTripCashChange = Math.max(0, fullTripCashTendered - routeCalc.totalPackagesCostCrc);

  const handleCaptureGps = (target: 'pickup' | string, fallbackZone: string) => {
    const fallbackCoords = LOGISTICS_ZONE_COORDS[fallbackZone] || '9.93330, -84.08330';
    resetCreated();
    const applyCoords = (coords: string, msg: string) => {
      if (target === 'pickup') setPickupGps(coords);
      else if (target === 'profile-base') setProfileForm((p) => ({ ...p, baseGps: coords }));
      else setStops((prev) => prev.map((s) => (s.id === target ? { ...s, gps: coords } : s)));
      setGpsNotice({ target, text: msg });
    };

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      applyCoords(fallbackCoords, `Coordenadas de referencia de ${fallbackZone} asignadas.`);
      return;
    }

    setLocatingTarget(target);
    setGpsNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyCoords(
          `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
          'GPS real capturado y sumado al cálculo.'
        );
        setLocatingTarget(null);
      },
      () => {
        applyCoords(
          fallbackCoords,
          `Pin GPS de referencia de ${fallbackZone} fijado para la demo. Puedes pegar tu enlace de Maps/Waze.`
        );
        setLocatingTarget(null);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleUpdateStop = (id: string, patch: Partial<DeliveryStop>) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    resetCreated();
  };

  const handleAddStop = () => {
    const nextZone = LOGISTICS_ZONES[(stops.length + 2) % LOGISTICS_ZONES.length];
    setStops((prev) => [
      ...prev,
      {
        id: makeStopId(),
        zone: nextZone,
        gps: LOGISTICS_ZONE_COORDS[nextZone],
        recipientName: '',
        recipientPhone: '',
        deliveryNotes: '',
        pkgSize: 's',
        codProductAmount: '',
        cashTenderedMode: '5000',
      },
    ]);
    resetCreated();
  };

  const handleRemoveStop = (id: string) => {
    if (stops.length <= 1) return;
    setStops((prev) => prev.filter((s) => s.id !== id));
    resetCreated();
  };

  const handleMoveStop = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= stops.length) return;
    setStops((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
    resetCreated();
  };

  const handleApplyDemoData = () => {
    setSenderZone('Heredia / Belén');
    setPickupGps(LOGISTICS_ZONE_COORDS['Heredia / Belén']);
    if (!senderName) setSenderName(authUser?.displayName || 'Carlos Méndez Vargas');
    if (!senderPhone) setSenderPhone(savedProfile?.whatsapp || '8845-2190');
    if (!senderEmail) setSenderEmail(authUser?.email || '');
    if (!senderAddress) setSenderAddress('Residencial Los Arcos, casa 14B');
    setStops([
      {
        id: 'st-demo-1',
        zone: 'San José Centro',
        gps: LOGISTICS_ZONE_COORDS['San José Centro'],
        recipientName: 'Sofía Arias Herrera',
        recipientPhone: '8721-6044',
        deliveryNotes: 'Oficentro La Sabana, recepción piso 2',
        pkgSize: 's',
        codProductAmount: '',
        cashTenderedMode: '5000',
      },
      {
        id: 'st-demo-2',
        zone: 'Escazú / Santa Ana',
        gps: LOGISTICS_ZONE_COORDS['Escazú / Santa Ana'],
        recipientName: 'Diego Castro Rojas',
        recipientPhone: '8834-9120',
        deliveryNotes: 'Plaza Tempo, local 14',
        pkgSize: 'xs',
        codProductAmount: '',
        cashTenderedMode: '10000',
      },
      {
        id: 'st-demo-3',
        zone: 'Curridabat / Tres Ríos',
        gps: LOGISTICS_ZONE_COORDS['Curridabat / Tres Ríos'],
        recipientName: 'Elena Vargas Soto',
        recipientPhone: '8611-4520',
        deliveryNotes: 'Condominio Pinares, casa 8',
        pkgSize: 'm',
        codProductAmount: '12000',
        cashTenderedMode: '20000',
      },
    ]);
    setFormError(null);
    setCreatedShipment(null);
  };

  const logNotification = async (
    shipmentCode: string,
    target: 'remitente' | 'destinatario',
    recipientLabel: string,
    phone: string,
    kind: 'alerta-1km' | 'entregado' | 'agendado',
    message: string
  ) => {
    if (authUser && authUser.emailVerified) {
      try {
        await addDoc(collection(db, 'logistics_notifications'), {
          ownerUid: authUser.uid,
          shipmentCode: shipmentCode.slice(0, 32),
          target,
          recipientLabel: recipientLabel.slice(0, 140),
          phone: phone.slice(0, 40),
          kind,
          message: message.slice(0, 500),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'logistics_notifications');
      }
    } else {
      setGuestNotifications((prev) => [
        {
          id: `gn-${Date.now()}-${Math.random()}`,
          shipmentCode,
          timeLabel: nowTimeLabel(),
          target,
          recipientLabel,
          phone,
          kind,
          message,
        },
        ...prev,
      ]);
    }
  };

  const handleSchedulePickup = async () => {
    if (!authUser || !authUser.email) {
      setFormError('Inicia sesión con tu cuenta de Gmail para guardar la ruta en tu registro privado.');
      return;
    }
    if (!routeCalc.originCoords) {
      setFormError('Ingresa una ubicación GPS válida en la recolección para calcular el kilometraje.');
      return;
    }
    const badStopIdx = routeCalc.pricedStops.findIndex((s) => !s.coords);
    if (badStopIdx !== -1) {
      setFormError(`La Parada ${badStopIdx + 1} no tiene coordenadas GPS válidas.`);
      return;
    }
    if (!senderName.trim() || !senderPhone.trim()) {
      setFormError('Completa nombre y WhatsApp del remitente.');
      return;
    }
    const missingRecipientIdx = stops.findIndex(
      (s) => !s.recipientName.trim() || !s.recipientPhone.trim()
    );
    if (missingRecipientIdx !== -1) {
      setFormError(`Completa nombre y WhatsApp del destinatario en la Parada ${missingRecipientIdx + 1}.`);
      return;
    }
    if (
      paymentScope === 'viaje-completo' &&
      paymentMethod === 'efectivo' &&
      fullTripCashTendered < routeCalc.totalPackagesCostCrc
    ) {
      setFormError(
        `El monto en efectivo (₡${fullTripCashTendered.toLocaleString()}) es menor al importe total.`
      );
      return;
    }

    setFormError(null);
    setSubmittingRoute(true);
    const code = `RUT-${Math.floor(100 + Math.random() * 899)}`;
    const stopRecords: LogisticsStopRecord[] = routeCalc.pricedStops.map((st, idx) => ({
      id: st.id,
      label: `Parada ${idx + 1}`,
      zone: st.zone,
      recipientName: st.recipientName.trim().slice(0, 100),
      recipientPhone: st.recipientPhone.trim().slice(0, 32),
      deliveryNotes: st.deliveryNotes.trim().slice(0, 160),
      gps: st.gps.trim().slice(0, 200),
      pkgLabel: SIZE_RATES[st.pkgSize].label,
      legKm: st.legKm,
      stopPriceCrc: st.packageCostCrc,
      codProductCrc: st.codExtraCrc,
      delivered: false,
      nearAlertSent: false,
    }));

    const payload = {
      ownerUid: authUser.uid,
      ownerEmail: authUser.email.slice(0, 160),
      code,
      route: `${senderZone} → ${stops.length} ${stops.length === 1 ? 'parada' : 'paradas'} (${routeCalc.totalKm.toFixed(1)} km GPS)`.slice(0, 200),
      productCategory: productCategory.slice(0, 100),
      senderZone: (senderAddress.trim() || `${senderZone} (Puerta del remitente)`).slice(0, 200),
      senderName: senderName.trim().slice(0, 120),
      senderPhone: senderPhone.trim().slice(0, 40),
      pickupGps: pickupGps.trim().slice(0, 240),
      scheduledDate: scheduledDate.slice(0, 24),
      scheduledWindow: scheduledWindow.slice(0, 60),
      status: 'Ruta GPS verificada y agendada — En asignación de unidad',
      step: 1,
      distanceRemainingKm: Math.min(20, Number(routeCalc.totalKm.toFixed(1))),
      totalRouteKm: routeCalc.totalKm,
      totalTripCostCrc: routeCalc.totalPackagesCostCrc,
      perPackageAvgCrc: routeCalc.avgPerPackageCrc,
      packagesCount: stopRecords.length,
      deliveredCount: 0,
      paymentScope,
      paymentMethod: paymentScope === 'viaje-completo' ? paymentMethod : 'efectivo',
      paymentStatus: (paymentScope === 'viaje-completo'
        ? paymentMethod === 'tarjeta'
          ? `Viaje completo pagado con tarjeta demo (•••• ${cardLast4Demo.replace(/\D/g, '').slice(-4) || '4242'})`
          : `Remitente cancela viaje completo en efectivo: ₡${routeCalc.totalPackagesCostCrc.toLocaleString()}`
        : `Prorrateo activo: cobrar cada parada al entregar (${stops.length} cobros)`
      ).slice(0, 180),
      stops: stopRecords,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const createdRef = await addDoc(collection(db, 'logistics_shipments'), payload);
      await logNotification(
        code,
        'remitente',
        `Remitente · ${payload.senderName}`,
        payload.senderPhone,
        'agendado',
        `Ruta ${code} agendada (${stopRecords.length} paradas · ${payload.totalRouteKm.toFixed(1)} km GPS · ₡${payload.totalTripCostCrc.toLocaleString()}).`
      );
      const localDoc: LogisticsShipmentDoc = {
        id: createdRef.id,
        ...payload,
        createdAt: null,
        updatedAt: null,
      };
      setCreatedShipment(localDoc);
      setSelectedShipmentId(createdRef.id);
      setDriverSimKm(Math.min(15, Number(routeCalc.totalKm.toFixed(1))));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'logistics_shipments');
    } finally {
      setSubmittingRoute(false);
    }
  };

  const visibleShipments = authUser ? userShipments : [guestShipment];
  const activeShipment =
    visibleShipments.find((s) => s.id === selectedShipmentId) || visibleShipments[0] || null;
  const visibleNotifications = (authUser ? userNotifications : guestNotifications).filter(
    (n) => !activeShipment || n.shipmentCode === activeShipment.code
  );

  const handleToggleStopDelivered = async (sh: LogisticsShipmentDoc, stopId: string) => {
    const targetStop = sh.stops.find((s) => s.id === stopId);
    if (!targetStop) return;
    const becomingDelivered = !targetStop.delivered;
    const timeStr = nowTimeLabel();
    const updatedStops = sh.stops.map((s) =>
      s.id === stopId
        ? { ...s, delivered: becomingDelivered, deliveredAt: becomingDelivered ? timeStr : '' }
        : s
    );
    const deliveredCount = updatedStops.filter((s) => s.delivered).length;
    const allDone = deliveredCount === updatedStops.length;
    const nextStatus = allDone
      ? `Ruta completada: ${deliveredCount}/${updatedStops.length} paquetes entregados`
      : `${deliveredCount} de ${updatedStops.length} paradas entregadas`;
    const nextStep = allDone ? 5 : Math.max(sh.step, 3);
    const nextKm = allDone ? 0 : sh.distanceRemainingKm;

    if (authUser && sh.ownerUid === authUser.uid) {
      try {
        await updateDoc(doc(db, 'logistics_shipments', sh.id), {
          stops: updatedStops,
          deliveredCount,
          status: nextStatus,
          step: nextStep,
          distanceRemainingKm: nextKm,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `logistics_shipments/${sh.id}`);
      }
    } else {
      setGuestShipment({
        ...sh,
        stops: updatedStops,
        deliveredCount,
        status: nextStatus,
        step: nextStep,
        distanceRemainingKm: nextKm,
      });
    }

    if (becomingDelivered) {
      const totalDue = targetStop.stopPriceCrc + targetStop.codProductCrc;
      const payText =
        sh.paymentScope === 'por-parada'
          ? `Cobrado en parada: ₡${totalDue.toLocaleString()}`
          : 'Envío ya pagado en viaje completo';
      await logNotification(
        sh.code,
        'remitente',
        `Remitente · ${sh.senderName}`,
        sh.senderPhone,
        'entregado',
        `${targetStop.label} entregada a ${targetStop.recipientName} (${timeStr}). ${payText}.`
      );
      await logNotification(
        sh.code,
        'destinatario',
        `${targetStop.label} · ${targetStop.recipientName}`,
        targetStop.recipientPhone,
        'entregado',
        `Tu paquete enviado por ${sh.senderName} fue entregado a las ${timeStr}. ¡Gracias!`
      );
    }
  };

  const handleSendStopNearAlert = async (sh: LogisticsShipmentDoc, st: LogisticsStopRecord) => {
    const updatedStops = sh.stops.map((s) =>
      s.id === st.id ? { ...s, nearAlertSent: true } : s
    );
    if (authUser && sh.ownerUid === authUser.uid) {
      try {
        await updateDoc(doc(db, 'logistics_shipments', sh.id), {
          stops: updatedStops,
          step: Math.max(sh.step, 4),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `logistics_shipments/${sh.id}`);
      }
    } else {
      setGuestShipment({ ...sh, stops: updatedStops, step: Math.max(sh.step, 4) });
    }
    await logNotification(
      sh.code,
      'destinatario',
      `${st.label} · ${st.recipientName}`,
      st.recipientPhone,
      'alerta-1km',
      `¡Aviso 1 km! El repartidor está a menos de 1 km de entregar tu paquete de ${sh.senderName}.`
    );
    await logNotification(
      sh.code,
      'remitente',
      `Remitente · ${sh.senderName}`,
      sh.senderPhone,
      'alerta-1km',
      `Seguimiento ${sh.code}: repartidor a 1 km de la ${st.label} (${st.recipientName}).`
    );
  };

  const handleDriverDistanceChange = (nextKm: number) => {
    const clamped = Math.max(0, Math.min(25, Number(nextKm.toFixed(1))));
    const prevKm = driverSimKm;
    setDriverSimKm(clamped);
    if (!activeShipment) return;
    if (prevKm > 1 && clamped <= 1 && clamped > 0) {
      const nextPending = activeShipment.stops.find((s) => !s.delivered);
      if (nextPending) void handleSendStopNearAlert(activeShipment, nextPending);
    }
  };

  const handleExportMyCsv = () => {
    const headers = [
      'Guía',
      'Fecha',
      'Producto',
      'Paquetes',
      'Entregados',
      'Km GPS',
      'Modalidad',
      'Monto CRC',
      'Estado',
    ];
    const rows = clientStats.list.map((r) => [
      r.code,
      formatShortDateEs(r.scheduledDate),
      r.productCategory,
      r.packagesCount,
      r.deliveredCount,
      r.totalRouteKm.toFixed(2),
      r.paymentScope === 'viaje-completo' ? 'Viaje completo' : 'Por parada',
      r.totalTripCostCrc,
      r.status,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mis-envios-${(profileForm.businessName || profileForm.contactName || 'cuenta').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildSenderSummaryWhatsApp = (rec: LogisticsShipmentDoc) => {
    const lines = [
      `Hola ${rec.senderName}, reporte de tu ruta ${rec.code}:`,
      `Avance: ${rec.deliveredCount} de ${rec.packagesCount} paquetes entregados (${rec.totalRouteKm.toFixed(1)} km GPS).`,
    ];
    rec.stops.forEach((s) => {
      lines.push(
        `- ${s.label} (${s.recipientName}): ${s.delivered ? `Entregado ${s.deliveredAt || ''}` : 'En camino'}`
      );
    });
    return buildWhatsAppUrl(normalizeWaPhone(rec.senderPhone, whatsappNumber), lines.join('\n'));
  };

  const buildRecipientWhatsApp = (
    rec: LogisticsShipmentDoc,
    st: LogisticsStopRecord,
    kind: 'alerta-1km' | 'entregado'
  ) => {
    const totalDue = st.stopPriceCrc + st.codProductCrc;
    const payNote =
      rec.paymentScope === 'por-parada'
        ? `Monto a pagar al recibir: ₡${totalDue.toLocaleString()} CRC.`
        : 'Envío ya pagado por el remitente.';
    const text =
      kind === 'alerta-1km'
        ? `Hola ${st.recipientName}, tu paquete de ${rec.senderName} (${rec.code} · ${st.label}) está a menos de 1 km de llegar. ${payNote}`
        : `Hola ${st.recipientName}, confirmamos la entrega de tu paquete de ${rec.senderName} (${rec.code} · ${st.label}). ¡Gracias!`;
    return buildWhatsAppUrl(normalizeWaPhone(st.recipientPhone, whatsappNumber), text);
  };

  const buildCreatedWhatsAppText = (rec: LogisticsShipmentDoc) => {
    const pUrl = getSafeMapsUrl(rec.pickupGps) || rec.pickupGps;
    const lines = [
      `Hola Logística Pacífico Sur, confirmé la ruta ${rec.code}:`,
      `Cuenta Gmail: ${rec.ownerEmail}`,
      `Producto: ${rec.productCategory}`,
      `Agenda: ${formatShortDateEs(rec.scheduledDate)} · ${rec.scheduledWindow}`,
      `Distancia GPS total: ${rec.totalRouteKm.toFixed(2)} km`,
      `GPS recolección (A): ${pUrl}`,
      `Total (${rec.packagesCount} paquetes): ₡${rec.totalTripCostCrc.toLocaleString()} CRC`,
    ];
    rec.stops.forEach((st) => {
      lines.push(
        `${st.label} (+${st.legKm.toFixed(2)} km): ${st.recipientName} (${st.recipientPhone}) · GPS: ${getSafeMapsUrl(st.gps) || st.gps}`
      );
    });
    return lines.join('\n');
  };

  const routeSvgPoints = useMemo(() => {
    const allPts: Array<{ label: string; coords: LatLng; color: string }> = [];
    if (routeCalc.originCoords) allPts.push({ label: 'A', coords: routeCalc.originCoords, color: '#1D4ED8' });
    routeCalc.pricedStops.forEach((st, idx) => {
      if (st.coords) allPts.push({ label: String(idx + 1), coords: st.coords, color: '#15803D' });
    });
    if (allPts.length < 2) return null;
    const lats = allPts.map((p) => p.coords.lat);
    const lngs = allPts.map((p) => p.coords.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = Math.max(0.015, maxLat - minLat);
    const lngSpan = Math.max(0.015, maxLng - minLng);
    const w = 320;
    const h = 110;
    return {
      w,
      h,
      plotted: allPts.map((p) => ({
        ...p,
        x: 28 + ((p.coords.lng - minLng) / lngSpan) * (w - 56),
        y: h - 22 - ((p.coords.lat - minLat) / latSpan) * (h - 44),
      })),
    };
  }, [routeCalc.originCoords, routeCalc.pricedStops]);

  const routeRate: Record<string, number> = {
    'San José → Quepos / Manuel Antonio': 95,
    'San José → Pérez Zeledón / Dominical': 110,
    'Caldera → Liberia / Guanacaste': 125,
    'GAM → Zona Sur (Golfito)': 155,
  };
  const multiplier = cargoType === 'refrigerada' ? 1.35 : cargoType === 'fragil' ? 1.2 : 1;
  const estimatedFreight = Math.round(
    ((routeRate[route] || 100) + pallets * 28) * multiplier + (insured ? 24 : 0)
  );

  const isNearAlert = activeShipment && driverSimKm > 0 && driverSimKm <= 1;
  const progressPct = activeShipment
    ? Math.min(100, Math.max(8, Math.round(((15 - Math.min(15, driverSimKm)) / 15) * 100)))
    : 0;
  const pickupMapsUrl = getSafeMapsUrl(pickupGps);

  const navItems: Array<[typeof tab, string]> = [
    ['paquetes', 'Ruta GPS'],
    ['rastreo', 'Seguimiento'],
    ['repartidor', 'App Repartidor'],
    ['perfil', authUser ? 'Mi cuenta' : 'Ingresar'],
    ...(isOwnerAdmin ? [['propietario', 'Propietario'] as [typeof tab, string]] : []),
    ['corporativo', 'Tarimas B2B'],
  ];

  return (
    <div className="bg-[#F6F8FB] text-slate-900 min-h-[640px]">
      <header className="sticky top-0 z-10 bg-[#0F172A] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Truck className="h-4 w-4 text-sky-400 shrink-0" />
          <span className="font-display text-sm sm:text-base font-bold truncate">
            Logística Pacífico Sur
          </span>
        </div>
        <div className="flex rounded-lg bg-white/10 p-0.5 text-[10px] sm:text-xs overflow-x-auto max-w-full">
          {navItems.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                tab === id
                  ? id === 'propietario'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-[#2563EB] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className={`relative ${isMobile ? 'h-36' : 'h-48'} overflow-hidden bg-slate-900`}>
        {image && (
          <img
            src={image}
            alt="Centro logístico"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-50"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/95 via-[#0F172A]/75 to-transparent flex items-center px-5 sm:px-8">
          <div className="max-w-xl text-white">
            <p className="text-[11px] font-medium text-sky-300">
              Cuentas privadas con Gmail · Empresas, emprendedores e independientes
            </p>
            <h2 className={`mt-1 font-display font-bold leading-tight ${isMobile ? 'text-xl' : 'text-3xl'}`}>
              Rutas GPS multi-parada con acceso privado por cuenta
            </h2>
            <p className="mt-1 text-xs text-slate-200">
              Cada cliente ingresa con su Gmail y consulta únicamente sus propios envíos, km contratados y avisos por WhatsApp.
            </p>
          </div>
        </div>
      </div>

      <div className={`p-4 sm:p-6 ${isMobile ? '' : 'max-w-6xl mx-auto py-7'}`}>
        {/* ==================== PESTAÑA 1: RUTA GPS Y PARADAS ==================== */}
        {tab === 'paquetes' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-blue-200/80 bg-white px-4 py-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                  {authUser
                    ? `Conectado como ${authUser.email} (registro privado)`
                    : 'Prueba el cálculo GPS libremente o ingresa con Gmail para guardar tus rutas'}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  {!authUser && (
                    <button
                      type="button"
                      onClick={() => setTab('perfil')}
                      className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Ingresar con Gmail
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleApplyDemoData}
                    className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Cargar ejemplo 3 paradas
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">
                El kilometraje se calcula únicamente con coordenadas GPS encadenadas entre recolección (A) y cada parada para proteger al conductor. El precio corresponde a cada paquete entregado.
              </p>
            </div>

            <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-start'}`}>
              <div className={`${isMobile ? '' : 'col-span-8'} space-y-4`}>
                {/* 1. Recolección */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-slate-900">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1D4ED8] font-mono text-[11px] font-bold text-white shrink-0">
                        A
                      </span>
                      <h3 className="text-sm font-bold">
                        1. Punto de recolección GPS y datos del remitente
                      </h3>
                    </div>
                    {pickupMapsUrl && (
                      <a
                        href={pickupMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Ver pin A en Maps <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
                    <div className={isMobile ? '' : 'col-span-4'}>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Zona</label>
                      <select
                        value={senderZone}
                        onChange={(e) => {
                          const z = e.target.value;
                          setSenderZone(z);
                          if (LOGISTICS_ZONE_COORDS[z]) setPickupGps(LOGISTICS_ZONE_COORDS[z]);
                          resetCreated();
                        }}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                      >
                        {LOGISTICS_ZONES.map((z) => (
                          <option key={z} value={z}>{z}</option>
                        ))}
                      </select>
                    </div>
                    <div className={isMobile ? '' : 'col-span-8'}>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Ubicación GPS de recolección (obligatorio)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={pickupGps}
                          onChange={(e) => {
                            setPickupGps(e.target.value);
                            resetCreated();
                          }}
                          placeholder="Ej. 9.97810, -84.18460 o enlace Maps/Waze"
                          className={`flex-1 min-w-[180px] rounded-lg border px-3 py-2 text-xs font-mono ${
                            routeCalc.originCoords ? 'border-emerald-400 bg-emerald-50/30' : 'border-amber-400 bg-amber-50/40'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleCaptureGps('pickup', senderZone)}
                          disabled={locatingTarget === 'pickup'}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                        >
                          <LocateFixed className="h-3.5 w-3.5" />
                          {locatingTarget === 'pickup' ? 'Ubicando...' : 'Usar mi GPS'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {!routeCalc.originCoords && (
                    <p className="text-[11px] text-amber-800 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Coordenadas válidas requeridas para calcular el kilometraje.
                    </p>
                  )}
                  {gpsNotice?.target === 'pickup' && (
                    <p className="text-[11px] text-emerald-700">{gpsNotice.text}</p>
                  )}

                  <div className={`grid gap-2.5 border-t border-slate-100 pt-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => {
                        setSenderName(e.target.value);
                        resetCreated();
                      }}
                      placeholder="Nombre completo remitente *"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="tel"
                      value={senderPhone}
                      onChange={(e) => {
                        setSenderPhone(e.target.value);
                        resetCreated();
                      }}
                      placeholder="WhatsApp de alertas *"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <select
                      value={productCategory}
                      onChange={(e) => setProductCategory(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                    >
                      {LOGISTICS_PRODUCT_CATALOG.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <input
                      type="email"
                      value={authUser?.email || senderEmail}
                      disabled={Boolean(authUser)}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="Correo Gmail"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-100 disabled:text-slate-600"
                    />
                    <input
                      type="text"
                      value={senderAddress}
                      onChange={(e) => setSenderAddress(e.target.value)}
                      placeholder="Señas exactas de recolección"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </section>

                {/* 2. Múltiples paradas */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-slate-900">
                      <Route className="h-4 w-4 text-[#15803D] shrink-0" />
                      <h3 className="text-sm font-bold">
                        2. Paradas y paquetes en esta ruta ({stops.length})
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddStop}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agregar parada
                    </button>
                  </div>

                  <div className="space-y-3">
                    {routeCalc.pricedStops.map((st, idx) => {
                      const stopMapsUrl = getSafeMapsUrl(st.gps);
                      return (
                        <div key={st.id} className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803D] font-mono text-[11px] font-bold text-white">
                                {idx + 1}
                              </span>
                              <span className="text-xs font-bold text-slate-900">
                                Parada {idx + 1} — Paquete entregado
                              </span>
                              <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                                {st.coords ? `+${st.legKm.toFixed(2)} km GPS` : 'GPS pendiente'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                                ₡{st.packageCostCrc.toLocaleString()}
                              </span>
                              {stops.length > 1 && (
                                <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                                  <button type="button" onClick={() => handleMoveStop(idx, -1)} disabled={idx === 0} className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                                  <button type="button" onClick={() => handleMoveStop(idx, 1)} disabled={idx === stops.length - 1} className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                                  <button type="button" onClick={() => handleRemoveStop(st.id)} className="rounded p-1 text-red-500 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
                            <select
                              value={st.zone}
                              onChange={(e) => {
                                const z = e.target.value;
                                handleUpdateStop(st.id, { zone: z, gps: LOGISTICS_ZONE_COORDS[z] || st.gps });
                              }}
                              className={`${isMobile ? '' : 'col-span-4'} rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs`}
                            >
                              {LOGISTICS_ZONES.map((z) => (
                                <option key={z} value={z}>{z}</option>
                              ))}
                            </select>
                            <div className={`${isMobile ? '' : 'col-span-8'} flex flex-wrap gap-1.5`}>
                              <input
                                type="text"
                                value={st.gps}
                                onChange={(e) => handleUpdateStop(st.id, { gps: e.target.value })}
                                placeholder="Coordenadas o enlace Maps/Waze *"
                                className={`flex-1 min-w-[160px] rounded-lg border px-2.5 py-2 text-xs font-mono bg-white ${st.coords ? 'border-emerald-400' : 'border-amber-400 bg-amber-50/50'}`}
                              />
                              <button
                                type="button"
                                onClick={() => handleCaptureGps(st.id, st.zone)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-2 text-[11px] font-semibold text-white"
                              >
                                <LocateFixed className="h-3.5 w-3.5" /> GPS
                              </button>
                              {stopMapsUrl && (
                                <a href={stopMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-[#1D4ED8]">
                                  Maps <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className={`grid gap-2 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                            <input type="text" value={st.recipientName} onChange={(e) => handleUpdateStop(st.id, { recipientName: e.target.value })} placeholder="Nombre destinatario *" className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                            <input type="tel" value={st.recipientPhone} onChange={(e) => handleUpdateStop(st.id, { recipientPhone: e.target.value })} placeholder="WhatsApp aviso llegada *" className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                            <input type="text" value={st.deliveryNotes} onChange={(e) => handleUpdateStop(st.id, { deliveryNotes: e.target.value })} placeholder="Señas de entrega" className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                          </div>

                          <div className={`grid gap-2 items-center ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
                            <div className={`${isMobile ? '' : 'col-span-7'} grid grid-cols-3 gap-1.5`}>
                              {(Object.keys(SIZE_RATES) as Array<'xs' | 's' | 'm'>).map((key) => (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => handleUpdateStop(st.id, { pkgSize: key })}
                                  className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${st.pkgSize === key ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]' : 'border-slate-200 bg-white text-slate-600'}`}
                                >
                                  {SIZE_RATES[key].label}
                                </button>
                              ))}
                            </div>
                            <div className={`${isMobile ? '' : 'col-span-5'} flex items-center gap-1.5`}>
                              <span className="text-[10px] text-slate-500 whitespace-nowrap">COD prod.:</span>
                              <input type="number" min={0} step={500} value={st.codProductAmount} onChange={(e) => handleUpdateStop(st.id, { codProductAmount: e.target.value })} placeholder="₡0" className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-mono" />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {routeSvgPoints && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px]">
                        <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" />
                          Trazado GPS encadenado (A → {stops.length} paradas)
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {routeCalc.totalKm.toFixed(2)} km GPS
                        </span>
                      </div>
                      <svg viewBox={`0 0 ${routeSvgPoints.w} ${routeSvgPoints.h}`} className="w-full h-24 rounded-lg bg-white border border-slate-200/80">
                        <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.5" strokeDasharray="6 4" points={routeSvgPoints.plotted.map((p) => `${p.x},${p.y}`).join(' ')} />
                        {routeSvgPoints.plotted.map((p) => (
                          <g key={p.label}>
                            <circle cx={p.x} cy={p.y} r="10" fill={p.color} />
                            <text x={p.x} y={p.y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF" fontFamily="monospace">{p.label}</text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  )}
                </section>

                {/* 3. Agenda y 4. Pago */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Calendar className="h-4 w-4 text-[#1D4ED8]" />
                    <h3 className="text-sm font-bold">3. Agenda y modalidad de pago</h3>
                  </div>
                  <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <input type="date" value={scheduledDate} onChange={(e) => { setScheduledDate(e.target.value); resetCreated(); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white font-mono" />
                    <div className="grid grid-cols-3 gap-1.5">
                      {([['mismo-dia', 'Hoy', 'Regular'], ['2h', '2 h', '-6%'], ['24h', '1 día', '-12%']] as const).map(([id, title, note]) => (
                        <button key={id} type="button" onClick={() => setAdvanceNotice(id)} className={`rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${advanceNotice === id ? 'border-[#15803D] bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-700'}`}>
                          {title} · {note}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={`grid gap-2 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
                    {PICKUP_WINDOWS.map((win) => (
                      <button key={win} type="button" onClick={() => setScheduledWindow(win)} className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${scheduledWindow === win ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]' : 'border-slate-200 text-slate-700'}`}>
                        {win}
                      </button>
                    ))}
                  </div>

                  <div className={`grid gap-2.5 border-t border-slate-100 pt-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <button type="button" onClick={() => setPaymentScope('viaje-completo')} className={`rounded-xl border p-3 text-left ${paymentScope === 'viaje-completo' ? 'border-[#1D4ED8] bg-blue-50/70' : 'border-slate-200'}`}>
                      <span className="block text-xs font-bold">Cancelar todo el viaje</span>
                      <span className="block text-[11px] text-slate-600">Remitente paga total: ₡{routeCalc.totalPackagesCostCrc.toLocaleString()}</span>
                    </button>
                    <button type="button" onClick={() => setPaymentScope('por-parada')} className={`rounded-xl border p-3 text-left ${paymentScope === 'por-parada' ? 'border-[#15803D] bg-emerald-50/70' : 'border-slate-200'}`}>
                      <span className="block text-xs font-bold">Prorratear y cobrar cada parada</span>
                      <span className="block text-[11px] text-slate-600">Prom. ₡{routeCalc.avgPerPackageCrc.toLocaleString()} por paquete entregado</span>
                    </button>
                  </div>

                  {paymentScope === 'viaje-completo' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setPaymentMethod('tarjeta')} className={`rounded-lg border py-2 text-xs font-semibold flex items-center justify-center gap-1.5 ${paymentMethod === 'tarjeta' ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white' : 'border-slate-300 bg-white'}`}>
                          <CreditCard className="h-3.5 w-3.5" /> Tarjeta (demo)
                        </button>
                        <button type="button" onClick={() => setPaymentMethod('efectivo')} className={`rounded-lg border py-2 text-xs font-semibold flex items-center justify-center gap-1.5 ${paymentMethod === 'efectivo' ? 'border-[#15803D] bg-[#15803D] text-white' : 'border-slate-300 bg-white'}`}>
                          <Banknote className="h-3.5 w-3.5" /> Efectivo
                        </button>
                      </div>
                      {paymentMethod === 'tarjeta' ? (
                        <div className={`grid gap-2 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
                          <input type="text" value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} placeholder="Titular (demo)" className={`${isMobile ? '' : 'col-span-5'} rounded-lg border border-slate-300 px-3 py-1.5 text-xs`} />
                          <input type="text" maxLength={4} value={cardLast4Demo} onChange={(e) => setCardLast4Demo(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="4242" className={`${isMobile ? '' : 'col-span-4'} rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono`} />
                          <input type="text" maxLength={5} value={cardExpiryDemo} onChange={(e) => setCardExpiryDemo(e.target.value.slice(0, 5))} placeholder="MM/AA" className={`${isMobile ? '' : 'col-span-3'} rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono`} />
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {(['exacto', '15000', '20000', '50000', 'otro'] as const).map((val) => (
                            <button key={val} type="button" onClick={() => setFullTripCashMode(val)} className={`rounded border px-2 py-1 text-[11px] font-semibold ${fullTripCashMode === val ? 'bg-[#15803D] text-white border-[#15803D]' : 'bg-white border-slate-300'}`}>
                              {val === 'exacto' ? 'Exacto' : val === 'otro' ? 'Otro' : `₡${Number(val).toLocaleString()}`}
                            </button>
                          ))}
                          {fullTripCashMode === 'otro' && (
                            <input type="number" value={fullTripCashCustom} onChange={(e) => setFullTripCashCustom(e.target.value)} className="w-28 rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
                          )}
                          <span className="font-mono text-[11px] text-[#15803D] font-bold">
                            Vuelto: ₡{fullTripCashChange.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>

              {/* Resumen derecho */}
              <div className={`${isMobile ? '' : 'col-span-4 sticky top-16'} rounded-2xl bg-[#0F172A] text-white p-5 space-y-4`}>
                <div>
                  <p className="text-[11px] text-sky-300 font-medium">
                    Importe total ({stops.length} {stops.length === 1 ? 'paquete' : 'paquetes'})
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-bold tabular-nums">
                      ₡{routeCalc.totalPackagesCostCrc.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400">CRC</span>
                  </div>
                  <p className="font-mono text-xs text-emerald-300 tabular-nums mt-0.5">
                    ≈ ₡{routeCalc.avgPerPackageCrc.toLocaleString()} / paquete (${routeCalc.avgPerPackageUsd} USD)
                  </p>
                </div>

                <div className="space-y-1.5 border-y border-white/10 py-3 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span>Distancia GPS verificada</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {routeCalc.allGpsValid ? `${routeCalc.totalKm.toFixed(2)} km` : 'Falta GPS'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Kilometraje (₡{PER_KM_CRC}/km)</span>
                    <span className="font-mono tabular-nums">₡{routeCalc.distanceChargeCrc.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Gestión paradas ({stops.length})</span>
                    <span className="font-mono tabular-nums">₡{routeCalc.stopsHandlingCrc.toLocaleString()}</span>
                  </div>
                  {routeCalc.savingsVsSoloCrc > 0 && (
                    <div className="flex justify-between text-sky-300">
                      <span>Ahorro ruta compartida</span>
                      <span className="font-mono tabular-nums">₡{routeCalc.savingsVsSoloCrc.toLocaleString()}</span>
                    </div>
                  )}
                </div>

                {formError && (
                  <p className="rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-[11px] text-red-100">
                    {formError}
                  </p>
                )}

                {createdShipment ? (
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3.5 space-y-2.5 text-xs">
                    <p className="font-semibold text-emerald-200 flex items-center gap-1.5">
                      <Check className="h-4 w-4 shrink-0" />
                      <span>Guardada en tu cuenta: {createdShipment.code}</span>
                    </p>
                    <div className="flex flex-col gap-2">
                      <button type="button" onClick={() => setTab('rastreo')} className="w-full rounded-lg bg-white py-2 text-xs font-bold text-[#0F172A]">
                        Ver seguimiento y alertas WhatsApp
                      </button>
                      <button type="button" onClick={() => setTab('perfil')} className="w-full rounded-lg border border-white/25 py-2 text-xs font-semibold text-white">
                        Ver mis estadísticas privadas
                      </button>
                      <a href={buildWhatsAppUrl(whatsappNumber, buildCreatedWhatsAppText(createdShipment))} target="_blank" rel="noopener noreferrer" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#15803D] py-2 text-xs font-semibold text-white">
                        <MessageCircle className="h-3.5 w-3.5" /> Enviar ruta por WhatsApp
                      </a>
                    </div>
                  </div>
                ) : !authUser ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={authLoading}
                      className="w-full rounded-lg bg-white py-3 text-xs font-bold text-slate-900 hover:bg-slate-100 flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {authLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4 text-[#1D4ED8]" />}
                      <span>Ingresar con Gmail para confirmar</span>
                    </button>
                    <p className="text-[10px] text-slate-400 text-center">
                      Tu historial, km y facturación quedan aislados en tu cuenta personal.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleSchedulePickup()}
                    disabled={!routeCalc.allGpsValid || submittingRoute}
                    className="w-full rounded-lg bg-[#2563EB] py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submittingRoute ? <Loader2 className="h-4 w-4 animate-spin" /> : <Home className="h-4 w-4" />}
                    <span>
                      {paymentScope === 'viaje-completo'
                        ? `Confirmar viaje · ₡${routeCalc.totalPackagesCostCrc.toLocaleString()}`
                        : `Confirmar ruta (${stops.length} cobros)`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== PESTAÑA 2: SEGUIMIENTO ==================== */}
        {tab === 'rastreo' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-slate-900">
                  <Search className="h-4 w-4 text-[#1D4ED8]" />
                  <h3 className="text-sm font-bold">
                    {authUser ? 'Seguimiento privado de tus rutas' : 'Vista previa de seguimiento y alertas WhatsApp'}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {visibleShipments.slice(0, 5).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => {
                        setSelectedShipmentId(sh.id);
                        setDriverSimKm(sh.distanceRemainingKm);
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold ${activeShipment?.id === sh.id ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-700'}`}
                    >
                      {sh.code}
                    </button>
                  ))}
                </div>
              </div>

              {!activeShipment ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
                  <p className="text-xs text-slate-600">
                    Todavía no tienes rutas registradas en tu cuenta {authUser?.email}.
                  </p>
                  <button type="button" onClick={() => setTab('paquetes')} className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white">
                    Crear mi primera ruta GPS
                  </button>
                </div>
              ) : (
                <>
                  {isNearAlert && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
                          <Bell className="h-5 w-5" />
                        </span>
                        <div className="text-xs">
                          <p className="font-bold text-amber-950">
                            ¡Aviso 1 km activo! Repartidor a {driverSimKm.toFixed(1)} km
                          </p>
                          <p className="text-amber-900">
                            Notificación registrada para el remitente y la próxima parada pendiente.
                          </p>
                        </div>
                      </div>
                      <a href={buildSenderSummaryWhatsApp(activeShipment)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white">
                        <MessageCircle className="h-3.5 w-3.5" /> Notificar remitente
                      </a>
                    </div>
                  )}

                  <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
                    <div className={`${isMobile ? '' : 'col-span-7'} space-y-4`}>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-[#1D4ED8]" />
                            {activeShipment.route}
                          </span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {activeShipment.deliveredCount}/{activeShipment.packagesCount} entregados
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden relative">
                          <div className={`h-full transition-all duration-300 ${isNearAlert ? 'bg-amber-500' : driverSimKm === 0 ? 'bg-emerald-600' : 'bg-[#1D4ED8]'}`} style={{ width: `${progressPct}%` }} />
                          <div className="absolute right-0 top-0 h-full w-[12%] border-l border-amber-600 bg-amber-400/35" />
                        </div>
                        <div className="space-y-1.5 pt-2 border-t border-slate-200">
                          <div className="flex justify-between text-[11px]">
                            <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                              <Smartphone className="h-3.5 w-3.5 text-[#1D4ED8]" /> Simular GPS repartidor ({driverSimKm.toFixed(1)} km)
                            </span>
                            <button type="button" onClick={() => handleDriverDistanceChange(0.9)} className="font-semibold text-amber-700 hover:underline">
                              Probar alerta 1 km
                            </button>
                          </div>
                          <input type="range" min={0} max={15} step={0.1} value={Math.min(15, driverSimKm)} onChange={(e) => handleDriverDistanceChange(Number(e.target.value))} className="w-full accent-[#1D4ED8]" />
                        </div>
                      </div>

                      <ol className="space-y-2">
                        {TRACKING_STEPS.map((st) => {
                          const completed = st.num < activeShipment.step || driverSimKm === 0;
                          const active = st.num === activeShipment.step && driverSimKm > 0;
                          return (
                            <li key={st.num} className={`flex items-start gap-3 rounded-xl border p-3 text-xs ${active ? 'border-[#1D4ED8]/40 bg-blue-50/70' : completed ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white opacity-70'}`}>
                              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${completed ? 'bg-emerald-600 text-white' : active ? 'bg-[#1D4ED8] text-white' : 'bg-slate-200 text-slate-500'}`}>
                                {completed ? <Check className="h-3 w-3" /> : st.num}
                              </span>
                              <div>
                                <p className="font-semibold text-slate-900">{st.label}</p>
                                <p className="text-[11px] text-slate-600">{st.detail}</p>
                              </div>
                            </li>
                          );
                        })}
                      </ol>

                      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                        <h4 className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                          <Send className="h-3.5 w-3.5 text-[#15803D]" />
                          Historial de avisos WhatsApp ({visibleNotifications.length})
                        </h4>
                        {visibleNotifications.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            Marca una parada como entregada o simula 1 km para registrar notificaciones.
                          </p>
                        ) : (
                          <div className="space-y-1.5 max-h-48 overflow-y-auto">
                            {visibleNotifications.map((n) => (
                              <div key={n.id} className={`rounded-lg border px-3 py-2 text-[11px] ${n.target === 'remitente' ? 'border-blue-200 bg-blue-50/50' : 'border-emerald-200 bg-emerald-50/50'}`}>
                                <div className="flex justify-between gap-2 font-semibold text-slate-800">
                                  <span>{n.recipientLabel} ({n.phone})</span>
                                  <span className="font-mono text-[10px] text-slate-500">{n.timeLabel}</span>
                                </div>
                                <p className="text-slate-600">{n.message}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className={`${isMobile ? '' : 'col-span-5'} rounded-2xl bg-[#0F172A] p-5 text-white space-y-4 h-fit`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-sky-300 inline-flex items-center gap-1.5">
                          <Navigation className="h-3.5 w-3.5" /> App Repartidor
                        </span>
                        <span className="font-mono text-xs text-slate-400">{activeShipment.code}</span>
                      </div>

                      <div className="rounded-lg border border-sky-400/25 bg-sky-500/10 p-3 space-y-2 text-xs">
                        <p className="font-semibold text-sky-200">Remitente: {activeShipment.senderName}</p>
                        <p className="text-[11px] text-slate-300">{activeShipment.productCategory} · {activeShipment.senderPhone}</p>
                        <a href={buildSenderSummaryWhatsApp(activeShipment)} target="_blank" rel="noopener noreferrer" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] py-1.5 text-[11px] font-semibold text-white">
                          <MessageCircle className="h-3.5 w-3.5" /> Enviar avance al remitente
                        </a>
                      </div>

                      <div className="space-y-2 text-xs">
                        {activeShipment.stops.map((st) => {
                          const totalDue = st.stopPriceCrc + st.codProductCrc;
                          return (
                            <div key={st.id} className={`rounded-lg border p-3 space-y-2 ${st.delivered ? 'border-emerald-400/30 bg-emerald-500/10' : 'border-white/10 bg-white/5'}`}>
                              <div className="flex justify-between gap-2">
                                <span className="font-bold">{st.label} · {st.zone.split(' ')[0]}</span>
                                <span className="font-mono text-[11px] text-slate-300">+{st.legKm.toFixed(1)} km</span>
                              </div>
                              <p className="text-[11px] text-slate-300 inline-flex items-center gap-1.5">
                                <User className="h-3 w-3 text-slate-400" /> {st.recipientName}
                                <Phone className="h-3 w-3 text-slate-400 ml-1" /> {st.recipientPhone}
                              </p>
                              <div className="flex justify-between items-center text-[11px]">
                                <span className={`font-mono font-semibold ${activeShipment.paymentScope === 'por-parada' ? 'text-amber-300' : 'text-emerald-300'}`}>
                                  {activeShipment.paymentScope === 'por-parada' ? `Cobrar: ₡${totalDue.toLocaleString()}` : 'Pagado'}
                                </span>
                                {getSafeMapsUrl(st.gps) && (
                                  <a href={getSafeMapsUrl(st.gps)!} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:underline inline-flex items-center gap-1">
                                    GPS <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                <a
                                  href={buildRecipientWhatsApp(activeShipment, st, st.delivered ? 'entregado' : 'alerta-1km')}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => { if (!st.delivered) void handleSendStopNearAlert(activeShipment, st); }}
                                  className="inline-flex items-center justify-center gap-1 rounded-md bg-[#15803D] px-2 py-1.5 text-[10px] font-semibold text-white"
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  {st.delivered ? 'WA recibido' : 'WA 1 km'}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleStopDelivered(activeShipment, st.id)}
                                  className={`rounded-md px-2 py-1.5 text-[10px] font-semibold ${st.delivered ? 'bg-emerald-600 text-white' : 'bg-white/15 text-white'}`}
                                >
                                  {st.delivered ? 'Entregado' : 'Marcar entrega'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ==================== PESTAÑA 3: MI CUENTA PRIVADA (GMAIL) ==================== */}
        {tab === 'perfil' && (
          <div className="space-y-5">
            {!authReady || profileLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
                Verificando tu sesión segura...
              </div>
            ) : !authUser ? (
              <div className="max-w-lg mx-auto rounded-2xl border border-slate-200 bg-white p-7 text-center space-y-5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                  <Lock className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    Acceso independiente con tu correo Gmail
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Regístrate o ingresa como <strong>empresa, emprendedor o independiente</strong>. Únicamente tú podrás ver tu perfil, tus rutas GPS, kilometrajes contratados y estadísticas acumuladas.
                  </p>
                </div>

                {authError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {authError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authLoading}
                  className="w-full rounded-xl bg-[#0F172A] py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 inline-flex items-center justify-center gap-2.5"
                >
                  {authLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-sky-400" />
                  )}
                  <span>Ingresar / Registrarme con Google (Gmail)</span>
                </button>

                <div className="border-t border-slate-100 pt-4 text-[11px] text-slate-500 space-y-1">
                  <p>Cada cuenta Gmail tiene acceso exclusivamente a sus propios datos.</p>
                  <p>El panel global de análisis está reservado únicamente al propietario.</p>
                </div>
              </div>
            ) : (
              <>
                {/* Encabezado de cuenta aislada */}
                <div className="rounded-2xl bg-[#0F172A] text-white p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-sky-300 inline-flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5" />
                      Cuenta privada verificada · {LOGISTICS_CLIENT_LABELS[profileForm.clientType]}
                    </p>
                    <h3 className={`mt-0.5 font-display font-bold truncate ${isMobile ? 'text-xl' : 'text-2xl'}`}>
                      {profileForm.businessName || profileForm.contactName || authUser.displayName || 'Mi perfil'}
                    </h3>
                    <p className="text-xs text-slate-300 font-mono truncate">{authUser.email}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('paquetes')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Nueva ruta
                    </button>
                    {clientStats.list.length > 0 && (
                      <button
                        type="button"
                        onClick={handleExportMyCsv}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        <Download className="h-3.5 w-3.5" /> Mi CSV
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Salir
                    </button>
                  </div>
                </div>

                {/* KPIs privados del usuario */}
                <div className={`grid gap-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
                  {[
                    { label: 'Mi total contratado', value: `₡${clientStats.totalAmountCrc.toLocaleString()}`, sub: `≈ $${clientStats.totalAmountUsd} USD`, accent: 'text-[#1D4ED8]' },
                    { label: 'Mis km GPS contratados', value: `${clientStats.totalKm.toFixed(1)} km`, sub: `Prom. ${clientStats.avgKmPerTrip} km/viaje`, accent: 'text-slate-900' },
                    { label: 'Mis viajes / paquetes', value: `${clientStats.totalTrips} / ${clientStats.totalPackages}`, sub: `${clientStats.deliveredPackages} entregados (${clientStats.deliveryRatePct}%)`, accent: 'text-[#15803D]' },
                    { label: 'Costo prom. / paquete', value: `₡${clientStats.avgPackageCostCrc.toLocaleString()}`, sub: `Prom. viaje ₡${clientStats.avgTripAmountCrc.toLocaleString()}`, accent: 'text-slate-900' },
                  ].map((kpi) => (
                    <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-[11px] font-medium text-slate-500">{kpi.label}</p>
                      <p className={`mt-1 font-mono text-lg sm:text-xl font-bold tabular-nums ${kpi.accent}`}>{kpi.value}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{kpi.sub}</p>
                    </div>
                  ))}
                </div>

                <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-start'}`}>
                  {/* Formulario privado de perfil */}
                  <form onSubmit={(e) => void handleSaveProfile(e)} className={`${isMobile ? '' : 'col-span-6'} rounded-2xl border border-slate-200 bg-white p-5 space-y-4`}>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-[#1D4ED8]" />
                        {savedProfile ? 'Mi información de cuenta' : 'Completa tu registro'}
                      </h4>
                      <span className="text-[10px] text-slate-500">Solo tú y el propietario</span>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-600 mb-1.5">Tipo de cuenta</p>
                      <div className="grid grid-cols-3 gap-2">
                        {(['independiente', 'emprendedor', 'empresa'] as const).map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setProfileForm((p) => ({ ...p, clientType: id }))}
                            className={`rounded-lg border py-2 text-xs font-semibold ${profileForm.clientType === id ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]' : 'border-slate-200 text-slate-600'}`}
                          >
                            {LOGISTICS_CLIENT_LABELS[id]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">
                          {profileForm.clientType === 'independiente' ? 'Nombre personal o alias' : 'Nombre comercial / Razón social'}
                        </label>
                        <input type="text" value={profileForm.businessName} onChange={(e) => setProfileForm((p) => ({ ...p, businessName: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">Contacto principal *</label>
                        <input type="text" required value={profileForm.contactName} onChange={(e) => setProfileForm((p) => ({ ...p, contactName: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">Cédula física / jurídica</label>
                        <input type="text" value={profileForm.taxId} onChange={(e) => setProfileForm((p) => ({ ...p, taxId: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">WhatsApp notificaciones *</label>
                        <input type="tel" required value={profileForm.whatsapp} onChange={(e) => setProfileForm((p) => ({ ...p, whatsapp: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                      </div>
                    </div>

                    <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                      <select
                        value={profileForm.baseZone}
                        onChange={(e) => {
                          const z = e.target.value;
                          setProfileForm((p) => ({ ...p, baseZone: z, baseGps: LOGISTICS_ZONE_COORDS[z] || p.baseGps }));
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                      >
                        {LOGISTICS_ZONES.map((z) => <option key={z} value={z}>{z}</option>)}
                      </select>
                      <div className="flex gap-1.5">
                        <input type="text" value={profileForm.baseGps} onChange={(e) => setProfileForm((p) => ({ ...p, baseGps: e.target.value }))} placeholder="GPS base" className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono" />
                        <button type="button" onClick={() => handleCaptureGps('profile-base', profileForm.baseZone)} className="rounded-lg bg-[#0F172A] px-2.5 text-white">
                          <LocateFixed className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <input type="text" value={profileForm.baseAddress} onChange={(e) => setProfileForm((p) => ({ ...p, baseAddress: e.target.value }))} placeholder="Dirección exacta de recolección / bodega" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />

                    <div>
                      <p className="text-xs font-medium text-slate-600 mb-1.5">Tipos de productos que envías</p>
                      <div className="flex flex-wrap gap-1.5">
                        {LOGISTICS_PRODUCT_CATALOG.map((item) => {
                          const active = profileForm.productTypes.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() =>
                                setProfileForm((p) => ({
                                  ...p,
                                  productTypes: active
                                    ? p.productTypes.filter((x) => x !== item)
                                    : [...p.productTypes, item].slice(0, 10),
                                }))
                              }
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${active ? 'border-[#15803D] bg-emerald-50 text-[#15803D]' : 'border-slate-200 text-slate-600'}`}
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                      <input type="text" value={profileForm.customProduct} onChange={(e) => setProfileForm((p) => ({ ...p, customProduct: e.target.value }))} placeholder="Especificación adicional (frágil, refrigerado, etc.)" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                    </div>

                    <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                      <select value={profileForm.frequency} onChange={(e) => setProfileForm((p) => ({ ...p, frequency: e.target.value as ShippingFrequency }))} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
                        {LOGISTICS_FREQUENCY_OPTIONS.map((f) => (
                          <option key={f.id} value={f.id}>{f.label} ({f.hint})</option>
                        ))}
                      </select>
                      <input type="number" min={1} max={5000} value={profileForm.monthlyPackagesEst} onChange={(e) => setProfileForm((p) => ({ ...p, monthlyPackagesEst: Math.max(1, Number(e.target.value) || 1) }))} placeholder="Paquetes / mes" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono" />
                    </div>

                    {profileMessage && (
                      <p className="text-xs font-medium text-[#15803D]">{profileMessage}</p>
                    )}

                    <button type="submit" disabled={profileSaving} className="w-full rounded-lg bg-[#0F172A] py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 inline-flex items-center justify-center gap-2">
                      {profileSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Guardar mi perfil privado</span>
                    </button>
                  </form>

                  {/* Gráficas e historial propios */}
                  <div className={`${isMobile ? '' : 'col-span-6'} space-y-4`}>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                      <h4 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-[#1D4ED8]" />
                        Mis viajes y kilometrajes contratados
                      </h4>
                      {clientStats.list.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4">
                          Aún no tienes viajes registrados. Agenda tu primera ruta en <strong>Ruta GPS</strong> para comenzar tu historial privado.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {clientStats.list.slice(0, 6).map((trip) => (
                            <div key={trip.id} className="space-y-1">
                              <div className="flex justify-between gap-2 text-xs">
                                <span className="font-mono font-semibold text-slate-900">
                                  {trip.code}{' '}
                                  <span className="font-sans font-normal text-slate-500">
                                    · {formatShortDateEs(trip.scheduledDate)} · {trip.deliveredCount}/{trip.packagesCount} paq.
                                  </span>
                                </span>
                                <span className="font-mono font-bold text-[#1D4ED8] tabular-nums">
                                  ₡{trip.totalTripCostCrc.toLocaleString()}
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full rounded-full bg-[#1D4ED8]" style={{ width: `${Math.max(8, Math.round((trip.totalTripCostCrc / clientStats.maxTripAmount) * 100))}%` }} />
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                                  <div className="h-full rounded-full bg-[#15803D]" style={{ width: `${Math.max(8, Math.round((trip.totalRouteKm / clientStats.maxTripKm) * 100))}%` }} />
                                </div>
                                <span className="font-mono text-[10px] text-slate-500 w-16 text-right">
                                  {trip.totalRouteKm.toFixed(1)} km
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {Object.keys(clientStats.byProduct).length > 0 && (
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
                        <h4 className="text-sm font-bold text-slate-900">Resumen por producto enviado</h4>
                        {Object.entries(clientStats.byProduct).map(([cat, info]) => (
                          <div key={cat} className="flex justify-between text-xs border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                            <span>{cat} · {info.trips} viaje(s)</span>
                            <span className="font-mono font-bold tabular-nums">₡{info.amount.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ==================== APP MÓVIL REPARTIDOR ==================== */}
        {tab === 'repartidor' && (
          <DriverAppDemo isMobile={isMobile} whatsappNumber={whatsappNumber} />
        )}

        {/* ==================== PESTAÑA 4 (EXCLUSIVA PROPIETARIO) ==================== */}
        {tab === 'propietario' && isOwnerAdmin && (
          <LogisticsOwnerPanel
            isMobile={isMobile}
            defaultWhatsapp={whatsappNumber}
            onOpenDriverApp={() => setTab('repartidor')}
          />
        )}

        {/* ==================== PESTAÑA 5: TARIMAS B2B ==================== */}
        {tab === 'corporativo' && (
          <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2 text-slate-900">
              <Box className="h-4 w-4 text-[#1D4ED8]" />
              <h3 className="text-sm font-bold">Cotizador de flete corporativo (tarimas)</h3>
            </div>
            <select value={route} onChange={(e) => { setRoute(e.target.value); setQuoteCode(null); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              {Object.keys(routeRate).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <div className="grid grid-cols-3 gap-2">
              {([['seca', 'Seca'], ['refrigerada', 'Refrigerada'], ['fragil', 'Frágil']] as const).map(([val, lbl]) => (
                <button key={val} type="button" onClick={() => { setCargoType(val); setQuoteCode(null); }} className={`rounded-lg border py-2 text-xs font-semibold ${cargoType === val ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]' : 'border-slate-200 text-slate-600'}`}>{lbl}</button>
              ))}
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                <span>Cantidad de tarimas</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">{pallets}</span>
              </div>
              <input type="range" min={1} max={16} value={pallets} onChange={(e) => { setPallets(Number(e.target.value)); setQuoteCode(null); }} className="w-full accent-[#1D4ED8]" />
            </div>
            <button type="button" onClick={() => setInsured((v) => !v)} className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${insured ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{insured ? 'Seguro de carga incluido (+$24)' : 'Agregar seguro de carga (+$24)'}</span>
            </button>
            <div className={`rounded-xl bg-slate-900 p-4 text-white flex ${isMobile ? 'flex-col gap-3' : 'items-center justify-between'}`}>
              <div>
                <span className="text-xs text-slate-300">Tarifa estimada</span>
                <span className="block font-mono text-2xl font-bold tabular-nums">${estimatedFreight} USD</span>
              </div>
              {quoteCode ? (
                <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
                  <Package className="h-4 w-4" /> Solicitud {quoteCode} registrada
                </span>
              ) : (
                <button type="button" onClick={() => setQuoteCode(`FLT-${Math.floor(1000 + Math.random() * 8999)}`)} className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]">
                  Solicitar despacho demo
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
