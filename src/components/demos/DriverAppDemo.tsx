import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  Banknote,
  Bell,
  Check,
  CreditCard,
  ExternalLink,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Power,
  ShieldCheck,
  Smartphone,
  Truck,
  User,
} from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';
import { buildWhatsAppUrl } from '../../lib/analytics';
import {
  buildGoogleMapsDirectionsUrl,
  buildMultiStopGoogleMapsUrl,
  buildWazeUrl,
  DEMO_DRIVERS,
  formatCrPhoneForWa,
  type DemoDriverAccount,
  type DemoDriverRouteStop,
} from '../../lib/logisticsTypes';

interface DriverAppDemoProps {
  isMobile?: boolean;
  whatsappNumber?: string;
}

export function DriverAppDemo({
  isMobile = false,
  whatsappNumber = '50670255586',
}: DriverAppDemoProps) {
  const [drivers, setDrivers] = useState<DemoDriverAccount[]>(DEMO_DRIVERS);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(DEMO_DRIVERS[0].id);
  const [onShift, setOnShift] = useState<boolean>(true);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [simDistanceKm, setSimDistanceKm] = useState<number>(0.8);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setAuthUser(u));
    return () => unsub();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2800);
  };

  const activeDriver = useMemo(
    () => drivers.find((d) => d.id === selectedDriverId) || null,
    [drivers, selectedDriverId]
  );

  const metrics = useMemo(() => {
    if (!activeDriver) {
      return {
        delivered: 0,
        total: 0,
        cashCollectedCrc: 0,
        pendingCashCrc: 0,
        nextPending: null as DemoDriverRouteStop | null,
      };
    }
    const delivered = activeDriver.stops.filter((s) => s.delivered).length;
    const cashCollectedCrc = activeDriver.stops
      .filter((s) => s.delivered && s.paymentPending)
      .reduce((sum, s) => sum + s.chargeCrc, 0);
    const pendingCashCrc = activeDriver.stops
      .filter((s) => !s.delivered && s.paymentPending)
      .reduce((sum, s) => sum + s.chargeCrc, 0);
    const nextPending = activeDriver.stops.find((s) => !s.delivered) || null;
    return {
      delivered,
      total: activeDriver.stops.length,
      cashCollectedCrc,
      pendingCashCrc,
      nextPending,
    };
  }, [activeDriver]);

  const handleGoogleDriverLogin = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setSelectedDriverId(DEMO_DRIVERS[0].id);
      showToast('Sesión de repartidor iniciada con Google.');
    } catch {
      showToast('No se pudo conectar con Google. Puedes probar cualquier repartidor demo.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleToggleDelivered = (stopId: string) => {
    if (!activeDriver) return;
    const timeLabel = new Date().toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' });
    setDrivers((prev) =>
      prev.map((drv) => {
        if (drv.id !== activeDriver.id) return drv;
        const updatedStops = drv.stops.map((s) =>
          s.id === stopId
            ? { ...s, delivered: !s.delivered, deliveredAt: !s.delivered ? timeLabel : undefined }
            : s
        );
        const allDone = updatedStops.every((s) => s.delivered);
        return {
          ...drv,
          status: allDone ? 'disponible' : 'en-ruta',
          stops: updatedStops,
        };
      })
    );
    showToast('Estado de parada actualizado y notificado al remitente.');
  };

  const handleMarkNearAlert = (stopId: string) => {
    if (!activeDriver) return;
    setSimDistanceKm(0.8);
    setDrivers((prev) =>
      prev.map((drv) => {
        if (drv.id !== activeDriver.id) return drv;
        return {
          ...drv,
          status: 'alerta-1km',
          stops: drv.stops.map((s) => (s.id === stopId ? { ...s, nearAlertSent: true } : s)),
        };
      })
    );
    showToast('Alerta de 1 km enviada al destinatario y al remitente.');
  };

  const fullGoogleMapsRouteUrl = activeDriver
    ? buildMultiStopGoogleMapsUrl(
        activeDriver.pickupGps,
        activeDriver.stops.map((s) => s.gps)
      )
    : '';

  return (
    <div className="bg-[#0B1220] text-slate-900 min-h-[640px] py-6 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Encabezado informativo + selector de usuario repartidor */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/90 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-sky-300 inline-flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5" />
              App Celular del Repartidor · Usuario independiente + Waze / Google Maps
            </p>
            <h2 className={`mt-1 font-display font-bold ${isMobile ? 'text-lg' : 'text-2xl'}`}>
              Demo interactivo para conductores de paquetes
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Cada repartidor ingresa con su usuario, sigue su ruta GPS en Waze o Google Maps y contacta a remitente, clientes o propietario.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {authUser ? (
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                {authUser.email}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleGoogleDriverLogin()}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-slate-100 disabled:opacity-60"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
                {authLoading ? 'Conectando...' : 'Ingresar con Gmail'}
              </button>
            )}
          </div>
        </div>

        <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-start'}`}>
          {/* Columna lateral: Selector de usuario conductor + acceso propietario */}
          <div className={`${isMobile ? '' : 'col-span-5'} space-y-4`}>
            <div className="rounded-2xl border border-white/10 bg-slate-900 text-white p-4 space-y-3">
              <p className="text-xs font-bold text-slate-200">
                Cambiar usuario de repartidor (Demo)
              </p>
              <div className="space-y-2">
                {drivers.map((drv) => {
                  const selected = drv.id === selectedDriverId;
                  const done = drv.stops.filter((s) => s.delivered).length;
                  return (
                    <button
                      key={drv.id}
                      type="button"
                      onClick={() => setSelectedDriverId(drv.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white inline-flex items-center gap-1.5">
                          <Truck className="h-3.5 w-3.5 text-sky-400" />
                          {drv.name}
                        </span>
                        <span className="font-mono text-[10px] text-slate-300">{drv.routeCode}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">
                        {drv.vehicle} · {drv.plate}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px]">
                        <span
                          className={
                            drv.status === 'alerta-1km'
                              ? 'text-amber-300 font-semibold'
                              : drv.status === 'disponible'
                                ? 'text-emerald-300 font-semibold'
                                : 'text-sky-300'
                          }
                        >
                          {drv.status === 'alerta-1km'
                            ? 'Alerta 1 km activa'
                            : drv.status === 'disponible'
                              ? 'Ruta completada'
                              : 'En ruta GPS'}
                        </span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {done}/{drv.stops.length} entregas · {drv.totalKm} km
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Contacto rápido con el propietario / central */}
            <div className="rounded-2xl border border-white/10 bg-slate-900 text-white p-4 space-y-2.5">
              <p className="text-xs font-bold text-white">Comunicación directa con Central / Propietario</p>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Permite al conductor reportar incidencias de ruta, confirmaciones de efectivo o retrasos viales directamente al propietario.
              </p>
              <a
                href={buildWhatsAppUrl(
                  whatsappNumber,
                  activeDriver
                    ? `Hola Central Logística Pacífico Sur, soy ${activeDriver.name} (${activeDriver.routeCode} · ${activeDriver.plate}). Reporto avance: ${metrics.delivered}/${metrics.total} entregas.`
                    : 'Hola Central Logística Pacífico Sur.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] py-2.5 text-xs font-semibold text-white hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                Reportar a Central por WhatsApp
              </a>
            </div>
          </div>

          {/* Teléfono interactivo: Vista real de la app celular del conductor */}
          <div className={`${isMobile ? '' : 'col-span-7'} flex justify-center`}>
            <div className="w-full max-w-[400px] rounded-[34px] border-[8px] border-slate-800 bg-[#F6F8FB] shadow-2xl overflow-hidden">
              {/* Notch superior */}
              <div className="bg-[#0F172A] px-5 pt-2 pb-1 flex items-center justify-between text-[10px] text-slate-300 font-mono">
                <span>9:41</span>
                <span className="h-3 w-20 rounded-full bg-slate-950" />
                <span>GPS · 5G</span>
              </div>

              {!activeDriver ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-xs text-slate-600">Selecciona un conductor para abrir su ruta.</p>
                </div>
              ) : (
                <div className="flex flex-col max-h-[680px] overflow-y-auto">
                  {/* Barra de perfil y turno */}
                  <div className="bg-[#0F172A] text-white px-4 pb-4 pt-2 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] text-sky-300 font-mono">
                          {activeDriver.routeCode} · {activeDriver.plate}
                        </p>
                        <h3 className="text-sm font-bold truncate">{activeDriver.name}</h3>
                        <p className="text-[10px] text-slate-300 truncate">{activeDriver.zone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOnShift((v) => !v)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors shrink-0 ${
                          onShift
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        {onShift ? 'En turno' : 'Pausa'}
                      </button>
                    </div>

                    {/* Resumen de turno */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-white/10 py-2 px-1">
                        <span className="block font-mono text-sm font-bold tabular-nums">
                          {metrics.delivered}/{metrics.total}
                        </span>
                        <span className="block text-[9px] text-slate-300">Entregados</span>
                      </div>
                      <div className="rounded-lg bg-white/10 py-2 px-1">
                        <span className="block font-mono text-sm font-bold tabular-nums">
                          {activeDriver.totalKm} km
                        </span>
                        <span className="block text-[9px] text-slate-300">Ruta GPS</span>
                      </div>
                      <div className="rounded-lg bg-white/10 py-2 px-1">
                        <span className="block font-mono text-sm font-bold text-emerald-300 tabular-nums">
                          ₡{metrics.cashCollectedCrc.toLocaleString()}
                        </span>
                        <span className="block text-[9px] text-slate-300">Cobrado</span>
                      </div>
                    </div>

                    {/* Ruta completa en Google Maps */}
                    <a
                      href={fullGoogleMapsRouteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Abrir ruta completa en Google Maps
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {toastMsg && (
                    <div className="mx-3 mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-900">
                      {toastMsg}
                    </div>
                  )}

                  <div className="p-3.5 space-y-3">
                    {/* Punto A: Recolección con Waze y Google Maps */}
                    <div className="rounded-xl border border-blue-200 bg-white p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#1D4ED8] inline-flex items-center gap-1.5">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1D4ED8] text-[9px] font-mono text-white">
                            A
                          </span>
                          Recolección / Remitente
                        </span>
                        <a
                          href={buildWhatsAppUrl(
                            formatCrPhoneForWa(activeDriver.senderPhone, whatsappNumber),
                            `Hola ${activeDriver.senderName}, soy ${activeDriver.name} de Logística Pacífico Sur (${activeDriver.routeCode}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-semibold text-[#15803D] inline-flex items-center gap-1 hover:underline"
                        >
                          <MessageCircle className="h-3 w-3" /> WhatsApp
                        </a>
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{activeDriver.pickupLabel}</p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        GPS: {activeDriver.pickupGps} · Tel. {activeDriver.senderPhone}
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <a
                          href={buildWazeUrl(activeDriver.pickupGps)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#05C8F7] px-2 py-1.5 text-[11px] font-bold text-slate-950 hover:opacity-90"
                        >
                          <Navigation className="h-3 w-3" /> Ir con Waze
                        </a>
                        <a
                          href={buildGoogleMapsDirectionsUrl(activeDriver.pickupGps)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1D4ED8] px-2 py-1.5 text-[11px] font-bold text-white hover:bg-[#1E40AF]"
                        >
                          <MapPin className="h-3 w-3" /> Google Maps
                        </a>
                      </div>
                    </div>

                    {/* Simulador rápido de cercanía GPS */}
                    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="font-semibold text-slate-700 inline-flex items-center gap-1">
                          <Bell className="h-3 w-3 text-amber-600" />
                          Proximidad a siguiente entrega
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {simDistanceKm.toFixed(1)} km
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={10}
                        step={0.1}
                        value={simDistanceKm}
                        onChange={(e) => setSimDistanceKm(Number(e.target.value))}
                        className="w-full accent-[#1D4ED8]"
                      />
                    </div>

                    {/* Paradas de entrega */}
                    <div className="space-y-2.5">
                      <p className="text-[11px] font-bold text-slate-700 px-0.5">
                        Entregas programadas ({metrics.delivered}/{metrics.total})
                      </p>
                      {activeDriver.stops.map((st) => (
                        <div
                          key={st.id}
                          className={`rounded-xl border p-3 space-y-2.5 ${
                            st.delivered
                              ? 'border-emerald-300 bg-emerald-50/70'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900">
                                {st.label} · {st.zone}
                              </p>
                              <p className="text-[11px] text-slate-700 flex items-center gap-1">
                                <User className="h-3 w-3 text-slate-400 shrink-0" />
                                {st.recipientName}
                              </p>
                              <p className="text-[10px] text-slate-500">{st.deliveryNotes}</p>
                            </div>
                            <span className="font-mono text-[10px] font-semibold text-slate-600 tabular-nums shrink-0">
                              +{st.legKm} km
                            </span>
                          </div>

                          {/* Instrucción de cobro */}
                          <div
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 ${
                              st.paymentPending
                                ? 'bg-amber-50 border border-amber-200 text-amber-900'
                                : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1 font-semibold">
                              {st.paymentPending ? (
                                <Banknote className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <CreditCard className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {st.paymentLabel}
                            </span>
                            <span className="font-mono font-bold tabular-nums">
                              ₡{st.chargeCrc.toLocaleString()}
                            </span>
                          </div>

                          {/* Navegación real Waze + Google Maps */}
                          <div className="grid grid-cols-2 gap-1.5">
                            <a
                              href={buildWazeUrl(st.gps)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#05C8F7] px-2 py-2 text-[11px] font-bold text-slate-950 hover:opacity-90"
                            >
                              <Navigation className="h-3 w-3" />
                              Waze
                            </a>
                            <a
                              href={buildGoogleMapsDirectionsUrl(st.gps)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1D4ED8] px-2 py-2 text-[11px] font-bold text-white hover:bg-[#1E40AF]"
                            >
                              <MapPin className="h-3 w-3" />
                              Google Maps
                            </a>
                          </div>

                          {/* Contacto destinatario + confirmar entrega */}
                          <div className="grid grid-cols-2 gap-1.5">
                            <a
                              href={buildWhatsAppUrl(
                                formatCrPhoneForWa(st.recipientPhone, whatsappNumber),
                                st.delivered
                                  ? `Hola ${st.recipientName}, confirmamos la entrega de tu paquete (${activeDriver.routeCode} · ${st.label}). ¡Gracias!`
                                  : `Hola ${st.recipientName}, soy ${activeDriver.name} de Logística Pacífico Sur. Estoy a menos de 1 km de tu entrega (${st.label}). ${st.paymentPending ? `Monto a cancelar: ₡${st.chargeCrc.toLocaleString()} CRC.` : 'Tu envío ya está pagado.'}`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                if (!st.delivered) handleMarkNearAlert(st.id);
                              }}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#15803D] px-2 py-1.5 text-[10px] font-semibold text-white"
                            >
                              <MessageCircle className="h-3 w-3" />
                              {st.delivered ? 'WA enviado' : 'Aviso 1 km WA'}
                            </a>
                            <button
                              type="button"
                              onClick={() => handleToggleDelivered(st.id)}
                              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-bold ${
                                st.delivered
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[#0F172A] text-white hover:bg-slate-800'
                              }`}
                            >
                              <Check className="h-3 w-3" />
                              {st.delivered ? `Listo ${st.deliveredAt || ''}` : 'Marcar entregado'}
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                            <span>GPS: {st.gps}</span>
                            <a
                              href={`tel:${st.recipientPhone.replace(/\D/g, '')}`}
                              className="inline-flex items-center gap-1 text-slate-700 hover:underline"
                            >
                              <Phone className="h-2.5 w-2.5" /> {st.recipientPhone}
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Pie de ganancia estimada del turno */}
                    <div className="rounded-xl bg-[#0F172A] text-white p-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="block text-[10px] text-slate-400">Pendiente por cobrar en efectivo</span>
                        <span className="font-mono font-bold text-amber-300 tabular-nums">
                          ₡{metrics.pendingCashCrc.toLocaleString()} CRC
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] text-slate-400">Ganancia turno</span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums">
                          ₡{activeDriver.earningsTodayCrc.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
