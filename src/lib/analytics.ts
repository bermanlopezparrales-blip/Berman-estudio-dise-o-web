import {
  addDoc,
  collection,
  doc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { db } from './firebase';

export type TrafficSource =
  | 'Directo'
  | 'Google'
  | 'Facebook / Instagram'
  | 'WhatsApp'
  | 'LinkedIn'
  | 'Referido'
  | 'Otro';

export type DeviceType = 'Móvil' | 'Escritorio' | 'Tablet';

export type AnalyticsEventType =
  | 'page_view'
  | 'section_view'
  | 'whatsapp_click'
  | 'email_click'
  | 'portfolio_open'
  | 'quote_submit'
  | 'lead_submit'
  | 'chatbot_open';

const SESSION_KEY = 'berman_analytics_session_id';
const STARTED_KEY = 'berman_analytics_started_at';

let activeSessionId: string | null = null;
let sessionStartMs = Date.now();
let sessionMeta: {
  source: TrafficSource;
  referrer: string;
  utmSource: string;
  utmCampaign: string;
  deviceType: DeviceType;
  browser: string;
  language: string;
  timezone: string;
  landingPath: string;
} | null = null;
let initialized = false;
let lastFlushedSeconds = 0;
let pendingDurationTimer: ReturnType<typeof setTimeout> | null = null;
const viewedSections = new Set<string>();

function createSafeId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `ses_${Date.now().toString(36)}_${rand}`;
}

export function detectDeviceType(): DeviceType {
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet/.test(ua) || (window.innerWidth >= 768 && window.innerWidth <= 1024 && 'ontouchend' in document)) {
    return 'Tablet';
  }
  if (/mobi|android|iphone|ipod/.test(ua) || window.innerWidth < 768) {
    return 'Móvil';
  }
  return 'Escritorio';
}

function detectBrowser(): string {
  const ua = navigator.userAgent;
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/') && !ua.includes('Edg/')) return 'Chrome';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  if (ua.includes('Firefox/')) return 'Firefox';
  return 'Navegador';
}

function classifySource(referrer: string, utmSource: string): TrafficSource {
  const combined = `${utmSource} ${referrer}`.toLowerCase();
  if (!combined.trim()) return 'Directo';
  if (combined.includes('whatsapp') || combined.includes('wa.me')) return 'WhatsApp';
  if (combined.includes('google') || combined.includes('bing') || combined.includes('yahoo')) return 'Google';
  if (
    combined.includes('facebook') ||
    combined.includes('fb.') ||
    combined.includes('instagram') ||
    combined.includes('ig') ||
    combined.includes('meta')
  ) {
    return 'Facebook / Instagram';
  }
  if (combined.includes('linkedin') || combined.includes('lnkd')) return 'LinkedIn';
  if (referrer.trim().length > 0) {
    try {
      const refHost = new URL(referrer).hostname;
      if (refHost && refHost !== window.location.hostname) {
        return 'Referido';
      }
      return 'Directo';
    } catch {
      return 'Referido';
    }
  }
  return 'Otro';
}

export function getAnalyticsContext() {
  if (!activeSessionId) {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,120}$/.test(existing)) {
      activeSessionId = existing;
      const savedStart = Number(sessionStorage.getItem(STARTED_KEY));
      sessionStartMs = Number.isFinite(savedStart) && savedStart > 0 ? savedStart : Date.now();
    } else {
      activeSessionId = createSafeId();
      sessionStartMs = Date.now();
      sessionStorage.setItem(SESSION_KEY, activeSessionId);
      sessionStorage.setItem(STARTED_KEY, String(sessionStartMs));
    }
  }

  if (!sessionMeta) {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || '').slice(0, 80);
    const utmCampaign = (params.get('utm_campaign') || '').slice(0, 100);
    const rawRef = document.referrer || '';
    const referrer = rawRef.slice(0, 240);
    const source = classifySource(referrer, utmSource);
    const deviceType = detectDeviceType();
    const browser = detectBrowser();
    const language = (navigator.language || 'es').slice(0, 24);
    const timezone = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC').slice(0, 64);
    const landingPath = (window.location.pathname || '/').slice(0, 160);

    sessionMeta = {
      source,
      referrer,
      utmSource,
      utmCampaign,
      deviceType,
      browser,
      language,
      timezone,
      landingPath,
    };
  }

  return { sessionId: activeSessionId, meta: sessionMeta };
}

export function getCurrentDurationSeconds(): number {
  const elapsed = Math.floor((Date.now() - sessionStartMs) / 1000);
  return Math.max(0, Math.min(elapsed, 86400));
}

export async function initAnalyticsSession(): Promise<void> {
  if (initialized) return;
  initialized = true;

  const { sessionId, meta } = getAnalyticsContext();
  const isReturningTabSession = sessionStorage.getItem(`${SESSION_KEY}_created`) === '1';

  try {
    if (!isReturningTabSession) {
      await setDoc(doc(db, 'analytics_sessions', sessionId), {
        sessionId,
        source: meta.source,
        referrer: meta.referrer,
        utmSource: meta.utmSource,
        utmCampaign: meta.utmCampaign,
        deviceType: meta.deviceType,
        browser: meta.browser,
        language: meta.language,
        timezone: meta.timezone,
        landingPath: meta.landingPath,
        durationSeconds: 0,
        pageViews: 1,
        whatsappClicks: 0,
        emailClicks: 0,
        quoteStarts: 0,
        sectionsViewed: ['inicio'],
        createdAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
      sessionStorage.setItem(`${SESSION_KEY}_created`, '1');

      await addDoc(collection(db, 'analytics_events'), {
        sessionId,
        type: 'page_view',
        label: meta.landingPath,
        source: meta.source,
        deviceType: meta.deviceType,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'analytics_sessions', sessionId), {
        pageViews: increment(1),
        lastSeenAt: serverTimestamp(),
      });
    }
  } catch (err) {
    // Non-blocking telemetry failure (e.g., before rules deploy or offline)
    console.warn('Analytics session init skipped:', err instanceof Error ? err.message : err);
  }

  // Schedule a single milestone flush at 15s and 60s, plus visibilitychange/pagehide
  const flushDuration = async () => {
    const duration = getCurrentDurationSeconds();
    if (duration <= lastFlushedSeconds || duration <= 0) return;
    lastFlushedSeconds = duration;
    try {
      await updateDoc(doc(db, 'analytics_sessions', sessionId), {
        durationSeconds: duration,
        lastSeenAt: serverTimestamp(),
      });
    } catch {
      // ignore non-critical telemetry errors
    }
  };

  pendingDurationTimer = setTimeout(() => {
    void flushDuration();
    pendingDurationTimer = setTimeout(() => {
      void flushDuration();
    }, 45000);
  }, 15000);

  const handleVisibility = () => {
    if (document.visibilityState === 'hidden') {
      void flushDuration();
    }
  };

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', () => {
    if (pendingDurationTimer) clearTimeout(pendingDurationTimer);
    void flushDuration();
  });
}

export async function trackEvent(
  type: AnalyticsEventType,
  label: string,
  extraCounter?: 'whatsappClicks' | 'emailClicks' | 'quoteStarts'
): Promise<void> {
  const { sessionId, meta } = getAnalyticsContext();
  const safeLabel = label.slice(0, 160);

  try {
    await addDoc(collection(db, 'analytics_events'), {
      sessionId,
      type,
      label: safeLabel,
      source: meta.source,
      deviceType: meta.deviceType,
      createdAt: serverTimestamp(),
    });

    const duration = Math.max(getCurrentDurationSeconds(), lastFlushedSeconds);
    lastFlushedSeconds = duration;

    const patch: Record<string, unknown> = {
      durationSeconds: duration,
      lastSeenAt: serverTimestamp(),
    };
    if (extraCounter) {
      patch[extraCounter] = increment(1);
    }
    await updateDoc(doc(db, 'analytics_sessions', sessionId), patch);
  } catch (err) {
    console.warn('Analytics event skipped:', err instanceof Error ? err.message : err);
  }
}

export async function trackSectionView(sectionId: string): Promise<void> {
  if (!sectionId || viewedSections.has(sectionId) || viewedSections.size >= 12) return;
  viewedSections.add(sectionId);
  const { sessionId } = getAnalyticsContext();
  const duration = Math.max(getCurrentDurationSeconds(), lastFlushedSeconds);
  lastFlushedSeconds = duration;
  try {
    await updateDoc(doc(db, 'analytics_sessions', sessionId), {
      sectionsViewed: arrayUnion(sectionId.slice(0, 40)),
      durationSeconds: duration,
      lastSeenAt: serverTimestamp(),
    });
  } catch {
    // non-blocking
  }
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/\D/g, '') || '50670255586';
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}
