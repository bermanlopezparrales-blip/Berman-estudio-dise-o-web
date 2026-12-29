import { useState } from 'react';
import { Calendar, Check, Gift, X } from 'lucide-react';
import type { PromoSettings } from '../lib/siteData';

interface PromoBannerProps {
  promo: PromoSettings;
  onClaimPromo: () => void;
  variant?: 'bar' | 'card';
  dismissible?: boolean;
  previewMode?: boolean;
}

export function PromoBanner({
  promo,
  onClaimPromo,
  variant = 'bar',
  dismissible = true,
  previewMode = false,
}: PromoBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!previewMode && (!promo.active || dismissed)) {
    return null;
  }

  if (variant === 'card') {
    return (
      <div className="rounded-2xl border border-amber-300/60 bg-gradient-to-br from-[#0B1220] via-[#111C33] to-[#172554] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Gift className="h-3.5 w-3.5 shrink-0" />
            <span>{promo.badge}</span>
          </span>
          {promo.promoCode && (
            <span className="font-mono text-[11px] font-semibold tracking-wider text-amber-200 border border-amber-400/40 rounded px-2 py-0.5">
              Código: {promo.promoCode}
            </span>
          )}
        </div>

        <h3 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
          {promo.title}
        </h3>

        {promo.description && (
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {promo.description}
          </p>
        )}

        {promo.bonusText && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3 text-xs leading-relaxed text-amber-100">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{promo.bonusText}</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-slate-400">
            {promo.validUntilLabel}
          </span>
          <button
            type="button"
            onClick={onClaimPromo}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-[#0B1220] hover:bg-amber-300 transition-colors whitespace-nowrap"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{promo.ctaLabel}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Notificación promocional"
      className="bg-[#0B1220] text-white border-b border-amber-400/30"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 md:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 whitespace-nowrap">
            <Gift className="h-3.5 w-3.5 shrink-0" />
            <span>{promo.badge}</span>
          </span>
          <span className="hidden sm:inline text-white/25" aria-hidden="true">
            |
          </span>
          <p className="text-xs sm:text-[13px] font-medium text-slate-100 leading-snug">
            <strong className="font-bold text-white">{promo.title}</strong>
            {promo.promoCode ? (
              <span className="ml-2 font-mono text-[11px] text-amber-300 whitespace-nowrap">
                · Código {promo.promoCode}
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClaimPromo}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-[#0B1220] hover:bg-amber-300 transition-colors whitespace-nowrap"
          >
            <Calendar className="h-3 w-3" />
            <span>{promo.ctaLabel}</span>
          </button>
          {dismissible && !previewMode && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Cerrar notificación"
              className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
