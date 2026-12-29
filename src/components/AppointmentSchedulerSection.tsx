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
  where,
} from 'firebase/firestore';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Gift,
  Loader2,
  MailCheck,
  MapPin,
  MessageCircle,
  Phone,
  Video,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { buildWhatsAppUrl, getAnalyticsContext, trackEvent } from '../lib/analytics';
import { buildGoogleCalendarUrl } from '../lib/siteContent';
import { UI_COPY, useLanguage } from '../lib/i18n';
import { SCHEDULER_COPY, SCHEDULER_PROJECT_OPTIONS_EN } from '../lib/i18nDeep';
import {
  SCHEDULE_TIME_SLOTS,
  slotDocId,
  type AvailabilitySettings,
} from '../lib/siteCatalog';
import type { PromoSettings } from '../lib/siteData';
import { PromoBanner } from './PromoBanner';
import { ScrollReveal } from './ScrollReveal';

interface AppointmentSchedulerSectionProps {
  promo: PromoSettings;
  availability: AvailabilitySettings;
  applyPromoSignal: number;
  whatsappNumber: string;
  contactEmail: string;
  onOpenPrivacy?: () => void;
}

type MeetingModality = 'videollamada' | 'llamada' | 'presencial';

const PROJECT_OPTIONS = [
  'Página web sencilla con WhatsApp',
  'Sitio interactivo 3D / Drone',
  'Portal de bienes raíces + CRM',
  'Tienda digital (E-commerce)',
  'Aplicación empresarial + CRM + IA',
  'Mantenimiento y mejoras web',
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

function isDateUnavailable(d: Date, availability: AvailabilitySettings): boolean {
  const iso = toIsoDate(d);
  if (availability.blockedWeekdays.includes(d.getDay())) return true;
  if (availability.blockedDates.includes(iso)) return true;
  return false;
}

function getNextAvailableDate(availability: AvailabilitySettings): Date {
  const d = startOfDay(new Date());
  d.setDate(d.getDate() + 1);
  for (let i = 0; i < 60; i += 1) {
    if (!isDateUnavailable(d, availability)) return d;
    d.setDate(d.getDate() + 1);
  }
  return d;
}

function formatDateLong(isoDate: string, isEn: boolean): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString(isEn ? 'en-US' : 'es-CR', {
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
  projectType: string;
  promoLabel?: string;
  isEn: boolean;
}) {
  const [y, m, d] = params.isoDate.split('-');
  const [hh, mm] = params.time24.split(':');
  const dtStart = `${y}${m}${d}T${hh}${mm}00`;
  const endTotalMin = Number(hh) * 60 + Number(mm) + 45;
  const endHour = String(Math.floor(endTotalMin / 60) % 24).padStart(2, '0');
  const endMin = String(endTotalMin % 60).padStart(2, '0');
  const dtEnd = `${y}${m}${d}T${endHour}${endMin}00`;

  const descriptionParts = params.isEn
    ? [
        `45-minute discovery call with Berman Estudio Digital for your project: ${params.projectType}.`,
        `Format: ${params.modalityLabel}.`,
        `Client: ${params.clientName}.`,
        params.promoLabel ? `Applied promotion: ${params.promoLabel}.` : '',
      ].filter(Boolean)
    : [
        `Reunión de 45 minutos con Berman Estudio Digital para definir tu proyecto: ${params.projectType}.`,
        `Modalidad: ${params.modalityLabel}.`,
        `Cliente: ${params.clientName}.`,
        params.promoLabel ? `Promoción aplicada: ${params.promoLabel}.` : '',
      ].filter(Boolean);

  const summary = params.isEn
    ? `Project meeting — Berman Estudio Digital (${params.refCode})`
    : `Cita de proyecto — Berman Estudio Digital (${params.refCode})`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Berman Estudio Digital//Agenda Citas//ES',
    'BEGIN:VEVENT',
    `UID:${params.refCode}@bermanestudiodigital.com`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${descriptionParts.join(' ')}`,
    `LOCATION:${params.modalityLabel}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cita-berman-estudio-${params.refCode.toLowerCase()}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AppointmentSchedulerSection({
  promo,
  availability,
  applyPromoSignal,
  whatsappNumber,
  contactEmail,
  onOpenPrivacy,
}: AppointmentSchedulerSectionProps) {
  const { lang } = useLanguage();
  const copy = UI_COPY[lang].scheduler;
  const t = SCHEDULER_COPY[lang];
  const isEn = lang === 'en';
  const today = useMemo(() => startOfDay(new Date()), []);
  const todayIso = useMemo(() => toIsoDate(today), [today]);
  const initialDate = useMemo(() => getNextAvailableDate(availability), [availability]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(toIsoDate(initialDate));
  const [selectedSlot, setSelectedSlot] = useState<string>(SCHEDULE_TIME_SLOTS[1].id);
  const [modality, setModality] = useState<MeetingModality>('videollamada');
  const [bookedSlotIds, setBookedSlotIds] = useState<Set<string>>(() => new Set());

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [projectType, setProjectType] = useState(PROJECT_OPTIONS[0]);
  const [notes, setNotes] = useState('');
  const [claimPromo, setClaimPromo] = useState(promo.active);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [confirmedClientEmailStatus, setConfirmedClientEmailStatus] = useState<
    'enviado' | 'pendiente_config' | 'error'
  >('pendiente_config');
  const [confirmedCategory, setConfirmedCategory] = useState<
    'promocion' | 'trabajo_sin_promocion'
  >('trabajo_sin_promocion');

  // Suscripción en tiempo real a marcadores públicos de horarios ocupados (sin datos personales)
  useEffect(() => {
    const q = query(
      collection(db, 'booked_slots'),
      where('dateIso', '>=', todayIso),
      orderBy('dateIso', 'asc'),
      limit(200)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next = new Set<string>();
        snap.forEach((docSnap) => next.add(docSnap.id));
        setBookedSlotIds(next);
      },
      () => {
        // Fallback silencioso si la consulta no está disponible temporalmente
      }
    );
    return unsub;
  }, [todayIso]);

  // Si admin bloqueó la fecha seleccionada actualmente, mover al siguiente día disponible
  useEffect(() => {
    const [y, m, d] = selectedIsoDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    if (dt < today || isDateUnavailable(dt, availability)) {
      const nextDate = getNextAvailableDate(availability);
      setSelectedIsoDate(toIsoDate(nextDate));
      setViewYear(nextDate.getFullYear());
      setViewMonth(nextDate.getMonth());
    }
  }, [availability, selectedIsoDate, today]);

  // Determinar disponibilidad por horario para la fecha seleccionada
  const slotsStatus = useMemo(() => {
    return SCHEDULE_TIME_SLOTS.map((slot) => {
      const isDisabledByAdmin = availability.disabledSlots.includes(slot.id);
      const isBooked = bookedSlotIds.has(slotDocId(selectedIsoDate, slot.id));
      return {
        id: slot.id,
        label: isEn ? slot.labelEn : slot.labelEs,
        isDisabledByAdmin,
        isBooked,
        unavailable: isDisabledByAdmin || isBooked,
      };
    });
  }, [availability.disabledSlots, bookedSlotIds, isEn, selectedIsoDate]);

  const hasAvailableSlot = slotsStatus.some((s) => !s.unavailable);

  // Seleccionar automáticamente el primer horario libre si el actual queda ocupado/bloqueado
  useEffect(() => {
    const current = slotsStatus.find((s) => s.id === selectedSlot);
    if (!current || current.unavailable) {
      const firstOpen = slotsStatus.find((s) => !s.unavailable);
      if (firstOpen) {
        setSelectedSlot(firstOpen.id);
      }
    }
  }, [selectedSlot, slotsStatus]);

  useEffect(() => {
    if (applyPromoSignal > 0 && promo.active) {
      setClaimPromo(true);
    }
  }, [applyPromoSignal, promo.active]);

  useEffect(() => {
    if (!promo.active) {
      setClaimPromo(false);
    }
  }, [promo.active]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number; disabled: boolean } | null> = [];

    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dt = new Date(viewYear, viewMonth, day);
      const isPast = dt < today;
      const isBlocked = isDateUnavailable(dt, availability);
      cells.push({
        iso: toIsoDate(dt),
        day,
        disabled: isPast || isBlocked,
      });
    }
    return cells;
  }, [availability, today, viewMonth, viewYear]);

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

  const selectedSlotObj =
    slotsStatus.find((s) => s.id === selectedSlot) || slotsStatus[0];
  const slotLabel = selectedSlotObj?.label || selectedSlot;
  const projectLabelDisplay = isEn
    ? SCHEDULER_PROJECT_OPTIONS_EN[projectType] || projectType
    : projectType;

  const modalityLabel =
    modality === 'videollamada'
      ? t.modVideoLong
      : modality === 'llamada'
        ? t.modCallLong
        : t.modInPersonLong;

  const appliedPromoSummary =
    promo.active && claimPromo
      ? `${promo.badge}${promo.promoCode ? ` · ${isEn ? 'Code' : 'Código'} ${promo.promoCode}` : ''}`
      : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setErrorMsg(t.nameErr);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(t.emailErr);
      return;
    }
    if (!hasAvailableSlot || selectedSlotObj?.unavailable) {
      setErrorMsg(t.slotTakenErr);
      return;
    }

    setSubmitting(true);
    const refCode = `BER-${Math.floor(1000 + Math.random() * 8999)}`;
    const { sessionId, meta } = getAnalyticsContext();
    const bookingCategory: 'promocion' | 'trabajo_sin_promocion' =
      promo.active && claimPromo ? 'promocion' : 'trabajo_sin_promocion';
    const categoryText =
      bookingCategory === 'promocion'
        ? isEn ? 'Promotion' : 'Promoción'
        : isEn ? 'Standard inquiry' : 'Trabajo sin promoción';

    const messageBody = [
      `Cita ${refCode} [${categoryText}] — ${modalityLabel}`,
      `Fecha y hora: ${formatDateLong(selectedIsoDate, isEn)} · ${slotLabel} (CR)`,
      `Proyecto de interés: ${projectLabelDisplay}`,
      appliedPromoSummary
        ? `Promoción aplicada: ${appliedPromoSummary} (${promo.title})`
        : 'Modalidad comercial: Trabajo regular sin promoción',
      notes.trim() ? `Resumen: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')
      .slice(0, 1200);

    try {
      // 1. Verificar y apartar atómicamente el marcador público de horario (evita reservas dobles)
      const markerId = slotDocId(selectedIsoDate, selectedSlot);
      const markerRef = doc(db, 'booked_slots', markerId);
      const existingMarker = await getDoc(markerRef);
      if (existingMarker.exists()) {
        setErrorMsg(t.slotTakenErr);
        setSubmitting(false);
        return;
      }
      try {
        await setDoc(markerRef, {
          dateIso: selectedIsoDate,
          timeSlot: selectedSlot,
          source: 'cliente',
          createdAt: serverTimestamp(),
        });
      } catch {
        setErrorMsg(t.slotTakenErr);
        setSubmitting(false);
        return;
      }

      // 2. Disparar automatización de correo propietario + confirmación automática al cliente + WhatsApp
      let emailResult: { status: 'enviado' | 'pendiente_config' | 'error'; detail: string } = {
        status: 'pendiente_config',
        detail: 'Canal de correo no configurado todavía.',
      };
      let clientEmailResult: { status: 'enviado' | 'pendiente_config' | 'error'; detail: string } = {
        status: 'pendiente_config',
        detail: 'Confirmación automática por correo pendiente de SMTP.',
      };
      let waResult: { status: 'enviado' | 'pendiente_config' | 'error'; detail: string } = {
        status: 'pendiente_config',
        detail: 'Canal de WhatsApp no configurado todavía.',
      };
      let recipientEmail = contactEmail;
      let recipientWhatsapp = whatsappNumber;
      let summaryText = `${categoryText} · ${refCode} · ${cleanName} · ${selectedIsoDate} ${slotLabel} · ${projectLabelDisplay}`.slice(0, 1180);

      try {
        const notifyResp = await fetch('/api/automation/notify-booking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lang,
            refCode,
            clientName: cleanName.slice(0, 120),
            clientEmail: cleanEmail.slice(0, 160),
            clientPhone: cleanPhone.slice(0, 40),
            company: company.trim().slice(0, 120),
            projectType: projectLabelDisplay.slice(0, 120),
            modality,
            dateIso: selectedIsoDate,
            timeSlot: selectedSlot,
            timeLabel: slotLabel,
            bookingCategory,
            promoCode: bookingCategory === 'promocion' ? promo.promoCode.slice(0, 40) : '',
            promoTitle: bookingCategory === 'promocion' ? promo.title.slice(0, 120) : '',
            notes: notes.trim().slice(0, 800),
            originSource: meta.source.slice(0, 80),
            deviceType: meta.deviceType.slice(0, 24),
          }),
        });
        if (notifyResp.ok) {
          const data = (await notifyResp.json()) as {
            recipientEmail?: string;
            recipientWhatsapp?: string;
            email?: { status: 'enviado' | 'pendiente_config' | 'error'; detail: string };
            clientEmail?: { status: 'enviado' | 'pendiente_config' | 'error'; detail: string };
            whatsapp?: { status: 'enviado' | 'pendiente_config' | 'error'; detail: string };
            summaryText?: string;
          };
          if (data.email) emailResult = data.email;
          if (data.clientEmail) clientEmailResult = data.clientEmail;
          if (data.whatsapp) waResult = data.whatsapp;
          if (data.recipientEmail) recipientEmail = data.recipientEmail;
          if (data.recipientWhatsapp) recipientWhatsapp = data.recipientWhatsapp;
          if (data.summaryText) summaryText = data.summaryText.slice(0, 1180);
        } else {
          emailResult = { status: 'error', detail: `HTTP ${notifyResp.status}` };
          clientEmailResult = { status: 'error', detail: `HTTP ${notifyResp.status}` };
          waResult = { status: 'error', detail: `HTTP ${notifyResp.status}` };
        }
      } catch {
        emailResult = { status: 'error', detail: 'Error de conexión con servidor de alertas.' };
        clientEmailResult = { status: 'error', detail: 'Error de conexión con servidor de alertas.' };
        waResult = { status: 'error', detail: 'Error de conexión con servidor de alertas.' };
      }

      // 3. Guardar en CRM Leads
      await addDoc(collection(db, 'leads'), {
        name: cleanName.slice(0, 120),
        email: cleanEmail.slice(0, 160),
        phone: cleanPhone.slice(0, 40),
        company: (company.trim() || categoryText).slice(0, 120),
        serviceInterest: `Cita (${categoryText}) · ${projectLabelDisplay}`.slice(0, 120),
        message: messageBody,
        source: `${meta.source} · ${meta.deviceType} · Agenda Cita`.slice(0, 80),
        sessionId,
        status: 'nuevo',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 4. Guardar reunión estructurada
      await addDoc(collection(db, 'appointments'), {
        refCode,
        clientName: cleanName.slice(0, 120),
        clientEmail: cleanEmail.slice(0, 160),
        clientPhone: cleanPhone.slice(0, 40),
        company: company.trim().slice(0, 120),
        projectType: projectLabelDisplay.slice(0, 120),
        modality,
        dateIso: selectedIsoDate,
        timeSlot: selectedSlot,
        timeLabel: slotLabel.slice(0, 24),
        bookingCategory,
        promoCode: bookingCategory === 'promocion' ? promo.promoCode.slice(0, 40) : '',
        promoTitle: bookingCategory === 'promocion' ? promo.title.slice(0, 120) : '',
        notes: notes.trim().slice(0, 800),
        originSource: meta.source.slice(0, 80),
        deviceType: meta.deviceType.slice(0, 24),
        sessionId: sessionId.slice(0, 120),
        emailStatus: emailResult.status,
        whatsappStatus: waResult.status,
        status: 'agendada',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 5. Telemetría inmutable de notificaciones
      await Promise.all([
        addDoc(collection(db, 'notification_logs'), {
          kind: 'nueva_reunion',
          appointmentRef: refCode,
          bookingCategory,
          channel: 'correo',
          recipient: recipientEmail.slice(0, 160),
          status: emailResult.status,
          detail: emailResult.detail.slice(0, 240),
          summaryText,
          createdAt: serverTimestamp(),
        }),
        addDoc(collection(db, 'notification_logs'), {
          kind: 'nueva_reunion',
          appointmentRef: refCode,
          bookingCategory,
          channel: 'whatsapp',
          recipient: recipientWhatsapp.slice(0, 160),
          status: waResult.status,
          detail: waResult.detail.slice(0, 240),
          summaryText,
          createdAt: serverTimestamp(),
        }),
      ]);

      void trackEvent(
        'lead_submit',
        `Agenda ${categoryText} ${refCode} (${meta.deviceType}): ${projectLabelDisplay.slice(0, 40)}`
      );
      setConfirmedCategory(bookingCategory);
      setConfirmedClientEmailStatus(clientEmailResult.status);
      setConfirmedRef(refCode);
    } catch {
      setErrorMsg(t.saveErr);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForNewBooking = () => {
    setConfirmedRef(null);
    setNotes('');
  };

  const directWaUrl = buildWhatsAppUrl(
    whatsappNumber,
    isEn
      ? `Hi Berman Estudio Digital, I would like to book a call to discuss a project (${projectLabelDisplay}). Preferred date: ${formatDateLong(selectedIsoDate, true)} at ${slotLabel}.${appliedPromoSummary ? ` Interested in promotion (${appliedPromoSummary}).` : ''}`
      : `Hola Berman Estudio Digital, quiero agendar una cita para conversar sobre un proyecto (${projectLabelDisplay}). Fecha sugerida: ${formatDateLong(selectedIsoDate, false)} a las ${slotLabel}.${appliedPromoSummary ? ` Deseo consultar la promoción (${appliedPromoSummary}).` : ''}`
  );

  return (
    <section id="agendar" className="py-16 sm:py-20 lg:py-28 bg-white border-t border-slate-200">
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <ScrollReveal className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7 max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">{copy.eyebrow}</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              {copy.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {copy.description}
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-2.5">
            <a
              href={directWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void trackEvent('whatsapp_click', 'Sección Agendar Cita', 'whatsappClicks')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 text-[#15803D]" />
              <span>{copy.waBtn}</span>
            </a>
          </div>
        </ScrollReveal>

        {promo.active && promo.displayMode === 'barra_y_destacado' && (
          <div className="mt-8">
            <PromoBanner
              promo={promo}
              variant="card"
              dismissible={false}
              onClaimPromo={() => {
                setClaimPromo(true);
                document.getElementById('formulario-agenda')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
            />
          </div>
        )}

        {confirmedRef ? (
          <div className="mt-10 mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-[#F6F8FB] p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
                <Check className="h-6 w-6" />
              </span>
              <div>
                <p className="font-mono text-xs font-semibold text-[#15803D]">
                  {t.confirmTag} · {confirmedRef}
                </p>
                <h3 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900">
                  {t.confirmTitle}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {t.confirmThanks1}
                  <strong>{name}</strong>
                  {t.confirmThanks2}
                  <strong className="font-mono">{email}</strong>.
                </p>
              </div>
            </div>

            <div
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
                confirmedClientEmailStatus === 'enviado'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <MailCheck
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  confirmedClientEmailStatus === 'enviado'
                    ? 'text-[#15803D]'
                    : 'text-slate-400'
                }`}
              />
              <span>
                {confirmedClientEmailStatus === 'enviado'
                  ? t.confirmEmailSent
                  : t.confirmEmailPending}
              </span>
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-slate-500">{t.dateTimeLabel}</p>
                <p className="mt-0.5 font-semibold text-slate-900 capitalize">
                  {formatDateLong(selectedIsoDate, isEn)} · {slotLabel}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{t.modalityLabel}</p>
                <p className="mt-0.5 font-semibold text-slate-900">{modalityLabel}</p>
              </div>
              <div>
                <p className="text-slate-500">{t.projectSummaryLabel}</p>
                <p className="mt-0.5 font-semibold text-slate-900">{projectLabelDisplay}</p>
              </div>
              <div>
                <p className="text-slate-500">{t.categoryLabel}</p>
                <p className="mt-0.5 font-semibold text-[#1D4ED8]">
                  {confirmedCategory === 'promocion'
                    ? `${t.withPromo}${appliedPromoSummary ? ` · ${appliedPromoSummary}` : ''}`
                    : t.noPromo}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={buildWhatsAppUrl(
                  whatsappNumber,
                  isEn
                    ? `Hi Berman Estudio Digital, I booked my meeting (${confirmedRef}) for ${formatDateLong(selectedIsoDate, true)} at ${slotLabel}. Format: ${modalityLabel}. Project: ${projectLabelDisplay}. I am ${name}${company ? ` (${company})` : ''}.${appliedPromoSummary ? ` Promotion requested: ${appliedPromoSummary}.` : ''}`
                    : `Hola Berman Estudio Digital, agendé mi cita (${confirmedRef}) para el ${formatDateLong(selectedIsoDate, false)} a las ${slotLabel}. Modalidad: ${modalityLabel}. Proyecto: ${projectLabelDisplay}. Soy ${name}${company ? ` (${company})` : ''}.${appliedPromoSummary ? ` Promoción solicitada: ${appliedPromoSummary}.` : ''}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackEvent('whatsapp_click', `Confirmación cita ${confirmedRef}`, 'whatsappClicks')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{copy.confirmWaBtn}</span>
              </a>
              <a
                href={buildGoogleCalendarUrl({
                  title: isEn
                    ? `Project meeting — Berman Estudio Digital (${confirmedRef})`
                    : `Cita de proyecto — Berman Estudio Digital (${confirmedRef})`,
                  isoDate: selectedIsoDate,
                  time24: selectedSlot,
                  durationMinutes: 45,
                  details: `${isEn ? 'Project' : 'Proyecto'}: ${projectLabelDisplay}. ${isEn ? 'Client' : 'Cliente'}: ${name}.${appliedPromoSummary ? ` ${isEn ? 'Promo' : 'Promoción'}: ${appliedPromoSummary}.` : ''}`,
                  location: modalityLabel,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{copy.gcalBtn}</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  downloadIcsInvite({
                    refCode: confirmedRef,
                    isoDate: selectedIsoDate,
                    time24: selectedSlot,
                    clientName: name,
                    modalityLabel,
                    projectType: projectLabelDisplay,
                    promoLabel: appliedPromoSummary ? `${appliedPromoSummary} (${promo.title})` : undefined,
                    isEn,
                  })
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{copy.icsBtn}</span>
              </button>
              <button
                type="button"
                onClick={resetForNewBooking}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B1220] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                {copy.anotherBtn}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Calendario y horarios */}
            <ScrollReveal className="lg:col-span-6 rounded-2xl border border-slate-200 bg-[#F6F8FB] p-5 sm:p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-600">{t.step1}</p>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['videollamada', t.modVideo, Video],
                      ['llamada', t.modCall, Phone],
                      ['presencial', t.modInPerson, MapPin],
                    ] as Array<[MeetingModality, string, typeof Video]>
                  ).map(([id, label, Icon]) => {
                    const active = modality === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setModality(id)}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#0B1220] bg-[#0B1220] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Calendario mensual */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span>{t.step2}</span>
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={goPrevMonth}
                      aria-label={t.prevMonth}
                      className="h-7 w-7 rounded-md border border-slate-200 inline-flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-bold text-slate-900 min-w-[116px] text-center">
                      {t.months[viewMonth]} {viewYear}
                    </span>
                    <button
                      type="button"
                      onClick={goNextMonth}
                      aria-label={t.nextMonth}
                      className="h-7 w-7 rounded-md border border-slate-200 inline-flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 mb-1.5">
                  {t.weekdaysShort.map((d) => (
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
                            ? 'bg-[#1D4ED8] text-white'
                            : cell.disabled
                              ? 'text-slate-300 line-through decoration-slate-200 cursor-not-allowed'
                              : 'text-slate-800 hover:bg-blue-50 hover:text-[#1D4ED8]'
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[11px] text-slate-500">
                  {t.scheduleNote}
                </p>
              </div>

              {/* Horarios */}
              <div>
                <p className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 mb-2.5">
                  <Clock className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>{t.step3}</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {slotsStatus.map((slot) => {
                    const active = selectedSlot === slot.id && !slot.unavailable;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={slot.unavailable}
                        onClick={() => setSelectedSlot(slot.id)}
                        className={`flex flex-col items-center justify-center rounded-lg border px-2.5 py-2.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                          slot.unavailable
                            ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                            : active
                              ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{slot.label}</span>
                        {slot.unavailable && (
                          <span className="mt-0.5 font-sans text-[10px] font-medium no-underline">
                            {slot.isBooked ? t.busyTag : t.unavailableTag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {!hasAvailableSlot && (
                  <p className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {t.noSlotsLeft}
                  </p>
                )}
              </div>
            </ScrollReveal>

            {/* Formulario de reserva */}
            <ScrollReveal delayMs={90} className="lg:col-span-6">
              <form
                id="formulario-agenda"
                onSubmit={(e) => void handleSubmit(e)}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-sm"
              >
                <div className="border-b border-slate-100 pb-3.5">
                  <p className="text-xs font-semibold text-[#1D4ED8]">
                    {t.step4}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-slate-900 capitalize">
                    {formatDateLong(selectedIsoDate, isEn)} · {slotLabel}
                  </h3>
                  <p className="text-xs text-slate-500">{modalityLabel}</p>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.nameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.namePh}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.emailLabel}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.emailPh}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+506 7000 0000"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.companyLabel}
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={t.companyPh}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.projectLabel}
                  </label>
                  <select
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {PROJECT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {isEn ? SCHEDULER_PROJECT_OPTIONS_EN[opt] || opt : opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.notesLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.notesPh}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                {promo.active ? (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-700">
                      {t.classifyLabel}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setClaimPromo(true)}
                        className={`flex items-start gap-2 rounded-xl border p-3 text-left text-xs transition-colors ${
                          claimPromo
                            ? 'border-amber-400 bg-amber-50 text-amber-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Gift className={`mt-0.5 h-4 w-4 shrink-0 ${claimPromo ? 'text-amber-700' : 'text-slate-400'}`} />
                        <span>
                          <strong className="block font-semibold">{t.withPromo}</strong>
                          <span className="text-[11px] opacity-85">
                            {promo.promoCode || promo.badge}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setClaimPromo(false)}
                        className={`flex items-start gap-2 rounded-xl border p-3 text-left text-xs transition-colors ${
                          !claimPromo
                            ? 'border-[#1D4ED8] bg-blue-50 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Calendar className={`mt-0.5 h-4 w-4 shrink-0 ${!claimPromo ? 'text-[#1D4ED8]' : 'text-slate-400'}`} />
                        <span>
                          <strong className="block font-semibold">{t.noPromo}</strong>
                          <span className="text-[11px] opacity-85">
                            {t.noPromoSub}
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-lg border border-slate-200 bg-[#F6F8FB] px-3 py-2 text-xs text-slate-600">
                    {t.noPromoInfoPrefix}
                    <strong className="text-slate-900">{t.noPromo}</strong>.
                  </p>
                )}

                {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting || !hasAvailableSlot}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                  <span>{t.submitBtn}</span>
                </button>

                <p className="text-center text-[11px] text-slate-500">
                  {t.emailPrefix}
                  <span className="font-mono">{contactEmail}</span>.
                  {onOpenPrivacy && (
                    <>
                      {' · '}
                      {t.privacyLead}
                      <button
                        type="button"
                        onClick={onOpenPrivacy}
                        className="font-medium text-[#1D4ED8] hover:underline"
                      >
                        {t.privacyLink}
                      </button>
                      .
                    </>
                  )}
                </p>
              </form>
            </ScrollReveal>
          </div>
        )}
      </div>
    </section>
  );
}
