import { lazy, Suspense, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowRight, Calendar, Check, Loader2, Mail, Menu, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { auth, db } from './lib/firebase';
import {
  DEFAULT_CONTACT_SETTINGS,
  DEFAULT_PROMO_SETTINGS,
  HERO_STUDIO_IMAGE,
  HOURLY_SUPPORT_RATE_USD,
  MAINTENANCE_BANNER_IMAGES,
  MAINTENANCE_PLANS,
  SERVICES,
  SERVICES_OVERVIEW_IMAGE,
  SERVICES_OVERVIEW_IMAGE_ALT,
  type PortfolioItem,
  type PromoSettings,
} from './lib/siteData';
import {
  DEFAULT_SITE_CONTENT,
  normalizeSiteContent,
  type SiteContentSettings,
} from './lib/siteContent';
import {
  DEFAULT_AVAILABILITY,
  DEFAULT_SITE_CATALOG,
  normalizeAvailability,
  normalizeSiteCatalog,
  type AvailabilitySettings,
  type SiteCatalogSettings,
} from './lib/siteCatalog';
import {
  LanguageProvider,
  LanguageToggle,
  MAINTENANCE_TRANSLATIONS_EN,
  SERVICE_TRANSLATIONS_EN,
  UI_COPY,
  useLanguage,
} from './lib/i18n';
import {
  buildWhatsAppUrl,
  initAnalyticsSession,
  trackEvent,
  trackSectionView,
} from './lib/analytics';
import { SpatialHeroCanvas } from './components/SpatialHeroCanvas';
import { PortfolioSection } from './components/PortfolioSection';
import { QuoteCalculator } from './components/QuoteCalculator';
import { ContactSection } from './components/ContactSection';
import { GeminiChatbot } from './components/GeminiChatbot';
import { AboutTeamSection } from './components/AboutTeamSection';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const LiveDemoViewer = lazy(() =>
  import('./components/LiveDemoViewer').then((m) => ({ default: m.LiveDemoViewer }))
);
import { PromoBanner } from './components/PromoBanner';
import { AppointmentSchedulerSection } from './components/AppointmentSchedulerSection';
import { ScrollReveal } from './components/ScrollReveal';
import { FaqSection } from './components/FaqSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LegalModal, type LegalTab } from './components/LegalModal';

function AppContent() {
  const { lang } = useLanguage();
  const copy = UI_COPY[lang];
  const isEn = lang === 'en';
  const [viewMode, setViewMode] = useState<'site' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'site'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [quotePreselect, setQuotePreselect] = useState<string | undefined>(undefined);
  const [maintenancePreselect, setMaintenancePreselect] = useState<string | undefined>(undefined);
  const [activeDemo, setActiveDemo] = useState<PortfolioItem | null>(null);
  const [contactSettings, setContactSettings] = useState(DEFAULT_CONTACT_SETTINGS);
  const [promoSettings, setPromoSettings] = useState<PromoSettings>(DEFAULT_PROMO_SETTINGS);
  const [siteContent, setSiteContent] = useState<SiteContentSettings>(DEFAULT_SITE_CONTENT);
  const [siteCatalog, setSiteCatalog] = useState<SiteCatalogSettings>(DEFAULT_SITE_CATALOG);
  const [availabilitySettings, setAvailabilitySettings] = useState<AvailabilitySettings>(DEFAULT_AVAILABILITY);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab>('privacy');
  const [applyPromoSignal, setApplyPromoSignal] = useState(0);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const title = isEn
      ? 'Berman Estudio Digital — Websites, 3D Apps, CRM & Gemini'
      : 'Berman Estudio Digital — Páginas Web, Apps 3D, CRM y Gemini';
    const description = isEn
      ? 'We design fast websites, 3D experiences, real estate portals, CRM web apps, and Gemini-powered chatbots. Estimate online and book a free call.'
      : 'Diseñamos páginas web sencillas y 3D, portales inmobiliarios, aplicaciones con CRM y chatbots con Gemini. Cotiza en línea y agenda una cita gratis.';

    document.documentElement.lang = lang;
    document.title = title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:locale"]', isEn ? 'en_US' : 'es_CR');
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', canonicalUrl);
  }, [lang, isEn]);

  useEffect(() => {
    void initAnalyticsSession();

    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'site_settings', 'contact'));
        if (snap.exists()) {
          const d = snap.data();
          setContactSettings({
            whatsappNumber:
              typeof d.whatsappNumber === 'string' &&
              d.whatsappNumber.length >= 8 &&
              d.whatsappNumber !== '50688000000'
                ? d.whatsappNumber
                : DEFAULT_CONTACT_SETTINGS.whatsappNumber,
            contactEmail:
              typeof d.contactEmail === 'string' && d.contactEmail.includes('@')
                ? d.contactEmail
                : DEFAULT_CONTACT_SETTINGS.contactEmail,
            agencyLocation:
              typeof d.agencyLocation === 'string' && d.agencyLocation
                ? d.agencyLocation
                : DEFAULT_CONTACT_SETTINGS.agencyLocation,
            usdToCrc:
              typeof d.usdToCrc === 'number' && d.usdToCrc >= 300
                ? d.usdToCrc
                : DEFAULT_CONTACT_SETTINGS.usdToCrc,
          });
        }
        const promoSnap = await getDoc(doc(db, 'site_settings', 'promo'));
        if (promoSnap.exists()) {
          const p = promoSnap.data();
          setPromoSettings({
            active: typeof p.active === 'boolean' ? p.active : DEFAULT_PROMO_SETTINGS.active,
            badge:
              typeof p.badge === 'string' && p.badge.trim()
                ? p.badge.trim()
                : DEFAULT_PROMO_SETTINGS.badge,
            title:
              typeof p.title === 'string' && p.title.trim()
                ? p.title.trim()
                : DEFAULT_PROMO_SETTINGS.title,
            description:
              typeof p.description === 'string'
                ? p.description.trim()
                : DEFAULT_PROMO_SETTINGS.description,
            bonusText:
              typeof p.bonusText === 'string'
                ? p.bonusText.trim()
                : DEFAULT_PROMO_SETTINGS.bonusText,
            promoCode:
              typeof p.promoCode === 'string'
                ? p.promoCode.trim().toUpperCase()
                : DEFAULT_PROMO_SETTINGS.promoCode,
            validUntilLabel:
              typeof p.validUntilLabel === 'string'
                ? p.validUntilLabel.trim()
                : DEFAULT_PROMO_SETTINGS.validUntilLabel,
            ctaLabel:
              typeof p.ctaLabel === 'string' && p.ctaLabel.trim()
                ? p.ctaLabel.trim()
                : DEFAULT_PROMO_SETTINGS.ctaLabel,
            displayMode: p.displayMode === 'barra' ? 'barra' : 'barra_y_destacado',
          });
        }
        const contentSnap = await getDoc(doc(db, 'site_settings', 'content'));
        if (contentSnap.exists()) {
          setSiteContent(normalizeSiteContent(contentSnap.data()));
        }
        const catalogSnap = await getDoc(doc(db, 'site_settings', 'catalog'));
        if (catalogSnap.exists()) {
          setSiteCatalog(normalizeSiteCatalog(catalogSnap.data()));
        }
        const availSnap = await getDoc(doc(db, 'site_settings', 'availability'));
        if (availSnap.exists()) {
          setAvailabilitySettings(normalizeAvailability(availSnap.data()));
        }
      } catch {
        // Default public settings remain active
      }
    };
    void loadSettings();
  }, []);

  useEffect(() => {
    if (viewMode !== 'site') return;
    const sectionIds = [
      'inicio',
      'servicios',
      'mantenimiento',
      'portafolio',
      'cotizador',
      'testimonios',
      'nosotros',
      'agendar',
      'preguntas',
      'contacto',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            void trackSectionView(entry.target.id);
          }
        }
      },
      { threshold: 0.3 }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [viewMode]);

  const navigateToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (viewMode !== 'site') {
      setViewMode('site');
      window.location.hash = '';
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const openAdmin = () => {
    setMobileMenuOpen(false);
    setViewMode('admin');
    window.location.hash = '#admin';
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToSite = () => {
    setViewMode('site');
    window.location.hash = '';
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectPortfolioForQuote = (item: PortfolioItem) => {
    let typeId = 'sencilla';
    if (item.category === 'Bienes Raíces') typeId = 'inmobiliaria';
    else if (item.category === 'Tiendas Online') typeId = 'tienda-online';
    else if (item.category === 'Arquitectura y 3D') typeId = 'interactiva-3d';
    else if (item.id === 'logistica-pacifico-sur') typeId = 'webapp-crm';
    else if (item.id === 'uniformes-le-fabrique') typeId = 'catalogo-b2b';

    setQuotePreselect(typeId);
    setMaintenancePreselect(undefined);
    navigateToSection('cotizador');
  };

  const handleSelectMaintenanceForQuote = (planId: string) => {
    setQuotePreselect('mantenimiento');
    setMaintenancePreselect(planId);
    navigateToSection('cotizador');
  };

  const handleClaimPromo = () => {
    setApplyPromoSignal((n) => n + 1);
    navigateToSection('agendar');
  };

  const openLegal = (tab: LegalTab) => {
    setLegalTab(tab);
    setLegalOpen(true);
  };

  if (viewMode === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#0B1220] text-slate-200">
            <div className="inline-flex items-center gap-2.5 text-sm font-medium">
              <Loader2 className="h-5 w-5 animate-spin text-sky-400" />
              <span>{isEn ? 'Loading admin panel…' : 'Cargando panel administrativo…'}</span>
            </div>
          </div>
        }
      >
        <AdminDashboard
          user={user}
          authReady={authReady}
          contactSettings={contactSettings}
          onSettingsUpdated={setContactSettings}
          promoSettings={promoSettings}
          onPromoUpdated={setPromoSettings}
          siteContent={siteContent}
          onContentUpdated={setSiteContent}
          siteCatalog={siteCatalog}
          onCatalogUpdated={setSiteCatalog}
          availabilitySettings={availabilitySettings}
          onAvailabilityUpdated={setAvailabilitySettings}
          onBackToSite={backToSite}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col overflow-x-clip bg-[#F6F8FB] text-[#0F172A]">
      <PromoBanner promo={promoSettings} onClaimPromo={handleClaimPromo} />

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="flex w-full items-center justify-between gap-6 px-4 py-3.5 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection('inicio');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-[#0B1220] whitespace-nowrap shrink-0"
          >
            {copy.brand}
          </a>

          <nav
            aria-label={isEn ? 'Primary navigation' : 'Navegación principal'}
            className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => navigateToSection('servicios')}
              className="hover:text-[#0B1220] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.services}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('portafolio')}
              className="hover:text-[#0B1220] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.portfolio}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('cotizador')}
              className="hover:text-[#0B1220] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.quote}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('nosotros')}
              className="hover:text-[#0B1220] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.about}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('testimonios')}
              className="hover:text-[#0B1220] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.testimonials}
            </button>
            <button
              type="button"
              onClick={openAdmin}
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.admin}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact className="hidden sm:inline-flex" />
            <LanguageToggle />
            <button
              type="button"
              onClick={() => navigateToSection('agendar')}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>{copy.nav.book}</span>
            </button>
            <button
              type="button"
              aria-label={
                mobileMenuOpen
                  ? isEn ? 'Close menu' : 'Cerrar menú'
                  : isEn ? 'Open menu' : 'Abrir menú'
              }
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-2">
            {(
              [
                ['servicios', copy.nav.services],
                ['portafolio', copy.nav.portfolio],
                ['cotizador', copy.nav.quoteFull],
                ['nosotros', copy.nav.aboutFull],
                ['agendar', copy.nav.book],
                ['testimonios', copy.nav.testimonials],
                ['preguntas', copy.nav.faq],
                ['contacto', copy.nav.contact],
              ] as Array<[string, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => navigateToSection(id)}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={openAdmin}
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#1D4ED8] hover:bg-slate-50"
            >
              {copy.nav.admin}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero oscuro de alto contraste con geometría 3D interactiva */}
        <section
          id="inicio"
          className="relative overflow-hidden bg-[#0B1220] text-white"
        >
          <div className="grid w-full gap-10 px-4 py-14 sm:px-6 sm:py-16 md:px-10 lg:grid-cols-12 lg:items-stretch lg:px-12 lg:py-24 xl:px-16 2xl:px-20">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-medium text-sky-300">
                {copy.hero.eyebrow}
              </p>

              <h1 className="mt-4 text-[clamp(2.25rem,4.4vw,3.85rem)] font-extrabold leading-[1.06] tracking-tight text-white [text-wrap:balance]">
                {copy.hero.title}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {copy.hero.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleClaimPromo}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  <Calendar className="h-4 w-4" />
                  <span>{copy.hero.primaryCta}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToSection('cotizador')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap"
                >
                  <span>{copy.hero.secondaryCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <a
                  href={buildWhatsAppUrl(
                    contactSettings.whatsappNumber,
                    isEn
                      ? 'Hi Berman Estudio Digital, I would like to inquire about a website or web app.'
                      : 'Hola Berman Estudio Digital, quiero consultar sobre una página web o aplicación.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackEvent('whatsapp_click', 'Hero principal', 'whatsappClicks')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-400" />
                  <span>{copy.hero.whatsappCta}</span>
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs text-slate-300">
                <span>{copy.hero.trust1}</span>
                <span aria-hidden="true">·</span>
                <span>{copy.hero.trust2}</span>
                <span aria-hidden="true">·</span>
                <span>{copy.hero.trust3}</span>
              </div>
            </div>

            <div className="lg:col-span-5 relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0F172A]/80 min-h-[340px]">
              <img
                src={HERO_STUDIO_IMAGE}
                alt={
                  isEn
                    ? 'Modern web design studio and digital architecture'
                    : 'Estudio de diseño web moderno y arquitectura digital'
                }
                referrerPolicy="no-referrer"
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/55 to-[#0B1220]/30" />
              <div className="relative z-10 flex-1">
                <SpatialHeroCanvas />
              </div>
              <div className="relative z-10 flex items-center justify-between border-t border-white/10 bg-[#0B1220]/80 px-5 py-3 text-xs text-slate-300 backdrop-blur-sm">
                <span>{copy.hero.hint3d}</span>
                <span className="font-mono text-sky-300">SEO + CRM</span>
              </div>
            </div>
          </div>

          {/* Franja de sectores reales a ancho completo */}
          <div className="border-t border-white/10 bg-[#080E1A]">
            <div className="grid w-full grid-cols-2 gap-6 px-4 py-6 sm:px-6 md:px-10 lg:grid-cols-4 lg:px-12 xl:px-16 2xl:px-20">
              <div>
                <p className="font-mono text-xs text-sky-300">01</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {isEn ? 'Real estate' : 'Bienes raíces'}
                </p>
                <p className="text-xs text-slate-400">
                  {isEn ? 'Brokers & real estate firms' : 'Corredores y firmas inmobiliarias'}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-sky-300">02</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {isEn ? 'Architecture & 3D' : 'Arquitectura y 3D'}
                </p>
                <p className="text-xs text-slate-400">
                  {isEn ? 'Spatial interactive portfolios' : 'Portafolios con efecto espacial'}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-sky-300">03</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {isEn ? 'Healthcare & expats' : 'Salud y expats'}
                </p>
                <p className="text-xs text-slate-400">
                  {isEn ? 'Bilingual nurses & doctors' : 'Enfermería y médicos bilingües'}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-sky-300">04</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {isEn ? 'Business & B2B' : 'Empresas y B2B'}
                </p>
                <p className="text-xs text-slate-400">
                  {isEn ? 'Catalogs, CRM & Gemini AI' : 'Catálogos, CRM y chatbot Gemini'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Servicios */}
        <section id="servicios" className="py-16 sm:py-20 lg:py-28 bg-[#F6F8FB]">
          <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
            <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
              <ScrollReveal className="flex flex-col justify-center lg:col-span-5">
                <p className="text-sm font-medium text-[#1D4ED8]">{copy.services.eyebrow}</p>
                <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  {copy.services.title}
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                  {copy.services.description}
                </p>
                <p className="mt-5 text-xs text-slate-500">
                  {copy.services.meta1}
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  {copy.services.meta2}
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  {copy.services.meta3}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigateToSection('cotizador')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#1E40AF] whitespace-nowrap"
                  >
                    {copy.services.ctaCalc}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToSection('portafolio')}
                    className="text-sm font-medium text-slate-700 underline-offset-4 hover:text-slate-900 hover:underline whitespace-nowrap"
                  >
                    {copy.services.ctaCases}
                  </button>
                </div>
              </ScrollReveal>

              <ScrollReveal
                delayMs={100}
                className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-[#0B1220] via-slate-900 to-[#1E3A8A] aspect-[16/9] lg:col-span-7 lg:aspect-auto lg:min-h-[320px]"
              >
                <img
                  src={SERVICES_OVERVIEW_IMAGE}
                  alt={SERVICES_OVERVIEW_IMAGE_ALT}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.style.opacity = '0';
                  }}
                  className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.02] lg:absolute lg:inset-0"
                />
              </ScrollReveal>
            </div>

            <div className="mt-10 sm:mt-12 grid gap-5 sm:gap-6 md:grid-cols-2 2xl:grid-cols-4">
              {SERVICES.map((service, idx) => {
                const en = isEn ? SERVICE_TRANSLATIONS_EN[service.index] : undefined;
                const title = en?.title || service.title;
                const subtitle = en?.subtitle || service.subtitle;
                const description = en?.description || service.description;
                const delivery = en?.delivery || service.delivery;
                const deliverables = en?.deliverables || service.deliverables;
                const idealFor = en?.idealFor || service.idealFor;

                return (
                <ScrollReveal key={service.index} delayMs={idx * 85} className="flex min-w-0">
                  <article
                    className={`group flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:shadow-lg ${
                      service.highlight
                        ? 'border-[#1D4ED8]/35 bg-white'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-gradient-to-br from-[#0B1220] via-slate-800 to-[#1E3A8A]">
                      <img
                        src={service.image}
                        alt={service.imageAlt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.opacity = '0';
                        }}
                        className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                      />
                    </div>

                    <div className="flex flex-1 min-w-0 flex-col p-5 sm:p-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                          {service.index}.
                        </span>
                        <span className="font-mono text-xs text-slate-500 tabular-nums leading-snug">
                          {copy.services.fromLabel} $
                          {(siteCatalog.servicePrices[service.index] ?? service.startingPriceUsd).toLocaleString()} USD · {delivery}
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg sm:text-xl font-bold tracking-tight text-slate-900 break-words">
                        {title}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-slate-700 break-words">
                        {subtitle}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600 break-words">
                        {description}
                      </p>

                      <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                        {deliverables.map((item) => (
                          <li key={item} className="flex min-w-0 items-start gap-2.5">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
                            <span className="min-w-0 break-words leading-snug">{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-auto pt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-100/80 text-xs">
                        <span className="min-w-0 text-slate-500 leading-relaxed break-words">
                          {copy.services.forLabel} {idealFor}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateToSection('cotizador')}
                          className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                        >
                          {copy.services.quotePlan}
                        </button>
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
                );
              })}
            </div>

            {/* Planes de mantenimiento y soporte para cambios */}
            <div id="mantenimiento" className="mt-20 border-t border-slate-200 pt-16">
              <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
                <ScrollReveal className="flex flex-col justify-center lg:col-span-5">
                  <p className="text-sm font-medium text-[#1D4ED8]">
                    {copy.maintenance.eyebrow}
                  </p>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                    {copy.maintenance.title}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-slate-600">
                    {copy.maintenance.description}
                  </p>
                  {promoSettings.active && (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/80 px-4 py-3 text-xs text-slate-800">
                      <span>
                        <strong className="font-semibold text-amber-900">{promoSettings.badge}:</strong>{' '}
                        {promoSettings.title}
                        {promoSettings.promoCode ? ` (código ${promoSettings.promoCode})` : ''}.
                      </span>
                      <button
                        type="button"
                        onClick={handleClaimPromo}
                        className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                      >
                        {promoSettings.ctaLabel} →
                      </button>
                    </div>
                  )}
                </ScrollReveal>

                <ScrollReveal
                  delayMs={90}
                  className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3"
                >
                  <div
                    className="grid grid-cols-2 gap-2.5 sm:h-[260px] sm:grid-cols-12 sm:gap-3 lg:h-[280px]"
                    aria-label="Collage visual de mantenimiento, seguridad y soporte web"
                  >
                    {/* Columna izquierda alta: Monitoreo continuo */}
                    <div className="group relative col-span-2 h-44 overflow-hidden rounded-xl bg-slate-900 sm:col-span-5 sm:h-full">
                      <img
                        src={MAINTENANCE_BANNER_IMAGES.monitoring}
                        alt={MAINTENANCE_BANNER_IMAGES.monitoringAlt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.style.opacity = '0';
                        }}
                        className="h-full w-full object-cover object-center saturate-[0.9] transition-transform duration-300 group-hover:scale-[1.03] sm:absolute sm:inset-0"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent px-3 pb-2.5 pt-8">
                        <span className="text-xs font-medium tracking-wide text-white">
                          {copy.maintenance.collageMonitoring}
                        </span>
                      </div>
                    </div>

                    {/* Columna central: Actualizaciones + gráfico de respaldos y SSL */}
                    <div className="col-span-1 grid grid-rows-2 gap-2.5 sm:col-span-4 sm:gap-3">
                      <div className="group relative min-h-[112px] overflow-hidden rounded-xl bg-slate-100 sm:min-h-0">
                        <img
                          src={MAINTENANCE_BANNER_IMAGES.updates}
                          alt={MAINTENANCE_BANNER_IMAGES.updatesAlt}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.style.opacity = '0';
                          }}
                          className="absolute inset-0 h-full w-full object-cover object-center saturate-[0.9] transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent px-3 pb-2 pt-6">
                          <span className="text-xs font-medium tracking-wide text-white">
                            {copy.maintenance.collageUpdates}
                          </span>
                        </div>
                      </div>

                      <div className="flex min-h-[112px] flex-col justify-between rounded-xl bg-[#0B1220] p-3.5 text-white sm:min-h-0">
                        <div className="flex items-center justify-between">
                          <ShieldCheck className="h-4 w-4 text-sky-300" aria-hidden="true" />
                          <span className="font-mono text-[10px] text-slate-400">SSL · Backups</span>
                        </div>
                        <div className="space-y-1.5" aria-hidden="true">
                          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                            <div className="h-full w-[92%] rounded-full bg-[#3B82F6]" />
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                            <div className="h-full w-[78%] rounded-full bg-sky-300/80" />
                          </div>
                        </div>
                        <span className="text-xs font-medium text-white">
                          {copy.maintenance.collageSecurity}
                        </span>
                      </div>
                    </div>

                    {/* Columna derecha: gráfico de rendimiento + atención directa */}
                    <div className="col-span-1 grid grid-rows-2 gap-2.5 sm:col-span-3 sm:gap-3">
                      <div className="flex min-h-[112px] flex-col justify-between rounded-xl border border-slate-200/90 bg-[#F6F8FB] p-3.5 sm:min-h-0">
                        <span className="font-mono text-[10px] text-slate-500">
                          {copy.maintenance.collageOpt}
                        </span>
                        <svg
                          viewBox="0 0 120 34"
                          className="h-8 w-full"
                          fill="none"
                          aria-hidden="true"
                        >
                          <defs>
                            <linearGradient id="maintPerfGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.22" />
                              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M2 28 C20 26, 30 18, 46 20 C62 22, 74 11, 92 10 C104 9, 112 6, 118 4 L118 33 L2 33 Z"
                            fill="url(#maintPerfGrad)"
                          />
                          <path
                            d="M2 28 C20 26, 30 18, 46 20 C62 22, 74 11, 92 10 C104 9, 112 6, 118 4"
                            stroke="#1D4ED8"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <circle cx="118" cy="4" r="2.5" fill="#1D4ED8" />
                        </svg>
                        <span className="text-xs font-medium text-slate-800">
                          {copy.maintenance.collageSpeed}
                        </span>
                      </div>

                      <div className="group relative min-h-[112px] overflow-hidden rounded-xl bg-slate-100 sm:min-h-0">
                        <img
                          src={MAINTENANCE_BANNER_IMAGES.support}
                          alt={MAINTENANCE_BANNER_IMAGES.supportAlt}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.style.opacity = '0';
                          }}
                          className="absolute inset-0 h-full w-full object-cover object-center saturate-[0.9] transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent px-3 pb-2 pt-6">
                          <span className="text-xs font-medium tracking-wide text-white">
                            {copy.maintenance.collageSupport}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>

              <div className="mt-10 grid gap-6 lg:grid-cols-3">
                {MAINTENANCE_PLANS.map((plan, idx) => {
                  const en = isEn ? MAINTENANCE_TRANSLATIONS_EN[plan.id] : undefined;
                  const name = en?.name || plan.name;
                  const subtitle = en?.subtitle || plan.subtitle;
                  const responseTime = en?.responseTime || plan.responseTime;
                  const features = en?.features || plan.features;
                  const idealFor = en?.idealFor || plan.idealFor;

                  return (
                  <ScrollReveal key={plan.id} delayMs={idx * 90} className="flex min-w-0">
                    <article
                      className={`flex w-full min-w-0 flex-col rounded-2xl border bg-white p-5 sm:p-7 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:shadow-lg ${
                        plan.recommended ? 'border-[#1D4ED8]/45' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">{name}</span>
                        {plan.recommended && (
                          <span className="text-xs font-medium text-[#1D4ED8]">
                            {copy.maintenance.mostPopular}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-baseline gap-1.5">
                        <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                          ${siteCatalog.maintenancePrices[plan.id] ?? plan.monthlyUsd}
                        </span>
                        <span className="text-sm text-slate-500">{copy.maintenance.monthUnit}</span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                        {copy.maintenance.approxLabel} ₡
                        {Math.round((siteCatalog.maintenancePrices[plan.id] ?? plan.monthlyUsd) * contactSettings.usdToCrc).toLocaleString()} CRC · {responseTime}
                      </p>

                      <p className="mt-3 text-sm font-medium text-slate-700">{subtitle}</p>

                      <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-700">
                        {features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-auto pt-6 space-y-3">
                        <p className="text-xs text-slate-500">
                          {copy.maintenance.idealFor} {idealFor}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleSelectMaintenanceForQuote(plan.id)}
                          className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                            plan.recommended
                              ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                              : 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-50'
                          }`}
                        >
                          {copy.maintenance.quoteBtn}
                        </button>
                      </div>
                    </article>
                  </ScrollReveal>
                  );
                })}
              </div>

              <ScrollReveal delayMs={120}>
                <div className="mt-6 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {copy.maintenance.hourlyTitle}{' '}
                      <span className="font-mono text-[#1D4ED8] tabular-nums">
                        · ${siteCatalog.hourlyRateUsd || HOURLY_SUPPORT_RATE_USD} USD / {isEn ? 'hr' : 'hora'}
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{copy.maintenance.hourlyDesc}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelectMaintenanceForQuote('por-hora')}
                      className="rounded-lg bg-[#0B1220] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                    >
                      {copy.maintenance.hourlyBtn}
                    </button>
                    <a
                      href={buildWhatsAppUrl(
                        contactSettings.whatsappNumber,
                        isEn
                          ? 'Hi Berman Estudio Digital, I would like to inquire about website maintenance and support.'
                          : 'Hola Berman Estudio Digital, quiero consultar por el servicio de mantenimiento y cambios para mi página web.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        void trackEvent(
                          'whatsapp_click',
                          'Consulta mantenimiento y soporte',
                          'whatsappClicks'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>{copy.maintenance.waBtn}</span>
                    </a>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Portafolio interactivo */}
        <PortfolioSection
          items={siteCatalog.portfolio}
          whatsappNumber={contactSettings.whatsappNumber}
          onSelectForQuote={handleSelectPortfolioForQuote}
          onOpenLiveDemo={(item) => setActiveDemo(item)}
        />

        {/* Cotizador automático */}
        <QuoteCalculator
          key={`${quotePreselect || 'default'}-${maintenancePreselect || 'none'}`}
          whatsappNumber={contactSettings.whatsappNumber}
          contactEmail={contactSettings.contactEmail}
          usdToCrc={contactSettings.usdToCrc}
          initialProjectTypeId={quotePreselect}
          initialMaintenancePlanId={maintenancePreselect}
          promo={promoSettings}
          servicePrices={siteCatalog.servicePrices}
          maintenancePrices={siteCatalog.maintenancePrices}
          hourlyRateUsd={siteCatalog.hourlyRateUsd}
          onClaimPromo={handleClaimPromo}
        />

        {/* Testimonios */}
        <section id="testimonios" className="py-16 sm:py-20 lg:py-28 bg-[#0B1220] text-white">
          <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
            <ScrollReveal className="max-w-3xl">
              <p className="text-sm font-medium text-sky-300">{copy.testimonials.eyebrow}</p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
                {copy.testimonials.title}
              </h2>
            </ScrollReveal>

            <div className="mt-10 sm:mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {siteContent.testimonials.map((t, idx) => {
                const initials = t.author
                  .replace(/^(Lic\.|Arq\.|Dra\.)\s*/i, '')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0] || '')
                  .join('')
                  .toUpperCase();

                return (
                  <ScrollReveal key={t.id} delayMs={idx * 80} className="flex min-w-0">
                    <figure className="group flex w-full flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-7 transition-colors duration-200 hover:border-white/20">
                      <blockquote className="text-base leading-relaxed text-slate-200">
                        “{t.quote}”
                      </blockquote>
                      <figcaption className="mt-6 border-t border-white/10 pt-4">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800 ring-1 ring-white/15">
                            <span
                              className="text-xs font-medium text-slate-400"
                              aria-hidden="true"
                            >
                              {initials}
                            </span>
                            {t.avatar && (
                              <img
                                src={t.avatar}
                                alt={t.avatarAlt || t.author}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                  e.currentTarget.style.opacity = '0';
                                }}
                                className={`absolute inset-0 h-full w-full object-cover opacity-85 saturate-[0.65] brightness-[0.95] transition duration-300 group-hover:opacity-100 group-hover:saturate-100 ${
                                  t.avatarClassName || 'object-center'
                                }`}
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-white leading-snug">
                              {t.author}
                            </p>
                            <p className="text-xs text-slate-400 leading-snug">
                              {t.role} · {t.company}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
                          <p className="min-w-0 text-slate-300">{t.result}</p>
                          <span className="font-mono text-sky-300/90 shrink-0">
                            {t.projectRef}
                          </span>
                        </div>
                      </figcaption>
                    </figure>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sobre nosotros y nuestro equipo */}
        <AboutTeamSection onNavigateToSection={navigateToSection} />

        {/* Calendario de agendamiento de citas para proyectos */}
        <AppointmentSchedulerSection
          promo={promoSettings}
          availability={availabilitySettings}
          applyPromoSignal={applyPromoSignal}
          whatsappNumber={contactSettings.whatsappNumber}
          contactEmail={contactSettings.contactEmail}
          onOpenPrivacy={() => openLegal('privacy')}
        />

        {/* Preguntas frecuentes (FAQ) */}
        <FaqSection
          whatsappNumber={contactSettings.whatsappNumber}
          onNavigateToSection={navigateToSection}
          hourlySupportRateUsd={siteCatalog.hourlyRateUsd || HOURLY_SUPPORT_RATE_USD}
          items={siteContent.faqs}
        />

        {/* Contacto + Lead CRM */}
        <ContactSection
          whatsappNumber={contactSettings.whatsappNumber}
          contactEmail={contactSettings.contactEmail}
          agencyLocation={contactSettings.agencyLocation}
        />
      </main>

      {/* Pie de página limpio */}
      <footer className="border-t border-slate-200 bg-white pb-20 sm:pb-0">
        <div className="flex w-full flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between md:px-10 lg:px-12 xl:px-16 2xl:px-20">
          <div>
            <p className="font-display text-base font-bold text-slate-900">
              Berman Estudio Digital
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {copy.footer.taglinePrefix}
              {contactSettings.agencyLocation}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
            <LanguageToggle />
            <button type="button" onClick={() => navigateToSection('servicios')} className="hover:text-slate-900">
              {copy.nav.services}
            </button>
            <button type="button" onClick={() => navigateToSection('portafolio')} className="hover:text-slate-900">
              {copy.nav.portfolio}
            </button>
            <button type="button" onClick={() => navigateToSection('nosotros')} className="hover:text-slate-900">
              {copy.nav.about}
            </button>
            <button type="button" onClick={() => navigateToSection('cotizador')} className="hover:text-slate-900">
              {copy.nav.quote}
            </button>
            <button type="button" onClick={() => navigateToSection('agendar')} className="hover:text-slate-900">
              {copy.nav.book}
            </button>
            <button type="button" onClick={() => navigateToSection('preguntas')} className="hover:text-slate-900">
              {copy.nav.faq}
            </button>
            <a
              href={`mailto:${contactSettings.contactEmail}`}
              onClick={() => void trackEvent('email_click', 'Footer', 'emailClicks')}
              className="inline-flex items-center gap-1 hover:text-slate-900"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{copy.footer.email}</span>
            </a>
            <button type="button" onClick={() => openLegal('privacy')} className="hover:text-slate-900">
              {isEn ? 'Privacy' : 'Privacidad'}
            </button>
            <button type="button" onClick={() => openLegal('terms')} className="hover:text-slate-900">
              {isEn ? 'Terms' : 'Términos'}
            </button>
            <PWAInstallButton />
            <button type="button" onClick={openAdmin} className="text-[#1D4ED8] hover:underline">
              {copy.nav.admin}
            </button>
          </div>
        </div>
      </footer>

      {/* Barra fija inferior para móvil (WhatsApp + Agendar cita) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-slate-200 bg-white/95 px-3 py-2 backdrop-blur-md sm:hidden">
        <a
          href={buildWhatsAppUrl(
            contactSettings.whatsappNumber,
            isEn
              ? 'Hi Berman Estudio Digital, I would like info about a web project.'
              : 'Hola Berman Estudio Digital, quiero información sobre un proyecto web.'
          )}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void trackEvent('whatsapp_click', 'Barra móvil fija', 'whatsappClicks')}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2.5 text-xs font-semibold text-white whitespace-nowrap"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span>{copy.mobileBar.whatsapp}</span>
        </a>
        <button
          type="button"
          onClick={handleClaimPromo}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2.5 text-xs font-semibold text-white whitespace-nowrap"
        >
          <Calendar className="h-4 w-4 shrink-0" />
          <span>{copy.mobileBar.book}</span>
        </button>
      </div>

      <GeminiChatbot />
      <OfflineIndicator />

      <LegalModal
        open={legalOpen}
        tab={legalTab}
        contactEmail={contactSettings.contactEmail}
        onChangeTab={setLegalTab}
        onClose={() => setLegalOpen(false)}
      />

      {activeDemo && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 text-white">
              <div className="inline-flex items-center gap-2.5 text-sm font-medium">
                <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                <span>{isEn ? 'Loading interactive demo…' : 'Cargando demostración interactiva…'}</span>
              </div>
            </div>
          }
        >
          <LiveDemoViewer
            item={activeDemo}
            whatsappNumber={contactSettings.whatsappNumber}
            onClose={() => setActiveDemo(null)}
            onRequestQuote={handleSelectPortfolioForQuote}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </ErrorBoundary>
  );
}
