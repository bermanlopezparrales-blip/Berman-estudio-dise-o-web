import { useState } from 'react';
import { Calendar, ChevronDown, MessageCircle } from 'lucide-react';
import { FAQ_ITEMS, type FaqCategory, type FaqItem } from '../lib/siteData';
import { buildWhatsAppUrl, trackEvent } from '../lib/analytics';
import { FAQ_TRANSLATIONS_EN, UI_COPY, useLanguage } from '../lib/i18n';
import { ScrollReveal } from './ScrollReveal';

interface FaqSectionProps {
  whatsappNumber: string;
  onNavigateToSection: (sectionId: string) => void;
  hourlySupportRateUsd: number;
  items?: FaqItem[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  'Todas',
  'Plazos',
  'Costos y pagos',
  'Requisitos',
  'Soporte y alcance',
];

const FAQ_CATEGORY_EN: Record<FaqCategory, string> = {
  Todas: 'All',
  Plazos: 'Timelines',
  'Costos y pagos': 'Pricing & payments',
  Requisitos: 'Requirements',
  'Soporte y alcance': 'Support & scope',
};

export function FaqSection({
  whatsappNumber,
  onNavigateToSection,
  hourlySupportRateUsd,
  items = FAQ_ITEMS,
}: FaqSectionProps) {
  const { lang } = useLanguage();
  const copy = UI_COPY[lang].faq;
  const sourceItems = items.length > 0 ? items : FAQ_ITEMS;

  const [activeCategory, setActiveCategory] = useState<FaqCategory>('Todas');
  const [openId, setOpenId] = useState<string | null>(sourceItems[0]?.id ?? null);

  const visibleFaqs =
    activeCategory === 'Todas'
      ? sourceItems
      : sourceItems.filter((item) => item.category === activeCategory);

  const handleSelectCategory = (category: FaqCategory) => {
    setActiveCategory(category);
    const nextList =
      category === 'Todas'
        ? sourceItems
        : sourceItems.filter((item) => item.category === category);
    setOpenId((prev) =>
      nextList.some((item) => item.id === prev) ? prev : nextList[0]?.id ?? null
    );
  };

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="preguntas"
      className="py-16 sm:py-20 lg:py-28 bg-white border-t border-slate-200/80"
    >
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14 items-start">
          {/* Columna izquierda: encabezado, filtro y contacto rápido */}
          <ScrollReveal className="lg:col-span-4 lg:sticky lg:top-24">
            <p className="text-sm font-medium text-[#1D4ED8]">{copy.eyebrow}</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              {copy.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
              {copy.description}
            </p>

            {/* Filtro interactivo por tema */}
            <div
              role="tablist"
              aria-label={lang === 'en' ? 'Filter FAQs by topic' : 'Filtrar preguntas frecuentes por tema'}
              className="mt-6 flex flex-wrap gap-1.5"
            >
              {FAQ_CATEGORIES.map((category) => {
                const active = activeCategory === category;
                const label = lang === 'en' ? FAQ_CATEGORY_EN[category] : category;
                return (
                  <button
                    key={category}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => handleSelectCategory(category)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#0B1220] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 bg-[#F6F8FB] p-5">
              <p className="text-sm font-semibold text-slate-900">{copy.boxTitle}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {copy.boxDescPrefix}
                {hourlySupportRateUsd}
                {copy.boxDescSuffix}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    lang === 'en'
                      ? 'Hi Berman Estudio Digital, I have a question about timelines and requirements for my web project.'
                      : 'Hola Berman Estudio Digital, tengo una consulta sobre los plazos y requisitos para mi proyecto web.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    void trackEvent('whatsapp_click', 'Consulta desde FAQ', 'whatsappClicks')
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{copy.waBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={() => onNavigateToSection('agendar')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>{copy.bookBtn}</span>
                </button>
              </div>
            </div>
          </ScrollReveal>

          {/* Columna derecha: acordeón editorial */}
          <ScrollReveal delayMs={80} className="lg:col-span-8">
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {visibleFaqs.map((item, idx) => {
                const isOpen = openId === item.id;
                const panelId = `faq-panel-${item.id}`;
                const triggerId = `faq-trigger-${item.id}`;
                const en = lang === 'en' ? FAQ_TRANSLATIONS_EN[item.id] : undefined;
                const catLabel = en?.category || (lang === 'en' ? FAQ_CATEGORY_EN[item.category] : item.category);
                const question = en?.question || item.question;
                const answer = en?.answer || item.answer;

                return (
                  <div key={item.id} className="min-w-0">
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="group flex w-full items-start justify-between gap-4 py-5 sm:py-6 text-left transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-mono text-[#1D4ED8] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{catLabel}</span>
                        </div>
                        <span
                          className={`mt-1.5 block font-display text-base sm:text-lg font-semibold leading-snug tracking-tight transition-colors ${
                            isOpen
                              ? 'text-[#1D4ED8]'
                              : 'text-slate-900 group-hover:text-[#1D4ED8]'
                          }`}
                        >
                          {question}
                        </span>
                      </div>

                      <span
                        className={`mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                          isOpen
                            ? 'border-[#1D4ED8]/30 bg-[#1D4ED8]/10 text-[#1D4ED8]'
                            : 'border-slate-200 bg-slate-50 text-slate-500 group-hover:border-slate-300 group-hover:text-slate-900'
                        }`}
                        aria-hidden="true"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ease-out ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="pb-6 pr-2 sm:pr-12 text-sm sm:text-base leading-relaxed text-slate-600 max-w-3xl">
                          {answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
