import { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Check, Loader2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { DEFAULT_SITE_CONTENT, type SiteContentSettings } from '../lib/siteContent';
import { DEFAULT_SITE_CATALOG, type SiteCatalogSettings } from '../lib/siteCatalog';
import {
  MAINTENANCE_PLANS,
  SERVICES,
  type FaqItem,
  type PortfolioItem,
  type TestimonialItem,
} from '../lib/siteData';

interface ContentCmsPanelProps {
  initialContent: SiteContentSettings;
  onContentSaved: (next: SiteContentSettings) => void;
  initialCatalog: SiteCatalogSettings;
  onCatalogSaved: (next: SiteCatalogSettings) => void;
}

const FAQ_CATEGORY_OPTIONS: Array<FaqItem['category']> = [
  'Plazos',
  'Costos y pagos',
  'Requisitos',
  'Soporte y alcance',
];

const PORTFOLIO_CATEGORIES: Array<PortfolioItem['category']> = [
  'Bienes Raíces',
  'Tiendas Online',
  'Corporativo y B2B',
  'Arquitectura y 3D',
  'Profesionales y Salud',
];

type CmsSubTab = 'testimonials' | 'faqs' | 'portfolio' | 'pricing';

export function ContentCmsPanel({
  initialContent,
  onContentSaved,
  initialCatalog,
  onCatalogSaved,
}: ContentCmsPanelProps) {
  const [subTab, setSubTab] = useState<CmsSubTab>('testimonials');
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(initialContent.testimonials);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialContent.faqs);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(initialCatalog.portfolio);
  const [servicePrices, setServicePrices] = useState<Record<string, number>>(
    initialCatalog.servicePrices
  );
  const [maintenancePrices, setMaintenancePrices] = useState<Record<string, number>>(
    initialCatalog.maintenancePrices
  );
  const [hourlyRateUsd, setHourlyRateUsd] = useState<number>(initialCatalog.hourlyRateUsd);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleAddTestimonial = () => {
    const nextIdx = testimonials.length + 1;
    setTestimonials((prev) => [
      ...prev,
      {
        id: `t-custom-${Date.now()}`,
        quote: 'Excelente atención y resultados claros desde el primer día.',
        author: `Nuevo cliente ${nextIdx}`,
        role: 'Dirección',
        company: 'Empresa',
        result: 'Mayor orden comercial y captación',
        projectRef: 'proyecto.com',
        avatar: '',
        avatarAlt: `Cliente ${nextIdx}`,
        avatarClassName: 'object-center',
      },
    ]);
  };

  const handleAddFaq = () => {
    setFaqs((prev) => [
      ...prev,
      {
        id: `faq-custom-${Date.now()}`,
        category: 'Requisitos',
        question: '¿Nueva pregunta frecuente?',
        answer: 'Escribe aquí una respuesta clara y directa para tus clientes.',
      },
    ]);
  };

  const handleAddPortfolio = () => {
    const ts = Date.now();
    setPortfolio((prev) => [
      {
        id: `proyecto-${ts}`,
        domain: 'nuevoproyecto.com',
        name: 'Nuevo Proyecto',
        category: 'Corporativo y B2B',
        tier: 'Sitio web profesional',
        summary: 'Descripción breve del proyecto y su objetivo comercial.',
        challenge: 'Necesidad principal resuelta para el cliente.',
        solution: 'Arquitectura web rápida optimizada para móvil y conversión.',
        outcomeMetric: 'Captación directa por WhatsApp y correo',
        features: ['Diseño responsive', 'WhatsApp directo', 'SEO técnico'],
        accentColor: '#0F172A',
        image: '',
        imageAlt: 'Nuevo proyecto web',
        externalUrl: '',
        sampleHighlights: ['Publicado con rendimiento optimizado en móvil'],
      },
      ...prev,
    ]);
  };

  const handleUpdatePortfolio = (id: string, patch: Partial<PortfolioItem>) => {
    setPortfolio((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleRemovePortfolio = (id: string) => {
    if (portfolio.length <= 1) return;
    setPortfolio((prev) => prev.filter((p) => p.id !== id));
  };

  const handleRestoreDefaults = () => {
    if (subTab === 'testimonials' || subTab === 'faqs') {
      setTestimonials(DEFAULT_SITE_CONTENT.testimonials);
      setFaqs(DEFAULT_SITE_CONTENT.faqs);
    } else {
      setPortfolio(DEFAULT_SITE_CATALOG.portfolio);
      setServicePrices(DEFAULT_SITE_CATALOG.servicePrices);
      setMaintenancePrices(DEFAULT_SITE_CATALOG.maintenancePrices);
      setHourlyRateUsd(DEFAULT_SITE_CATALOG.hourlyRateUsd);
    }
    setFeedback({
      type: 'ok',
      text: 'Valores predeterminados cargados. Pulsa "Guardar cambios" para publicarlos.',
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      if (subTab === 'testimonials' || subTab === 'faqs') {
        const cleanTestimonials = testimonials
          .map((t) => ({
            id: t.id.trim().slice(0, 64),
            quote: t.quote.trim().slice(0, 500),
            author: t.author.trim().slice(0, 80),
            role: t.role.trim().slice(0, 80),
            company: t.company.trim().slice(0, 80),
            result: t.result.trim().slice(0, 140),
            projectRef: t.projectRef.trim().slice(0, 80),
            avatar: t.avatar.trim().slice(0, 260),
            avatarAlt: (t.avatarAlt || t.author).trim().slice(0, 140),
            avatarClassName: (t.avatarClassName || 'object-center').trim().slice(0, 80),
          }))
          .filter((t) => t.author && t.quote)
          .slice(0, 12);

        const cleanFaqs = faqs
          .map((f) => ({
            id: f.id.trim().slice(0, 64),
            category: f.category,
            question: f.question.trim().slice(0, 180),
            answer: f.answer.trim().slice(0, 900),
          }))
          .filter((f) => f.question && f.answer)
          .slice(0, 20);

        if (cleanTestimonials.length === 0 || cleanFaqs.length === 0) {
          throw new Error('Debes mantener al menos un testimonio y una pregunta frecuente.');
        }

        await setDoc(doc(db, 'site_settings', 'content'), {
          testimonials: cleanTestimonials,
          faqs: cleanFaqs,
          updatedAt: serverTimestamp(),
        });

        onContentSaved({ testimonials: cleanTestimonials, faqs: cleanFaqs });
        setFeedback({
          type: 'ok',
          text: `Contenido guardado (${cleanTestimonials.length} testimonios · ${cleanFaqs.length} FAQs).`,
        });
      } else {
        const cleanPortfolio = portfolio
          .map((p) => ({
            id: p.id.trim().slice(0, 64),
            domain: p.domain.trim().slice(0, 80),
            name: p.name.trim().slice(0, 80),
            category: p.category,
            tier: p.tier.trim().slice(0, 80),
            summary: p.summary.trim().slice(0, 320),
            challenge: p.challenge.trim().slice(0, 320),
            solution: p.solution.trim().slice(0, 320),
            outcomeMetric: p.outcomeMetric.trim().slice(0, 160),
            features: p.features.slice(0, 8),
            accentColor: p.accentColor || '#0F172A',
            image: (p.image || '').trim().slice(0, 300),
            imageAlt: (p.imageAlt || p.name).trim().slice(0, 160),
            externalUrl:
              p.externalUrl && /^https?:\/\//i.test(p.externalUrl.trim())
                ? p.externalUrl.trim().slice(0, 240)
                : '',
            hasLiveDemo: Boolean(p.hasLiveDemo),
            sampleHighlights: p.sampleHighlights.slice(0, 6),
          }))
          .filter((p) => p.id && p.name)
          .slice(0, 24);

        const cleanServicePrices: Record<string, number> = {};
        for (const s of SERVICES) {
          const val = Number(servicePrices[s.index]);
          cleanServicePrices[s.index] =
            Number.isFinite(val) && val >= 100 && val <= 50000
              ? Math.round(val)
              : s.startingPriceUsd;
        }

        const cleanMaintPrices: Record<string, number> = {};
        for (const m of MAINTENANCE_PLANS) {
          const val = Number(maintenancePrices[m.id]);
          cleanMaintPrices[m.id] =
            Number.isFinite(val) && val >= 15 && val <= 10000
              ? Math.round(val)
              : m.monthlyUsd;
        }

        const cleanHourly =
          Number.isFinite(Number(hourlyRateUsd)) &&
          Number(hourlyRateUsd) >= 10 &&
          Number(hourlyRateUsd) <= 500
            ? Math.round(Number(hourlyRateUsd))
            : DEFAULT_SITE_CATALOG.hourlyRateUsd;

        if (cleanPortfolio.length === 0) {
          throw new Error('Debes mantener al menos un proyecto en el portafolio.');
        }

        await setDoc(doc(db, 'site_settings', 'catalog'), {
          portfolio: cleanPortfolio,
          servicePrices: cleanServicePrices,
          maintenancePrices: cleanMaintPrices,
          hourlyRateUsd: cleanHourly,
          updatedAt: serverTimestamp(),
        });

        onCatalogSaved({
          portfolio: cleanPortfolio,
          servicePrices: cleanServicePrices,
          maintenancePrices: cleanMaintPrices,
          hourlyRateUsd: cleanHourly,
        });
        setFeedback({
          type: 'ok',
          text: `Catálogo guardado (${cleanPortfolio.length} proyectos y precios actualizados en vivo).`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar el contenido. Verifica tus permisos de administrador.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Editor de contenido del sitio (CMS)
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Administra testimonios, preguntas frecuentes, portafolio, precios base y planes de soporte sin editar código.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar base</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>Guardar cambios</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' && <Check className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['testimonials', `Testimonios (${testimonials.length})`],
            ['faqs', `Preguntas frecuentes (${faqs.length})`],
            ['portfolio', `Portafolio (${portfolio.length})`],
            ['pricing', 'Precios y planes'],
          ] as Array<[CmsSubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSubTab(id);
              setFeedback(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === id
                ? 'bg-[#0B1220] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'testimonials' && (
        <div className="space-y-4">
          {testimonials.map((t, idx) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                  Testimonio #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    testimonials.length > 1 &&
                    setTestimonials((prev) => prev.filter((item) => item.id !== t.id))
                  }
                  disabled={testimonials.length <= 1}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-xs font-medium text-slate-700">
                  Nombre
                  <input
                    type="text"
                    value={t.author}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, author: e.target.value } : x))
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Cargo
                  <input
                    type="text"
                    value={t.role}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, role: e.target.value } : x))
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Empresa
                  <input
                    type="text"
                    value={t.company}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, company: e.target.value } : x))
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Dominio o proyecto
                  <input
                    type="text"
                    value={t.projectRef}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, projectRef: e.target.value } : x))
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Cita / testimonio
                <textarea
                  rows={3}
                  value={t.quote}
                  onChange={(e) =>
                    setTestimonials((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, quote: e.target.value } : x))
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-medium text-slate-700">
                  Resultado breve
                  <input
                    type="text"
                    value={t.result}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, result: e.target.value } : x))
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700">
                  URL o ruta de foto (opcional)
                  <input
                    type="text"
                    value={t.avatar}
                    onChange={(e) =>
                      setTestimonials((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, avatar: e.target.value } : x))
                      )
                    }
                    placeholder="/assets/aistudio/..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                  />
                </label>
              </div>
            </div>
          ))}
          {testimonials.length < 12 && (
            <button
              type="button"
              onClick={handleAddTestimonial}
              className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar testimonio</span>
            </button>
          )}
        </div>
      )}

      {subTab === 'faqs' && (
        <div className="space-y-4">
          {faqs.map((f, idx) => (
            <div key={f.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                    FAQ #{idx + 1}
                  </span>
                  <select
                    value={f.category}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((x) =>
                          x.id === f.id
                            ? { ...x, category: e.target.value as FaqItem['category'] }
                            : x
                        )
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
                  >
                    {FAQ_CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    faqs.length > 1 && setFaqs((prev) => prev.filter((x) => x.id !== f.id))
                  }
                  disabled={faqs.length <= 1}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Pregunta
                <input
                  type="text"
                  value={f.question}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((x) => (x.id === f.id ? { ...x, question: e.target.value } : x))
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Respuesta
                <textarea
                  rows={3}
                  value={f.answer}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((x) => (x.id === f.id ? { ...x, answer: e.target.value } : x))
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>
            </div>
          ))}
          {faqs.length < 20 && (
            <button
              type="button"
              onClick={handleAddFaq}
              className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar pregunta frecuente</span>
            </button>
          )}
        </div>
      )}

      {subTab === 'portfolio' && (
        <div className="space-y-4">
          {portfolio.length < 24 && (
            <button
              type="button"
              onClick={handleAddPortfolio}
              className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar nuevo proyecto al portafolio</span>
            </button>
          )}
          {portfolio.map((item, idx) => (
            <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                  Proyecto #{idx + 1} · {item.id}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemovePortfolio(item.id)}
                  disabled={portfolio.length <= 1}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-xs font-medium text-slate-700">
                  Nombre
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => handleUpdatePortfolio(item.id, { name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Dominio visible
                  <input
                    type="text"
                    value={item.domain}
                    onChange={(e) => handleUpdatePortfolio(item.id, { domain: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Categoría
                  <select
                    value={item.category}
                    onChange={(e) =>
                      handleUpdatePortfolio(item.id, {
                        category: e.target.value as PortfolioItem['category'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    {PORTFOLIO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Etiqueta / tipo
                  <input
                    type="text"
                    value={item.tier}
                    onChange={(e) => handleUpdatePortfolio(item.id, { tier: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Resumen
                <textarea
                  rows={2}
                  value={item.summary}
                  onChange={(e) => handleUpdatePortfolio(item.id, { summary: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-medium text-slate-700">
                  URL de imagen (opcional)
                  <input
                    type="text"
                    value={item.image || ''}
                    onChange={(e) => handleUpdatePortfolio(item.id, { image: e.target.value })}
                    placeholder="https://... o /src/assets/images/..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Enlace externo (https://...)
                  <input
                    type="url"
                    value={item.externalUrl || ''}
                    onChange={(e) =>
                      handleUpdatePortfolio(item.id, { externalUrl: e.target.value })
                    }
                    placeholder="https://ejemplo.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'pricing' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Precios base de servicios (USD)
            </h3>
            <p className="text-xs text-slate-500">
              Se reflejan automáticamente en la sección de Servicios y en el Cotizador automático.
            </p>
            <div className="space-y-3">
              {SERVICES.map((svc) => (
                <div
                  key={svc.index}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900">
                      {svc.index}. {svc.title}
                    </p>
                    <p className="text-[11px] text-slate-500">{svc.delivery}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-xs text-slate-500">$</span>
                    <input
                      type="number"
                      min={100}
                      max={50000}
                      value={servicePrices[svc.index] ?? svc.startingPriceUsd}
                      onChange={(e) =>
                        setServicePrices((prev) => ({
                          ...prev,
                          [svc.index]: Number(e.target.value),
                        }))
                      }
                      className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900"
                    />
                    <span className="text-[11px] text-slate-500">USD</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Planes de mantenimiento y tarifa por hora (USD)
            </h3>
            <p className="text-xs text-slate-500">
              Actualiza el precio mensual de cada plan y el valor de la hora suelta de soporte.
            </p>
            <div className="space-y-3">
              {MAINTENANCE_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900">{plan.name}</p>
                    <p className="text-[11px] text-slate-500">{plan.changesIncluded}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-xs text-slate-500">$</span>
                    <input
                      type="number"
                      min={15}
                      max={10000}
                      value={maintenancePrices[plan.id] ?? plan.monthlyUsd}
                      onChange={(e) =>
                        setMaintenancePrices((prev) => ({
                          ...prev,
                          [plan.id]: Number(e.target.value),
                        }))
                      }
                      className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900"
                    />
                    <span className="text-[11px] text-slate-500">/mes</span>
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900">Soporte por hora (puntual)</p>
                  <p className="text-[11px] text-slate-600">Sin mensualidad</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-xs text-slate-500">$</span>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={hourlyRateUsd}
                    onChange={(e) => setHourlyRateUsd(Number(e.target.value))}
                    className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900"
                  />
                  <span className="text-[11px] text-slate-500">/hora</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
