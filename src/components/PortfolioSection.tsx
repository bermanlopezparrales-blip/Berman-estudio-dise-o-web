import { useState } from 'react';
import { ArrowUpRight, Check, ExternalLink, X } from 'lucide-react';
import {
  PORTFOLIO_ITEMS,
  type PortfolioCategory,
  type PortfolioItem,
} from '../lib/siteData';
import { buildWhatsAppUrl, trackEvent } from '../lib/analytics';
import { PORTFOLIO_CATEGORY_EN, UI_COPY, useLanguage } from '../lib/i18n';
import { PORTFOLIO_ITEMS_EN } from '../lib/i18nDeep';
import { ScrollReveal } from './ScrollReveal';

interface PortfolioSectionProps {
  items?: PortfolioItem[];
  whatsappNumber: string;
  onSelectForQuote: (item: PortfolioItem) => void;
  onOpenLiveDemo: (item: PortfolioItem) => void;
}

const CATEGORIES: PortfolioCategory[] = [
  'Todos',
  'Bienes Raíces',
  'Tiendas Online',
  'Corporativo y B2B',
  'Arquitectura y 3D',
  'Profesionales y Salud',
];

function localizePortfolioItem(item: PortfolioItem, isEn: boolean): PortfolioItem {
  if (!isEn) return item;
  const en = PORTFOLIO_ITEMS_EN[item.id];
  if (!en) return item;
  return {
    ...item,
    name: en.name || item.name,
    tier: en.tier,
    summary: en.summary,
    challenge: en.challenge,
    solution: en.solution,
    outcomeMetric: en.outcomeMetric,
    features: en.features,
    sampleHighlights: en.sampleHighlights,
  };
}

function GraphicPreview({ item, isEn }: { item: PortfolioItem; isEn: boolean }) {
  if (item.svgTheme === 'health') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#0B2540] via-[#0E3A5E] to-[#0284C7] p-6 text-white">
        <div className="flex items-center justify-between text-xs text-sky-100/90 font-mono">
          <span>ES / EN</span>
          <span>{isEn ? 'Home care' : 'Atención domiciliaria'}</span>
        </div>
        <div className="my-auto flex items-center gap-4">
          <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="56" height="56" rx="14" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
            <path d="M32 18v28M18 32h28" stroke="#E0F2FE" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
          <div>
            <p className="font-display text-lg font-semibold leading-tight text-white">
              {isEn ? 'Bilingual clinical care' : 'Cuidado profesional bilingüe'}
            </p>
            <p className="mt-1 text-xs text-sky-100/85">
              {isEn
                ? 'Post-op and recovery assistance for expats in Costa Rica'
                : 'Postoperatorio y asistencia para extranjeros en Costa Rica'}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs text-sky-100/90">
          <span>enfermeriacarecr.com</span>
          <span>{isEn ? 'Direct WhatsApp' : 'WhatsApp directo'}</span>
        </div>
      </div>
    );
  }

  if (item.svgTheme === 'dental') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#0A2E2B] via-[#115E59] to-[#0D9488] p-6 text-white">
        <div className="flex items-center justify-between text-xs text-teal-100/90 font-mono">
          <span>{isEn ? 'Dental tourism' : 'Turismo dental'}</span>
          <span>{isEn ? 'Online booking' : 'Citas en línea'}</span>
        </div>
        <div className="my-auto flex items-center gap-4">
          <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" fill="none" aria-hidden="true">
            <circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
            <path
              d="M21 26c0-6 4.5-10 11-10s11 4 11 10c0 6.5-3 10-4.2 18.5-.4 2.5-3.4 2.7-4 .3l-1.5-5.6a1.3 1.3 0 0 0-2.6 0l-1.5 5.6c-.6 2.4-3.6 2.2-4-.3C24 36 21 32.5 21 26Z"
              stroke="#CCFBF1"
              strokeWidth="2.5"
            />
          </svg>
          <div>
            <p className="font-display text-lg font-semibold leading-tight text-white">
              {isEn ? 'Modern cosmetic dentistry' : 'Odontología estética moderna'}
            </p>
            <p className="mt-1 text-xs text-teal-100/85">
              {isEn
                ? 'Patient intake and pre-assessment booking'
                : 'Registro de pacientes y valoración previa'}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs text-teal-100/90">
          <span>valeriasalasdental.com</span>
          <span>ES / EN</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155] p-6 text-white">
      <div className="flex items-center justify-between text-xs text-slate-300 font-mono">
        <span>{isEn ? 'B2B Portal' : 'Portal B2B'}</span>
        <span>{isEn ? 'Active CRM' : 'CRM Activo'}</span>
      </div>
      <div className="my-auto space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
            <span className="block text-[10px] text-slate-300">{isEn ? 'Routes' : 'Rutas'}</span>
            <span className="mt-0.5 block font-mono text-sm font-semibold tabular-nums">14</span>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
            <span className="block text-[10px] text-slate-300">{isEn ? 'Requests' : 'Solicitudes'}</span>
            <span className="mt-0.5 block font-mono text-sm font-semibold tabular-nums">38</span>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
            <span className="block text-[10px] text-slate-300">{isEn ? 'Status' : 'Estado'}</span>
            <span className="mt-0.5 block text-xs font-medium text-sky-300">{isEn ? 'Online' : 'En línea'}</span>
          </div>
        </div>
        <svg viewBox="0 0 260 36" className="h-9 w-full" fill="none" aria-hidden="true">
          <path d="M4 28 L56 22 L104 25 L154 14 L206 16 L256 6" stroke="#60A5FA" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="256" cy="6" r="3.5" fill="#93C5FD" />
        </svg>
      </div>
      <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs text-slate-300">
        <span>logisticapacificosur.com</span>
        <span>{isEn ? 'Admin panel' : 'Panel admin'}</span>
      </div>
    </div>
  );
}

export function PortfolioSection({
  items,
  whatsappNumber,
  onSelectForQuote,
  onOpenLiveDemo,
}: PortfolioSectionProps) {
  const { lang } = useLanguage();
  const copy = UI_COPY[lang].portfolio;
  const isEn = lang === 'en';
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('Todos');
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const sourceItems = items && items.length > 0 ? items : PORTFOLIO_ITEMS;

  const visibleItems = (
    activeCategory === 'Todos'
      ? sourceItems
      : sourceItems.filter((item) => item.category === activeCategory)
  ).map((item) => localizePortfolioItem(item, isEn));

  const activeModalItem = selectedItem ? localizePortfolioItem(selectedItem, isEn) : null;

  const openProject = (item: PortfolioItem) => {
    setSelectedItem(item);
    void trackEvent('portfolio_open', item.domain);
  };

  return (
    <section id="portafolio" className="py-16 sm:py-20 lg:py-28 bg-white border-y border-slate-200/80">
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <ScrollReveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">{copy.eyebrow}</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              {copy.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {copy.description}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={isEn ? 'Filter portfolio by industry' : 'Filtrar portafolio por sector'}
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              const catLabel = isEn ? PORTFOLIO_CATEGORY_EN[category] || category : category;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {catLabel}
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        <div className="mt-10 sm:mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 perspective-stage">
          {visibleItems.map((item, idx) => {
            const hasPhoto = Boolean(item.image && !imgErrors[item.id]);
            return (
              <ScrollReveal
                key={`${activeCategory}-${item.id}`}
                delayMs={Math.min(idx % 4, 3) * 75}
                className="flex min-w-0"
              >
                <article
                  className="group flex w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1.5 hover:border-slate-300 hover:shadow-xl"
                >
                  <button
                    type="button"
                    onClick={() => openProject(item)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900 text-left"
                  >
                    {hasPhoto ? (
                      <>
                        <img
                          src={item.image}
                          alt={item.imageAlt || item.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white/95">
                          <span className="font-mono truncate">{item.domain}</span>
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm transition-colors group-hover:bg-[#1D4ED8]">
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </>
                    ) : (
                      <GraphicPreview item={item} isEn={isEn} />
                    )}
                  </button>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span>{isEn ? PORTFOLIO_CATEGORY_EN[item.category] || item.category : item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="break-words">{item.tier}</span>
                    </div>

                    <h3 className="mt-2 text-lg font-semibold tracking-tight text-slate-900">
                      {item.name}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-slate-600 break-words">
                      {item.summary}
                    </p>

                    <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-slate-100 text-xs">
                      {item.hasLiveDemo ? (
                        <button
                          type="button"
                          onClick={() => {
                            void trackEvent('portfolio_open', `Live demo: ${item.domain}`);
                            onOpenLiveDemo(item);
                          }}
                          className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                        >
                          {copy.openDemo}
                        </button>
                      ) : item.externalUrl ? (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => void trackEvent('portfolio_open', `Sitio externo: ${item.domain}`)}
                          className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                        >
                          <span>{copy.visitSite}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openProject(item)}
                          className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                        >
                          {copy.viewDetails}
                        </button>
                      )}
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => openProject(item)}
                          className="font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                        >
                          {isEn ? 'Specs' : 'Ficha'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectForQuote(item)}
                          className="font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                        >
                          {isEn ? 'Quote' : 'Cotizar'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>

      {/* Modal de vista detallada interactiva */}
      {activeModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="portfolio-modal-title"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full bg-slate-900 overflow-hidden">
              {activeModalItem.image && !imgErrors[activeModalItem.id] ? (
                <>
                  <img
                    src={activeModalItem.image}
                    alt={activeModalItem.imageAlt || activeModalItem.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                </>
              ) : (
                <GraphicPreview item={activeModalItem} isEn={isEn} />
              )}

              <button
                type="button"
                aria-label={isEn ? 'Close sample preview' : 'Cerrar vista de ejemplo'}
                onClick={() => setSelectedItem(null)}
                className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/60 text-white hover:bg-slate-950 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="absolute bottom-5 left-6 right-6 text-white">
                <p className="font-mono text-xs text-slate-200">{activeModalItem.domain}</p>
                <h3 id="portfolio-modal-title" className="mt-1 text-2xl sm:text-3xl font-bold">
                  {activeModalItem.name}
                </h3>
                <p className="mt-1 text-sm text-slate-200">{activeModalItem.tier}</p>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {isEn ? 'Project goal' : 'Objetivo del proyecto'}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {activeModalItem.challenge}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {isEn ? 'Implemented solution' : 'Solución implementada'}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {activeModalItem.solution}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h4 className="text-sm font-semibold text-slate-900">
                  {isEn ? 'Key modules & features' : 'Módulos y funcionalidades clave'}
                </h4>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {activeModalItem.features.map((feat) => (
                    <div key={feat} className="flex items-start gap-2 text-sm text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                <p className="text-xs font-medium text-slate-500">
                  {isEn ? 'Key outcome' : 'Resultado destacado'}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {activeModalItem.outcomeMetric}
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                  {activeModalItem.sampleHighlights.map((h) => (
                    <li key={h}>· {h}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {activeModalItem.hasLiveDemo && (
                  <button
                    type="button"
                    onClick={() => {
                      const current = activeModalItem;
                      setSelectedItem(null);
                      onOpenLiveDemo(current);
                    }}
                    className="inline-flex items-center justify-center rounded-lg bg-[#0B1220] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    {isEn ? 'Open live demo' : 'Abrir demo interactiva'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const current = activeModalItem;
                    setSelectedItem(null);
                    onSelectForQuote(current);
                  }}
                  className="inline-flex items-center justify-center rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                >
                  {copy.similarBtn}
                </button>

                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    isEn
                      ? `Hi Berman Estudio Digital, I saw the ${activeModalItem.domain} case study and would like details for a similar project.`
                      : `Hola Berman Estudio Digital, vi el ejemplo de ${activeModalItem.domain} y me gustaría información para un proyecto similar.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackEvent('whatsapp_click', `Portfolio modal: ${activeModalItem.domain}`, 'whatsappClicks')}
                  className="inline-flex items-center justify-center rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap"
                >
                  {isEn ? 'Ask on WhatsApp' : 'Consultar por WhatsApp'}
                </a>

                {activeModalItem.externalUrl && (
                  <a
                    href={activeModalItem.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap"
                  >
                    <span>{isEn ? 'Visit domain' : 'Visitar dominio'}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
