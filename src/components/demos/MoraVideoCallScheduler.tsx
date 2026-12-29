import { useMemo, useState, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Loader2,
  MapPin,
  MessageCircle,
  Sparkles,
  Video,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { buildWhatsAppUrl, getAnalyticsContext, trackEvent } from '../../lib/analytics';

export interface MoraPrefillData {
  location?: string;
  projectScale?: string;
  budgetRange?: string;
  funnelTag?: string;
  notes?: string;
}

interface MoraVideoCallSchedulerProps {
  isMobile: boolean;
  whatsappNumber: string;
  prefill?: MoraPrefillData;
  onOpenAssistant: () => void;
  onBackToWorks: () => void;
}

const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const TIME_SLOTS = [
  { id: '09:00', label: '09:00 a.m.', note: 'Hora Costa Rica' },
  { id: '10:30', label: '10:30 a.m.', note: 'Hora Costa Rica' },
  { id: '13:30', label: '01:30 p.m.', note: 'Hora Costa Rica' },
  { id: '15:00', label: '03:00 p.m.', note: 'Hora Costa Rica' },
  { id: '16:30', label: '04:30 p.m.', note: 'Hora Costa Rica' },
];

const PROJECT_SCALES = [
  'Residencia nueva (250 – 500 m²)',
  'Residencia de lujo (+500 m²)',
  'Proyecto de hospitalidad / hotel boutique',
  'Remodelación e interiorismo corporativo',
  'Asesoría y análisis previo de terreno',
];

const BUDGET_RANGES = [
  'Por definir en la videollamada',
  '$120k – $250k USD',
  '$250k – $500k USD',
  '$500k – $800k USD',
  '+$800k USD',
];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getNextAvailableDate(): Date {
  const d = startOfDay(new Date());
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1); // Skip Sunday
  return d;
}

function formatDateLongEs(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('es-CR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function downloadIcsInvite(params: {
  refCode: string;
  isoDate: string;
  time24: string;
  clientName: string;
  modalityLabel: string;
  projectScale: string;
  location: string;
}) {
  const [y, m, d] = params.isoDate.split('-');
  const [hh, mm] = params.time24.split(':');
  const dtStart = `${y}${m}${d}T${hh}${mm}00`;
  const endHour = String((Number(hh) + (Number(mm) >= 15 ? 1 : 0)) % 24).padStart(2, '0');
  const endMin = String((Number(mm) + 45) % 60).padStart(2, '0');
  const dtEnd = `${y}${m}${d}T${endHour}${endMin}00`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Estudio Mora & Asociados//Agendamiento//ES',
    'BEGIN:VEVENT',
    `UID:${params.refCode}@estudiomora.cr`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:Videollamada sin costo — Estudio Mora & Asociados (${params.refCode})`,
    `DESCRIPTION:Sesión inicial de 45 min para iniciar cotización de ${params.projectScale} (${params.location}). Modalidad: ${params.modalityLabel}. Cliente: ${params.clientName}.`,
    `LOCATION:${params.modalityLabel}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cita-estudio-mora-${params.refCode.toLowerCase()}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function MoraVideoCallScheduler({
  isMobile,
  whatsappNumber,
  prefill,
  onOpenAssistant,
  onBackToWorks,
}: MoraVideoCallSchedulerProps) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const initialDate = useMemo(() => getNextAvailableDate(), []);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(toIsoDate(initialDate));
  const [selectedSlot, setSelectedSlot] = useState<string>(TIME_SLOTS[1].id);
  const [modality, setModality] = useState<'videollamada' | 'presencial'>('videollamada');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [lotLocation, setLotLocation] = useState(prefill?.location || '');
  const [projectScale, setProjectScale] = useState(
    prefill?.projectScale && PROJECT_SCALES.includes(prefill.projectScale)
      ? prefill.projectScale
      : PROJECT_SCALES[0]
  );
  const [budgetRange, setBudgetRange] = useState(
    prefill?.budgetRange && BUDGET_RANGES.includes(prefill.budgetRange)
      ? prefill.budgetRange
      : BUDGET_RANGES[0]
  );
  const [notes, setNotes] = useState(prefill?.notes || '');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number; disabled: boolean } | null> = [];

    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dt = new Date(viewYear, viewMonth, day);
      const isPast = dt < today;
      const isSunday = dt.getDay() === 0;
      cells.push({
        iso: toIsoDate(dt),
        day,
        disabled: isPast || isSunday,
      });
    }
    return cells;
  }, [viewYear, viewMonth, today]);

  const goPrevMonth = () => {
    if (viewYear === today.getFullYear() && viewMonth === today.getMonth()) return;
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const slotLabel = TIME_SLOTS.find((s) => s.id === selectedSlot)?.label || selectedSlot;
  const modalityLabel =
    modality === 'videollamada'
      ? 'Videollamada sin costo (Google Meet / Zoom)'
      : 'Reunión presencial (Estudio Escalante)';

  const waDirectUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Hola Estudio Mora & Asociados, quiero agendar una videollamada inicial sin costo para cotizar un proyecto (${projectScale}${lotLocation ? ` en ${lotLocation}` : ''}). Fecha sugerida: ${formatDateLongEs(selectedIsoDate)} a las ${slotLabel}.`
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = clientName.trim();
    const cleanEmail = clientEmail.trim();
    const cleanPhone = clientPhone.trim();

    if (cleanName.length < 2) {
      setErrorMsg('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Por favor ingresa un correo electrónico válido.');
      return;
    }

    setSubmitting(true);
    const refCode = `MORA-${Math.floor(1000 + Math.random() * 8999)}`;
    const { sessionId, meta } = getAnalyticsContext();
    const funnelLabel = prefill?.funnelTag || 'Calificado · Videollamada agendada';

    const messageBody = [
      `Reserva ${refCode} — ${modalityLabel}`,
      `Fecha y hora: ${formatDateLongEs(selectedIsoDate)} · ${slotLabel} (CR)`,
      `Tipo de proyecto: ${projectScale}`,
      `Ubicación / lote: ${lotLocation.trim() || 'Por definir'}`,
      `Presupuesto estimado: ${budgetRange}`,
      `Embudo de ventas: ${funnelLabel}`,
      notes.trim() ? `Notas: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')
      .slice(0, 1200);

    try {
      await addDoc(collection(db, 'leads'), {
        name: cleanName.slice(0, 120),
        email: cleanEmail.slice(0, 160),
        phone: cleanPhone.slice(0, 40),
        company: `Estudio Mora · ${funnelLabel}`.slice(0, 120),
        serviceInterest: `${modality === 'videollamada' ? 'Videollamada gratis' : 'Cita estudio'} · ${projectScale}`.slice(0, 120),
        message: messageBody,
        source: `${meta.source} · ${meta.deviceType} · Mora Agenda`.slice(0, 80),
        sessionId,
        status: 'nuevo',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      void trackEvent(
        'lead_submit',
        `Mora Videollamada ${refCode} (${meta.deviceType}): ${projectScale.slice(0, 50)}`
      );
      setConfirmedRef(refCode);
    } catch {
      setErrorMsg('No se pudo registrar en el CRM en este momento. Confirmemos tu espacio por WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedRef) {
    const confirmWaUrl = buildWhatsAppUrl(
      whatsappNumber,
      `Hola Arq. Diego Mora, agendé mi ${modalityLabel} (${confirmedRef}) para el ${formatDateLongEs(selectedIsoDate)} a las ${slotLabel}. Soy ${clientName}, proyecto: ${projectScale} en ${lotLocation || 'por confirmar'} (Presupuesto ref.: ${budgetRange}).`
    );

    return (
      <div className="p-5 max-w-2xl mx-auto py-10">
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
              <Check className="h-6 w-6" />
            </span>
            <div>
              <p className="font-mono text-xs font-semibold text-[#15803D]">
                Lead capturado en CRM · {confirmedRef}
              </p>
              <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-stone-900">
                Tu videollamada sin costo está agendada
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-stone-600">
                Gracias, <strong>{clientName}</strong>. Hemos registrado tus datos y te enviaremos el enlace de acceso a{' '}
                <strong className="font-mono">{clientEmail}</strong>.
              </p>
            </div>
          </div>

          <div className={`grid gap-3 rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 text-xs ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div>
              <p className="text-stone-500">Fecha y hora (Costa Rica)</p>
              <p className="mt-0.5 font-semibold text-stone-900 capitalize">
                {formatDateLongEs(selectedIsoDate)} · {slotLabel}
              </p>
            </div>
            <div>
              <p className="text-stone-500">Modalidad</p>
              <p className="mt-0.5 font-semibold text-stone-900">{modalityLabel}</p>
            </div>
            <div>
              <p className="text-stone-500">Proyecto a cotizar</p>
              <p className="mt-0.5 font-semibold text-stone-900">{projectScale}</p>
            </div>
            <div>
              <p className="text-stone-500">Inversión referencial</p>
              <p className="mt-0.5 font-mono font-semibold text-stone-900">{budgetRange}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href={confirmWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void trackEvent('whatsapp_click', `Mora Confirmación ${confirmedRef}`, 'whatsappClicks')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Confirmar por WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() =>
                downloadIcsInvite({
                  refCode: confirmedRef,
                  isoDate: selectedIsoDate,
                  time24: selectedSlot,
                  clientName,
                  modalityLabel,
                  projectScale,
                  location: lotLocation || 'Costa Rica',
                })
              }
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Guardar en calendario (.ics)</span>
            </button>

            <button
              type="button"
              onClick={onBackToWorks}
              className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-700"
            >
              <span>Volver a obras</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`p-5 ${isMobile ? 'space-y-5' : 'max-w-5xl mx-auto py-8 space-y-6'}`}>
      {/* Banner CTA principal: Videollamada sin costo */}
      <div className="rounded-2xl bg-stone-900 text-white p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
            <Video className="h-3.5 w-3.5" />
            Sesión exploratoria gratuita · 45 minutos
          </p>
          <h2 className={`mt-1.5 font-display font-bold tracking-tight ${isMobile ? 'text-xl' : 'text-3xl'}`}>
            Agenda tu videollamada sin costo para iniciar tu cotización
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-stone-300 leading-relaxed">
            Revisamos tu terreno, programa arquitectónico, estilo de referencia y presupuesto estimado en una sesión directa con el equipo de Estudio Mora & Asociados.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={waDirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void trackEvent('whatsapp_click', 'Mora Agenda CTA WhatsApp', 'whatsappClicks')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp directo</span>
          </a>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Asistente Gemini 24/7</span>
          </button>
        </div>
      </div>

      {/* Grid: Calendario interactivo + Formulario de captura de leads */}
      <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-start'}`}>
        {/* Columna izquierda: Calendario y horarios */}
        <div className={`${isMobile ? '' : 'col-span-6'} rounded-2xl border border-stone-200 bg-white p-5 space-y-5`}>
          <div>
            <p className="text-xs font-semibold text-stone-500">1. Elige modalidad</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModality('videollamada')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  modality === 'videollamada'
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <Video className="h-3.5 w-3.5" />
                <span>Videollamada gratis</span>
              </button>
              <button
                type="button"
                onClick={() => setModality('presencial')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  modality === 'presencial'
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Estudio Escalante</span>
              </button>
            </div>
          </div>

          {/* Selector de fecha mensual */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-700" />
                2. Selecciona una fecha disponible
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Mes anterior"
                  className="h-7 w-7 rounded-md border border-stone-200 inline-flex items-center justify-center text-stone-600 hover:bg-stone-100"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-bold text-stone-900 min-w-[110px] text-center">
                  {MONTH_NAMES_ES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="Mes siguiente"
                  className="h-7 w-7 rounded-md border border-stone-200 inline-flex items-center justify-center text-stone-600 hover:bg-stone-100"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-stone-400 mb-1.5">
              {WEEKDAYS_SHORT.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;
                const isSelected = cell.iso === selectedIsoDate;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={cell.disabled}
                    onClick={() => setSelectedIsoDate(cell.iso)}
                    className={`h-9 rounded-lg font-mono text-xs font-semibold tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-stone-900 text-white'
                        : cell.disabled
                          ? 'text-stone-300 cursor-not-allowed'
                          : 'text-stone-800 hover:bg-amber-50 hover:text-amber-800 border border-transparent hover:border-amber-200'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selector de horario */}
          <div>
            <p className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1.5 mb-2.5">
              <Clock className="h-3.5 w-3.5 text-amber-700" />
              3. Hora disponible (UTC-6 Costa Rica)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TIME_SLOTS.map((slot) => {
                const active = selectedSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSelectedSlot(slot.id)}
                    className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-amber-700 bg-amber-50 text-amber-900'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Columna derecha: Captura de Lead integrada al CRM */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className={`${isMobile ? '' : 'col-span-6'} rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4`}
        >
          <div>
            <p className="text-xs font-semibold text-amber-700">
              4. Completa tus datos para confirmar la sesión gratuita
            </p>
            <h3 className="mt-0.5 text-base font-bold text-stone-900">
              {formatDateLongEs(selectedIsoDate)} · {slotLabel}
            </h3>
            {prefill?.funnelTag && (
              <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                Clasificación Gemini importada: {prefill.funnelTag}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Nombre completo *
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ej. Andrés Morales"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm focus:border-stone-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Correo electrónico *
              </label>
              <input
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="correo@tuempresa.com"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm focus:border-stone-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                WhatsApp / Teléfono
              </label>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+506 8888 0000"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm focus:border-stone-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Ubicación del lote o proyecto *
              </label>
              <input
                type="text"
                required
                value={lotLocation}
                onChange={(e) => setLotLocation(e.target.value)}
                placeholder="Ej. Santa Ana, Nosara, Escazú"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm focus:border-stone-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Tipo de proyecto
              </label>
              <select
                value={projectScale}
                onChange={(e) => setProjectScale(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm bg-white focus:border-stone-900 focus:outline-none"
              >
                {PROJECT_SCALES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                Presupuesto de obra estimado
              </label>
              <select
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm bg-white focus:border-stone-900 focus:outline-none"
              >
                {BUDGET_RANGES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-stone-600 mb-1">
              ¿Qué te gustaría lograr? (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Casa en ladera de 3 habitaciones, piscina infinita y vista al valle..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm focus:border-stone-900 focus:outline-none"
            />
          </div>

          {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-amber-800 transition-colors disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
              <span>Confirmar videollamada sin costo</span>
            </button>
            <p className="text-center text-[11px] text-stone-500">
              Sin compromiso · Tus datos se guardan automáticamente en el CRM para preparar tu cotización.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
