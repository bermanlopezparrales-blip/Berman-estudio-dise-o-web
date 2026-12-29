import { Download, FileDown, Printer, X } from 'lucide-react';
import { downloadQuoteSummaryFile } from '../lib/siteContent';
import { generateProposalPdf } from '../lib/pdfProposal';
import { useLanguage } from '../lib/i18n';

interface QuoteSummaryModalProps {
  open: boolean;
  onClose: () => void;
  projectLabel: string;
  pagesCount: number;
  extras: string[];
  urgencyLabel: string;
  estimatedWeeks: string;
  headlineUsd: number;
  headlineCrc: number;
  aiRecommendation?: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  businessType?: string;
  promoText?: string;
  referenceId?: string | null;
  whatsappNumber: string;
  contactEmail: string;
  plainTextSummary: string;
}

export function QuoteSummaryModal({
  open,
  onClose,
  projectLabel,
  pagesCount,
  extras,
  urgencyLabel,
  estimatedWeeks,
  headlineUsd,
  headlineCrc,
  aiRecommendation,
  clientName,
  clientEmail,
  clientPhone,
  businessType,
  promoText,
  referenceId,
  whatsappNumber,
  contactEmail,
  plainTextSummary,
}: QuoteSummaryModalProps) {
  const { lang } = useLanguage();
  if (!open) return null;

  const isEn = lang === 'en';
  const today = new Date().toLocaleDateString(isEn ? 'en-US' : 'es-CR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    generateProposalPdf({
      lang,
      referenceId,
      clientName,
      clientEmail,
      clientPhone,
      businessType,
      projectLabel,
      pagesCount,
      urgencyLabel,
      estimatedWeeks,
      extras,
      estimatedUsd: headlineUsd,
      estimatedCrc: headlineCrc,
      promoText,
      aiRecommendation,
      whatsappNumber,
      contactEmail,
    });
  };

  const handleDownload = () => {
    const slug = referenceId ? referenceId.slice(-6) : 'estimado';
    downloadQuoteSummaryFile({
      filename: `cotizacion-berman-estudio-${slug}.txt`,
      content: plainTextSummary,
    });
  };

  return (
    <div
      className="quote-summary-print-root fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Printable quote summary' : 'Resumen imprimible de cotización'}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl print:max-h-none print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 print:hidden">
          <p className="text-sm font-bold text-slate-900">
            {isEn ? 'Official quote summary' : 'Resumen oficial de cotización'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>{isEn ? 'Proposal PDF' : 'Propuesta PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>TXT</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1220] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isEn ? 'Print' : 'Imprimir'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close summary' : 'Cerrar resumen'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="font-display text-xl font-extrabold text-[#0B1220]">
                Berman Estudio Digital
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Estudio Berman Creaciones · Guanacaste, Costa Rica
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p>{today}</p>
              {referenceId && (
                <p className="mt-0.5 font-mono font-semibold text-[#1D4ED8]">
                  Ref. #{referenceId.slice(-6)}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-slate-500">
                {isEn ? 'Project type or service' : 'Tipo de proyecto o servicio'}
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">{projectLabel}</p>
              <p className="mt-1 text-slate-600">
                {pagesCount} {isEn ? 'sections' : 'secciones'} · {urgencyLabel}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#0B1220] p-4 text-white">
              <p className="text-slate-300">
                {isEn ? 'Estimated investment' : 'Inversión estimada'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                ${headlineUsd.toLocaleString()} USD
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-sky-300 tabular-nums">
                {isEn ? 'Approx.' : 'Aprox.'} ₡{headlineCrc.toLocaleString()} CRC · {estimatedWeeks}
              </p>
            </div>
          </div>

          {(clientName || businessType) && (
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-900">
                {isEn ? 'Prepared for:' : 'Preparado para:'}
              </p>
              <p className="mt-0.5">
                {clientName || (isEn ? 'Prospective client' : 'Cliente potencial')}
                {businessType ? ` · ${businessType}` : ''}
              </p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-900 mb-2">
              {isEn ? 'Modules & included scope' : 'Módulos y alcance incluido'}
            </p>
            <ul className="space-y-1.5 text-xs text-slate-700 border-t border-slate-100 pt-2">
              <li>
                • {isEn ? 'Responsive design for mobile, tablet, and desktop' : 'Diseño responsive adaptable a móvil, tablet y escritorio'}
              </li>
              {extras.length > 0 ? (
                extras.map((ex) => <li key={ex}>• {ex}</li>)
              ) : (
                <li>• {isEn ? 'Standard base configuration' : 'Configuración base estándar'}</li>
              )}
            </ul>
          </div>

          {promoText && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
              <strong>{isEn ? 'Applicable promotion:' : 'Promoción aplicable:'}</strong> {promoText}
            </div>
          )}

          {aiRecommendation && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
              <p className="mb-1 font-semibold text-slate-900">
                {isEn ? 'Technical recommendation:' : 'Recomendación técnica:'}
              </p>
              <p>{aiRecommendation}</p>
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-500 flex flex-wrap justify-between gap-2">
            <span>
              {isEn
                ? 'Preliminary estimate valid for 15 days. Payment: 50% start / 50% delivery.'
                : 'Estimado preliminar válido por 15 días. Esquema: 50% inicio / 50% entrega.'}
            </span>
            <span className="font-mono">+{whatsappNumber} · {contactEmail}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
