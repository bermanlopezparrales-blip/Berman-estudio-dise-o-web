import { useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../../lib/analytics';

const DENTAL_IMAGES = {
  clinic: '/src/assets/images/portfolio_odontologia_1798009851482.jpg',
  portrait: '/src/assets/images/dental_perfil_valeria_1798127613443.jpg',
};

const TREATMENTS = [
  { id: 'smile', name: 'Diseño de sonrisa digital', usd: 380, days: '5 a 7 días', desc: 'Simulación 3D, encerado estético y prueba previa sin desgaste innecesario.' },
  { id: 'veneers', name: 'Carillas de porcelana (por pieza)', usd: 490, days: '2 citas', desc: 'Cerámica ultrafina de alta naturalidad con garantía escrita.' },
  { id: 'implant', name: 'Implante dental de titanio', usd: 950, days: 'Valoración + 2 fases', desc: 'Planificación guiada por tomografía 3D y seguimiento postoperatorio.' },
  { id: 'white', name: 'Blanqueamiento clínico LED', usd: 260, days: '1 sesión (90 min)', desc: 'Protocolo de baja sensibilidad con gel protector.' },
  { id: 'eval', name: 'Valoración integral + rayos X', usd: 65, days: '45 min (Mismo día)', desc: 'Diagnóstico completo y plan de tratamiento en USD o CRC.' },
];

const SPECIALISTS = [
  {
    id: 'valeria',
    name: 'Dra. Valeria Salas',
    role: 'Estética digital y rehabilitación oral',
    code: 'CCD #8741',
    unavailableDays: [1, 5, 10],
    busySlotsByDay: {
      0: ['09:00 a.m.', '02:30 p.m.'],
      2: ['10:30 a.m.'],
    } as Record<number, string[]>,
  },
  {
    id: 'higiene',
    name: 'Unidad de Profilaxis',
    role: 'Limpieza ultrasónica y blanqueamiento',
    code: 'Supervisada por Dra. Salas',
    unavailableDays: [3, 8],
    busySlotsByDay: {
      0: ['01:00 p.m.'],
      4: ['04:00 p.m.'],
    } as Record<number, string[]>,
  },
];

const TIME_SLOTS = ['09:00 a.m.', '10:30 a.m.', '01:00 p.m.', '02:30 p.m.', '04:00 p.m.', '05:15 p.m.'];

const FAQS = [
  {
    q: '¿Atienden pacientes internacionales en inglés?',
    a: 'Sí, coordinamos valoración virtual previa por videollamada y plan de citas ajustado a tu estadía en Costa Rica.',
  },
  {
    q: '¿Cómo funciona el depósito del 50% y la cancelación?',
    a: 'Tu espacio en la agenda de la Dra. Valeria Salas se bloquea con el 50% vía SINPE Móvil o tarjeta. Puedes reprogramar gratis hasta 48 h antes; cancelaciones con menos de 24 h aplican retención del 50%.',
  },
];

function buildUpcomingDays() {
  const base = new Date();
  return Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(base);
    d.setDate(base.getDate() + idx);
    return {
      idx,
      dayNum: d.getDate(),
      week: d.toLocaleDateString('es-CR', { weekday: 'short' }).replace('.', ''),
      label: d.toLocaleDateString('es-CR', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
  });
}

const CRC_RATE = 510;

export function DentalDemo({
  isMobile,
  whatsappNumber = '50670255586',
}: {
  image?: string;
  isMobile: boolean;
  whatsappNumber?: string;
}) {
  const [navTab, setNavTab] = useState<'perfil' | 'agenda'>('perfil');
  const [currency, setCurrency] = useState<'USD' | 'CRC'>('USD');
  const [selectedId, setSelectedId] = useState('smile');
  const [specialistId, setSpecialistId] = useState('valeria');
  const [visitMode, setVisitMode] = useState<'presencial' | 'video'>('presencial');
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState('10:30 a.m.');
  const [paymentMethod, setPaymentMethod] = useState<'sinpe' | 'pasarela'>('sinpe');
  const [sinpeRef, setSinpeRef] = useState('');
  const [copiedSinpe, setCopiedSinpe] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [patientName, setPatientName] = useState('');
  const [confirmCode, setConfirmCode] = useState<string | null>(null);

  const days = useMemo(() => buildUpcomingDays(), []);
  const selected = TREATMENTS.find((t) => t.id === selectedId) || TREATMENTS[0];
  const specialist = SPECIALISTS.find((s) => s.id === specialistId) || SPECIALISTS[0];
  const activeDay = days[selectedDayIdx] || days[0];
  const busySlots = specialist.busySlotsByDay[selectedDayIdx] || [];

  const depositUsd = Math.round(selected.usd * 0.5);
  const balanceUsd = selected.usd - depositUsd;

  const fmt = (usd: number) =>
    currency === 'USD' ? `$${usd} USD` : `₡${(usd * CRC_RATE).toLocaleString()} CRC`;

  const handleCopySinpe = () => {
    navigator.clipboard?.writeText('70255586').catch(() => {});
    setCopiedSinpe(true);
    setTimeout(() => setCopiedSinpe(false), 1800);
  };

  const handleSpecialistChange = (id: string) => {
    setSpecialistId(id);
    setConfirmCode(null);
    const next = SPECIALISTS.find((s) => s.id === id) || SPECIALISTS[0];
    if (next.unavailableDays.includes(selectedDayIdx)) {
      const openDay = days.find((d) => !next.unavailableDays.includes(d.idx));
      if (openDay) setSelectedDayIdx(openDay.idx);
    }
  };

  const waMessage = `Hola Dra. Valeria Salas, quiero consultar o confirmar cita de ${selected.name} (${visitMode}) el ${activeDay.label} a las ${selectedSlot}. Total: ${fmt(selected.usd)} (adelanto 50%: ${fmt(depositUsd)} vía ${paymentMethod === 'sinpe' ? 'SINPE Móvil' : 'Pasarela tarjeta'}).`;

  return (
    <div className="bg-[#FBFCFC] text-slate-900 min-h-[640px]">
      <header className="sticky top-0 z-20 border-b border-teal-100 bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-sm sm:text-base font-bold text-teal-950 whitespace-nowrap">
            Dra. Valeria Salas
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setNavTab('perfil')}
                className={`rounded-md px-2.5 py-1 whitespace-nowrap ${
                  navTab === 'perfil' ? 'bg-teal-900 text-white' : 'text-slate-600'
                }`}
              >
                Marca y servicios
              </button>
              <button
                type="button"
                onClick={() => setNavTab('agenda')}
                className={`rounded-md px-2.5 py-1 whitespace-nowrap ${
                  navTab === 'agenda' ? 'bg-teal-900 text-white' : 'text-slate-600'
                }`}
              >
                Reservar cita
              </button>
            </div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-mono font-semibold">
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`rounded px-2 py-1 ${currency === 'USD' ? 'bg-white text-teal-900 shadow-sm' : 'text-slate-500'}`}
              >
                USD
              </button>
              <button
                type="button"
                onClick={() => setCurrency('CRC')}
                className={`rounded px-2 py-1 ${currency === 'CRC' ? 'bg-white text-teal-900 shadow-sm' : 'text-slate-500'}`}
              >
                CRC
              </button>
            </div>
          </div>
        </div>
      </header>

      {navTab === 'perfil' && (
        <>
          <div className={`bg-[#F1F8F7] p-5 ${isMobile ? 'space-y-4' : 'py-10 px-8'}`}>
            <div className={`grid gap-6 items-center ${isMobile ? 'grid-cols-1' : 'max-w-5xl mx-auto grid-cols-12'}`}>
              <div className={`${isMobile ? 'space-y-3' : 'col-span-7 space-y-4'}`}>
                <p className="text-xs font-semibold text-teal-700">
                  Marca personal · Odontología estética & turismo dental
                </p>
                <h2 className={`font-display font-bold tracking-tight text-slate-900 leading-[1.08] ${isMobile ? 'text-2xl' : 'text-4xl'}`}>
                  Atención dental serena, transparente y diseñada para ti
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                  Especialista en diseño de sonrisa digital, rehabilitación e implantes con trato directo, sin prisas y tarifas claras en dólares o colones.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setNavTab('agenda')}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-950"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Ver calendario y reservar</span>
                  </button>
                  <a
                    href={buildWhatsAppUrl(whatsappNumber, waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp directo</span>
                  </a>
                </div>
              </div>

              <div className={`${isMobile ? 'h-64' : 'col-span-5 aspect-[4/3]'} overflow-hidden rounded-2xl bg-teal-950 shadow-md`}>
                <img
                  src={DENTAL_IMAGES.portrait}
                  alt="Dra. Valeria Salas — Odontóloga estética"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          </div>

          <div className={`p-5 space-y-6 ${isMobile ? '' : 'max-w-5xl mx-auto py-8'}`}>
            <div className={`grid gap-5 items-center rounded-2xl border border-slate-200 bg-white p-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
              <div className={`${isMobile ? 'h-44' : 'col-span-5 aspect-[16/10]'} overflow-hidden rounded-xl bg-teal-900`}>
                <img
                  src={DENTAL_IMAGES.clinic}
                  alt="Consultorio Dra. Valeria Salas"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className={`${isMobile ? '' : 'col-span-7'} space-y-2.5`}>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                  <ShieldCheck className="h-4 w-4" />
                  Dra. Valeria Salas · Colegio de Cirujanos Dentistas #8741
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  Precisión clínica en un ambiente tranquilo
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                  Formada en estética dental digital y rehabilitación oral, atiendo personalmente cada valoración en Escazú y por videollamada para pacientes en el extranjero.
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-xs font-mono text-slate-700">
                  <span>Escazú, Costa Rica</span>
                  <span>·</span>
                  <span>Atención ES / EN</span>
                  <span>·</span>
                  <span>Garantía escrita</span>
                </div>
              </div>
            </div>

            <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
              <div className={`${isMobile ? '' : 'col-span-7'} space-y-2.5`}>
                <h3 className="text-sm font-bold text-slate-900">Tratamientos y tarifas</h3>
                {TREATMENTS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(t.id);
                      setConfirmCode(null);
                      setNavTab('agenda');
                    }}
                    className={`w-full flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                      selectedId === t.id
                        ? 'border-teal-700 bg-teal-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t.name}</p>
                      <p className="mt-1 text-xs text-slate-600">{t.desc}</p>
                      <p className="mt-1 text-[11px] font-medium text-teal-800">{t.days} · Clic para agendar</p>
                    </div>
                    <span className="font-mono text-xs font-bold text-teal-900 tabular-nums whitespace-nowrap">
                      {fmt(t.usd)}
                    </span>
                  </button>
                ))}
              </div>

              <div className={`${isMobile ? '' : 'col-span-5'} space-y-3`}>
                <h3 className="text-sm font-bold text-slate-900">Preguntas frecuentes</h3>
                {FAQS.map((f, idx) => (
                  <div key={f.q} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-slate-800"
                    >
                      <span>{f.q}</span>
                      {openFaq === idx ? (
                        <ChevronUp className="h-4 w-4 shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0" />
                      )}
                    </button>
                    {openFaq === idx && (
                      <p className="px-4 pb-3 text-xs leading-relaxed text-slate-600">{f.a}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {navTab === 'agenda' && (
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            setConfirmCode(`VS-${Math.floor(1000 + Math.random() * 8999)}`);
          }}
          className={`p-5 ${isMobile ? 'space-y-5' : 'max-w-5xl mx-auto py-8 grid grid-cols-12 gap-6 items-start'}`}
        >
          <div className={`${isMobile ? 'space-y-5' : 'col-span-7 space-y-5'}`}>
            {/* 1. Profesional y modalidad */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="text-xs font-bold text-slate-900">1. Profesional y modalidad</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SPECIALISTS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => handleSpecialistChange(sp.id)}
                    className={`rounded-xl border p-3 text-left text-xs ${
                      specialistId === sp.id
                        ? 'border-teal-700 bg-teal-50 text-teal-950'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="font-bold">{sp.name}</p>
                    <p className="text-[11px] opacity-80 mt-0.5">{sp.role}</p>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setVisitMode('presencial')}
                  className={`rounded-lg border py-2 text-xs font-semibold ${
                    visitMode === 'presencial'
                      ? 'border-teal-800 bg-teal-900 text-white'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Presencial en clínica
                </button>
                <button
                  type="button"
                  onClick={() => setVisitMode('video')}
                  className={`rounded-lg border py-2 text-xs font-semibold ${
                    visitMode === 'video'
                      ? 'border-teal-800 bg-teal-900 text-white'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Videollamada inicial
                </button>
              </div>
            </div>

            {/* 2. Tratamiento */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-900">2. Tratamiento o valoración</p>
              <select
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setConfirmCode(null);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {TREATMENTS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {fmt(t.usd)}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Calendario de disponibilidad */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-teal-800" />
                  <span>3. Disponibilidad — {specialist.name}</span>
                </span>
                <span className="text-[11px] text-slate-500">Gris = sin cupo</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {days.map((d) => {
                  const unavailable = specialist.unavailableDays.includes(d.idx);
                  const active = selectedDayIdx === d.idx;
                  return (
                    <button
                      key={d.idx}
                      type="button"
                      disabled={unavailable}
                      onClick={() => {
                        setSelectedDayIdx(d.idx);
                        setConfirmCode(null);
                      }}
                      className={`rounded-lg border py-2 text-center transition-colors ${
                        unavailable
                          ? 'border-slate-100 bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                          : active
                            ? 'border-teal-900 bg-teal-900 text-white'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-teal-600'
                      }`}
                    >
                      <span className="block text-[10px] uppercase">{d.week}</span>
                      <span className="block font-mono text-xs font-bold tabular-nums">{d.dayNum}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2 inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-teal-800" />
                  <span>Horarios disponibles</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const busy = busySlots.includes(slot);
                    const active = selectedSlot === slot && !busy;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={busy}
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-lg border py-2 text-xs font-mono font-medium ${
                          busy
                            ? 'border-slate-100 bg-slate-100 text-slate-400 line-through cursor-not-allowed'
                            : active
                              ? 'border-teal-700 bg-teal-50 text-teal-950 font-bold'
                              : 'border-slate-200 text-slate-700 hover:border-teal-500'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Resumen y cancelación del 50% */}
          <div className={`${isMobile ? '' : 'col-span-5'} rounded-2xl bg-teal-950 text-white p-5 space-y-4`}>
            <div>
              <p className="text-xs text-teal-200">
                {selected.name} · {visitMode === 'presencial' ? 'Presencial' : 'Videollamada'}
              </p>
              <p className="text-xs text-teal-300 mt-0.5">
                {specialist.name} · {activeDay.label} · {selectedSlot}
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tabular-nums">{fmt(selected.usd)}</p>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between font-semibold text-white">
                <span>Depósito para reservar (50%)</span>
                <span className="font-mono tabular-nums">{fmt(depositUsd)}</span>
              </div>
              <div className="flex justify-between text-teal-200">
                <span>Saldo al finalizar consulta (50%)</span>
                <span className="font-mono tabular-nums">{fmt(balanceUsd)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-teal-100">
                Opción para cancelar el 50% de reserva:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('sinpe')}
                  className={`rounded-lg border p-2.5 text-left text-xs ${
                    paymentMethod === 'sinpe'
                      ? 'border-white bg-white text-teal-950 font-bold'
                      : 'border-white/25 bg-white/5 text-white'
                  }`}
                >
                  <Smartphone className="h-4 w-4 mb-1" />
                  <span>SINPE Móvil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('pasarela')}
                  className={`rounded-lg border p-2.5 text-left text-xs ${
                    paymentMethod === 'pasarela'
                      ? 'border-white bg-white text-teal-950 font-bold'
                      : 'border-white/25 bg-white/5 text-white'
                  }`}
                >
                  <CreditCard className="h-4 w-4 mb-1" />
                  <span>Pasarela / Tarjeta</span>
                </button>
              </div>

              {paymentMethod === 'sinpe' ? (
                <div className="rounded-lg bg-white/10 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span>SINPE: <strong className="font-mono">7025-5586</strong></span>
                    <button
                      type="button"
                      onClick={handleCopySinpe}
                      className="inline-flex items-center gap-1 text-[11px] text-teal-200 hover:text-white"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedSinpe ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={sinpeRef}
                    onChange={(e) => setSinpeRef(e.target.value)}
                    placeholder="N.° de comprobante SINPE (demo)"
                    className="w-full rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white placeholder:text-teal-200/70"
                  />
                </div>
              ) : (
                <p className="rounded-lg bg-white/10 p-3 text-[11px] text-teal-100 leading-relaxed">
                  En producción se integra con Tilopay, Stripe o ONVO para procesar el 50% con tarjeta Visa, Mastercard o Apple Pay.
                </p>
              )}
            </div>

            <div className="rounded-lg border border-teal-300/25 bg-teal-900/50 p-3 text-[11px] leading-relaxed text-teal-100">
              <p className="font-semibold text-white mb-0.5">Política de cancelación (50%)</p>
              <p>
                Reprogramación gratuita con al menos 48 horas de aviso. En cancelaciones tardías (&lt;24 h) o inasistencias se retiene el depósito del 50%.
              </p>
            </div>

            <input
              type="text"
              required
              placeholder="Tu nombre completo"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-teal-200/70"
            />

            {confirmCode ? (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/20 p-3.5 text-xs space-y-2.5">
                <p className="font-bold text-emerald-100 inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4" />
                  <span>Cita demo {confirmCode} registrada</span>
                </p>
                <a
                  href={buildWhatsAppUrl(whatsappNumber, `${waMessage} Ref: ${confirmCode} — Paciente: ${patientName}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#15803D] py-2 font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Enviar comprobante por WhatsApp</span>
                </a>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-white py-2.5 text-xs font-bold text-teal-950 hover:bg-teal-50"
                >
                  Confirmar cita (depósito {fmt(depositUsd)})
                </button>
                <a
                  href={buildWhatsAppUrl(whatsappNumber, waMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/25 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Contactar por WhatsApp</span>
                </a>
              </div>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
