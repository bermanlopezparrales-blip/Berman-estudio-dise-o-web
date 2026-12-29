import { useEffect, useState } from 'react';
import { ArrowLeft, MessageCircle, Monitor, Smartphone } from 'lucide-react';
import type { PortfolioItem } from '../lib/siteData';
import { buildWhatsAppUrl, trackEvent } from '../lib/analytics';
import { ArchitectureDemo } from './demos/ArchitectureDemo';
import { NursingDemo } from './demos/NursingDemo';
import { DentalDemo } from './demos/DentalDemo';
import { LogisticsDemo } from './demos/LogisticsDemo';
import { DriverAppDemo } from './demos/DriverAppDemo';
import { FashionStoreDemo } from './demos/FashionStoreDemo';
import { TechStoreDemo } from './demos/TechStoreDemo';
import { DroneServicesDemo } from './demos/DroneServicesDemo';

interface LiveDemoViewerProps {
  item: PortfolioItem;
  whatsappNumber: string;
  onClose: () => void;
  onRequestQuote: (item: PortfolioItem) => void;
}

export function LiveDemoViewer({
  item,
  whatsappNumber,
  onClose,
  onRequestQuote,
}: LiveDemoViewerProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'
  );
  const [narrowScreen, setNarrowScreen] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768
  );

  useEffect(() => {
    const onResize = () => {
      const narrow = window.innerWidth < 768;
      setNarrowScreen(narrow);
      if (narrow) setViewport('mobile');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isMobilePreview = viewport === 'mobile' || narrowScreen;

  const renderDemoContent = () => {
    switch (item.id) {
      case 'estudio-mora-arquitectos':
        return (
          <ArchitectureDemo
            image={item.image}
            isMobile={isMobilePreview}
            whatsappNumber={whatsappNumber}
          />
        );
      case 'enfermeria-care-cr':
        return (
          <NursingDemo
            image={item.image}
            isMobile={isMobilePreview}
            whatsappNumber={whatsappNumber}
          />
        );
      case 'dra-valeria-salas':
        return (
          <DentalDemo
            image={item.image}
            isMobile={isMobilePreview}
            whatsappNumber={whatsappNumber}
          />
        );
      case 'logistica-pacifico-sur':
        return (
          <LogisticsDemo
            image={item.image}
            isMobile={isMobilePreview}
            whatsappNumber={whatsappNumber}
          />
        );
      case 'app-repartidor-lps':
        return (
          <DriverAppDemo
            isMobile={isMobilePreview}
            whatsappNumber={whatsappNumber}
          />
        );
      case 'boutique-aura-wear':
        return <FashionStoreDemo isMobile={isMobilePreview} />;
      case 'techzone-cr':
        return <TechStoreDemo isMobile={isMobilePreview} />;
      case 'horizonte-aereo-cr':
        return (
          <DroneServicesDemo
            isMobile={isMobilePreview}
            whatsappNumber={whatsappNumber}
          />
        );
      default:
        return (
          <ArchitectureDemo
            image={item.image}
            isMobile={isMobilePreview}
            whatsappNumber={whatsappNumber}
          />
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950"
      role="dialog"
      aria-modal="true"
      aria-label={`Demo interactiva: ${item.name}`}
    >
      {/* Barra superior del visor */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0B1220] px-3 py-2.5 text-white sm:px-6 sm:py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver</span>
          </button>
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{item.name}</p>
            <p className="hidden sm:block font-mono text-[11px] text-slate-400 truncate">
              Demo interactiva · {item.domain}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!narrowScreen && (
            <div className="flex items-center rounded-lg bg-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                aria-label="Vista escritorio"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                  viewport === 'desktop'
                    ? 'bg-white text-slate-900'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Monitor className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                aria-label="Vista móvil"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                  viewport === 'mobile'
                    ? 'bg-white text-slate-900'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone className="h-4 w-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestQuote(item);
            }}
            className="rounded-lg bg-[#2563EB] px-3 py-1.5 sm:py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            Cotizar así
          </button>

          <a
            href={buildWhatsAppUrl(
              whatsappNumber,
              `Hola Berman Estudio Digital, estuve probando la demo de ${item.name} (${item.domain}) y quiero cotizar algo similar.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              void trackEvent('whatsapp_click', `Live demo: ${item.domain}`, 'whatsappClicks')
            }
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Marco adaptable real Escritorio / Móvil */}
      <div
        className={`flex-1 overflow-y-auto bg-slate-900 flex justify-center ${
          narrowScreen ? 'p-0' : 'p-5'
        }`}
      >
        <div
          className={`bg-white shadow-2xl overflow-hidden transition-all duration-200 ${
            narrowScreen
              ? 'w-full min-h-full'
              : viewport === 'mobile'
                ? 'w-[390px] max-w-full rounded-[28px] border-[8px] border-slate-800 h-fit my-2'
                : 'w-full max-w-6xl rounded-xl h-fit'
          }`}
        >
          {renderDemoContent()}
        </div>
      </div>
    </div>
  );
}
