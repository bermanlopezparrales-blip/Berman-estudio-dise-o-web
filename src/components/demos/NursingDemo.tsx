import { useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  Globe,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../../lib/analytics';

const NURSING_IMAGES = {
  hero: '/src/assets/images/portfolio_enfermeria_1798009853401.jpg',
  profile: '/src/assets/images/enfermeria_perfil_mariana_1798127618264.jpg',
  team: '/src/assets/images/enfermeria_equipo_1798127613425.jpg',
};

interface NurseProfile {
  id: string;
  name: string;
  roleEs: string;
  roleEn: string;
  license: string;
  languages: string;
  unavailableDays: number[]; // indices 0..13 from upcoming 14-day schedule
  busySlotsByDay: Record<number, string[]>;
}

const NURSES: NurseProfile[] = [
  {
    id: 'mariana',
    name: 'Lic. Mariana Solís',
    roleEs: 'Enfermera jefa y directora (Marca personal)',
    roleEn: 'Lead Registered Nurse & Founder',
    license: 'CECR #18492',
    languages: 'ES / EN',
    unavailableDays: [2, 6, 9],
    busySlotsByDay: {
      0: ['08:00 a.m.'],
      1: ['02:00 p.m.'],
      4: ['08:00 a.m.', '02:00 p.m.'],
    },
  },
  {
    id: 'sofia',
    name: 'Lic. Sofía Méndez',
    roleEs: 'Especialista postoperatorio y curaciones',
    roleEn: 'Post-Op & Wound Care Nurse',
    license: 'CECR #21045',
    languages: 'ES / EN',
    unavailableDays: [1, 5, 11],
    busySlotsByDay: {
      0: ['07:00 p.m.'],
      3: ['08:00 a.m.'],
    },
  },
  {
    id: 'daniel',
    name: 'Enf. Daniel Rojas',
    roleEs: 'Cuidado de adultos mayores y movilidad',
    roleEn: 'Senior Care & Recovery Specialist',
    license: 'CECR #22310',
    languages: 'ES / EN',
    unavailableDays: [3, 7, 12],
    busySlotsByDay: {
      2: ['02:00 p.m.'],
      5: ['08:00 a.m.'],
    },
  },
];

const TIME_SLOTS = ['08:00 a.m.', '10:00 a.m.', '02:00 p.m.', '07:00 p.m.'];

function buildUpcomingDays() {
  const base = new Date();
  return Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(base);
    d.setDate(base.getDate() + idx);
    return {
      idx,
      dayNum: d.getDate(),
      weekEs: d.toLocaleDateString('es-CR', { weekday: 'short' }).replace('.', ''),
      weekEn: d.toLocaleDateString('en-US', { weekday: 'short' }),
      monthEs: d.toLocaleDateString('es-CR', { month: 'short' }).replace('.', ''),
      monthEn: d.toLocaleDateString('en-US', { month: 'short' }),
      isoLabel: d.toLocaleDateString('es-CR', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
  });
}

const CRC_RATE = 510;

export function NursingDemo({
  isMobile,
  whatsappNumber = '50670255586',
}: {
  image?: string;
  isMobile: boolean;
  whatsappNumber?: string;
}) {
  const [lang, setLang] = useState<'es' | 'en'>('es');
  const [navSection, setNavSection] = useState<'perfil' | 'equipo' | 'reserva'>('perfil');

  const days = useMemo(() => buildUpcomingDays(), []);
  const [selectedNurseId, setSelectedNurseId] = useState<string>('mariana');
  const [selectedService, setSelectedService] = useState<string>('postop');
  const [hours, setHours] = useState<4 | 8 | 12>(4);
  const [zone, setZone] = useState('Escazú / Santa Ana');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [selectedSlot, setSelectedSlot] = useState<string>('10:00 a.m.');
  const [paymentMethod, setPaymentMethod] = useState<'pasarela' | 'sinpe'>('sinpe');
  const [sinpeRef, setSinpeRef] = useState('');
  const [patientName, setPatientName] = useState('');
  const [copiedSinpe, setCopiedSinpe] = useState(false);
  const [bookedRef, setBookedRef] = useState<string | null>(null);

  const zones = [
    'Escazú / Santa Ana',
    'San José Centro',
    'Guanacaste / Tamarindo',
    'Manuel Antonio / Quepos',
  ];

  const copy =
    lang === 'es'
      ? {
          brand: 'Enfermería Care CR',
          kicker: 'Marca personal · Lic. Mariana Solís & Equipo',
          title: 'Atención de enfermería bilingüe en casa, hotel o recuperación postoperatoria',
          sub: 'Respaldo clínico certificado para residentes, adultos mayores y pacientes extranjeros en Costa Rica, liderado personalmente por la Lic. Mariana Solís.',
          waBtn: 'WhatsApp directo',
          bookNav: 'Reservar cita',
          profileNav: 'Perfil',
          teamNav: 'Nuestro equipo',
          services: [
            { id: 'postop', name: 'Recuperación postoperatoria', rate4h: 65, desc: 'Signos vitales, curaciones, drenajes y administración de medicamentos.' },
            { id: 'senior', name: 'Asistencia a adultos mayores', rate4h: 48, desc: 'Movilidad segura, acompañamiento bilingüe y reporte diario a la familia.' },
            { id: 'vitals', name: 'Control clínico e hidratación', rate4h: 55, desc: 'Presión, glucosa, inyecciones indicadas y enlace directo con su médico.' },
          ],
          policyTitle: 'Política de reserva y cancelación (50% de adelanto)',
          policyBody:
            'El turno se confirma con un depósito del 50%. Puedes cancelar o reprogramar sin cargo hasta 48 horas antes. Cancelaciones con menos de 24 horas retienen el 50% de la reserva por bloqueo de agenda profesional.',
        }
      : {
          brand: 'Enfermería Care CR',
          kicker: 'Personal Brand · Mariana Solís, RN & Team',
          title: 'Bilingual private home and post-op nursing care in Costa Rica',
          sub: 'Certified clinical care for expats, travelers, and families in hotels or private homes, personally led by Mariana Solís, RN.',
          waBtn: 'Direct WhatsApp',
          bookNav: 'Book shift',
          profileNav: 'Profile',
          teamNav: 'Our team',
          services: [
            { id: 'postop', name: 'Post-operative recovery', rate4h: 65, desc: 'Vitals monitoring, wound care, drains, and medication schedules.' },
            { id: 'senior', name: 'Senior companion care', rate4h: 48, desc: 'Safe mobility, bilingual support, and daily family updates abroad.' },
            { id: 'vitals', name: 'Wellness & vitals home visit', rate4h: 55, desc: 'Blood pressure, glucose checks, injections, and physician coordination.' },
          ],
          policyTitle: 'Booking & 50% Cancellation Policy',
          policyBody:
            'Shifts are confirmed with a 50% deposit. Free rescheduling or cancellation up to 48 hours before the shift. Cancellations under 24 hours forfeit the 50% deposit due to reserved clinician availability.',
        };

  const activeNurse = NURSES.find((n) => n.id === selectedNurseId) || NURSES[0];
  const activeSrv = copy.services.find((s) => s.id === selectedService) || copy.services[0];
  const zoneSurcharge = zone.includes('Guanacaste') || zone.includes('Manuel Antonio') ? 25 : 0;
  const totalUsd = Math.round(
    activeSrv.rate4h * (hours === 4 ? 1 : hours === 8 ? 1.85 : 2.6) + zoneSurcharge
  );
  const depositUsd = Math.round(totalUsd * 0.5);
  const remainingUsd = totalUsd - depositUsd;

  const busySlotsForDay = activeNurse.busySlotsByDay[selectedDayIdx] || [];
  const activeDay = days[selectedDayIdx] || days[0];

  const handleNurseChange = (id: string) => {
    setSelectedNurseId(id);
    setBookedRef(null);
    const nextNurse = NURSES.find((n) => n.id === id) || NURSES[0];
    if (nextNurse.unavailableDays.includes(selectedDayIdx)) {
      const firstOpen = days.find((d) => !nextNurse.unavailableDays.includes(d.idx));
      if (firstOpen) setSelectedDayIdx(firstOpen.idx);
    }
  };

  const handleCopySinpe = () => {
    navigator.clipboard?.writeText('70255586').catch(() => {});
    setCopiedSinpe(true);
    setTimeout(() => setCopiedSinpe(false), 1800);
  };

  const handleConfirmBooking = (e: FormEvent) => {
    e.preventDefault();
    setBookedRef(`CARE-${Math.floor(1000 + Math.random() * 8999)}`);
  };

  const waMessage =
    lang === 'es'
      ? `Hola Lic. Mariana Solís (Enfermería Care CR), quiero consultar o confirmar atención de ${activeSrv.name} (${hours} hrs) con ${activeNurse.name} el ${activeDay.isoLabel} a las ${selectedSlot} en ${zone}. Total: $${totalUsd} USD (adelanto 50%: $${depositUsd} USD vía ${paymentMethod === 'sinpe' ? 'SINPE Móvil' : 'Pasarela tarjeta'}).`
      : `Hello Mariana Solís, RN (Enfermería Care CR), I'd like to confirm ${activeSrv.name} (${hours} hrs) with ${activeNurse.name} on ${activeDay.isoLabel} at ${selectedSlot} in ${zone}. Total: $${totalUsd} USD (50% deposit: $${depositUsd} USD via ${paymentMethod === 'sinpe' ? 'SINPE' : 'Card gateway'}).`;

  return (
    <div className="bg-white text-slate-900 min-h-[640px]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-sky-100 bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-sm sm:text-base font-bold text-[#0E3A5E] whitespace-nowrap">
            {copy.brand}
          </span>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium">
              {(
                [
                  ['perfil', copy.profileNav],
                  ['equipo', copy.teamNav],
                  ['reserva', copy.bookNav],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setNavSection(id)}
                  className={`rounded-md px-2.5 py-1 whitespace-nowrap transition-colors ${
                    navSection === id ? 'bg-[#0E3A5E] text-white' : 'text-slate-600'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium">
              <Globe className="h-3.5 w-3.5 text-sky-700 ml-1" />
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`rounded px-2 py-1 ${lang === 'es' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded px-2 py-1 ${lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* PERFIL DE MARCA PERSONAL */}
      {navSection === 'perfil' && (
        <>
          <div className={`bg-[#F0F7FC] p-5 ${isMobile ? '' : 'py-10 px-8'}`}>
            <div className={`grid gap-6 items-center ${isMobile ? 'grid-cols-1' : 'max-w-5xl mx-auto grid-cols-12'}`}>
              <div className={isMobile ? 'space-y-3' : 'col-span-7 space-y-4'}>
                <p className="text-xs font-semibold text-sky-700">{copy.kicker}</p>
                <h2 className={`font-display font-bold tracking-tight text-slate-900 leading-[1.1] ${isMobile ? 'text-2xl' : 'text-4xl'}`}>
                  {copy.title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600">{copy.sub}</p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setNavSection('reserva')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0E3A5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2B46]"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>{lang === 'es' ? 'Ver disponibilidad y reservar' : 'Check calendar & book'}</span>
                  </button>
                  <a
                    href={buildWhatsAppUrl(whatsappNumber, waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{copy.waBtn}</span>
                  </a>
                </div>
              </div>

              <div className={`${isMobile ? 'h-64' : 'col-span-5 aspect-[4/3]'} overflow-hidden rounded-2xl shadow-md bg-sky-900`}>
                <img
                  src={NURSING_IMAGES.profile}
                  alt="Lic. Mariana Solís — Enfermera profesional"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          </div>

          <div className={`p-5 space-y-6 ${isMobile ? '' : 'max-w-5xl mx-auto py-8'}`}>
            <div className={`grid gap-5 items-center rounded-2xl border border-slate-200 bg-white p-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
              <div className={`${isMobile ? 'h-48' : 'col-span-5 aspect-[16/10]'} overflow-hidden rounded-xl bg-sky-100`}>
                <img
                  src={NURSING_IMAGES.hero}
                  alt="Atención de enfermería domiciliaria en Costa Rica"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className={`${isMobile ? '' : 'col-span-7'} space-y-2.5`}>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800">
                  <ShieldCheck className="h-4 w-4" />
                  {lang === 'es' ? 'Sobre Lic. Mariana Solís · CECR #18492' : 'About Mariana Solís, RN · CECR #18492'}
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  {lang === 'es'
                    ? 'Acompañamiento humano con estándares hospitalarios'
                    : 'Compassionate care with hospital-grade standards'}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                  {lang === 'es'
                    ? 'Más de 10 años en cirugía estética, recuperación cardíaca y atención domiciliaria a pacientes internacionales. Coordino personalmente cada caso junto con mi equipo de enfermeros certificados.'
                    : 'Over 10 years in post-surgical recovery, cardiac care, and home nursing for international patients. I personally supervise every shift alongside my certified nursing staff.'}
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-xs font-mono text-slate-700">
                  <span>10+ {lang === 'es' ? 'años exp.' : 'yrs exp.'}</span>
                  <span>·</span>
                  <span>24/7 {lang === 'es' ? 'cobertura' : 'on-call'}</span>
                  <span>·</span>
                  <span>{lang === 'es' ? 'Reportes ES / EN' : 'EN / ES reports'}</span>
                </div>
              </div>
            </div>

            <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
              {copy.services.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{s.name}</p>
                    <p className="mt-1 font-mono text-xs font-semibold text-sky-700 tabular-nums">
                      ${s.rate4h} USD / 4h (₡{(s.rate4h * CRC_RATE).toLocaleString()})
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedService(s.id);
                      setNavSection('reserva');
                    }}
                    className="mt-4 text-left text-xs font-semibold text-[#0E3A5E] hover:underline"
                  >
                    {lang === 'es' ? 'Agendar este servicio →' : 'Book this service →'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* NUESTRO EQUIPO */}
      {navSection === 'equipo' && (
        <div className={`p-5 space-y-6 ${isMobile ? '' : 'max-w-5xl mx-auto py-8'}`}>
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-sky-700 inline-flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              <span>{lang === 'es' ? 'Personal a cargo · Supervisión directa' : 'Supervised Nursing Staff'}</span>
            </p>
            <h2 className={`font-display font-bold text-slate-900 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
              {lang === 'es'
                ? 'Nuestro equipo de enfermería bilingüe'
                : 'Meet our bilingual care team'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {lang === 'es'
                ? 'Todo el personal está incorporado, verificado y bajo dirección clínica de la Lic. Mariana Solís para garantizar continuidad en turnos diurnos y nocturnos.'
                : 'Every team member is licensed, vetted, and clinically supervised by Mariana Solís, RN for seamless day and night coverage.'}
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 aspect-[16/9] max-h-[340px]">
            <img
              src={NURSING_IMAGES.team}
              alt="Equipo de Enfermería Care CR"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>

          <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
            {NURSES.map((nurse) => (
              <div key={nurse.id} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] text-sky-700">
                    {nurse.license} · {nurse.languages}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-slate-900">{nurse.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {lang === 'es' ? nurse.roleEs : nurse.roleEn}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      handleNurseChange(nurse.id);
                      setNavSection('reserva');
                    }}
                    className="flex-1 rounded-lg bg-[#0E3A5E] py-2 text-xs font-semibold text-white hover:bg-[#0A2B46]"
                  >
                    {lang === 'es' ? 'Ver agenda' : 'View calendar'}
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      whatsappNumber,
                      `Hola Enfermería Care CR, me gustaría consultar disponibilidad de ${nurse.name}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#15803D] text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MÓDULO DE RESERVA CON CALENDARIO, HORARIOS Y 50% */}
      {navSection === 'reserva' && (
        <form
          onSubmit={handleConfirmBooking}
          className={`p-5 ${isMobile ? 'space-y-5' : 'max-w-5xl mx-auto py-8 grid grid-cols-12 gap-6 items-start'}`}
        >
          <div className={`${isMobile ? 'space-y-5' : 'col-span-7 space-y-5'}`}>
            {/* 1. Profesional */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="text-xs font-bold text-slate-900">
                {lang === 'es' ? '1. Elige profesional (la disponibilidad cambia por persona)' : '1. Choose nurse (calendar updates per clinician)'}
              </p>
              <div className={`grid gap-2 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                {NURSES.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNurseChange(n.id)}
                    className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                      selectedNurseId === n.id
                        ? 'border-sky-700 bg-sky-50 text-[#0E3A5E]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="font-bold">{n.name}</p>
                    <p className="text-[11px] opacity-80 mt-0.5">{n.license}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Servicio, duración y zona */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="text-xs font-bold text-slate-900">
                {lang === 'es' ? '2. Servicio, turno y zona' : '2. Service, duration & location'}
              </p>
              <div className={`grid gap-2 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                {copy.services.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedService(s.id);
                      setBookedRef(null);
                    }}
                    className={`rounded-lg border p-2.5 text-left text-xs ${
                      selectedService === s.id
                        ? 'border-sky-700 bg-sky-50 font-semibold text-[#0E3A5E]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="block">{s.name}</span>
                    <span className="font-mono text-[11px] text-sky-700">${s.rate4h}/4h</span>
                  </button>
                ))}
              </div>
              <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div className="grid grid-cols-3 gap-1.5">
                  {([4, 8, 12] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHours(h)}
                      className={`rounded-lg border py-2 text-xs font-mono font-semibold ${
                        hours === h ? 'bg-[#0E3A5E] text-white border-[#0E3A5E]' : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {h} hrs
                    </button>
                  ))}
                </div>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  {zones.map((z) => (
                    <option key={z} value={z}>{z}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Calendario de disponibilidad */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-sky-700" />
                  <span>
                    {lang === 'es' ? `3. Calendario — ${activeNurse.name}` : `3. Calendar — ${activeNurse.name}`}
                  </span>
                </span>
                <span className="text-[11px] text-slate-500">
                  {lang === 'es' ? 'Gris = ocupado' : 'Gray = booked'}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {days.map((d) => {
                  const unavailable = activeNurse.unavailableDays.includes(d.idx);
                  const active = selectedDayIdx === d.idx;
                  return (
                    <button
                      key={d.idx}
                      type="button"
                      disabled={unavailable}
                      onClick={() => {
                        setSelectedDayIdx(d.idx);
                        setBookedRef(null);
                      }}
                      className={`rounded-lg border py-2 text-center transition-colors ${
                        unavailable
                          ? 'border-slate-100 bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                          : active
                            ? 'border-[#0E3A5E] bg-[#0E3A5E] text-white'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-sky-600'
                      }`}
                    >
                      <span className="block text-[10px] uppercase">
                        {lang === 'es' ? d.weekEs : d.weekEn}
                      </span>
                      <span className="block font-mono text-xs font-bold tabular-nums">{d.dayNum}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2 inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-sky-700" />
                  <span>{lang === 'es' ? 'Horarios de inicio disponibles' : 'Available start times'}</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const busy = busySlotsForDay.includes(slot);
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
                              ? 'border-sky-700 bg-sky-50 text-[#0E3A5E] font-bold'
                              : 'border-slate-200 text-slate-700 hover:border-sky-500'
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

          {/* Columna de resumen + 50% pasarela / SINPE */}
          <div className={`${isMobile ? '' : 'col-span-5'} rounded-2xl border border-slate-200 bg-[#0E3A5E] text-white p-5 space-y-4`}>
            <div>
              <p className="text-xs text-sky-200">
                {activeNurse.name} · {activeDay.isoLabel} · {selectedSlot}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold tabular-nums">${totalUsd} USD</span>
                <span className="font-mono text-xs text-sky-200 tabular-nums">
                  ₡{(totalUsd * CRC_RATE).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between font-semibold text-white">
                <span>{lang === 'es' ? 'Adelanto para reservar (50%)' : '50% Booking deposit'}</span>
                <span className="font-mono tabular-nums">${depositUsd} USD (₡{(depositUsd * CRC_RATE).toLocaleString()})</span>
              </div>
              <div className="flex justify-between text-sky-200">
                <span>{lang === 'es' ? 'Saldo al iniciar el turno (50%)' : 'Balance on arrival (50%)'}</span>
                <span className="font-mono tabular-nums">${remainingUsd} USD</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-sky-100">
                {lang === 'es' ? 'Método para cancelar el 50%:' : '50% deposit payment method:'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('sinpe')}
                  className={`rounded-lg border p-2.5 text-left text-xs transition-colors ${
                    paymentMethod === 'sinpe'
                      ? 'border-white bg-white text-[#0E3A5E] font-bold'
                      : 'border-white/25 bg-white/5 text-white'
                  }`}
                >
                  <Smartphone className="h-4 w-4 mb-1" />
                  <span>SINPE Móvil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('pasarela')}
                  className={`rounded-lg border p-2.5 text-left text-xs transition-colors ${
                    paymentMethod === 'pasarela'
                      ? 'border-white bg-white text-[#0E3A5E] font-bold'
                      : 'border-white/25 bg-white/5 text-white'
                  }`}
                >
                  <CreditCard className="h-4 w-4 mb-1" />
                  <span>{lang === 'es' ? 'Pasarela / Tarjeta' : 'Card Gateway'}</span>
                </button>
              </div>

              {paymentMethod === 'sinpe' ? (
                <div className="rounded-lg bg-white/10 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span>SINPE: <strong className="font-mono">7025-5586</strong></span>
                    <button
                      type="button"
                      onClick={handleCopySinpe}
                      className="inline-flex items-center gap-1 text-[11px] text-sky-200 hover:text-white"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedSinpe ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={sinpeRef}
                    onChange={(e) => setSinpeRef(e.target.value)}
                    placeholder={lang === 'es' ? 'N.° de comprobante SINPE (demo)' : 'SINPE ref. number (demo)'}
                    className="w-full rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white placeholder:text-sky-200/70"
                  />
                </div>
              ) : (
                <p className="rounded-lg bg-white/10 p-3 text-[11px] text-sky-100 leading-relaxed">
                  {lang === 'es'
                    ? 'En la versión conectada redirige a Tilopay / Stripe / ONVO para pagar el 50% con Visa, Mastercard o Apple Pay.'
                    : 'In production this connects to Tilopay / Stripe / ONVO for secure 50% Visa, Mastercard, or Apple Pay checkout.'}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-sky-300/25 bg-sky-950/40 p-3 text-[11px] leading-relaxed text-sky-100">
              <p className="font-semibold text-white mb-0.5">{copy.policyTitle}</p>
              <p>{copy.policyBody}</p>
            </div>

            <input
              type="text"
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder={lang === 'es' ? 'Nombre del paciente o contacto' : 'Patient or contact name'}
              className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-sky-200/70"
            />

            {bookedRef ? (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/20 p-3.5 text-xs space-y-2.5">
                <p className="font-bold text-emerald-100 inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4" />
                  {lang === 'es' ? `Reserva demo ${bookedRef} registrada` : `Sample booking ${bookedRef} saved`}
                </p>
                <a
                  href={buildWhatsAppUrl(whatsappNumber, `${waMessage} Ref: ${bookedRef} — Paciente: ${patientName}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#15803D] py-2 font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{lang === 'es' ? 'Confirmar comprobante por WhatsApp' : 'Send confirmation on WhatsApp'}</span>
                </a>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-white py-2.5 text-xs font-bold text-[#0E3A5E] hover:bg-sky-50"
                >
                  {lang === 'es'
                    ? `Reservar turno (adelanto $${depositUsd} USD)`
                    : `Reserve shift ($${depositUsd} USD deposit)`}
                </button>
                <a
                  href={buildWhatsAppUrl(whatsappNumber, waMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/25 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{copy.waBtn}</span>
                </a>
              </div>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
