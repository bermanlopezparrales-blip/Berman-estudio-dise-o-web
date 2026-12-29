import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../lib/i18n';

interface PWAInstallButtonProps {
  className?: string;
  compact?: boolean;
}

export function PWAInstallButton({ className = '', compact = false }: PWAInstallButtonProps) {
  const { canPrompt, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!canPrompt && !isIOS)) return null;

  const handleClick = async () => {
    if (canPrompt) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label={isEn ? 'Install app' : 'Instalar app'}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 ${className}`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>
          {compact
            ? isEn ? 'App' : 'App'
            : isEn ? 'Install app' : 'Instalar app'}
        </span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Install on iPhone or iPad' : 'Instalar en iPhone o iPad'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900">
                {isEn ? 'Install Berman Estudio on iOS' : 'Instalar Berman Estudio en iOS'}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={isEn ? 'Close' : 'Cerrar'}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {isEn
                ? 'Add this web app to your home screen for instant access to quotes, portfolio, and booking:'
                : 'Agrega esta aplicación a tu pantalla de inicio para acceder rápido al cotizador, portafolio y agenda:'}
            </p>
            <ol className="mt-4 space-y-2.5 text-xs text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 font-mono text-[11px] font-bold text-[#1D4ED8]">
                  1
                </span>
                <span className="inline-flex flex-wrap items-center gap-1">
                  {isEn ? 'Tap the Share icon' : 'Toca el botón Compartir'}
                  <Share className="inline h-3.5 w-3.5 text-[#1D4ED8]" />
                  {isEn ? 'in Safari.' : 'en Safari.'}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 font-mono text-[11px] font-bold text-[#1D4ED8]">
                  2
                </span>
                <span>
                  {isEn
                    ? 'Select "Add to Home Screen".'
                    : 'Selecciona "Agregar a pantalla de inicio".'}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 font-mono text-[11px] font-bold text-[#1D4ED8]">
                  3
                </span>
                <span>
                  {isEn
                    ? 'Tap "Add" in the top-right corner.'
                    : 'Pulsa "Agregar" en la esquina superior derecha.'}
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#0B1220] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              {isEn ? 'Got it' : 'Entendido'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
