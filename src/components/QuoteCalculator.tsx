import { useMemo, useState, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Check, Gift, Loader2, Mail, MessageCircle, Printer, ShieldCheck, Sparkles, Wrench } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  HOURLY_SUPPORT_RATE_USD,
  MAINTENANCE_BILLING_CYCLES,
  MAINTENANCE_PLANS,
  QUOTE_EXTRAS,
  QUOTE_PROJECT_TYPES,
  type MaintenanceBillingCycle,
  type PromoSettings,
} from '../lib/siteData';
import { buildWhatsAppUrl, getAnalyticsContext, trackEvent } from '../lib/analytics';
import { MAINTENANCE_TRANSLATIONS_EN, UI_COPY, useLanguage } from '../lib/i18n';
import {
  BILLING_CYCLES_EN,
  QUOTE_COLLAGE_LABELS_EN,
  QUOTE_EXTRAS_EN,
  QUOTE_PROJECT_TYPES_EN,
} from '../lib/i18nDeep';
import { ScrollReveal } from './ScrollReveal';
import { QuoteSummaryModal } from './QuoteSummaryModal';

interface QuoteCalculatorProps {
  whatsappNumber: string;
  contactEmail: string;
  usdToCrc: number;
  initialProjectTypeId?: string;
  initialMaintenancePlanId?: string;
  promo?: PromoSettings;
  servicePrices?: Record<string, number>;
  maintenancePrices?: Record<string, number>;
  hourlyRateUsd?: number;
  onClaimPromo?: () => void;
}

const SERVICE_PRICE_MAP: Record<string, string> = {
  sencilla: '01',
  'interactiva-3d': '02',
  inmobiliaria: '03',
  'webapp-crm': '04',
};

const QUOTE_COLLAGE_TILES: Array<{
  typeId: string;
  label: string;
  image: string;
  altEs: string;
  altEn: string;
}> = [
  {
    typeId: 'inmobiliaria',
    label: 'Bienes raíces',
    image: '/src/assets/images/portfolio_berman_re_1798008864497.jpg',
    altEs: 'Residencia contemporánea para portal inmobiliario',
    altEn: 'Contemporary residence for real estate portal',
  },
  {
    typeId: 'interactiva-3d',
    label: 'Arquitectura 3D',
    image: '/src/assets/images/mora_pabellon_bruma_1798127597799.jpg',
    altEs: 'Pabellón arquitectónico contemporáneo para sitio interactivo 3D',
    altEn: 'Contemporary architectural pavilion for interactive 3D site',
  },
  {
    typeId: 'sencilla',
    label: 'Web profesional',
    image: '/src/assets/images/portfolio_odontologia_1798009851482.jpg',
    altEs: 'Consultorio minimalista para página web profesional',
    altEn: 'Minimalist studio clinic for professional website',
  },
  {
    typeId: 'tienda-online',
    label: 'Tienda online',
    image: '/src/assets/images/store_ropa_hero_1798010339928.jpg',
    altEs: 'Colección de moda minimalista para tienda digital',
    altEn: 'Minimalist fashion collection for online store',
  },
  {
    typeId: 'webapp-crm',
    label: 'Apps y CRM',
    image: '/src/assets/images/portfolio_logistica_1798009853844.jpg',
    altEs: 'Centro logístico moderno para aplicación web con CRM',
    altEn: 'Modern logistics hub for web app with CRM',
  },
];

export function QuoteCalculator({
  whatsappNumber,
  contactEmail,
  usdToCrc,
  initialProjectTypeId,
  initialMaintenancePlanId,
  promo,
  servicePrices,
  maintenancePrices,
  hourlyRateUsd,
  onClaimPromo,
}: QuoteCalculatorProps) {
  const { lang } = useLanguage();
  const copy = UI_COPY[lang].quote;
  const isEn = lang === 'en';
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);

  const hourlyRate = hourlyRateUsd && hourlyRateUsd >= 10 ? hourlyRateUsd : HOURLY_SUPPORT_RATE_USD;

  const projectTypes = useMemo(
    () =>
      QUOTE_PROJECT_TYPES.map((type) => {
        const mappedKey = SERVICE_PRICE_MAP[type.id];
        const liveBase = mappedKey && servicePrices?.[mappedKey];
        const en = isEn ? QUOTE_PROJECT_TYPES_EN[type.id] : undefined;
        return {
          ...type,
          baseUsd: typeof liveBase === 'number' && liveBase >= 100 ? liveBase : type.baseUsd,
          label: en?.label || type.label,
          description: en?.description || type.description,
          baseWeeks: en?.baseWeeks || type.baseWeeks,
        };
      }),
    [isEn, servicePrices]
  );

  const quoteExtras = useMemo(
    () =>
      QUOTE_EXTRAS.map((extra) => {
        const en = isEn ? QUOTE_EXTRAS_EN[extra.id] : undefined;
        return {
          ...extra,
          label: en?.label || extra.label,
          detail: en?.detail || extra.detail,
        };
      }),
    [isEn]
  );

  const maintenancePlans = useMemo(
    () =>
      MAINTENANCE_PLANS.map((plan) => {
        const liveMonthly = maintenancePrices?.[plan.id];
        const en = isEn ? MAINTENANCE_TRANSLATIONS_EN[plan.id] : undefined;
        return {
          ...plan,
          monthlyUsd:
            typeof liveMonthly === 'number' && liveMonthly >= 15
              ? liveMonthly
              : plan.monthlyUsd,
          name: en?.name || plan.name,
          subtitle: en?.subtitle || plan.subtitle,
          responseTime: en?.responseTime || plan.responseTime,
          changesIncluded: en?.changesIncluded || plan.changesIncluded,
        };
      }),
    [isEn, maintenancePrices]
  );

  const billingCycles = useMemo(
    () =>
      MAINTENANCE_BILLING_CYCLES.map((cycle) => {
        const en = isEn ? BILLING_CYCLES_EN[cycle.id] : undefined;
        return {
          ...cycle,
          label: en?.label || cycle.label,
          note: en?.note || cycle.note,
        };
      }),
    [isEn]
  );

  const startingTypeId = initialProjectTypeId || 'inmobiliaria';
  const [selectedTypeId, setSelectedTypeId] = useState<string>(startingTypeId);
  const [pagesCount, setPagesCount] = useState<number>(
    startingTypeId === 'mantenimiento' ? 5 : 6
  );
  const [selectedExtras, setSelectedExtras] = useState<string[]>(
    startingTypeId === 'mantenimiento' ? [] : ['whatsapp-auto', 'seo-analytics']
  );
  const [maintenancePlanId, setMaintenancePlanId] = useState<string>(
    initialMaintenancePlanId || (startingTypeId === 'mantenimiento' ? 'profesional' : 'none')
  );
  const [billingCycle, setBillingCycle] = useState<MaintenanceBillingCycle>('mensual');
  const [supportHours, setSupportHours] = useState<number>(3);
  const [urgency, setUrgency] = useState<'normal' | 'prioritario'>('normal');
  const [businessType, setBusinessType] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  const [aiRecommendation, setAiRecommendation] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedQuoteId, setSubmittedQuoteId] = useState<string | null>(null);
  const [quoteInteracted, setQuoteInteracted] = useState(false);

  const isStandaloneMaintenance = selectedTypeId === 'mantenimiento';

  const selectedProject = useMemo(
    () => projectTypes.find((p) => p.id === selectedTypeId) || projectTypes[0],
    [projectTypes, selectedTypeId]
  );

  const selectedMaintenancePlan = useMemo(
    () => maintenancePlans.find((m) => m.id === maintenancePlanId) || null,
    [maintenancePlanId, maintenancePlans]
  );

  const selectedBilling = useMemo(
    () => billingCycles.find((b) => b.id === billingCycle) || billingCycles[0],
    [billingCycle, billingCycles]
  );

  const pricing = useMemo(() => {
    const extraPages = Math.max(0, pagesCount - selectedProject.includedPages);
    const perExtraPage = isStandaloneMaintenance ? 25 : 85;
    const pagesCost = extraPages * perExtraPage;
    const extrasCost = selectedExtras.reduce((sum, id) => {
      const found = quoteExtras.find((e) => e.id === id);
      return sum + (found ? found.priceUsd : 0);
    }, 0);
    const hourlySupportCost =
      maintenancePlanId === 'por-hora' ? supportHours * hourlyRate : 0;

    const projectSubtotal =
      selectedProject.baseUsd + pagesCost + extrasCost + hourlySupportCost;
    const urgencyFee = urgency === 'prioritario' ? Math.round(projectSubtotal * 0.25) : 0;
    const oneTimeTotalUsd = Math.round(projectSubtotal + urgencyFee);

    const monthlyDiscountedUsd = selectedMaintenancePlan
      ? Math.round(
          selectedMaintenancePlan.monthlyUsd * (1 - selectedBilling.discountRate)
        )
      : 0;
    const cycleTotalUsd = selectedMaintenancePlan
      ? Math.round(
          selectedMaintenancePlan.monthlyUsd *
            selectedBilling.months *
            (1 - selectedBilling.discountRate)
        )
      : 0;
    const monthlyDiscountedCrc = Math.round(monthlyDiscountedUsd * usdToCrc);
    const cycleTotalCrc = Math.round(cycleTotalUsd * usdToCrc);

    const headlineUsd =
      isStandaloneMaintenance && selectedMaintenancePlan
        ? oneTimeTotalUsd + cycleTotalUsd
        : oneTimeTotalUsd;
    const headlineCrc = Math.round(headlineUsd * usdToCrc);

    const extraWeeks = selectedExtras.reduce((sum, id) => {
      const found = quoteExtras.find((e) => e.id === id);
      return sum + (found ? found.weeksDelta : 0);
    }, 0);

    let estimatedWeeks: string;
    if (isStandaloneMaintenance) {
      if (isEn) {
        estimatedWeeks = urgency === 'prioritario' ? '24 – 48 hours' : '3 – 5 business days';
      } else {
        estimatedWeeks = urgency === 'prioritario' ? '24 – 48 horas' : '3 – 5 días hábiles';
      }
    } else {
      const minBase = parseInt(selectedProject.baseWeeks.split('–')[0] || '2', 10) || 2;
      const maxBase =
        parseInt(selectedProject.baseWeeks.split('–')[1] || String(minBase + 2), 10) ||
        minBase + 2;
      const adjMin = Math.max(
        1,
        Math.round((minBase + extraWeeks) * (urgency === 'prioritario' ? 0.75 : 1))
      );
      const adjMax = Math.max(
        adjMin + 1,
        Math.round((maxBase + extraWeeks) * (urgency === 'prioritario' ? 0.8 : 1))
      );
      estimatedWeeks = isEn ? `${adjMin} to ${adjMax} weeks` : `${adjMin} a ${adjMax} semanas`;
    }

    return {
      perExtraPage,
      pagesCost,
      extrasCost,
      hourlySupportCost,
      urgencyFee,
      oneTimeTotalUsd,
      monthlyDiscountedUsd,
      monthlyDiscountedCrc,
      cycleTotalUsd,
      cycleTotalCrc,
      headlineUsd,
      headlineCrc,
      estimatedWeeks,
    };
  }, [
    hourlyRate,
    isEn,
    isStandaloneMaintenance,
    maintenancePlanId,
    pagesCount,
    quoteExtras,
    selectedBilling,
    selectedExtras,
    selectedMaintenancePlan,
    selectedProject,
    supportHours,
    urgency,
    usdToCrc,
  ]);

  const markStarted = () => {
    if (!quoteInteracted) {
      setQuoteInteracted(true);
      void trackEvent('section_view', 'Cotizador iniciado', 'quoteStarts');
    }
  };

  const toggleExtra = (id: string) => {
    markStarted();
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const maintenanceSummaryLabel = useMemo(() => {
    if (selectedMaintenancePlan) {
      return isEn
        ? `Maintenance: ${selectedMaintenancePlan.name} ($${pricing.monthlyDiscountedUsd}/mo · ${selectedBilling.label})`
        : `Mantenimiento: ${selectedMaintenancePlan.name} ($${pricing.monthlyDiscountedUsd}/mes · ${selectedBilling.label})`;
    }
    if (maintenancePlanId === 'por-hora') {
      return isEn
        ? `On-demand support: ${supportHours} hr ($${pricing.hourlySupportCost} USD)`
        : `Soporte puntual: ${supportHours} h ($${pricing.hourlySupportCost} USD)`;
    }
    return '';
  }, [
    isEn,
    maintenancePlanId,
    pricing.hourlySupportCost,
    pricing.monthlyDiscountedUsd,
    selectedBilling.label,
    selectedMaintenancePlan,
    supportHours,
  ]);

  const extraLabels = useMemo(() => {
    const base = selectedExtras
      .map((id) => quoteExtras.find((e) => e.id === id)?.label || '')
      .filter(Boolean);
    if (maintenanceSummaryLabel) {
      base.push(maintenanceSummaryLabel);
    }
    return base;
  }, [maintenanceSummaryLabel, quoteExtras, selectedExtras]);

  const handleSelectProjectType = (typeId: string, includedPages: number) => {
    markStarted();
    setSelectedTypeId(typeId);
    if (typeId === 'mantenimiento') {
      setSelectedExtras([]);
      setPagesCount(5);
      if (maintenancePlanId === 'none') {
        setMaintenancePlanId('profesional');
      }
    } else {
      setPagesCount((prev) => Math.max(includedPages, prev));
    }
  };

  const handleAskRecommendation = async () => {
    markStarted();
    setLoadingAi(true);
    setAiError('');
    try {
      const res = await fetch('/api/quote-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          projectLabel: selectedProject.label,
          pagesCount,
          extras: extraLabels,
          maintenancePlan:
            maintenanceSummaryLabel ||
            (isEn ? 'No monthly maintenance plan' : 'Sin plan de mantenimiento mensual'),
          urgency,
          estimatedUsd: pricing.headlineUsd,
          estimatedWeeks: pricing.estimatedWeeks,
          businessType:
            businessType.trim() || (isEn ? 'Professional services' : 'Servicios profesionales'),
        }),
      });
      const data = (await res.json()) as { recommendation?: string; error?: string };
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isEn
              ? 'Could not generate recommendation.'
              : 'No se pudo generar la recomendación.')
        );
      }
      setAiRecommendation(data.recommendation || '');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not connect to Gemini right now.'
            : 'No se pudo conectar con Gemini en este momento.'
      );
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const name = clientName.trim();
    const email = clientEmail.trim();
    const phone = clientPhone.trim();

    if (name.length < 2) {
      setSubmitError(isEn ? 'Please enter your full name.' : 'Ingresa tu nombre completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSubmitError(
        isEn ? 'Please enter a valid email address.' : 'Ingresa un correo electrónico válido.'
      );
      return;
    }

    setSubmitting(true);
    const { sessionId, meta } = getAnalyticsContext();

    try {
      const enrichedSource = `${meta.source} · ${meta.deviceType} · Cotizador`.slice(0, 80);

      const quoteRef = await addDoc(collection(db, 'quotes'), {
        clientName: name.slice(0, 120),
        clientEmail: email.slice(0, 160),
        clientPhone: phone.slice(0, 40),
        businessType: (businessType.trim() || 'No especificado').slice(0, 120),
        projectType: selectedProject.label.slice(0, 120),
        pagesCount: Math.max(1, Math.min(50, pagesCount)),
        extras: extraLabels.slice(0, 10),
        urgency,
        estimatedUsd: Math.max(100, Math.min(100000, pricing.headlineUsd)),
        estimatedWeeks: pricing.estimatedWeeks.slice(0, 40),
        aiRecommendation: aiRecommendation.slice(0, 800),
        source: enrichedSource,
        sessionId,
        status: 'pendiente',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const maintenanceMsg = selectedMaintenancePlan
        ? ` · ${selectedMaintenancePlan.name}: $${pricing.monthlyDiscountedUsd}/mes (${selectedBilling.label})`
        : maintenancePlanId === 'por-hora'
          ? ` · Soporte puntual: ${supportHours} h ($${pricing.hourlySupportCost} USD)`
          : '';

      await addDoc(collection(db, 'leads'), {
        name: name.slice(0, 120),
        email: email.slice(0, 160),
        phone: phone.slice(0, 40),
        company: (businessType.trim() || 'Cotizador web').slice(0, 120),
        serviceInterest: selectedProject.label.slice(0, 120),
        message: `Cotización automática #${quoteRef.id.slice(-6)} · $${pricing.headlineUsd.toLocaleString()} USD (${pricing.estimatedWeeks}) · ${pagesCount} secciones${maintenanceMsg} · Extras: ${extraLabels.join(', ') || 'Ninguno'}.`.slice(
          0,
          1200
        ),
        source: enrichedSource,
        sessionId,
        status: 'nuevo',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSubmittedQuoteId(quoteRef.id);
      void trackEvent('quote_submit', `${selectedProject.label} ($${pricing.headlineUsd})`);
    } catch (err) {
      setSubmitError(
        isEn
          ? 'Could not save your quote. Please try again or reach us on WhatsApp.'
          : 'No se pudo guardar la cotización. Intenta nuevamente o contáctanos por WhatsApp.'
      );
      try {
        handleFirestoreError(err, OperationType.CREATE, 'quotes');
      } catch {
        // Already logged
      }
    } finally {
      setSubmitting(false);
    }
  };

  const maintenanceWaLine = selectedMaintenancePlan
    ? isEn
      ? `\n• Maintenance: ${selectedMaintenancePlan.name} — $${pricing.monthlyDiscountedUsd} USD/mo (${selectedBilling.label}: $${pricing.cycleTotalUsd} USD)`
      : `\n• Mantenimiento: ${selectedMaintenancePlan.name} — $${pricing.monthlyDiscountedUsd} USD/mes (${selectedBilling.label}: $${pricing.cycleTotalUsd} USD)`
    : maintenancePlanId === 'por-hora'
      ? isEn
        ? `\n• On-demand support: ${supportHours} hours ($${pricing.hourlySupportCost} USD)`
        : `\n• Soporte puntual: ${supportHours} horas ($${pricing.hourlySupportCost} USD)`
      : '';

  const selectedExtraNames = selectedExtras
    .map((id) => quoteExtras.find((e) => e.id === id)?.label || '')
    .filter(Boolean)
    .join(', ');

  const whatsappSummary = isEn
    ? `Hi Berman Estudio Digital, I just built an estimate:\n• Type: ${selectedProject.label}\n• Sections: ${pagesCount}\n• Modules: ${
        selectedExtraNames || 'None'
      }${maintenanceWaLine}\n• Timeline: ${
        urgency === 'prioritario' ? 'Priority' : 'Standard'
      } (${pricing.estimatedWeeks})\n• Estimate ${
        isStandaloneMaintenance && selectedMaintenancePlan
          ? 'setup + first period'
          : 'project (one-time)'
      }: $${pricing.headlineUsd.toLocaleString()} USD (approx. ₡${pricing.headlineCrc.toLocaleString()})\n${
        clientName ? `• Name: ${clientName}\n` : ''
      }${businessType ? `• Business: ${businessType}` : ''}`
    : `Hola Berman Estudio Digital, acabo de cotizar:\n• Tipo: ${selectedProject.label}\n• Secciones: ${pagesCount}\n• Módulos: ${
        selectedExtraNames || 'Ninguno'
      }${maintenanceWaLine}\n• Plazo: ${
        urgency === 'prioritario' ? 'Prioritario' : 'Normal'
      } (${pricing.estimatedWeeks})\n• Estimado ${
        isStandaloneMaintenance && selectedMaintenancePlan
          ? 'inicial + primer periodo'
          : 'proyecto (único)'
      }: $${pricing.headlineUsd.toLocaleString()} USD (aprox. ₡${pricing.headlineCrc.toLocaleString()})\n${
        clientName ? `• Nombre: ${clientName}\n` : ''
      }${businessType ? `• Negocio: ${businessType}` : ''}`;

  const mailtoHref = `mailto:${encodeURIComponent(
    contactEmail
  )}?subject=${encodeURIComponent(
    isEn ? `Web quote: ${selectedProject.label}` : `Cotización web: ${selectedProject.label}`
  )}&body=${encodeURIComponent(whatsappSummary)}`;

  return (
    <section id="cotizador" className="py-16 sm:py-20 lg:py-28 bg-[#F6F8FB]">
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          <ScrollReveal className="flex flex-col justify-center lg:col-span-5">
            <p className="text-sm font-medium text-[#1D4ED8]">{copy.eyebrow}</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              {copy.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {copy.description}
            </p>
            <p className="mt-5 text-xs text-slate-500">
              {copy.collageHint}
            </p>
          </ScrollReveal>

          <ScrollReveal
            delayMs={90}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3"
          >
            <div aria-label={isEn ? 'Project and service collage' : 'Collage de tipos de proyectos y servicios'}>
              <div className="grid grid-cols-2 gap-2.5 sm:h-[260px] sm:grid-cols-12 sm:gap-3 lg:h-[280px]">
                {/* Columna izquierda alta: Bienes raíces */}
                {(() => {
                  const tile = QUOTE_COLLAGE_TILES[0];
                  const included =
                    projectTypes.find((p) => p.id === tile.typeId)?.includedPages || 6;
                  const isSelected = selectedTypeId === tile.typeId;
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelectProjectType(tile.typeId, included)}
                      className={`group relative col-span-2 h-44 overflow-hidden rounded-xl bg-slate-100 text-left transition duration-200 sm:col-span-5 sm:h-full ${
                        isSelected ? 'ring-2 ring-[#1D4ED8] ring-offset-2 ring-offset-white' : ''
                      }`}
                    >
                      <img
                        src={tile.image}
                        alt={isEn ? tile.altEn : tile.altEs}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.opacity = '0';
                        }}
                        className="h-full w-full object-cover object-center saturate-[0.88] transition-transform duration-300 group-hover:scale-[1.03] group-hover:saturate-100 sm:absolute sm:inset-0"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent px-3 pb-2.5 pt-8">
                        <span className="text-xs font-medium text-white tracking-wide">
                          {isEn ? QUOTE_COLLAGE_LABELS_EN[tile.typeId] || tile.label : tile.label}
                        </span>
                      </div>
                    </button>
                  );
                })()}

                {/* Columna central: 2 proyectos */}
                <div className="col-span-1 grid grid-rows-2 gap-2.5 sm:col-span-4 sm:gap-3">
                  {QUOTE_COLLAGE_TILES.slice(1, 3).map((tile) => {
                    const included =
                      projectTypes.find((p) => p.id === tile.typeId)?.includedPages || 5;
                    const isSelected = selectedTypeId === tile.typeId;
                    return (
                      <button
                        key={tile.typeId}
                        type="button"
                        onClick={() => handleSelectProjectType(tile.typeId, included)}
                        className={`group relative min-h-[112px] overflow-hidden rounded-xl bg-slate-100 text-left transition duration-200 sm:min-h-0 ${
                          isSelected ? 'ring-2 ring-[#1D4ED8] ring-offset-2 ring-offset-white' : ''
                        }`}
                      >
                        <img
                          src={tile.image}
                          alt={isEn ? tile.altEn : tile.altEs}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.style.opacity = '0';
                          }}
                          className="absolute inset-0 h-full w-full object-cover object-center saturate-[0.88] transition-transform duration-300 group-hover:scale-[1.04] group-hover:saturate-100"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent px-3 pb-2 pt-6">
                          <span className="text-xs font-medium text-white tracking-wide">
                            {isEn ? QUOTE_COLLAGE_LABELS_EN[tile.typeId] || tile.label : tile.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Columna derecha: 2 proyectos */}
                <div className="col-span-1 grid grid-rows-2 gap-2.5 sm:col-span-3 sm:gap-3">
                  {QUOTE_COLLAGE_TILES.slice(3, 5).map((tile) => {
                    const included =
                      projectTypes.find((p) => p.id === tile.typeId)?.includedPages || 8;
                    const isSelected = selectedTypeId === tile.typeId;
                    return (
                      <button
                        key={tile.typeId}
                        type="button"
                        onClick={() => handleSelectProjectType(tile.typeId, included)}
                        className={`group relative min-h-[112px] overflow-hidden rounded-xl bg-slate-100 text-left transition duration-200 sm:min-h-0 ${
                          isSelected ? 'ring-2 ring-[#1D4ED8] ring-offset-2 ring-offset-white' : ''
                        }`}
                      >
                        <img
                          src={tile.image}
                          alt={isEn ? tile.altEn : tile.altEs}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.style.opacity = '0';
                          }}
                          className="absolute inset-0 h-full w-full object-cover object-center saturate-[0.88] transition-transform duration-300 group-hover:scale-[1.04] group-hover:saturate-100"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent px-3 pb-2 pt-6">
                          <span className="text-xs font-medium text-white tracking-wide">
                            {isEn ? QUOTE_COLLAGE_LABELS_EN[tile.typeId] || tile.label : tile.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12 items-start">
          {/* Configurador */}
          <ScrollReveal className="lg:col-span-7 space-y-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {isEn ? '1. Project or service type' : '1. Tipo de proyecto o servicio'}
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {projectTypes.map((type) => {
                  const active = selectedTypeId === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => handleSelectProjectType(type.id, type.includedPages)}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="min-w-0 text-sm font-semibold text-slate-900 break-words">
                          {type.label}
                        </span>
                        <span className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums shrink-0">
                          ${type.baseUsd.toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 break-words">
                        {type.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="pages-range" className="text-sm font-semibold text-slate-900">
                  {isStandaloneMaintenance
                    ? isEn ? '2. Sections or pages on current site' : '2. Secciones o páginas del sitio actual'
                    : isEn ? '2. Number of sections or views' : '2. Cantidad de secciones o vistas'}
                </label>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {pagesCount} {isEn ? 'sections' : 'secciones'}
                </span>
              </div>
              <input
                id="pages-range"
                type="range"
                min={1}
                max={20}
                value={pagesCount}
                onChange={(e) => {
                  markStarted();
                  setPagesCount(Number(e.target.value));
                }}
                className="mt-3 w-full accent-[#1D4ED8]"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                {isEn
                  ? `Base includes up to ${selectedProject.includedPages} sections. Each additional section adds $${pricing.perExtraPage} USD.`
                  : `Tu base incluye hasta ${selectedProject.includedPages} secciones. Cada sección adicional agrega $${pricing.perExtraPage} USD.`}
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {isEn ? '3. Modules & integrations' : '3. Módulos e integraciones'}{' '}
                  {isStandaloneMaintenance ? (isEn ? '(optional)' : '(opcional)') : ''}
                </h3>
                {isStandaloneMaintenance && (
                  <span className="text-xs text-slate-500">
                    {isEn ? 'To expand your current site' : 'Para ampliar tu sitio actual'}
                  </span>
                )}
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {quoteExtras.map((extra) => {
                  const checked = selectedExtras.includes(extra.id);
                  return (
                    <button
                      key={extra.id}
                      type="button"
                      onClick={() => toggleExtra(extra.id)}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                        checked
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {extra.label}
                          </span>
                          <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                            +${extra.priceUsd}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 leading-snug">
                          {extra.detail}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paso 4: Mantenimiento y soporte para cambios */}
            <div className="border-t border-slate-200 pt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
                  <span>{isEn ? '4. Maintenance & ongoing support' : '4. Mantenimiento y soporte para cambios'}</span>
                </h3>
                <span className="text-xs text-slate-500">
                  {isStandaloneMaintenance
                    ? isEn ? 'Select your plan' : 'Elige tu modalidad'
                    : isEn ? 'Optional · post-launch' : 'Opcional · post-lanzamiento'}
                </span>
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {!isStandaloneMaintenance && (
                  <button
                    type="button"
                    onClick={() => {
                      markStarted();
                      setMaintenancePlanId('none');
                    }}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      maintenancePlanId === 'none'
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {isEn ? 'No monthly plan' : 'Sin plan mensual'}
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        $0
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 leading-snug">
                      {isEn
                        ? 'Full project handover; future updates are quoted separately.'
                        : 'Entrega completa del proyecto; los cambios futuros se cotizan aparte.'}
                    </p>
                  </button>
                )}

                {maintenancePlans.map((plan) => {
                  const active = maintenancePlanId === plan.id;
                  const discounted = Math.round(
                    plan.monthlyUsd * (1 - selectedBilling.discountRate)
                  );
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => {
                        markStarted();
                        setMaintenancePlanId(plan.id);
                      }}
                      className={`rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {plan.name}
                        </span>
                        <span className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums shrink-0">
                          ${discounted}/{isEn ? 'mo' : 'mes'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 leading-snug">
                        {plan.changesIncluded} · {plan.responseTime}
                      </p>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    markStarted();
                    setMaintenancePlanId('por-hora');
                  }}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${
                    maintenancePlanId === 'por-hora'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 text-slate-500" />
                      <span>{isEn ? 'Hourly support (on-demand)' : 'Soporte por hora (puntual)'}</span>
                    </span>
                    <span className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums shrink-0">
                      ${hourlyRate}/{isEn ? 'hr' : 'h'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 leading-snug">
                    {isEn
                      ? 'No monthly retainer—ideal for specific edits or occasional tweaks.'
                      : 'Paquete sin mensualidad para cambios específicos o ajustes ocasionales.'}
                  </p>
                </button>
              </div>

              {selectedMaintenancePlan && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-xs font-medium text-slate-700">
                    {isEn ? 'Billing cycle:' : 'Frecuencia de facturación:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {billingCycles.map((cycle) => (
                      <button
                        key={cycle.id}
                        type="button"
                        onClick={() => {
                          markStarted();
                          setBillingCycle(cycle.id);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          billingCycle === cycle.id
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {cycle.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {maintenancePlanId === 'por-hora' && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      {isEn ? 'Estimated support hours' : 'Cantidad de horas estimadas'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {isEn
                        ? `$${hourlyRate} USD per hour · Added to one-time payment`
                        : `$${hourlyRate} USD por hora · Se suma al pago único`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSupportHours((h) => Math.max(1, h - 1))}
                      className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-16 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {supportHours} {isEn ? 'hr' : 'h'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSupportHours((h) => Math.min(20, h + 1))}
                      className="h-8 w-8 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">
                {isEn ? '5. Delivery priority' : '5. Prioridad de entrega'}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    markStarted();
                    setUrgency('normal');
                  }}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    urgency === 'normal'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isEn ? 'Standard timeline' : 'Plazo estándar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markStarted();
                    setUrgency('prioritario');
                  }}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    urgency === 'prioritario'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isEn ? 'Priority delivery (+25%)' : 'Entrega prioritaria (+25%)'}
                </button>
              </div>
            </div>
          </ScrollReveal>

          {/* Resumen y envío */}
          <ScrollReveal
            delayMs={100}
            className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B1220] p-6 sm:p-8 text-white lg:sticky lg:top-24"
          >
            <p className="text-xs font-medium text-slate-300">
              {isStandaloneMaintenance && selectedMaintenancePlan
                ? isEn
                  ? `Initial estimate (${selectedBilling.label})`
                  : `Estimación inicial (${selectedBilling.label})`
                : isEn
                  ? 'Project investment (one-time)'
                  : 'Inversión del proyecto (pago único)'}
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-white">
                ${pricing.headlineUsd.toLocaleString()}
              </span>
              <span className="text-sm text-slate-400">USD</span>
            </div>
            <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
              {isEn ? 'Approx.' : 'Aprox.'} ₡{pricing.headlineCrc.toLocaleString()} CRC ·{' '}
              {isStandaloneMaintenance
                ? isEn ? 'Setup time' : 'Puesta a punto'
                : isEn ? 'Est. delivery' : 'Entrega estimada'}
              : {pricing.estimatedWeeks}
            </p>

            {selectedMaintenancePlan && (
              <div className="mt-4 rounded-xl border border-sky-400/25 bg-sky-500/10 p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-sky-200">
                    {selectedMaintenancePlan.name}
                  </span>
                  <span className="font-mono text-sm font-semibold text-white tabular-nums">
                    ${pricing.monthlyDiscountedUsd}/{isEn ? 'mo' : 'mes'}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-sky-200/80 tabular-nums">
                  ₡{pricing.monthlyDiscountedCrc.toLocaleString()}/{isEn ? 'mo' : 'mes'} ·{' '}
                  {isEn ? 'Billed' : 'Facturación'} {selectedBilling.label.toLowerCase()}: $
                  {pricing.cycleTotalUsd.toLocaleString()} USD
                </p>
                <p className="mt-1 text-[11px] text-slate-300">
                  {selectedMaintenancePlan.changesIncluded} · {selectedMaintenancePlan.responseTime}
                </p>
              </div>
            )}

            <div className="mt-5 space-y-2 border-y border-white/10 py-4 text-xs text-slate-300">
              <div className="flex justify-between gap-2">
                <span>
                  {isStandaloneMaintenance
                    ? isEn ? 'Initial audit & backup' : 'Auditoría y respaldo inicial'
                    : `Base: ${selectedProject.label}`}
                </span>
                <span className="font-mono tabular-nums">
                  ${selectedProject.baseUsd.toLocaleString()}
                </span>
              </div>
              {pricing.pagesCost > 0 && (
                <div className="flex justify-between gap-2">
                  <span>{isEn ? 'Extra sections' : 'Secciones adicionales'}</span>
                  <span className="font-mono tabular-nums">
                    ${pricing.pagesCost.toLocaleString()}
                  </span>
                </div>
              )}
              {pricing.extrasCost > 0 && (
                <div className="flex justify-between gap-2">
                  <span>
                    {isEn ? 'Modules' : 'Módulos'} ({selectedExtras.length})
                  </span>
                  <span className="font-mono tabular-nums">
                    ${pricing.extrasCost.toLocaleString()}
                  </span>
                </div>
              )}
              {pricing.hourlySupportCost > 0 && (
                <div className="flex justify-between gap-2">
                  <span>
                    {isEn
                      ? `On-demand support (${supportHours} hr × $${hourlyRate})`
                      : `Soporte puntual (${supportHours} h × $${hourlyRate})`}
                  </span>
                  <span className="font-mono tabular-nums">
                    ${pricing.hourlySupportCost.toLocaleString()}
                  </span>
                </div>
              )}
              {pricing.urgencyFee > 0 && (
                <div className="flex justify-between gap-2">
                  <span>{isEn ? 'Priority delivery' : 'Prioridad de entrega'}</span>
                  <span className="font-mono tabular-nums">
                    ${pricing.urgencyFee.toLocaleString()}
                  </span>
                </div>
              )}
              {isStandaloneMaintenance && selectedMaintenancePlan && (
                <div className="flex justify-between gap-2 border-t border-white/10 pt-2 text-sky-200">
                  <span>
                    {selectedMaintenancePlan.name} ({selectedBilling.months}{' '}
                    {isEn
                      ? selectedBilling.months === 1 ? 'mo' : 'mos'
                      : selectedBilling.months === 1 ? 'mes' : 'meses'}
                    )
                  </span>
                  <span className="font-mono tabular-nums">
                    ${pricing.cycleTotalUsd.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleAskRecommendation}
                disabled={loadingAi}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-sky-400/35 bg-sky-500/10 px-4 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition-colors disabled:opacity-60"
              >
                {loadingAi ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {isEn
                    ? 'Generate technical recommendation with Gemini'
                    : 'Generar recomendación técnica con Gemini'}
                </span>
              </button>

              {aiError && <p className="mt-2 text-xs text-amber-300">{aiError}</p>}

              {aiRecommendation && (
                <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-slate-200">
                  {aiRecommendation}
                </div>
              )}

              <button
                type="button"
                onClick={() => setSummaryModalOpen(true)}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{copy.printBtn}</span>
              </button>
            </div>

            {promo?.active && (
              <div className="mt-4 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs text-amber-100">
                <p className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Gift className="h-3.5 w-3.5 shrink-0" />
                  <span>{promo.badge}</span>
                </p>
                <p className="mt-1 text-amber-100/90 leading-snug">
                  {copy.promoNote} <strong className="text-white">{promo.title}</strong>
                  {promo.promoCode ? ` (${promo.promoCode})` : ''}.
                </p>
                {onClaimPromo && (
                  <button
                    type="button"
                    onClick={onClaimPromo}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline"
                  >
                    <span>{copy.promoCta} →</span>
                  </button>
                )}
              </div>
            )}

            {submittedQuoteId ? (
              <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
                <p className="text-sm font-semibold text-emerald-200">
                  {isEn ? 'Quote saved successfully' : 'Cotización guardada correctamente'}
                </p>
                <p className="text-xs leading-relaxed text-emerald-100/90">
                  {isEn ? 'Reference ' : 'Referencia '}
                  <span className="font-mono">#{submittedQuoteId.slice(-6)}</span>.{' '}
                  {isEn
                    ? 'Logged in our CRM. You can also send it to us now via WhatsApp or email:'
                    : 'Ya quedó registrada en nuestro CRM. También puedes enviárnosla ahora por WhatsApp o correo:'}
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <a
                    href={buildWhatsAppUrl(whatsappNumber, whatsappSummary)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      void trackEvent(
                        'whatsapp_click',
                        'Cotización enviada por WhatsApp',
                        'whatsappClicks'
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{isEn ? 'Send summary on WhatsApp' : 'Enviar resumen por WhatsApp'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedQuoteId(null)}
                    className="text-xs text-slate-300 underline-offset-4 hover:underline"
                  >
                    {isEn ? 'Create another estimate' : 'Crear otra cotización'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-3">
                <input
                  type="text"
                  required
                  placeholder={isEn ? 'Your full name' : 'Tu nombre completo'}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder={isEn ? 'Email address' : 'Correo electrónico'}
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="tel"
                    placeholder={isEn ? 'WhatsApp / Phone' : 'WhatsApp / Teléfono'}
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder={isEn ? 'Industry or company' : 'Giro o empresa'}
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                {submitError && <p className="text-xs text-rose-300">{submitError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isEn ? 'Save official estimate' : 'Guardar cotización oficial'}</span>
                </button>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={buildWhatsAppUrl(whatsappNumber, whatsappSummary)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      void trackEvent(
                        'whatsapp_click',
                        'Cotizador directo WhatsApp',
                        'whatsappClicks'
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={mailtoHref}
                    onClick={() =>
                      void trackEvent(
                        'email_click',
                        'Cotizador directo Correo',
                        'emailClicks'
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Email' : 'Correo'}</span>
                  </a>
                </div>
              </form>
            )}
          </ScrollReveal>
        </div>
      </div>

      <QuoteSummaryModal
        open={summaryModalOpen}
        onClose={() => setSummaryModalOpen(false)}
        projectLabel={selectedProject.label}
        pagesCount={pagesCount}
        extras={extraLabels}
        urgencyLabel={urgency === 'prioritario' ? (isEn ? 'Priority' : 'Prioritario') : isEn ? 'Standard' : 'Normal'}
        estimatedWeeks={pricing.estimatedWeeks}
        headlineUsd={pricing.headlineUsd}
        headlineCrc={pricing.headlineCrc}
        aiRecommendation={aiRecommendation || undefined}
        clientName={clientName || undefined}
        clientEmail={clientEmail || undefined}
        clientPhone={clientPhone || undefined}
        businessType={businessType || undefined}
        promoText={
          promo?.active
            ? `${promo.title}${promo.promoCode ? ` (${promo.promoCode})` : ''}`
            : undefined
        }
        referenceId={submittedQuoteId}
        whatsappNumber={whatsappNumber}
        contactEmail={contactEmail}
        plainTextSummary={whatsappSummary}
      />
    </section>
  );
}
