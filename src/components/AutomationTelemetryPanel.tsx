import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Gift,
  Loader2,
  Mail,
  MessageCircle,
  RefreshCw,
  Send,
  TriangleAlert,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildWhatsAppUrl } from '../lib/analytics';

export type BookingCategory = 'promocion' | 'trabajo_sin_promocion';
export type DeliveryStatus = 'enviado' | 'pendiente_config' | 'error';

interface AppointmentRow {
  id: string;
  refCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  company: string;
  projectType: string;
  modality: 'videollamada' | 'llamada' | 'presencial';
  dateIso: string;
  timeSlot: string;
  timeLabel: string;
  bookingCategory: BookingCategory;
  promoCode: string;
  promoTitle: string;
  notes: string;
  originSource: string;
  deviceType: string;
  emailStatus: DeliveryStatus;
  whatsappStatus: DeliveryStatus;
  status: 'agendada' | 'confirmada' | 'completada' | 'cancelada';
  createdAt?: Timestamp | null;
}

interface NotificationLogRow {
  id: string;
  kind: 'nueva_reunion' | 'resumen_diario_5pm' | 'prueba_manual';
  appointmentRef: string;
  bookingCategory: BookingCategory | 'resumen';
  channel: 'correo' | 'whatsapp';
  recipient: string;
  status: DeliveryStatus;
  detail: string;
  summaryText: string;
  createdAt?: Timestamp | null;
}

interface AutomationConfig {
  enabled: boolean;
  dailySummaryEnabled: boolean;
  dailySummaryTime: string;
  timezone: string;
  notifyEmail: string;
  notifyWhatsapp: string;
}

interface ServerStatus {
  emailConfigured: boolean;
  emailProvider: string;
  whatsappConfigured: boolean;
  whatsappProvider: string;
  cronSecretConfigured: boolean;
  lastDailyRunDateIso: string;
  trackedTodayCount: number;
  config: AutomationConfig;
}

interface AutomationTelemetryPanelProps {
  user: User;
  defaultEmail: string;
  defaultWhatsapp: string;
}

function formatTs(ts?: Timestamp | null): string {
  if (!ts) return 'Ahora';
  try {
    return ts.toDate().toLocaleString('es-CR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function statusPill(status: DeliveryStatus) {
  if (status === 'enviado') {
    return (
      <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-[#15803D]">
        <CheckCircle2 className="h-3 w-3" />
        Enviado
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold bg-rose-50 text-rose-700">
        <TriangleAlert className="h-3 w-3" />
        Error
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-800">
      <Clock className="h-3 w-3" />
      Pendiente config
    </span>
  );
}

function exportTelemetryCsv(rows: AppointmentRow[]) {
  const headers = [
    'Ref',
    'Fecha Cita',
    'Hora',
    'Clasificacion',
    'Codigo Promo',
    'Cliente',
    'Correo',
    'Telefono',
    'Empresa',
    'Proyecto',
    'Modalidad',
    'Origen',
    'Dispositivo',
    'Estado Correo',
    'Estado WhatsApp',
    'Estado Cita',
  ];
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.map(esc).join(','),
    ...rows.map((r) =>
      [
        r.refCode,
        r.dateIso,
        r.timeLabel,
        r.bookingCategory === 'promocion' ? 'Promoción' : 'Trabajo sin promoción',
        r.promoCode,
        r.clientName,
        r.clientEmail,
        r.clientPhone,
        r.company,
        r.projectType,
        r.modality,
        r.originSource,
        r.deviceType,
        r.emailStatus,
        r.whatsappStatus,
        r.status,
      ]
        .map(esc)
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `telemetria-reuniones-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AutomationTelemetryPanel({
  user,
  defaultEmail,
  defaultWhatsapp,
}: AutomationTelemetryPanelProps) {
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [logs, setLogs] = useState<NotificationLogRow[]>([]);
  const [catFilter, setCatFilter] = useState<'todas' | BookingCategory>('todas');
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [config, setConfig] = useState<AutomationConfig>({
    enabled: true,
    dailySummaryEnabled: true,
    dailySummaryTime: '17:00',
    timezone: 'America/Costa_Rica',
    notifyEmail: defaultEmail || 'bermanlopezparrales@gmail.com',
    notifyWhatsapp: defaultWhatsapp || '50670255586',
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState('');
  const [runningSummary, setRunningSummary] = useState(false);
  const [summaryFeedback, setSummaryFeedback] = useState('');

  useEffect(() => {
    const unsubAppts = onSnapshot(
      query(collection(db, 'appointments'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        setAppointments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppointmentRow, 'id'>) }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'appointments');
      }
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'notification_logs'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        setLogs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationLogRow, 'id'>) }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'notification_logs');
      }
    );

    const loadConfig = async () => {
      try {
        const snap = await getDoc(doc(db, 'site_settings', 'automation'));
        if (snap.exists()) {
          const d = snap.data();
          setConfig({
            enabled: typeof d.enabled === 'boolean' ? d.enabled : true,
            dailySummaryEnabled:
              typeof d.dailySummaryEnabled === 'boolean' ? d.dailySummaryEnabled : true,
            dailySummaryTime:
              typeof d.dailySummaryTime === 'string' && /^[0-2]\d:[0-5]\d$/.test(d.dailySummaryTime)
                ? d.dailySummaryTime
                : '17:00',
            timezone: typeof d.timezone === 'string' && d.timezone ? d.timezone : 'America/Costa_Rica',
            notifyEmail:
              typeof d.notifyEmail === 'string' && d.notifyEmail.includes('@')
                ? d.notifyEmail
                : defaultEmail,
            notifyWhatsapp:
              typeof d.notifyWhatsapp === 'string' && d.notifyWhatsapp.length >= 8
                ? d.notifyWhatsapp
                : defaultWhatsapp,
          });
        }
      } catch {
        // Fallback defaults remain active
      }
    };
    void loadConfig();

    return () => {
      unsubAppts();
      unsubLogs();
    };
  }, [defaultEmail, defaultWhatsapp]);

  const fetchServerStatus = async () => {
    setLoadingStatus(true);
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/automation/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        const data = (await resp.json()) as ServerStatus;
        setServerStatus(data);
      }
    } catch {
      // ignore offline
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void fetchServerStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid]);

  const metrics = useMemo(() => {
    const total = appointments.length;
    const promoCount = appointments.filter((a) => a.bookingCategory === 'promocion').length;
    const standardCount = appointments.filter((a) => a.bookingCategory === 'trabajo_sin_promocion').length;
    const promoPct = total > 0 ? Math.round((promoCount / total) * 100) : 0;

    const emailSent = logs.filter((l) => l.channel === 'correo' && l.status === 'enviado').length;
    const waSent = logs.filter((l) => l.channel === 'whatsapp' && l.status === 'enviado').length;
    const pendingLogs = logs.filter((l) => l.status === 'pendiente_config').length;
    const errorLogs = logs.filter((l) => l.status === 'error').length;

    const byDateMap = new Map<string, { fecha: string; promocion: number; sinPromocion: number }>();
    for (const a of appointments) {
      const key = a.dateIso.slice(5); // MM-DD
      const entry = byDateMap.get(key) || { fecha: key, promocion: 0, sinPromocion: 0 };
      if (a.bookingCategory === 'promocion') entry.promocion += 1;
      else entry.sinPromocion += 1;
      byDateMap.set(key, entry);
    }
    const chartData = Array.from(byDateMap.values()).sort((x, y) => x.fecha.localeCompare(y.fecha));

    return {
      total,
      promoCount,
      standardCount,
      promoPct,
      emailSent,
      waSent,
      pendingLogs,
      errorLogs,
      chartData,
    };
  }, [appointments, logs]);

  const filteredAppointments = useMemo(
    () =>
      appointments.filter((a) =>
        catFilter === 'todas' ? true : a.bookingCategory === catFilter
      ),
    [appointments, catFilter]
  );

  const todayIso = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: config.timezone || 'America/Costa_Rica',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [config.timezone]);

  const dailySummaryPreviewText = useMemo(() => {
    const todays = appointments.filter((a) => {
      const createdIso = a.createdAt ? a.createdAt.toDate().toISOString().slice(0, 10) : todayIso;
      return createdIso === todayIso || a.dateIso === todayIso;
    });
    const list = todays.length > 0 ? todays : appointments.slice(0, 10);
    const pCount = list.filter((a) => a.bookingCategory === 'promocion').length;
    const sCount = list.filter((a) => a.bookingCategory === 'trabajo_sin_promocion').length;
    const lines = [
      `*Resumen ${config.dailySummaryTime} — Berman Estudio Digital (${todayIso})*`,
      `Total reuniones: ${list.length} (${pCount} Promoción / ${sCount} Sin promoción)`,
      ...list.slice(0, 10).map((a) => {
        const tag = a.bookingCategory === 'promocion' ? 'PROMO' : 'SIN PROMO';
        return `• [${tag}] ${a.refCode} ${a.clientName} — ${a.dateIso} ${a.timeLabel} (${a.projectType})`;
      }),
    ];
    return lines.join('\n');
  }, [appointments, config.dailySummaryTime, todayIso]);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigMsg('');
    const next: AutomationConfig = {
      enabled: Boolean(config.enabled),
      dailySummaryEnabled: Boolean(config.dailySummaryEnabled),
      dailySummaryTime: /^[0-2]\d:[0-5]\d$/.test(config.dailySummaryTime)
        ? config.dailySummaryTime
        : '17:00',
      timezone: config.timezone.trim().slice(0, 64) || 'America/Costa_Rica',
      notifyEmail: config.notifyEmail.trim().slice(0, 160),
      notifyWhatsapp: config.notifyWhatsapp.replace(/\D/g, '').slice(0, 24) || '50670255586',
    };

    try {
      await setDoc(doc(db, 'site_settings', 'automation'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      const token = await user.getIdToken();
      await fetch('/api/automation/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(next),
      });
      setConfig(next);
      setConfigMsg('Configuración guardada y aplicada al programador diario.');
      void fetchServerStatus();
    } catch (err) {
      setConfigMsg('No se pudo guardar la configuración.');
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/automation');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRunSummaryNow = async () => {
    setRunningSummary(true);
    setSummaryFeedback('');
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/automation/daily-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          dateIso: todayIso,
          bookings: appointments.slice(0, 80).map((a) => ({
            refCode: a.refCode,
            clientName: a.clientName,
            clientEmail: a.clientEmail,
            clientPhone: a.clientPhone,
            company: a.company,
            projectType: a.projectType,
            modality: a.modality,
            dateIso: a.dateIso,
            timeSlot: a.timeSlot,
            timeLabel: a.timeLabel,
            bookingCategory: a.bookingCategory,
            promoCode: a.promoCode,
            promoTitle: a.promoTitle,
            notes: a.notes,
            originSource: a.originSource,
            deviceType: a.deviceType,
          })),
        }),
      });
      if (!resp.ok) {
        setSummaryFeedback('No se pudo ejecutar el resumen en el servidor.');
        return;
      }
      const data = (await resp.json()) as {
        record: {
          id: string;
          totalMeetings: number;
          promoCount: number;
          standardCount: number;
          summaryText: string;
          recipientEmail: string;
          recipientWhatsapp: string;
          email: { status: DeliveryStatus; detail: string };
          whatsapp: { status: DeliveryStatus; detail: string };
        };
      };
      const rec = data.record;
      await Promise.all([
        addDoc(collection(db, 'notification_logs'), {
          kind: 'resumen_diario_5pm',
          appointmentRef: rec.id.slice(0, 48),
          bookingCategory: 'resumen',
          channel: 'correo',
          recipient: rec.recipientEmail.slice(0, 160),
          status: rec.email.status,
          detail: rec.email.detail.slice(0, 240),
          summaryText: rec.summaryText.slice(0, 1180),
          createdAt: serverTimestamp(),
        }),
        addDoc(collection(db, 'notification_logs'), {
          kind: 'resumen_diario_5pm',
          appointmentRef: rec.id.slice(0, 48),
          bookingCategory: 'resumen',
          channel: 'whatsapp',
          recipient: rec.recipientWhatsapp.slice(0, 160),
          status: rec.whatsapp.status,
          detail: rec.whatsapp.detail.slice(0, 240),
          summaryText: rec.summaryText.slice(0, 1180),
          createdAt: serverTimestamp(),
        }),
      ]);
      setSummaryFeedback(
        `Resumen generado (${rec.totalMeetings} reuniones: ${rec.promoCount} promo / ${rec.standardCount} sin promo). Correo: ${rec.email.status} · WhatsApp: ${rec.whatsapp.status}.`
      );
      void fetchServerStatus();
    } catch (err) {
      setSummaryFeedback('Error al ejecutar el resumen diario.');
      console.error(err);
    } finally {
      setRunningSummary(false);
    }
  };

  const handleRecategorize = async (id: string, nextCat: BookingCategory) => {
    try {
      await updateDoc(doc(db, 'appointments', id), {
        bookingCategory: nextCat,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `appointments/${id}`);
    }
  };

  const handleUpdateStatus = async (id: string, status: AppointmentRow['status']) => {
    try {
      await updateDoc(doc(db, 'appointments', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `appointments/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPIs de telemetría */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Reuniones registradas</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">Total catalogado</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5">
          <p className="text-xs text-amber-800 inline-flex items-center gap-1">
            <Gift className="h-3.5 w-3.5" />
            Promoción
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-amber-900 tabular-nums">
            {metrics.promoCount}
          </p>
          <p className="mt-1 text-xs text-amber-800 font-mono tabular-nums">
            {metrics.promoPct}% del total
          </p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-5">
          <p className="text-xs text-[#1D4ED8] inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Trabajo sin promoción
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.standardCount}
          </p>
          <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
            {metrics.total > 0 ? 100 - metrics.promoPct : 0}% del total
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Alertas enviadas (Correo / WA)</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.emailSent} / {metrics.waSent}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {metrics.pendingLogs} pendientes config · {metrics.errorLogs} errores
          </p>
        </div>
      </div>

      {/* Estado de canales + resumen diario 5:00 pm */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-900">
              <Bell className="h-4 w-4 text-[#1D4ED8]" />
              <h2 className="text-sm font-semibold">Automatización diaria ({config.dailySummaryTime} CR)</h2>
            </div>
            <button
              type="button"
              onClick={() => void fetchServerStatus()}
              disabled={loadingStatus}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1D4ED8]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
              <span>Actualizar estado</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-[#F6F8FB] p-3.5 text-xs">
              <p className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#1D4ED8]" />
                Correo automático
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-600">
                {serverStatus?.emailProvider || 'Verificando...'}
              </p>
              <p className={`mt-1 text-[11px] font-medium ${serverStatus?.emailConfigured ? 'text-[#15803D]' : 'text-amber-700'}`}>
                {serverStatus?.emailConfigured
                  ? 'Listo para envío automático'
                  : 'Pendiente: agrega RESEND_API_KEY o SMTP en Secrets'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F6F8FB] p-3.5 text-xs">
              <p className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-[#15803D]" />
                WhatsApp automático
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-600">
                {serverStatus?.whatsappProvider || 'Verificando...'}
              </p>
              <p className={`mt-1 text-[11px] font-medium ${serverStatus?.whatsappConfigured ? 'text-[#15803D]' : 'text-amber-700'}`}>
                {serverStatus?.whatsappConfigured
                  ? 'Listo para envío automático'
                  : 'Pendiente: agrega Meta Cloud API o Twilio en Secrets'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void handleRunSummaryNow()}
              disabled={runningSummary}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {runningSummary ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span>Ejecutar resumen 5:00 pm ahora</span>
            </button>

            <a
              href={buildWhatsAppUrl(config.notifyWhatsapp, dailySummaryPreviewText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Enviar resumen por WA</span>
            </a>

            <a
              href={`mailto:${encodeURIComponent(config.notifyEmail)}?subject=${encodeURIComponent(`Resumen diario ${config.dailySummaryTime} (${todayIso})`)}&body=${encodeURIComponent(dailySummaryPreviewText)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Enviar por correo</span>
            </a>
          </div>

          {summaryFeedback && (
            <p className="text-xs font-medium text-[#1D4ED8]">{summaryFeedback}</p>
          )}
          <p className="text-[11px] text-slate-500">
            El servidor revisa la hora cada 30 s en <span className="font-mono">{config.timezone}</span>. Para garantizar el disparo aunque la app entre en reposo, puedes programar un cron externo hacia <span className="font-mono">POST /api/automation/daily-summary</span> con <span className="font-mono">AUTOMATION_CRON_SECRET</span>.
          </p>
        </div>

        {/* Configuración de destinatarios y hora */}
        <form
          onSubmit={(e) => void handleSaveConfig(e)}
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-3.5"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Destinatarios y horario
          </h3>

          <div className="flex flex-wrap gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
              />
              <span>Alertas instantáneas</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.dailySummaryEnabled}
                onChange={(e) => setConfig((c) => ({ ...c, dailySummaryEnabled: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
              />
              <span>Resumen diario</span>
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Correo de destino
            </label>
            <input
              type="email"
              required
              value={config.notifyEmail}
              onChange={(e) => setConfig((c) => ({ ...c, notifyEmail: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                WhatsApp (sin +)
              </label>
              <input
                type="text"
                required
                value={config.notifyWhatsapp}
                onChange={(e) => setConfig((c) => ({ ...c, notifyWhatsapp: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Hora resumen (24h)
              </label>
              <input
                type="time"
                required
                value={config.dailySummaryTime}
                onChange={(e) => setConfig((c) => ({ ...c, dailySummaryTime: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          {configMsg && <p className="text-xs font-medium text-[#15803D]">{configMsg}</p>}

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {savingConfig && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Guardar configuración</span>
          </button>
        </form>
      </div>

      {/* Gráfico Promoción vs Trabajo sin promoción */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Tendencia de reuniones: Promoción vs. Trabajo sin promoción
          </h3>
          <button
            type="button"
            onClick={() => exportTelemetryCsv(filteredAppointments)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>
        {metrics.chartData.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-500">
            Aún no hay reuniones registradas en la telemetría.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="fecha" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="promocion" name="Promoción" fill="#D97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sinPromocion" name="Sin promoción" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Tabla de reuniones con recatalogación */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Reuniones agendadas ({filteredAppointments.length})
          </h3>
          <div className="flex gap-1.5">
            {(
              [
                ['todas', 'Todas'],
                ['promocion', 'Promoción'],
                ['trabajo_sin_promocion', 'Sin promoción'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCatFilter(id)}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  catFilter === id
                    ? 'bg-[#0B1220] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Cliente / Ref</th>
                <th className="px-4 py-2.5 font-medium">Clasificación</th>
                <th className="px-4 py-2.5 font-medium">Fecha y proyecto</th>
                <th className="px-4 py-2.5 font-medium">Alertas (Correo / WA)</th>
                <th className="px-4 py-2.5 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Sin reuniones para este filtro.
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{a.clientName}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {a.refCode} · {a.clientPhone || a.clientEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={a.bookingCategory}
                        onChange={(e) =>
                          void handleRecategorize(a.id, e.target.value as BookingCategory)
                        }
                        className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                          a.bookingCategory === 'promocion'
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-blue-200 bg-blue-50 text-[#1D4ED8]'
                        }`}
                      >
                        <option value="promocion">Promoción</option>
                        <option value="trabajo_sin_promocion">Trabajo sin promoción</option>
                      </select>
                      {a.promoCode && a.bookingCategory === 'promocion' && (
                        <p className="mt-0.5 font-mono text-[10px] text-amber-700">{a.promoCode}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{a.dateIso} · {a.timeLabel}</p>
                      <p className="text-[11px] text-slate-500 max-w-[220px] truncate">{a.projectType}</p>
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Mail className="h-3 w-3 text-slate-400" />
                        {statusPill(a.emailStatus)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MessageCircle className="h-3 w-3 text-slate-400" />
                        {statusPill(a.whatsappStatus)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={a.status}
                        onChange={(e) =>
                          void handleUpdateStatus(a.id, e.target.value as AppointmentRow['status'])
                        }
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                      >
                        <option value="agendada">Agendada</option>
                        <option value="confirmada">Confirmada</option>
                        <option value="completada">Completada</option>
                        <option value="cancelada">Cancelada</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historial de telemetría de notificaciones */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Registro de telemetría de notificaciones ({logs.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Fecha</th>
                <th className="px-4 py-2.5 font-medium">Evento</th>
                <th className="px-4 py-2.5 font-medium">Canal / Destino</th>
                <th className="px-4 py-2.5 font-medium">Estado</th>
                <th className="px-4 py-2.5 font-medium">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Sin eventos registrados aún.
                  </td>
                </tr>
              ) : (
                logs.slice(0, 40).map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {formatTs(l.createdAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-semibold text-slate-800">
                        {l.kind === 'resumen_diario_5pm'
                          ? 'Resumen 5:00 pm'
                          : l.kind === 'prueba_manual'
                            ? 'Prueba manual'
                            : 'Nueva reunión'}
                      </span>
                      <p className="font-mono text-[10px] text-slate-500">
                        {l.appointmentRef} · {l.bookingCategory === 'promocion' ? 'Promo' : l.bookingCategory === 'resumen' ? 'Resumen' : 'Sin promo'}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="capitalize font-medium text-slate-700">{l.channel}</span>
                      <p className="font-mono text-[10px] text-slate-500 truncate max-w-[170px]">{l.recipient}</p>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{statusPill(l.status)}</td>
                    <td className="px-4 py-2.5 text-[11px] text-slate-600 max-w-[260px] truncate" title={l.detail}>
                      {l.detail}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
