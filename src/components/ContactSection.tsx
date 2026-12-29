import { useState, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Check, Loader2, Mail, MapPin, MessageCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildWhatsAppUrl, getAnalyticsContext, trackEvent } from '../lib/analytics';
import { UI_COPY, useLanguage } from '../lib/i18n';
import { ScrollReveal } from './ScrollReveal';

interface ContactSectionProps {
  whatsappNumber: string;
  contactEmail: string;
  agencyLocation: string;
}

const SERVICE_OPTIONS = [
  'Página web sencilla con WhatsApp',
  'Sitio interactivo con efectos 3D',
  'Portal de bienes raíces con CRM',
  'Aplicación web empresarial + CRM',
  'Chatbot potenciado por Gemini',
  'Catálogo B2B / Uniformes / Servicios',
  'Mantenimiento y soporte para cambios',
  'Otro proyecto a la medida',
];

const SERVICE_OPTIONS_EN: Record<string, string> = {
  'Página web sencilla con WhatsApp': 'Simple website with WhatsApp',
  'Sitio interactivo con efectos 3D': 'Interactive 3D website',
  'Portal de bienes raíces con CRM': 'Real estate portal with CRM',
  'Aplicación web empresarial + CRM': 'Business web app + CRM',
  'Chatbot potenciado por Gemini': 'Gemini-powered chatbot',
  'Catálogo B2B / Uniformes / Servicios': 'B2B catalog / Uniforms / Services',
  'Mantenimiento y soporte para cambios': 'Maintenance & ongoing support',
  'Otro proyecto a la medida': 'Other custom project',
};

export function ContactSection({
  whatsappNumber,
  contactEmail,
  agencyLocation,
}: ContactSectionProps) {
  const { lang } = useLanguage();
  const copy = UI_COPY[lang].contact;
  const isEn = lang === 'en';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [serviceInterest, setServiceInterest] = useState(SERVICE_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 2) {
      setErrorMsg(isEn ? 'Please enter your full name.' : 'Por favor ingresa tu nombre.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(
        isEn ? 'Please enter a valid email address.' : 'Por favor ingresa un correo electrónico válido.'
      );
      return;
    }

    setSubmitting(true);
    const { sessionId, meta } = getAnalyticsContext();

    try {
      await addDoc(collection(db, 'leads'), {
        name: cleanName.slice(0, 120),
        email: cleanEmail.slice(0, 160),
        phone: phone.trim().slice(0, 40),
        company: company.trim().slice(0, 120),
        serviceInterest: serviceInterest.slice(0, 120),
        message: message.trim().slice(0, 1200),
        source: `${meta.source} · ${meta.deviceType} · Formulario`.slice(0, 80),
        sessionId,
        status: 'nuevo',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSuccess(true);
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setMessage('');
      void trackEvent('lead_submit', serviceInterest);
    } catch (err) {
      setErrorMsg(
        isEn
          ? 'Could not send your inquiry. Please contact us via WhatsApp or email.'
          : 'No se pudo enviar tu solicitud. Escríbenos por WhatsApp o correo.'
      );
      try {
        handleFirestoreError(err, OperationType.CREATE, 'leads');
      } catch {
        // Logged by handler
      }
    } finally {
      setSubmitting(false);
    }
  };

  const quickWaUrl = buildWhatsAppUrl(
    whatsappNumber,
    isEn
      ? 'Hi Berman Estudio Digital, I would like information to build my website or web app.'
      : 'Hola Berman Estudio Digital, quiero información para crear mi página web o aplicación.'
  );

  return (
    <section id="contacto" className="py-16 sm:py-20 lg:py-28 bg-white border-t border-slate-200/80">
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <div className="grid gap-12 lg:grid-cols-12 items-start">
          <ScrollReveal className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#1D4ED8]">{copy.eyebrow}</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                {copy.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {copy.description}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <a
                href={quickWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackEvent('whatsapp_click', 'Sección Contacto', 'whatsappClicks')}
                className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-slate-900 hover:bg-emerald-50 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#15803D] text-white shrink-0">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{copy.waTitle}</p>
                    <p className="font-mono text-xs text-slate-600 tabular-nums">
                      +{whatsappNumber}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#15803D] whitespace-nowrap">
                  {copy.waAction}
                </span>
              </a>

              <a
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                  isEn
                    ? 'Web project inquiry — Berman Estudio Digital'
                    : 'Consulta de proyecto web — Berman Estudio Digital'
                )}`}
                onClick={() => void trackEvent('email_click', 'Sección Contacto', 'emailClicks')}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-slate-900 hover:bg-slate-100/80 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white shrink-0">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{copy.emailTitle}</p>
                    <p className="text-xs text-slate-600 truncate">{contactEmail}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#1D4ED8] whitespace-nowrap pl-3">
                  {copy.emailAction}
                </span>
              </a>

              <div className="flex items-center gap-3 px-1 pt-2 text-xs text-slate-500">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{agencyLocation}</span>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal
            delayMs={90}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#F6F8FB] p-6 sm:p-8"
          >
            {success ? (
              <div className="py-10 text-center space-y-4">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[#15803D]">
                  <Check className="h-6 w-6" />
                </span>
                <h3 className="text-xl font-bold text-slate-900">{copy.successTitle}</h3>
                <p className="mx-auto max-w-md text-sm text-slate-600 leading-relaxed">
                  {copy.successDesc}
                </p>
                <button
                  type="button"
                  onClick={() => setSuccess(false)}
                  className="inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  {copy.sendAnother}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900">{copy.formTitle}</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="lead-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                      {copy.nameLabel}
                    </label>
                    <input
                      id="lead-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isEn ? 'e.g. Laura Quesada' : 'Ej. Laura Quesada'}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                      {copy.emailLabel}
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isEn ? 'you@company.com' : 'correo@tuempresa.com'}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="lead-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                      {copy.phoneLabel}
                    </label>
                    <input
                      id="lead-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+506 8888 0000"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="lead-company" className="block text-xs font-medium text-slate-700 mb-1.5">
                      {copy.companyLabel}
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={isEn ? 'e.g. Brokerage, architect, clinic' : 'Ej. Corredora, arquitecto, clínica'}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="lead-service" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {copy.interestLabel}
                  </label>
                  <select
                    id="lead-service"
                    value={serviceInterest}
                    onChange={(e) => setServiceInterest(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {isEn ? SERVICE_OPTIONS_EN[opt] || opt : opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="lead-message" className="block text-xs font-medium text-slate-700 mb-1.5">
                    {copy.messageLabel}
                  </label>
                  <textarea
                    id="lead-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isEn
                        ? 'What do you need to achieve with your site or app? (e.g. listings, English/Spanish, WhatsApp, CRM...)'
                        : '¿Qué necesitas lograr con tu sitio web o aplicación? (ej. mostrar propiedades, atender extranjeros en inglés, conectar WhatsApp, CRM...)'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{copy.submitBtn}</span>
                </button>
              </form>
            )}
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
