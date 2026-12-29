import { FAQ_ITEMS, TESTIMONIALS, type FaqItem, type TestimonialItem } from './siteData';

export interface SiteContentSettings {
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
}

export const DEFAULT_SITE_CONTENT: SiteContentSettings = {
  testimonials: TESTIMONIALS,
  faqs: FAQ_ITEMS,
};

export function normalizeSiteContent(raw: unknown): SiteContentSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_CONTENT;
  const obj = raw as Record<string, unknown>;

  const validTestimonials = Array.isArray(obj.testimonials)
    ? obj.testimonials
        .map((t, idx): TestimonialItem | null => {
          if (!t || typeof t !== 'object') return null;
          const r = t as Record<string, unknown>;
          const author = typeof r.author === 'string' ? r.author.trim() : '';
          const quote = typeof r.quote === 'string' ? r.quote.trim() : '';
          if (!author || !quote) return null;
          return {
            id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `custom-t-${idx + 1}`,
            quote: quote.slice(0, 500),
            author: author.slice(0, 80),
            role: typeof r.role === 'string' ? r.role.trim().slice(0, 80) : '',
            company: typeof r.company === 'string' ? r.company.trim().slice(0, 80) : '',
            result: typeof r.result === 'string' ? r.result.trim().slice(0, 140) : '',
            projectRef: typeof r.projectRef === 'string' ? r.projectRef.trim().slice(0, 80) : '',
            avatar: typeof r.avatar === 'string' ? r.avatar.trim().slice(0, 260) : '',
            avatarAlt:
              typeof r.avatarAlt === 'string' && r.avatarAlt.trim()
                ? r.avatarAlt.trim().slice(0, 140)
                : author,
            avatarClassName:
              typeof r.avatarClassName === 'string' ? r.avatarClassName.trim().slice(0, 80) : 'object-center',
          };
        })
        .filter((item): item is TestimonialItem => item !== null)
    : [];

  const allowedFaqCategories: Array<FaqItem['category']> = [
    'Plazos',
    'Costos y pagos',
    'Requisitos',
    'Soporte y alcance',
  ];

  const validFaqs = Array.isArray(obj.faqs)
    ? obj.faqs
        .map((f, idx): FaqItem | null => {
          if (!f || typeof f !== 'object') return null;
          const r = f as Record<string, unknown>;
          const question = typeof r.question === 'string' ? r.question.trim() : '';
          const answer = typeof r.answer === 'string' ? r.answer.trim() : '';
          if (!question || !answer) return null;
          const category = allowedFaqCategories.includes(r.category as FaqItem['category'])
            ? (r.category as FaqItem['category'])
            : 'Requisitos';
          return {
            id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `custom-faq-${idx + 1}`,
            category,
            question: question.slice(0, 180),
            answer: answer.slice(0, 900),
          };
        })
        .filter((item): item is FaqItem => item !== null)
    : [];

  return {
    testimonials: validTestimonials.length > 0 ? validTestimonials : TESTIMONIALS,
    faqs: validFaqs.length > 0 ? validFaqs : FAQ_ITEMS,
  };
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  isoDate: string;
  time24: string;
  durationMinutes?: number;
  details: string;
  location: string;
}): string {
  const [y, m, d] = params.isoDate.split('-').map((n) => Number(n));
  const [hh, mm] = params.time24.split(':').map((n) => Number(n));
  // Costa Rica is fixed UTC-6 (no DST)
  const startUtc = new Date(Date.UTC(y, (m || 1) - 1, d || 1, (hh || 9) + 6, mm || 0, 0));
  const endUtc = new Date(startUtc.getTime() + (params.durationMinutes || 30) * 60000);
  const fmt = (dt: Date) =>
    dt
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.title,
    dates: `${fmt(startUtc)}/${fmt(endUtc)}`,
    details: params.details,
    location: params.location,
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

export function downloadQuoteSummaryFile(params: {
  filename: string;
  content: string;
}): void {
  const blob = new Blob([params.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.filename;
  a.click();
  URL.revokeObjectURL(url);
}
