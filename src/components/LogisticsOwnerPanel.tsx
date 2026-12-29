import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  Smartphone,
  Truck,
  Users,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildWhatsAppUrl } from '../lib/analytics';
import {
  buildGoogleMapsDirectionsUrl,
  buildMultiStopGoogleMapsUrl,
  buildWazeUrl,
  DEMO_DRIVERS,
  escapeCsvCell,
  formatCrPhoneForWa,
  formatShortDateEs,
  LOGISTICS_CLIENT_LABELS,
  LOGISTICS_CRC_RATE,
  LOGISTICS_FREQUENCY_OPTIONS,
  type ClientType,
  type LogisticsProfileDoc,
  type LogisticsShipmentDoc,
} from '../lib/logisticsTypes';

interface LogisticsOwnerPanelProps {
  isMobile?: boolean;
  defaultWhatsapp?: string;
  onOpenDriverApp?: () => void;
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function getFrequencyLabel(id: string): string {
  return LOGISTICS_FREQUENCY_OPTIONS.find((f) => f.id === id)?.label || id;
}

export function LogisticsOwnerPanel({
  isMobile = false,
  defaultWhatsapp = '50670255586',
  onOpenDriverApp,
}: LogisticsOwnerPanelProps) {
  const [profiles, setProfiles] = useState<LogisticsProfileDoc[]>([]);
  const [shipments, setShipments] = useState<LogisticsShipmentDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'todos' | ClientType>('todos');
  const [expandedUid, setExpandedUid] = useState<string | null>(null);
  const [view, setView] = useState<'usuarios' | 'envios' | 'repartidores'>('usuarios');

  useEffect(() => {
    setLoading(true);
    let profilesReady = false;
    let shipmentsReady = false;
    const checkDone = () => {
      if (profilesReady && shipmentsReady) setLoading(false);
    };

    const unsubProfiles = onSnapshot(
      query(collection(db, 'logistics_profiles'), orderBy('updatedAt', 'desc'), limit(150)),
      (snap) => {
        setProfiles(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LogisticsProfileDoc, 'id'>) }))
        );
        profilesReady = true;
        checkDone();
      },
      (err) => {
        profilesReady = true;
        checkDone();
        handleFirestoreError(err, OperationType.LIST, 'logistics_profiles');
      }
    );

    const unsubShipments = onSnapshot(
      query(collection(db, 'logistics_shipments'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        setShipments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LogisticsShipmentDoc, 'id'>) }))
        );
        shipmentsReady = true;
        checkDone();
      },
      (err) => {
        shipmentsReady = true;
        checkDone();
        handleFirestoreError(err, OperationType.LIST, 'logistics_shipments');
      }
    );

    return () => {
      unsubProfiles();
      unsubShipments();
    };
  }, []);

  // Métricas agrupadas por usuario y globales para toma de decisiones
  const analytics = useMemo(() => {
    const shipmentsByUid = new Map<string, LogisticsShipmentDoc[]>();
    shipments.forEach((sh) => {
      const list = shipmentsByUid.get(sh.ownerUid) || [];
      list.push(sh);
      shipmentsByUid.set(sh.ownerUid, list);
    });

    const userRows = profiles.map((p) => {
      const userShipments = shipmentsByUid.get(p.ownerUid) || [];
      const totalSpendCrc = userShipments.reduce((s, r) => s + r.totalTripCostCrc, 0);
      const totalKm = userShipments.reduce((s, r) => s + r.totalRouteKm, 0);
      const totalPackages = userShipments.reduce((s, r) => s + r.packagesCount, 0);
      const deliveredPackages = userShipments.reduce((s, r) => s + r.deliveredCount, 0);
      return {
        profile: p,
        shipments: userShipments,
        tripsCount: userShipments.length,
        totalSpendCrc,
        totalKm: Number(totalKm.toFixed(1)),
        totalPackages,
        deliveredPackages,
      };
    });

    const totalRevenueCrc = shipments.reduce((s, r) => s + r.totalTripCostCrc, 0);
    const totalKm = shipments.reduce((s, r) => s + r.totalRouteKm, 0);
    const totalPackages = shipments.reduce((s, r) => s + r.packagesCount, 0);
    const deliveredPackages = shipments.reduce((s, r) => s + r.deliveredCount, 0);

    const byClientType: Record<ClientType, { label: string; users: number; revenueCrc: number; trips: number }> = {
      empresa: { label: 'Empresas', users: 0, revenueCrc: 0, trips: 0 },
      emprendedor: { label: 'Emprendedores', users: 0, revenueCrc: 0, trips: 0 },
      independiente: { label: 'Independientes', users: 0, revenueCrc: 0, trips: 0 },
    };

    userRows.forEach((row) => {
      const bucket = byClientType[row.profile.clientType] || byClientType.independiente;
      bucket.users += 1;
      bucket.revenueCrc += row.totalSpendCrc;
      bucket.trips += row.tripsCount;
    });

    const productMap = new Map<string, { category: string; trips: number; revenueCrc: number }>();
    shipments.forEach((sh) => {
      const cat = sh.productCategory || 'General';
      const entry = productMap.get(cat) || { category: cat, trips: 0, revenueCrc: 0 };
      entry.trips += 1;
      entry.revenueCrc += sh.totalTripCostCrc;
      productMap.set(cat, entry);
    });

    const productChart = Array.from(productMap.values())
      .sort((a, b) => b.revenueCrc - a.revenueCrc)
      .slice(0, 6);

    const typeChart = Object.values(byClientType);

    return {
      userRows: userRows.sort((a, b) => b.totalSpendCrc - a.totalSpendCrc),
      totalUsers: profiles.length,
      totalTrips: shipments.length,
      totalRevenueCrc,
      totalRevenueUsd: (totalRevenueCrc / LOGISTICS_CRC_RATE).toFixed(2),
      totalKm: Number(totalKm.toFixed(1)),
      totalPackages,
      deliveredPackages,
      deliveryRatePct: totalPackages > 0 ? Math.round((deliveredPackages / totalPackages) * 100) : 0,
      avgRevenuePerClientCrc:
        profiles.length > 0 ? Math.round(totalRevenueCrc / profiles.length) : 0,
      byClientType,
      typeChart,
      productChart,
    };
  }, [profiles, shipments]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return analytics.userRows.filter((row) => {
      if (typeFilter !== 'todos' && row.profile.clientType !== typeFilter) return false;
      if (q) {
        const hay = [
          row.profile.businessName,
          row.profile.contactName,
          row.profile.email,
          row.profile.whatsapp,
          row.profile.taxId,
          row.profile.baseZone,
          ...row.profile.productTypes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [analytics.userRows, search, typeFilter]);

  const handleExportUsersCsv = () => {
    const headers = [
      'Tipo',
      'Empresa / Nombre',
      'Contacto',
      'Correo Gmail',
      'WhatsApp',
      'Cédula',
      'Zona base',
      'Frecuencia',
      'Paquetes/mes est.',
      'Productos',
      'Viajes registrados',
      'Paquetes enviados',
      'Km GPS contratados',
      'Total contratado CRC',
    ];
    const rows = analytics.userRows.map((u) => [
      LOGISTICS_CLIENT_LABELS[u.profile.clientType],
      u.profile.businessName || u.profile.contactName,
      u.profile.contactName,
      u.profile.email,
      u.profile.whatsapp,
      u.profile.taxId,
      u.profile.baseZone,
      getFrequencyLabel(u.profile.frequency),
      u.profile.monthlyPackagesEst,
      u.profile.productTypes.join(' | '),
      u.tripsCount,
      u.totalPackages,
      u.totalKm,
      u.totalSpendCrc,
    ]);
    downloadCsv('logistica-usuarios-registrados.csv', [headers, ...rows]);
  };

  const handleExportShipmentsCsv = () => {
    const headers = [
      'Guía',
      'Fecha',
      'Correo cliente',
      'Remitente',
      'Producto',
      'Paradas',
      'Entregados',
      'Km GPS',
      'Modalidad',
      'Total CRC',
      'Estado',
    ];
    const rows = shipments.map((s) => [
      s.code,
      formatShortDateEs(s.scheduledDate),
      s.ownerEmail,
      s.senderName,
      s.productCategory,
      s.packagesCount,
      s.deliveredCount,
      s.totalRouteKm,
      s.paymentScope === 'viaje-completo' ? 'Viaje completo' : 'Por parada',
      s.totalTripCostCrc,
      s.status,
    ]);
    downloadCsv('logistica-envios-globales.csv', [headers, ...rows]);
  };

  return (
    <div className="space-y-5">
      {/* Encabezado exclusivo del propietario */}
      <div className="rounded-2xl bg-[#0F172A] text-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-sky-300 inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Acceso exclusivo del propietario · Análisis global de cuentas Gmail
          </p>
          <h3 className={`mt-1 font-display font-bold ${isMobile ? 'text-lg' : 'text-2xl'}`}>
            Control de clientes registrados y rutas globales
          </h3>
          <p className="mt-0.5 text-xs text-slate-300">
            Visualiza todas las empresas, emprendedores e independientes registrados, sus envíos, kilometrajes GPS y facturación acumulada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onOpenDriverApp && (
            <button
              type="button"
              onClick={onOpenDriverApp}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Smartphone className="h-3.5 w-3.5" />
              App Repartidor
            </button>
          )}
          <button
            type="button"
            onClick={handleExportUsersCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Usuarios
          </button>
          <button
            type="button"
            onClick={handleExportShipmentsCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Envíos
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
          Cargando cuentas registradas y rutas en tiempo real...
        </div>
      )}

      {/* KPIs Globales */}
      <div className={`grid gap-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#1D4ED8]" />
            Usuarios registrados
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {analytics.totalUsers}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {analytics.byClientType.empresa.users} emp. · {analytics.byClientType.emprendedor.users} empr. · {analytics.byClientType.independiente.users} ind.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Facturación acumulada</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
            ₡{analytics.totalRevenueCrc.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500 font-mono tabular-nums">
            ≈ ${analytics.totalRevenueUsd} USD · Prom. ₡{analytics.avgRevenuePerClientCrc.toLocaleString()}/cuenta
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
            Kilometrajes GPS totales
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {analytics.totalKm.toFixed(1)} km
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            En {analytics.totalTrips} {analytics.totalTrips === 1 ? 'ruta registrada' : 'rutas registradas'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-[#15803D]" />
            Paquetes y entregas
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#15803D] tabular-nums">
            {analytics.deliveredPackages}/{analytics.totalPackages}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {analytics.deliveryRatePct}% de efectividad entregada
          </p>
        </div>
      </div>

      {/* Gráficas para toma de decisiones */}
      <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h4 className="text-sm font-bold text-slate-900 mb-3">
            Ingresos por tipo de cuenta (CRC)
          </h4>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.typeChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: unknown) => [
                    `₡${Number(value || 0).toLocaleString()} CRC`,
                    'Contratado',
                  ]}
                />
                <Bar dataKey="revenueCrc" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h4 className="text-sm font-bold text-slate-900 mb-3">
            Top categorías de productos enviados (CRC)
          </h4>
          {analytics.productChart.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400">
              Aún no hay envíos registrados por los usuarios.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.productChart} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="category" width={115} tick={{ fontSize: 10 }} />
                  <Tooltip
                    formatter={(value: unknown) => [
                      `₡${Number(value || 0).toLocaleString()} CRC`,
                      'Total',
                    ]}
                  />
                  <Bar dataKey="revenueCrc" fill="#15803D" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Selector Usuarios vs Envíos */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap rounded-lg bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setView('usuarios')}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                view === 'usuarios' ? 'bg-[#0F172A] text-white' : 'text-slate-600'
              }`}
            >
              Directorio de cuentas ({analytics.totalUsers})
            </button>
            <button
              type="button"
              onClick={() => setView('envios')}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                view === 'envios' ? 'bg-[#0F172A] text-white' : 'text-slate-600'
              }`}
            >
              Todos los envíos ({analytics.totalTrips})
            </button>
            <button
              type="button"
              onClick={() => setView('repartidores')}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                view === 'repartidores' ? 'bg-[#0F172A] text-white' : 'text-slate-600'
              }`}
            >
              Repartidores ({DEMO_DRIVERS.length})
            </button>
          </div>

          {view === 'usuarios' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar nombre, Gmail o producto..."
                  className="rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs w-56"
                />
              </div>
              <div className="flex gap-1">
                {(
                  [
                    ['todos', 'Todos'],
                    ['empresa', 'Empresas'],
                    ['emprendedor', 'Emprendedores'],
                    ['independiente', 'Independientes'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTypeFilter(val)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium ${
                      typeFilter === val
                        ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {view === 'usuarios' ? (
          filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {profiles.length === 0
                ? 'Todavía no hay clientes registrados con Gmail en Logística Pacífico Sur.'
                : 'No hay cuentas que coincidan con tu búsqueda.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredUsers.map((row) => {
                const p = row.profile;
                const isOpen = expandedUid === p.ownerUid;
                const waDigits = (p.whatsapp || '').replace(/\D/g, '');
                const waPhone =
                  waDigits.length === 8 ? `506${waDigits}` : waDigits.length >= 10 ? waDigits : defaultWhatsapp;
                return (
                  <div key={p.ownerUid} className="p-4 hover:bg-slate-50/70 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Building2 className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                          <span className="text-sm font-bold text-slate-900">
                            {p.businessName || p.contactName}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {LOGISTICS_CLIENT_LABELS[p.clientType]} · {getFrequencyLabel(p.frequency)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {p.contactName} · <span className="font-mono">{p.email}</span>
                          {p.whatsapp ? ` · Tel. ${p.whatsapp}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-mono text-sm font-bold text-[#1D4ED8] tabular-nums">
                            ₡{row.totalSpendCrc.toLocaleString()}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono tabular-nums">
                            {row.tripsCount} rutas · {row.totalKm} km · {row.totalPackages} paq.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedUid(isOpen ? null : p.ownerUid)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {isOpen ? 'Ocultar' : 'Detalle'}
                          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="mt-3 pt-3 border-t border-slate-200 space-y-3 text-xs">
                        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                          <div>
                            <p className="text-[10px] font-semibold text-slate-500 uppercase">Datos operativos</p>
                            <p className="mt-1 text-slate-700">Cédula: {p.taxId || 'No indicada'}</p>
                            <p className="text-slate-700">Zona base: {p.baseZone}</p>
                            <p className="text-slate-700">Dirección: {p.baseAddress || '—'}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-slate-500 uppercase">Productos y volumen</p>
                            <p className="mt-1 text-slate-700">
                              {p.productTypes.length > 0 ? p.productTypes.join(', ') : 'Sin definir'}
                            </p>
                            {p.customProduct && <p className="text-slate-500">{p.customProduct}</p>}
                            <p className="text-slate-700 font-mono">
                              Est. {p.monthlyPackagesEst} paq./mes
                            </p>
                          </div>
                          <div className="flex flex-col justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-semibold text-slate-500 uppercase">Contacto directo</p>
                              <p className="mt-1 font-mono text-slate-700">{p.baseGps || 'Sin GPS base'}</p>
                            </div>
                            <a
                              href={buildWhatsAppUrl(
                                waPhone,
                                `Hola ${p.contactName}, te contactamos de Logística Pacífico Sur respecto a tu cuenta (${p.businessName || p.email}).`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#166534]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Escribir por WhatsApp
                            </a>
                          </div>
                        </div>

                        {row.shipments.length > 0 && (
                          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
                            <table className="w-full text-left text-[11px] min-w-[520px]">
                              <thead className="bg-slate-50 text-slate-500">
                                <tr>
                                  <th className="px-3 py-2 font-semibold">Guía</th>
                                  <th className="px-3 py-2 font-semibold">Fecha</th>
                                  <th className="px-3 py-2 font-semibold">Producto</th>
                                  <th className="px-3 py-2 font-semibold">Paradas</th>
                                  <th className="px-3 py-2 font-semibold">Km GPS</th>
                                  <th className="px-3 py-2 font-semibold text-right">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {row.shipments.map((sh) => (
                                  <tr key={sh.id}>
                                    <td className="px-3 py-2 font-mono font-bold text-slate-900">{sh.code}</td>
                                    <td className="px-3 py-2 text-slate-600">{formatShortDateEs(sh.scheduledDate)}</td>
                                    <td className="px-3 py-2 text-slate-700">{sh.productCategory}</td>
                                    <td className="px-3 py-2 font-mono tabular-nums">{sh.deliveredCount}/{sh.packagesCount}</td>
                                    <td className="px-3 py-2 font-mono tabular-nums">{sh.totalRouteKm.toFixed(1)} km</td>
                                    <td className="px-3 py-2 font-mono font-bold text-right tabular-nums">
                                      ₡{sh.totalTripCostCrc.toLocaleString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : view === 'envios' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="bg-slate-50 text-[11px] text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Guía</th>
                  <th className="px-4 py-2.5 font-semibold">Cliente (Gmail)</th>
                  <th className="px-4 py-2.5 font-semibold">Producto</th>
                  <th className="px-4 py-2.5 font-semibold">Paradas</th>
                  <th className="px-4 py-2.5 font-semibold">Km GPS</th>
                  <th className="px-4 py-2.5 font-semibold">Modalidad</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Monto CRC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shipments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      Aún no hay rutas registradas en la base de datos.
                    </td>
                  </tr>
                ) : (
                  shipments.map((sh) => (
                    <tr key={sh.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900">{sh.code}</td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-slate-900">{sh.senderName}</p>
                        <p className="font-mono text-[10px] text-slate-500">{sh.ownerEmail}</p>
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{sh.productCategory}</td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700">
                        {sh.deliveredCount}/{sh.packagesCount}
                      </td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700">
                        {sh.totalRouteKm.toFixed(1)} km
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {sh.paymentScope === 'viaje-completo' ? 'Viaje completo' : 'Por parada'}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-right tabular-nums text-slate-900">
                        ₡{sh.totalTripCostCrc.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-5 bg-[#F6F8FB]">
            {/* Resumen operativo y enlace a App Repartidor */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Seguimiento de rutas por repartidor (en vivo · demo)
                </h4>
                <p className="text-xs text-slate-500">
                  Contacta directamente por WhatsApp o teléfono a cada conductor y abre su ruta exacta en Waze o Google Maps.
                </p>
              </div>
              {onOpenDriverApp && (
                <button
                  type="button"
                  onClick={onOpenDriverApp}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Probar App del Repartidor
                </button>
              )}
            </div>

            {/* Tarjetas de cada repartidor */}
            <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
              {DEMO_DRIVERS.map((drv) => {
                const completed = drv.stops.filter((s) => s.delivered).length;
                const total = drv.stops.length;
                const nextStop = drv.stops.find((s) => !s.delivered) || drv.stops[drv.stops.length - 1];
                const waDriver = formatCrPhoneForWa(drv.phone, defaultWhatsapp);
                const statusLabel =
                  drv.status === 'alerta-1km'
                    ? 'Alerta 1 km'
                    : drv.status === 'en-ruta'
                      ? 'En ruta GPS'
                      : 'Disponible';
                const statusClass =
                  drv.status === 'alerta-1km'
                    ? 'text-amber-700 bg-amber-50 border-amber-200'
                    : drv.status === 'en-ruta'
                      ? 'text-[#1D4ED8] bg-blue-50 border-blue-200'
                      : 'text-[#15803D] bg-emerald-50 border-emerald-200';
                const fullRouteUrl = buildMultiStopGoogleMapsUrl(
                  drv.pickupGps,
                  drv.stops.map((s) => s.gps)
                );

                return (
                  <div
                    key={drv.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{drv.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {drv.vehicle} · <span className="font-mono">{drv.plate}</span>
                          </p>
                        </div>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600">{drv.zone}</p>

                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-center">
                        <div>
                          <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {completed}/{total}
                          </p>
                          <p className="text-[10px] text-slate-500">Entregas</p>
                        </div>
                        <div>
                          <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {drv.totalKm.toFixed(1)}
                          </p>
                          <p className="text-[10px] text-slate-500">Km GPS</p>
                        </div>
                        <div>
                          <p className="font-mono text-sm font-bold text-[#15803D] tabular-nums">
                            {drv.rating.toFixed(1)}
                          </p>
                          <p className="text-[10px] text-slate-500">Calif.</p>
                        </div>
                      </div>

                      <div className="text-[11px] space-y-1">
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Ruta activa: <strong className="font-mono text-slate-800">{drv.routeCode}</strong></span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            ₡{drv.earningsTodayCrc.toLocaleString()}
                          </span>
                        </div>
                        {nextStop && (
                          <p className="text-slate-600 truncate">
                            Próx.: <strong>{nextStop.recipientName}</strong> ({nextStop.zone})
                          </p>
                        )}
                      </div>

                      {/* Paradas de la ruta */}
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        {drv.stops.map((st) => (
                          <div key={st.id} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className={`truncate ${st.delivered ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                              {st.label}: {st.zone}
                            </span>
                            <span className={`font-mono tabular-nums shrink-0 ${st.delivered ? 'text-[#15803D]' : 'text-slate-500'}`}>
                              {st.delivered ? st.deliveredAt || 'OK' : `${st.legKm} km`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Acciones directas de contacto y navegación */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <div className="grid grid-cols-2 gap-1.5">
                        <a
                          href={buildWhatsAppUrl(
                            waDriver,
                            `Hola ${drv.name}, te escribo desde Administración de Logística Pacífico Sur sobre la ruta ${drv.routeCode}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#15803D] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#166534]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                        <a
                          href={`tel:+506${drv.phone.replace(/\D/g, '')}`}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {drv.phone}
                        </a>
                      </div>

                      {nextStop && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <a
                            href={buildWazeUrl(nextStop.gps)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#05C8F7] px-2 py-1.5 text-[11px] font-bold text-slate-950 hover:opacity-90"
                          >
                            <Navigation className="h-3 w-3" />
                            Waze
                          </a>
                          <a
                            href={buildGoogleMapsDirectionsUrl(nextStop.gps)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1D4ED8] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                          >
                            <MapPin className="h-3 w-3" />
                            Maps
                          </a>
                        </div>
                      )}

                      <a
                        href={fullRouteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <MapPin className="h-3 w-3 text-[#1D4ED8]" />
                        Ver ruta completa en Google Maps
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Comparativa de productividad por repartidor */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h5 className="text-xs font-bold text-slate-900 mb-3">
                Comparativa de kilometraje GPS e ingresos del turno por repartidor
              </h5>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={DEMO_DRIVERS.map((d) => ({
                      name: d.name.split(' ')[0],
                      km: d.totalKm,
                      entregas: d.stops.filter((s) => s.delivered).length,
                      ingresos: d.earningsTodayCrc,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
                    <Tooltip
                      formatter={(value: unknown, key: unknown) =>
                        key === 'ingresos'
                          ? [`₡${Number(value || 0).toLocaleString()} CRC`, 'Generado hoy']
                          : [`${Number(value || 0).toFixed(1)} km`, 'Km GPS']
                      }
                    />
                    <Bar yAxisId="left" dataKey="km" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                    <Bar yAxisId="right" dataKey="ingresos" fill="#15803D" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
