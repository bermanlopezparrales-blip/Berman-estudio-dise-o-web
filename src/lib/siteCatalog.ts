import {
  HOURLY_SUPPORT_RATE_USD,
  MAINTENANCE_PLANS,
  PORTFOLIO_ITEMS,
  SERVICES,
  type PortfolioItem,
} from './siteData';

export interface SiteCatalogSettings {
  portfolio: PortfolioItem[];
  servicePrices: Record<string, number>;
  maintenancePrices: Record<string, number>;
  hourlyRateUsd: number;
}

export interface AvailabilitySettings {
  blockedDates: string[];
  blockedWeekdays: number[];
  disabledSlots: string[];
}

export const SCHEDULE_TIME_SLOTS = [
  { id: '09:00', labelEs: '09:00 a.m.', labelEn: '9:00 AM' },
  { id: '10:30', labelEs: '10:30 a.m.', labelEn: '10:30 AM' },
  { id: '13:30', labelEs: '01:30 p.m.', labelEn: '1:30 PM' },
  { id: '15:00', labelEs: '03:00 p.m.', labelEn: '3:00 PM' },
  { id: '16:30', labelEs: '04:30 p.m.', labelEn: '4:30 PM' },
] as const;

export const DEFAULT_SITE_CATALOG: SiteCatalogSettings = {
  portfolio: PORTFOLIO_ITEMS,
  servicePrices: Object.fromEntries(SERVICES.map((s) => [s.index, s.startingPriceUsd])),
  maintenancePrices: Object.fromEntries(MAINTENANCE_PLANS.map((m) => [m.id, m.monthlyUsd])),
  hourlyRateUsd: HOURLY_SUPPORT_RATE_USD,
};

export const DEFAULT_AVAILABILITY: AvailabilitySettings = {
  blockedDates: [],
  blockedWeekdays: [0], // Domingo cerrado por defecto
  disabledSlots: [],
};

const ALLOWED_CATEGORIES = new Set<PortfolioItem['category']>([
  'Bienes Raíces',
  'Tiendas Online',
  'Corporativo y B2B',
  'Arquitectura y 3D',
  'Profesionales y Salud',
]);

export function slotDocId(dateIso: string, timeSlot: string): string {
  return `${dateIso}_${timeSlot.replace(':', '')}`;
}

export function normalizeSiteCatalog(raw: Record<string, unknown> | undefined): SiteCatalogSettings {
  if (!raw) return DEFAULT_SITE_CATALOG;

  const rawPortfolio = Array.isArray(raw.portfolio) ? raw.portfolio : [];
  const portfolio: PortfolioItem[] = rawPortfolio
    .map((entry): PortfolioItem | null => {
      if (!entry || typeof entry !== 'object') return null;
      const item = entry as Record<string, unknown>;
      const id = String(item.id || '').trim().slice(0, 64);
      const name = String(item.name || '').trim().slice(0, 80);
      const domain = String(item.domain || '').trim().slice(0, 80);
      const cat = String(item.category || '').trim() as PortfolioItem['category'];
      if (!id || !name || !ALLOWED_CATEGORIES.has(cat)) return null;

      const baseRef = PORTFOLIO_ITEMS.find((p) => p.id === id);
      const features = Array.isArray(item.features)
        ? item.features.map((f) => String(f).trim().slice(0, 80)).filter(Boolean).slice(0, 8)
        : baseRef?.features || [];
      const sampleHighlights = Array.isArray(item.sampleHighlights)
        ? item.sampleHighlights.map((f) => String(f).trim().slice(0, 140)).filter(Boolean).slice(0, 6)
        : baseRef?.sampleHighlights || [];

      return {
        id,
        domain: domain || baseRef?.domain || `${id}.com`,
        name,
        category: cat,
        tier: String(item.tier || baseRef?.tier || 'Sitio web profesional').trim().slice(0, 80),
        summary: String(item.summary || baseRef?.summary || '').trim().slice(0, 320),
        challenge: String(item.challenge || baseRef?.challenge || '').trim().slice(0, 320),
        solution: String(item.solution || baseRef?.solution || '').trim().slice(0, 320),
        outcomeMetric: String(item.outcomeMetric || baseRef?.outcomeMetric || '').trim().slice(0, 160),
        features,
        accentColor: String(item.accentColor || baseRef?.accentColor || '#0F172A').trim().slice(0, 20),
        image: typeof item.image === 'string' && item.image.trim()
          ? item.image.trim().slice(0, 300)
          : baseRef?.image,
        imageAlt: typeof item.imageAlt === 'string' && item.imageAlt.trim()
          ? item.imageAlt.trim().slice(0, 160)
          : baseRef?.imageAlt || name,
        svgTheme: baseRef?.svgTheme,
        externalUrl: typeof item.externalUrl === 'string' && /^https?:\/\//i.test(item.externalUrl.trim())
          ? item.externalUrl.trim().slice(0, 240)
          : undefined,
        hasLiveDemo: typeof item.hasLiveDemo === 'boolean' ? item.hasLiveDemo : baseRef?.hasLiveDemo,
        sampleHighlights,
      };
    })
    .filter((x): x is PortfolioItem => Boolean(x))
    .slice(0, 24);

  const servicePrices: Record<string, number> = { ...DEFAULT_SITE_CATALOG.servicePrices };
  if (raw.servicePrices && typeof raw.servicePrices === 'object') {
    for (const [k, v] of Object.entries(raw.servicePrices as Record<string, unknown>)) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 100 && n <= 50000) {
        servicePrices[k] = Math.round(n);
      }
    }
  }

  const maintenancePrices: Record<string, number> = { ...DEFAULT_SITE_CATALOG.maintenancePrices };
  if (raw.maintenancePrices && typeof raw.maintenancePrices === 'object') {
    for (const [k, v] of Object.entries(raw.maintenancePrices as Record<string, unknown>)) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 15 && n <= 10000) {
        maintenancePrices[k] = Math.round(n);
      }
    }
  }

  const rawHourly = Number(raw.hourlyRateUsd);
  const hourlyRateUsd =
    Number.isFinite(rawHourly) && rawHourly >= 10 && rawHourly <= 500
      ? Math.round(rawHourly)
      : HOURLY_SUPPORT_RATE_USD;

  return {
    portfolio: portfolio.length > 0 ? portfolio : DEFAULT_SITE_CATALOG.portfolio,
    servicePrices,
    maintenancePrices,
    hourlyRateUsd,
  };
}

export function normalizeAvailability(raw: Record<string, unknown> | undefined): AvailabilitySettings {
  if (!raw) return DEFAULT_AVAILABILITY;
  const blockedDates = Array.isArray(raw.blockedDates)
    ? raw.blockedDates
        .map((d) => String(d).trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .slice(0, 120)
    : [];
  const blockedWeekdays = Array.isArray(raw.blockedWeekdays)
    ? Array.from(
        new Set(
          raw.blockedWeekdays
            .map((w) => Number(w))
            .filter((w) => Number.isInteger(w) && w >= 0 && w <= 6)
        )
      )
    : [0];
  const disabledSlots = Array.isArray(raw.disabledSlots)
    ? Array.from(
        new Set(
          raw.disabledSlots
            .map((s) => String(s).trim())
            .filter((s) => /^[0-2]\d:[0-5]\d$/.test(s))
        )
      ).slice(0, 10)
    : [];

  return {
    blockedDates: Array.from(new Set(blockedDates)).sort(),
    blockedWeekdays,
    disabledSlots,
  };
}
