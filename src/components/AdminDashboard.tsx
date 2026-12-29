import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  Bot,
  Calculator,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileDown,
  Gift,
  Loader2,
  LogOut,
  MessageCircle,
  Monitor,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  isAdminEmail,
  OperationType,
} from '../lib/firebase';
import { buildWhatsAppUrl } from '../lib/analytics';
import { computeLeadPriority, type LeadPriorityTier } from '../lib/leadScoring';
import { generateProposalPdf } from '../lib/pdfProposal';
import {
  PROMO_BONUS_PRESETS,
  type PromoDisplayMode,
  type PromoSettings,
} from '../lib/siteData';
import { LogisticsOwnerPanel } from './LogisticsOwnerPanel';
import { PromoBanner } from './PromoBanner';
import { AutomationTelemetryPanel } from './AutomationTelemetryPanel';
import { ContentCmsPanel } from './ContentCmsPanel';
import { AvailabilityAdminPanel } from './AvailabilityAdminPanel';
import type { SiteContentSettings } from '../lib/siteContent';
import type { AvailabilitySettings, SiteCatalogSettings } from '../lib/siteCatalog';

interface SessionRow {
  id: string;
  sessionId: string;
  source: string;
  referrer: string;
  utmSource: string;
  utmCampaign?: string;
  deviceType: string;
  browser: string;
  language: string;
  timezone: string;
  landingPath: string;
  durationSeconds: number;
  pageViews: number;
  whatsappClicks: number;
  emailClicks: number;
  quoteStarts: number;
  sectionsViewed: string[];
  createdAt?: Timestamp | null;
  lastSeenAt?: Timestamp | null;
}

interface EventRow {
  id: string;
  sessionId: string;
  type: string;
  label: string;
  source: string;
  deviceType: string;
  createdAt?: Timestamp | null;
}

interface LeadRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  serviceInterest: string;
  message: string;
  source: string;
  sessionId?: string;
  status: 'nuevo' | 'contactado' | 'cotizado' | 'cerrado';
  notes: string;
  followUpDate?: string;
  createdAt?: Timestamp | null;
}

interface QuoteRow {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  businessType: string;
  projectType: string;
  pagesCount: number;
  extras: string[];
  urgency: string;
  estimatedUsd: number;
  estimatedWeeks: string;
  aiRecommendation: string;
  source: string;
  sessionId?: string;
  status: 'pendiente' | 'enviada' | 'aprobada' | 'archivada';
  createdAt?: Timestamp | null;
}

type AdminTab = 'resumen' | 'captacion' | 'visitas' | 'leads' | 'cotizaciones' | 'disponibilidad' | 'logistica' | 'automatizacion' | 'promo' | 'contenido' | 'config';

type CaptureChannel = 'Cotizador' | 'Agenda Cita' | 'Asistente Gemini' | 'Formulario';

interface UnifiedCaptureRow {
  id: string;
  kind: 'quote' | 'lead';
  channel: CaptureChannel;
  name: string;
  email: string;
  phone: string;
  subject: string;
  summary: string;
  fullDetail: string;
  estimatedUsd?: number;
  originNetwork: string;
  isSocial: boolean;
  referrerDetail: string;
  deviceType: string;
  browser: string;
  durationSeconds: number;
  sectionsViewed: string[];
  status: string;
  createdAt?: Timestamp | null;
}

function classifyCaptureChannel(source: string, kind: 'quote' | 'lead'): CaptureChannel {
  const s = (source || '').toLowerCase();
  if (kind === 'quote' || s.includes('cotizador')) return 'Cotizador';
  if (s.includes('agenda') || s.includes('cita')) return 'Agenda Cita';
  if (s.includes('gemini') || s.includes('asistente')) return 'Asistente Gemini';
  return 'Formulario';
}

function isSocialSource(origin: string): boolean {
  const o = (origin || '').toLowerCase();
  return (
    o.includes('facebook') ||
    o.includes('instagram') ||
    o.includes('whatsapp') ||
    o.includes('linkedin') ||
    o.includes('tiktok') ||
    o.includes('social')
  );
}

function extractNetworkLabel(rawSource: string, sessionSource?: string): string {
  if (sessionSource && sessionSource.trim()) return sessionSource.trim();
  const part = (rawSource || '').split('·')[0]?.trim();
  return part || 'Directo';
}

function formatDeviceLabel(device?: string): string {
  if (device === 'Móvil') return 'Celular (Móvil)';
  if (device === 'Tablet') return 'Tablet';
  return 'PC (Escritorio)';
}

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  contactSettings: {
    whatsappNumber: string;
    contactEmail: string;
    agencyLocation: string;
    usdToCrc: number;
  };
  onSettingsUpdated: (next: {
    whatsappNumber: string;
    contactEmail: string;
    agencyLocation: string;
    usdToCrc: number;
  }) => void;
  promoSettings: PromoSettings;
  onPromoUpdated: (next: PromoSettings) => void;
  siteContent: SiteContentSettings;
  onContentUpdated: (next: SiteContentSettings) => void;
  siteCatalog: SiteCatalogSettings;
  onCatalogUpdated: (next: SiteCatalogSettings) => void;
  availabilitySettings: AvailabilitySettings;
  onAvailabilityUpdated: (next: AvailabilitySettings) => void;
  onBackToSite: () => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts) return 'Ahora';
  try {
    return ts.toDate().toLocaleString('es-CR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function exportCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const EVENT_LABELS: Record<string, string> = {
  page_view: 'Visita',
  section_view: 'Sección vista',
  whatsapp_click: 'Clic WhatsApp',
  email_click: 'Clic Correo',
  portfolio_open: 'Portafolio abierto',
  quote_submit: 'Cotización enviada',
  lead_submit: 'Lead registrado',
  chatbot_open: 'Chatbot abierto',
};

export function AdminDashboard({
  user,
  authReady,
  contactSettings,
  onSettingsUpdated,
  promoSettings,
  onPromoUpdated,
  siteContent,
  onContentUpdated,
  siteCatalog,
  onCatalogUpdated,
  availabilitySettings,
  onAvailabilityUpdated,
  onBackToSite,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('resumen');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>('todos');
  const [leadPriorityFilter, setLeadPriorityFilter] = useState<'todas' | LeadPriorityTier>('todas');
  const [leadSortBy, setLeadSortBy] = useState<'prioridad' | 'recientes' | 'seguimiento'>('prioridad');
  const [leadFollowUpFilter, setLeadFollowUpFilter] = useState<
    'todos' | 'vencidos' | 'hoy' | 'proximos' | 'sin_fecha'
  >('todos');
  const [leadDrafts, setLeadDrafts] = useState<
    Record<string, { notes: string; followUpDate: string }>
  >({});
  const [savingLeadId, setSavingLeadId] = useState<string | null>(null);
  const [savedLeadToastId, setSavedLeadToastId] = useState<string | null>(null);
  const [captureFilter, setCaptureFilter] = useState<
    'todas' | 'cotizador' | 'agenda' | 'gemini' | 'formulario' | 'social' | 'movil' | 'pc'
  >('todas');
  const [captureSearch, setCaptureSearch] = useState('');
  const [expandedCaptureId, setExpandedCaptureId] = useState<string | null>(null);

  const [formWa, setFormWa] = useState(contactSettings.whatsappNumber);
  const [formEmail, setFormEmail] = useState(contactSettings.contactEmail);
  const [formLocation, setFormLocation] = useState(contactSettings.agencyLocation);
  const [formRate, setFormRate] = useState(String(contactSettings.usdToCrc));
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  const [promoDraft, setPromoDraft] = useState<PromoSettings>(promoSettings);
  const [savingPromo, setSavingPromo] = useState(false);
  const [promoSavedMsg, setPromoSavedMsg] = useState('');
  const [promoErrorMsg, setPromoErrorMsg] = useState('');

  const isAuthorizedAdmin = isAdminEmail(user?.email, user?.emailVerified);

  useEffect(() => {
    setFormWa(contactSettings.whatsappNumber);
    setFormEmail(contactSettings.contactEmail);
    setFormLocation(contactSettings.agencyLocation);
    setFormRate(String(contactSettings.usdToCrc));
  }, [contactSettings]);

  useEffect(() => {
    setPromoDraft(promoSettings);
  }, [promoSettings]);

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) return;
    setDataLoading(true);

    const unsubSessions = onSnapshot(
      query(collection(db, 'analytics_sessions'), orderBy('lastSeenAt', 'desc'), limit(120)),
      (snap) => {
        setSessions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SessionRow, 'id'>) }))
        );
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'analytics_sessions');
      }
    );

    const unsubEvents = onSnapshot(
      query(collection(db, 'analytics_events'), orderBy('createdAt', 'desc'), limit(80)),
      (snap) => {
        setEvents(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventRow, 'id'>) }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'analytics_events');
      }
    );

    const unsubLeads = onSnapshot(
      query(collection(db, 'leads'), orderBy('createdAt', 'desc'), limit(120)),
      (snap) => {
        setLeads(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeadRow, 'id'>) }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'leads');
      }
    );

    const unsubQuotes = onSnapshot(
      query(collection(db, 'quotes'), orderBy('createdAt', 'desc'), limit(120)),
      (snap) => {
        setQuotes(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuoteRow, 'id'>) }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'quotes');
      }
    );

    return () => {
      unsubSessions();
      unsubEvents();
      unsubLeads();
      unsubQuotes();
    };
  }, [authReady, isAuthorizedAdmin]);

  const metrics = useMemo(() => {
    const totalVisits = sessions.length;
    const avgDuration =
      totalVisits > 0
        ? sessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0) / totalVisits
        : 0;
    const whatsappClicks = sessions.reduce((acc, s) => acc + (s.whatsappClicks || 0), 0);
    const emailClicks = sessions.reduce((acc, s) => acc + (s.emailClicks || 0), 0);
    const totalPageViews = sessions.reduce((acc, s) => acc + (s.pageViews || 1), 0);
    const quotePipelineUsd = quotes.reduce((acc, q) => acc + (q.estimatedUsd || 0), 0);

    const sourceMap = new Map<string, number>();
    const deviceMap = new Map<string, number>();

    for (const s of sessions) {
      sourceMap.set(s.source || 'Directo', (sourceMap.get(s.source || 'Directo') || 0) + 1);
      deviceMap.set(s.deviceType || 'Escritorio', (deviceMap.get(s.deviceType || 'Escritorio') || 0) + 1);
    }

    const sourceChart = Array.from(sourceMap.entries())
      .map(([name, visitas]) => ({ name, visitas }))
      .sort((a, b) => b.visitas - a.visitas);

    const deviceChart = Array.from(deviceMap.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);

    return {
      totalVisits,
      avgDuration,
      whatsappClicks,
      emailClicks,
      totalPageViews,
      quotePipelineUsd,
      sourceChart,
      deviceChart,
    };
  }, [sessions, quotes]);

  const sessionById = useMemo(() => {
    const map = new Map<string, SessionRow>();
    for (const s of sessions) {
      map.set(s.sessionId || s.id, s);
    }
    return map;
  }, [sessions]);

  const unifiedCaptures = useMemo<UnifiedCaptureRow[]>(() => {
    const rows: UnifiedCaptureRow[] = [];

    for (const q of quotes) {
      const ses = q.sessionId ? sessionById.get(q.sessionId) : undefined;
      const network = extractNetworkLabel(q.source, ses?.source);
      const device =
        ses?.deviceType ||
        (q.source?.includes('Móvil')
          ? 'Móvil'
          : q.source?.includes('Tablet')
            ? 'Tablet'
            : 'Escritorio');
      const extrasText = q.extras.length > 0 ? q.extras.join(' · ') : 'Configuración base';
      rows.push({
        id: `q_${q.id}`,
        kind: 'quote',
        channel: 'Cotizador',
        name: q.clientName,
        email: q.clientEmail,
        phone: q.clientPhone,
        subject: q.projectType,
        summary: `$${q.estimatedUsd.toLocaleString()} USD · ${q.pagesCount} secciones · ${q.estimatedWeeks}`,
        fullDetail: [
          `Giro / negocio: ${q.businessType || 'No especificado'}`,
          `Alcance: ${q.pagesCount} secciones · Prioridad: ${q.urgency === 'prioritario' ? 'Prioritaria' : 'Estándar'} (${q.estimatedWeeks})`,
          `Módulos y mantenimiento: ${extrasText}`,
          q.aiRecommendation ? `Recomendación Gemini: ${q.aiRecommendation}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        estimatedUsd: q.estimatedUsd,
        originNetwork: network,
        isSocial: isSocialSource(network) || isSocialSource(ses?.utmSource || ''),
        referrerDetail: ses?.utmSource
          ? `UTM: ${ses.utmSource}${ses.utmCampaign ? ` / ${ses.utmCampaign}` : ''}`
          : ses?.referrer || 'Acceso directo',
        deviceType: device,
        browser: ses?.browser || '—',
        durationSeconds: ses?.durationSeconds || 0,
        sectionsViewed: ses?.sectionsViewed || [],
        status: q.status,
        createdAt: q.createdAt,
      });
    }

    // Include leads that are NOT exact duplicate mirrors of quotes (keep Gemini & direct forms cleanly, and keep legacy quote leads if needed)
    for (const l of leads) {
      const channel = classifyCaptureChannel(l.source, 'lead');
      const isMirroredQuote =
        channel === 'Cotizador' && l.message.startsWith('Cotización automática #');
      if (isMirroredQuote) continue;

      const ses = l.sessionId ? sessionById.get(l.sessionId) : undefined;
      const network = extractNetworkLabel(l.source, ses?.source);
      const device =
        ses?.deviceType ||
        (l.source?.includes('Móvil')
          ? 'Móvil'
          : l.source?.includes('Tablet')
            ? 'Tablet'
            : 'Escritorio');

      rows.push({
        id: `l_${l.id}`,
        kind: 'lead',
        channel,
        name: l.name,
        email: l.email,
        phone: l.phone,
        subject: l.serviceInterest,
        summary: l.message ? l.message.slice(0, 110) : l.company || 'Sin detalle adicional',
        fullDetail: l.message || 'Sin mensaje adicional.',
        originNetwork: network,
        isSocial: isSocialSource(network) || isSocialSource(ses?.utmSource || ''),
        referrerDetail: ses?.utmSource
          ? `UTM: ${ses.utmSource}${ses.utmCampaign ? ` / ${ses.utmCampaign}` : ''}`
          : ses?.referrer || 'Acceso directo',
        deviceType: device,
        browser: ses?.browser || '—',
        durationSeconds: ses?.durationSeconds || 0,
        sectionsViewed: ses?.sectionsViewed || [],
        status: l.status,
        createdAt: l.createdAt,
      });
    }

    return rows.sort((a, b) => {
      const tA = a.createdAt ? a.createdAt.toMillis() : 0;
      const tB = b.createdAt ? b.createdAt.toMillis() : 0;
      return tB - tA;
    });
  }, [leads, quotes, sessionById]);

  const captureStats = useMemo(() => {
    const byQuote = unifiedCaptures.filter((c) => c.channel === 'Cotizador').length;
    const byGemini = unifiedCaptures.filter((c) => c.channel === 'Asistente Gemini').length;
    const byForm = unifiedCaptures.filter((c) => c.channel === 'Formulario').length;
    const fromSocial = unifiedCaptures.filter((c) => c.isSocial).length;
    const fromMobile = unifiedCaptures.filter((c) => c.deviceType === 'Móvil').length;
    const fromDesktop = unifiedCaptures.filter((c) => c.deviceType === 'Escritorio').length;
    const fromTablet = unifiedCaptures.filter((c) => c.deviceType === 'Tablet').length;
    const chatQueries = events.filter((e) => e.type === 'chatbot_open');
    return {
      total: unifiedCaptures.length,
      byQuote,
      byGemini,
      byForm,
      fromSocial,
      fromMobile,
      fromDesktop,
      fromTablet,
      chatQueries,
    };
  }, [events, unifiedCaptures]);

  const filteredCaptures = useMemo(() => {
    const q = captureSearch.trim().toLowerCase();
    return unifiedCaptures.filter((c) => {
      if (captureFilter === 'cotizador' && c.channel !== 'Cotizador') return false;
      if (captureFilter === 'agenda' && c.channel !== 'Agenda Cita') return false;
      if (captureFilter === 'gemini' && c.channel !== 'Asistente Gemini') return false;
      if (captureFilter === 'formulario' && c.channel !== 'Formulario') return false;
      if (captureFilter === 'social' && !c.isSocial) return false;
      if (captureFilter === 'movil' && c.deviceType !== 'Móvil') return false;
      if (captureFilter === 'pc' && c.deviceType !== 'Escritorio') return false;
      if (q) {
        const hay = `${c.name} ${c.email} ${c.subject} ${c.fullDetail} ${c.originNetwork} ${c.deviceType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [captureFilter, captureSearch, unifiedCaptures]);

  const todayIsoLocal = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const leadPriorityMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeLeadPriority>>();
    leads.forEach((lead) => {
      map.set(
        lead.id,
        computeLeadPriority({
          email: lead.email,
          phone: lead.phone,
          company: lead.company,
          serviceInterest: lead.serviceInterest,
          message: lead.message,
          source: lead.source,
          status: lead.status,
          followUpDate: lead.followUpDate,
          createdAtMs: lead.createdAt?.toMillis() || undefined,
        })
      );
    });
    return map;
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads
      .filter((lead) => {
        const matchesStatus = leadStatusFilter === 'todos' || lead.status === leadStatusFilter;
        const prio = leadPriorityMap.get(lead.id);
        const matchesPriority = leadPriorityFilter === 'todas' || prio?.tier === leadPriorityFilter;
        const fDate = (lead.followUpDate || '').trim();
        let matchesFollow = true;
        if (leadFollowUpFilter === 'vencidos') matchesFollow = Boolean(fDate && fDate < todayIsoLocal && lead.status !== 'cerrado');
        else if (leadFollowUpFilter === 'hoy') matchesFollow = fDate === todayIsoLocal;
        else if (leadFollowUpFilter === 'proximos') matchesFollow = Boolean(fDate && fDate > todayIsoLocal);
        else if (leadFollowUpFilter === 'sin_fecha') matchesFollow = !fDate;
        const matchesText =
          !q ||
          lead.name.toLowerCase().includes(q) ||
          lead.email.toLowerCase().includes(q) ||
          lead.company.toLowerCase().includes(q) ||
          lead.serviceInterest.toLowerCase().includes(q) ||
          (lead.notes || '').toLowerCase().includes(q);
        return matchesStatus && matchesPriority && matchesFollow && matchesText;
      })
      .sort((a, b) => {
        if (leadSortBy === 'prioridad') {
          const pA = leadPriorityMap.get(a.id)?.score ?? 0;
          const pB = leadPriorityMap.get(b.id)?.score ?? 0;
          if (pB !== pA) return pB - pA;
        }
        if (leadSortBy === 'seguimiento' || leadFollowUpFilter !== 'todos') {
          const fA = a.followUpDate || '9999-99-99';
          const fB = b.followUpDate || '9999-99-99';
          if (fA !== fB) return fA.localeCompare(fB);
        }
        return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
      });
  }, [leads, searchQuery, leadStatusFilter, leadPriorityFilter, leadSortBy, leadFollowUpFilter, todayIsoLocal, leadPriorityMap]);

  const handleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateLeadStatus = async (leadId: string, status: LeadRow['status']) => {
    try {
      await updateDoc(doc(db, 'leads', leadId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${leadId}`);
    }
  };

  const handleSaveLeadFollowUp = async (lead: LeadRow) => {
    const draft = leadDrafts[lead.id] || {
      notes: lead.notes || '',
      followUpDate: lead.followUpDate || '',
    };
    const cleanDate = draft.followUpDate.trim();
    if (cleanDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return;

    setSavingLeadId(lead.id);
    try {
      await updateDoc(doc(db, 'leads', lead.id), {
        notes: draft.notes.trim().slice(0, 1000),
        followUpDate: cleanDate,
        updatedAt: serverTimestamp(),
      });
      setSavedLeadToastId(lead.id);
      setTimeout(() => {
        setSavedLeadToastId((prev) => (prev === lead.id ? null : prev));
      }, 2200);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${lead.id}`);
    } finally {
      setSavingLeadId(null);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    try {
      await deleteDoc(doc(db, 'leads', leadId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `leads/${leadId}`);
    }
  };

  const handleUpdateQuoteStatus = async (quoteId: string, status: QuoteRow['status']) => {
    try {
      await updateDoc(doc(db, 'quotes', quoteId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `quotes/${quoteId}`);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg('');
    const next = {
      whatsappNumber: formWa.replace(/\D/g, '').slice(0, 24) || '50670255586',
      contactEmail: formEmail.trim().slice(0, 160),
      agencyLocation: formLocation.trim().slice(0, 120),
      usdToCrc: Math.max(300, Math.min(1000, Number(formRate) || 510)),
    };

    try {
      await setDoc(doc(db, 'site_settings', 'contact'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      onSettingsUpdated(next);
      setSettingsSavedMsg('Configuración guardada en Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/contact');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSavePromo = async (e: FormEvent) => {
    e.preventDefault();
    setPromoSavedMsg('');
    setPromoErrorMsg('');

    const cleanBadge = promoDraft.badge.trim().slice(0, 60);
    const cleanTitle = promoDraft.title.trim().slice(0, 120);
    const cleanCta = promoDraft.ctaLabel.trim().slice(0, 40);

    if (cleanBadge.length < 2 || cleanTitle.length < 4 || cleanCta.length < 2) {
      setPromoErrorMsg('Completa etiqueta, título principal y texto del botón.');
      return;
    }

    const next: PromoSettings = {
      active: Boolean(promoDraft.active),
      badge: cleanBadge,
      title: cleanTitle,
      description: promoDraft.description.trim().slice(0, 300),
      bonusText: promoDraft.bonusText.trim().slice(0, 220),
      promoCode: promoDraft.promoCode.trim().toUpperCase().slice(0, 40),
      validUntilLabel: promoDraft.validUntilLabel.trim().slice(0, 80),
      ctaLabel: cleanCta,
      displayMode: promoDraft.displayMode === 'barra' ? 'barra' : 'barra_y_destacado',
    };

    setSavingPromo(true);
    try {
      await setDoc(doc(db, 'site_settings', 'promo'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      onPromoUpdated(next);
      setPromoDraft(next);
      setPromoSavedMsg(
        next.active
          ? 'Promoción actualizada y visible para todos los visitantes.'
          : 'Promoción guardada y ocultada del sitio público.'
      );
    } catch (err) {
      setPromoErrorMsg('No se pudo guardar la promoción. Verifica tu sesión de administrador.');
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/promo');
    } finally {
      setSavingPromo(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FB]">
        <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
      </div>
    );
  }

  if (!user || !isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex flex-col justify-center px-5 py-12">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver al sitio web</span>
          </button>

          <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1220] text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Panel de administración
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Acceso privado a estadísticas en tiempo real, procedencia de visitas, clics en WhatsApp y correo, CRM de clientes y cotizaciones automáticas.
          </p>

          {user && !isAuthorizedAdmin && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Iniciaste sesión como <span className="font-mono">{user.email}</span>, pero el panel está restringido al administrador (<span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span>).
            </div>
          )}

          {authError && (
            <p className="mt-3 text-xs text-rose-600">{authError}</p>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => void handleLogin()}
              disabled={authLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-60"
            >
              {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{user ? 'Cambiar cuenta de Google' : 'Iniciar sesión con Google'}</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cerrar sesión
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
      {/* Header del panel */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex w-full items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-12 xl:px-16">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Sitio web</span>
            </button>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">
                Panel Berman Estudio Digital
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-500 font-mono truncate max-w-[200px]">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>

        {/* Navegación por pestañas */}
        <div className="flex w-full items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-12 xl:px-16">
          {(
            [
              ['resumen', 'Resumen'],
              ['captacion', `Captación y orígenes (${unifiedCaptures.length})`],
              ['visitas', `Visitas (${sessions.length})`],
              ['leads', `Leads CRM (${leads.length})`],
              ['cotizaciones', `Cotizaciones (${quotes.length})`],
              ['disponibilidad', 'Disponibilidad'],
              ['logistica', 'Logística (Clientes)'],
              ['automatizacion', 'Alertas y 5pm'],
              ['promo', promoDraft.active ? 'Promoción (Activa)' : 'Promoción (Oculta)'],
              ['contenido', 'Contenido (CMS)'],
              ['config', 'Configuración'],
            ] as Array<[AdminTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                tab === id
                  ? 'bg-[#0B1220] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
        {dataLoading && (
          <div className="mb-6 flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
            <span>Sincronizando datos en tiempo real...</span>
          </div>
        )}

        {tab === 'resumen' && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Visitas registradas</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {metrics.totalVisits}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {metrics.totalPageViews} vistas totales
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Tiempo promedio en página</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {formatDuration(metrics.avgDuration)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Actualizado por sesión</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Clics WhatsApp / Correo</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {metrics.whatsappClicks} / {metrics.emailClicks}
                </p>
                <p className="mt-1 text-xs text-slate-500">Contactos directos</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Leads y cotizaciones</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {leads.length} · {quotes.length}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  ${metrics.quotePipelineUsd.toLocaleString()} USD estimados
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-semibold text-slate-900">
                  Origen de las visitas
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Canales desde donde llegaron los visitantes (referrer y UTM).
                </p>
                <div className="mt-5 h-64 w-full">
                  {metrics.sourceChart.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Aún no hay visitas registradas.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metrics.sourceChart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                        <Tooltip />
                        <Bar dataKey="visitas" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-semibold text-slate-900">
                  Dispositivos
                </h2>
                <div className="mt-4 space-y-3">
                  {metrics.deviceChart.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">Sin datos todavía.</p>
                  ) : (
                    metrics.deviceChart.map((d) => {
                      const pct =
                        metrics.totalVisits > 0
                          ? Math.round((d.total / metrics.totalVisits) * 100)
                          : 0;
                      return (
                        <div key={d.name}>
                          <div className="flex justify-between text-xs text-slate-700 mb-1">
                            <span>{d.name}</span>
                            <span className="font-mono tabular-nums">
                              {d.total} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0B1220]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-xs font-semibold text-slate-900 mb-3">
                    Actividad reciente
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {events.slice(0, 12).map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-2 text-xs text-slate-600"
                      >
                        <span className="truncate">
                          <span className="font-medium text-slate-800">
                            {EVENT_LABELS[ev.type] || ev.type}
                          </span>
                          {' · '}
                          {ev.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                          {formatTimestamp(ev.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'captacion' && (
          <div className="space-y-6">
            {/* Resumen de captación por canal, dispositivo y redes sociales */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Desde Cotizador</span>
                  <Calculator className="h-4 w-4 text-[#1D4ED8]" />
                </div>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {captureStats.byQuote}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Cotizaciones automáticas con detalle
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Desde Asistente Gemini</span>
                  <Bot className="h-4 w-4 text-sky-600" />
                </div>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {captureStats.byGemini}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {captureStats.chatQueries.length} consultas registradas
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Celular vs PC</span>
                  <Smartphone className="h-4 w-4 text-emerald-700" />
                </div>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {captureStats.fromMobile} / {captureStats.fromDesktop}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Móvil / Escritorio ({captureStats.fromTablet} tablet)
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Desde redes sociales</span>
                  <Share2 className="h-4 w-4 text-indigo-600" />
                </div>
                <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {captureStats.fromSocial}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Facebook, Instagram, WhatsApp, LinkedIn
                </p>
              </div>
            </div>

            {/* Tabla unificada de captaciones con filtros */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex flex-col gap-4 border-b border-slate-200 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Detalle de captación (Cotizador, Asistente Gemini y Formularios)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Identifica qué desea cotizar cada persona, por qué medio contactó (PC, Celular o redes sociales) y cuánto tiempo navegó.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        'captacion-origenes-berman.csv',
                        [
                          'Fecha',
                          'Canal',
                          'Cliente',
                          'Correo',
                          'Teléfono',
                          'Dispositivo',
                          'Navegador',
                          'Origen / Red',
                          'Referrer / UTM',
                          'Tiempo previo (s)',
                          'Interés / Proyecto',
                          'Monto USD',
                          'Detalle completo',
                        ],
                        filteredCaptures.map((c) => [
                          formatTimestamp(c.createdAt),
                          c.channel,
                          c.name,
                          c.email,
                          c.phone,
                          formatDeviceLabel(c.deviceType),
                          c.browser,
                          c.originNetwork,
                          c.referrerDetail,
                          c.durationSeconds,
                          c.subject,
                          c.estimatedUsd ?? '',
                          c.fullDetail.replace(/\n/g, ' | '),
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Exportar CSV</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['todas', 'Todas'],
                        ['cotizador', 'Cotizador'],
                        ['agenda', 'Agenda Cita'],
                        ['gemini', 'Asistente Gemini'],
                        ['formulario', 'Formulario'],
                        ['social', 'Redes sociales'],
                        ['movil', 'Celular (Móvil)'],
                        ['pc', 'PC (Escritorio)'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCaptureFilter(id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          captureFilter === id
                            ? 'bg-[#0B1220] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar nombre, red o proyecto..."
                      value={captureSearch}
                      onChange={(e) => setCaptureSearch(e.target.value)}
                      className="rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-medium">Cliente</th>
                      <th className="px-4 py-3 font-medium">Captado por</th>
                      <th className="px-4 py-3 font-medium">Medio / Origen</th>
                      <th className="px-4 py-3 font-medium">Qué desea cotizar</th>
                      <th className="px-4 py-3 font-medium text-right">Tiempo</th>
                      <th className="px-4 py-3 font-medium text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCaptures.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                          No hay captaciones registradas con este filtro.
                        </td>
                      </tr>
                    ) : (
                      filteredCaptures.map((c) => {
                        const isExpanded = expandedCaptureId === c.id;
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/70 align-top">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{c.name}</p>
                              <p className="text-slate-500">{c.email}</p>
                              {c.phone && (
                                <p className="font-mono text-slate-500 tabular-nums">{c.phone}</p>
                              )}
                              <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                                {formatTimestamp(c.createdAt)}
                              </p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                                  c.channel === 'Cotizador'
                                    ? 'bg-blue-50 text-[#1D4ED8]'
                                    : c.channel === 'Agenda Cita'
                                      ? 'bg-amber-50 text-amber-800'
                                      : c.channel === 'Asistente Gemini'
                                        ? 'bg-sky-50 text-sky-800'
                                        : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {c.channel === 'Cotizador' && <Calculator className="h-3 w-3" />}
                                {c.channel === 'Agenda Cita' && <Calendar className="h-3 w-3" />}
                                {c.channel === 'Asistente Gemini' && <Bot className="h-3 w-3" />}
                                {c.channel}
                              </span>
                              <p className="mt-1 text-[11px] text-slate-500 capitalize">
                                Estado: {c.status}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="inline-flex items-center gap-1 font-medium text-slate-800 whitespace-nowrap">
                                {c.deviceType === 'Móvil' ? (
                                  <Smartphone className="h-3.5 w-3.5 text-emerald-700" />
                                ) : (
                                  <Monitor className="h-3.5 w-3.5 text-slate-500" />
                                )}
                                <span>{formatDeviceLabel(c.deviceType)}</span>
                              </p>
                              <p className="mt-0.5 font-medium text-indigo-700 whitespace-nowrap">
                                {c.originNetwork}
                                {c.isSocial ? ' · Red social' : ''}
                              </p>
                              <p className="text-[11px] text-slate-400 max-w-[190px] truncate">
                                {c.referrerDetail}
                              </p>
                            </td>
                            <td className="px-4 py-3 max-w-[300px]">
                              <p className="font-semibold text-slate-900">{c.subject}</p>
                              <p className="mt-0.5 text-slate-600">{c.summary}</p>
                              <button
                                type="button"
                                onClick={() => setExpandedCaptureId(isExpanded ? null : c.id)}
                                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="h-3 w-3" /> Ocultar detalle
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="h-3 w-3" /> Ver detalle completo
                                  </>
                                )}
                              </button>
                              {isExpanded && (
                                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-700 whitespace-pre-line">
                                  {c.fullDetail}
                                  {c.sectionsViewed.length > 0 && (
                                    <p className="mt-1.5 pt-1.5 border-t border-slate-200 text-slate-500">
                                      Secciones vistas: {c.sectionsViewed.join(', ')}
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                              {formatDuration(c.durationSeconds)}
                              <span className="block text-[10px] text-slate-400">{c.browser}</span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {c.phone && (
                                  <>
                                    <a
                                      href={buildWhatsAppUrl(
                                        c.phone,
                                        `Hola ${c.name}, te saludamos de Berman Estudio Digital. Recibimos tu solicitud sobre "${c.subject}" y con gusto podemos coordinar los próximos pasos. ¿Te viene bien una llamada corta?`
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Plantilla: Primer contacto por WhatsApp"
                                      aria-label="Primer contacto por WhatsApp"
                                      className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/70 px-2 text-[11px] font-semibold text-[#15803D] hover:bg-emerald-100"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                                      <span className="hidden xl:inline">1° contacto</span>
                                    </a>
                                    <a
                                      href={buildWhatsAppUrl(
                                        c.phone,
                                        `Hola ${c.name}, te damos seguimiento desde Berman Estudio Digital sobre tu cotización (${c.subject}${c.estimatedUsd ? ` · aprox. $${c.estimatedUsd.toLocaleString()} USD` : ''}). ¿Tienes alguna duda sobre el alcance o deseas agendar la reunión?`
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Plantilla: Seguimiento de cotización por WhatsApp"
                                      aria-label="Seguimiento de cotización por WhatsApp"
                                      className="inline-flex h-8 items-center rounded-md border border-blue-200 bg-blue-50/70 px-2 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-100"
                                    >
                                      Seguir
                                    </a>
                                  </>
                                )}
                                <a
                                  href={`mailto:${c.email}`}
                                  aria-label="Enviar correo"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Registro de uso del Asistente Gemini */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 p-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
                    <Bot className="h-4 w-4 text-sky-600" />
                    <span>Actividad del Asistente Gemini en tiempo real</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Registra cada apertura y consulta realizada al asistente virtual junto con el dispositivo y origen.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                  {captureStats.chatQueries.length} eventos
                </span>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {captureStats.chatQueries.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-slate-400">
                    Aún no se han registrado consultas al Asistente Gemini.
                  </p>
                ) : (
                  captureStats.chatQueries.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-800">{ev.label}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDeviceLabel(ev.deviceType)} · {ev.source || 'Directo'}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                        {formatTimestamp(ev.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'visitas' && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Registro de visitas y procedencia
                </h2>
                <p className="text-xs text-slate-500">
                  Sesiones anónimas con tiempo en página, navegador y clics.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'visitas-berman-estudio.csv',
                    ['Fecha', 'Fuente', 'Referrer', 'Dispositivo', 'Navegador', 'Zona horaria', 'Duración (s)', 'WhatsApp', 'Correo'],
                    sessions.map((s) => [
                      formatTimestamp(s.createdAt),
                      s.source,
                      s.referrer || 'Directo',
                      s.deviceType,
                      s.browser,
                      s.timezone,
                      s.durationSeconds,
                      s.whatsappClicks,
                      s.emailClicks,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar CSV</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium">Última actividad</th>
                    <th className="px-4 py-3 font-medium">Fuente</th>
                    <th className="px-4 py-3 font-medium">Referrer / UTM</th>
                    <th className="px-4 py-3 font-medium">Dispositivo</th>
                    <th className="px-4 py-3 font-medium">Idioma / Zona</th>
                    <th className="px-4 py-3 font-medium text-right">Tiempo</th>
                    <th className="px-4 py-3 font-medium text-right">WA / Correo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                        Sin visitas registradas todavía.
                      </td>
                    </tr>
                  ) : (
                    sessions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {formatTimestamp(s.lastSeenAt || s.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {s.source}
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">
                          {s.utmSource || s.referrer || 'Directo'}
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {s.deviceType} · {s.browser}
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                          {s.language} · {s.timezone}
                        </td>
                        <td className="px-4 py-3 font-mono text-right text-slate-900 tabular-nums whitespace-nowrap">
                          {formatDuration(s.durationSeconds)}
                        </td>
                        <td className="px-4 py-3 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                          {s.whatsappClicks} / {s.emailClicks}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'leads' && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar cliente, empresa o nota..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <select
                  value={leadStatusFilter}
                  onChange={(e) => setLeadStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="todos">Todos los estados</option>
                  <option value="nuevo">Nuevo</option>
                  <option value="contactado">Contactado</option>
                  <option value="cotizado">Cotizado</option>
                  <option value="cerrado">Cerrado</option>
                </select>
                <select
                  value={leadFollowUpFilter}
                  onChange={(e) =>
                    setLeadFollowUpFilter(
                      e.target.value as 'todos' | 'vencidos' | 'hoy' | 'proximos' | 'sin_fecha'
                    )
                  }
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="todos">Todos los seguimientos</option>
                  <option value="vencidos">Seguimiento vencido</option>
                  <option value="hoy">Seguimiento hoy</option>
                  <option value="proximos">Próximos seguimientos</option>
                  <option value="sin_fecha">Sin fecha asignada</option>
                </select>
                <select
                  value={leadPriorityFilter}
                  onChange={(e) => setLeadPriorityFilter(e.target.value as 'todas' | LeadPriorityTier)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="todas">Todas las prioridades</option>
                  <option value="alta">Prioridad alta (72+)</option>
                  <option value="media">Prioridad media (45–71)</option>
                  <option value="baja">Prioridad baja (&lt;45)</option>
                </select>
                <select
                  value={leadSortBy}
                  onChange={(e) =>
                    setLeadSortBy(e.target.value as 'prioridad' | 'recientes' | 'seguimiento')
                  }
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="prioridad">Orden: Mayor prioridad</option>
                  <option value="recientes">Orden: Más recientes</option>
                  <option value="seguimiento">Orden: Seguimiento</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'leads-berman-crm.csv',
                    ['Fecha', 'Prioridad', 'Puntaje', 'Nombre', 'Correo', 'Teléfono', 'Empresa', 'Servicio', 'Fuente', 'Estado', 'Seguimiento', 'Notas internas', 'Mensaje'],
                    filteredLeads.map((l) => {
                      const pr = leadPriorityMap.get(l.id);
                      return [
                        formatTimestamp(l.createdAt),
                        pr?.label || '',
                        String(pr?.score ?? 0),
                        l.name,
                        l.email,
                        l.phone,
                        l.company,
                        l.serviceInterest,
                        l.source,
                        l.status,
                        l.followUpDate || '',
                        l.notes || '',
                        l.message,
                      ];
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium">Interés</th>
                    <th className="px-4 py-3 font-medium">Notas internas y seguimiento</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLeads.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                        No hay leads registrados con este filtro.
                      </td>
                    </tr>
                  ) : (
                    filteredLeads.map((lead) => {
                      const draft = leadDrafts[lead.id] || {
                        notes: lead.notes || '',
                        followUpDate: lead.followUpDate || '',
                      };
                      const prio = leadPriorityMap.get(lead.id) || {
                        score: 0,
                        tier: 'baja' as LeadPriorityTier,
                        label: 'Baja',
                        reasons: [],
                      };
                      const prioClass =
                        prio.tier === 'alta'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : prio.tier === 'media'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200';
                      const fDate = (lead.followUpDate || '').trim();
                      const isOverdue = Boolean(fDate && fDate < todayIsoLocal && lead.status !== 'cerrado');
                      const isToday = fDate === todayIsoLocal;
                      const isDirty =
                        draft.notes !== (lead.notes || '') ||
                        draft.followUpDate !== (lead.followUpDate || '');

                      return (
                        <tr key={lead.id} className="hover:bg-slate-50/70 align-top">
                          <td className="px-4 py-3 min-w-[190px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-slate-900">{lead.name}</p>
                              <span
                                title={prio.reasons.join(' · ') || 'Puntaje automático'}
                                className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${prioClass}`}
                              >
                                {prio.label} · {prio.score}
                              </span>
                            </div>
                            <p className="text-slate-500 break-all">{lead.email}</p>
                            {lead.phone && <p className="font-mono text-slate-500">{lead.phone}</p>}
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {formatTimestamp(lead.createdAt)} · {lead.source}
                            </p>
                          </td>
                          <td className="px-4 py-3 max-w-[230px]">
                            <p className="font-medium text-slate-800">{lead.serviceInterest}</p>
                            {prio.reasons.length > 0 && (
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {prio.reasons.join(' · ')}
                              </p>
                            )}
                            {lead.message && (
                              <p className="mt-1 text-slate-500 line-clamp-3">{lead.message}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 min-w-[250px] max-w-[320px] space-y-2">
                            <textarea
                              rows={2}
                              value={draft.notes}
                              placeholder="Ej. Llamar después de mediodía, envió logo..."
                              onChange={(e) =>
                                setLeadDrafts((prev) => ({
                                  ...prev,
                                  [lead.id]: { ...draft, notes: e.target.value },
                                }))
                              }
                              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#1D4ED8] focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="date"
                                value={draft.followUpDate}
                                onChange={(e) =>
                                  setLeadDrafts((prev) => ({
                                    ...prev,
                                    [lead.id]: { ...draft, followUpDate: e.target.value },
                                  }))
                                }
                                className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={savingLeadId === lead.id || !isDirty}
                                onClick={() => void handleSaveLeadFollowUp(lead)}
                                className="rounded-md bg-[#0B1220] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40 whitespace-nowrap"
                              >
                                {savingLeadId === lead.id
                                  ? 'Guardando...'
                                  : savedLeadToastId === lead.id
                                    ? 'Guardado'
                                    : 'Guardar'}
                              </button>
                              {isOverdue && (
                                <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                                  Vencido
                                </span>
                              )}
                              {isToday && (
                                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Hoy
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <select
                              value={lead.status}
                              onChange={(e) =>
                                void handleUpdateLeadStatus(lead.id, e.target.value as LeadRow['status'])
                              }
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                            >
                              <option value="nuevo">Nuevo</option>
                              <option value="contactado">Contactado</option>
                              <option value="cotizado">Cotizado</option>
                              <option value="cerrado">Cerrado</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {lead.phone && (
                                <>
                                  <a
                                    href={buildWhatsAppUrl(
                                      lead.phone,
                                      `Hola ${lead.name}, te saludamos de Berman Estudio Digital sobre tu solicitud de ${lead.serviceInterest}. ¿En qué horario te queda mejor conversar?`
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Primer contacto por WhatsApp"
                                    aria-label="Contactar por WhatsApp"
                                    className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/70 px-2 text-[11px] font-semibold text-[#15803D] hover:bg-emerald-100"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span className="hidden xl:inline">WA</span>
                                  </a>
                                  <a
                                    href={buildWhatsAppUrl(
                                      lead.phone,
                                      `Hola ${lead.name}, te damos seguimiento desde Berman Estudio Digital a tu consulta sobre ${lead.serviceInterest}. ¿Te gustaría revisar una propuesta o agendar una cita corta?`
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Seguimiento por WhatsApp"
                                    className="inline-flex h-8 items-center rounded-md border border-blue-200 bg-blue-50/70 px-2 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-100"
                                  >
                                    Seguir
                                  </a>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  generateProposalPdf({
                                    lang: 'es',
                                    referenceId: lead.id,
                                    clientName: lead.name,
                                    clientEmail: lead.email,
                                    clientPhone: lead.phone,
                                    businessType: lead.company || undefined,
                                    projectLabel: lead.serviceInterest || 'Proyecto Digital a Medida',
                                    estimatedUsd: lead.serviceInterest.toLowerCase().includes('crm')
                                      ? 1450
                                      : lead.serviceInterest.toLowerCase().includes('3d') ||
                                          lead.serviceInterest.toLowerCase().includes('maqueta')
                                        ? 950
                                        : 390,
                                    estimatedCrc: Math.round(
                                      (lead.serviceInterest.toLowerCase().includes('crm')
                                        ? 1450
                                        : lead.serviceInterest.toLowerCase().includes('3d') ||
                                            lead.serviceInterest.toLowerCase().includes('maqueta')
                                          ? 950
                                          : 390) * (contactSettings.usdToCrc || 515)
                                    ),
                                    notes: lead.message || lead.notes || undefined,
                                    whatsappNumber: contactSettings.whatsappNumber,
                                    contactEmail: contactSettings.contactEmail,
                                  })
                                }
                                title="Generar propuesta PDF"
                                aria-label="Generar propuesta PDF para este lead"
                                className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <FileDown className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                                <span className="hidden xl:inline">PDF</span>
                              </button>
                              <a
                                href={`mailto:${lead.email}`}
                                aria-label="Enviar correo"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => void handleDeleteLead(lead.id)}
                                aria-label="Eliminar lead"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'cotizaciones' && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Cotizaciones automáticas recibidas
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium">Proyecto</th>
                    <th className="px-4 py-3 font-medium">Módulos</th>
                    <th className="px-4 py-3 font-medium text-right">Estimado</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 font-medium text-right">Propuesta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quotes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                        Aún no se han guardado cotizaciones.
                      </td>
                    </tr>
                  ) : (
                    quotes.map((q) => (
                      <tr key={q.id} className="hover:bg-slate-50/70 align-top">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{q.clientName}</p>
                          <p className="text-slate-500">{q.clientEmail}</p>
                          {q.clientPhone && <p className="font-mono text-slate-500">{q.clientPhone}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{q.projectType}</p>
                          <p className="text-slate-500">
                            {q.pagesCount} secciones · {q.estimatedWeeks}
                          </p>
                          {q.businessType && (
                            <p className="text-slate-400">{q.businessType}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 max-w-[240px] text-slate-600">
                          {q.extras.length > 0 ? q.extras.join(', ') : 'Configuración base'}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-right text-slate-900 tabular-nums whitespace-nowrap">
                          ${q.estimatedUsd.toLocaleString()} USD
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={q.status}
                            onChange={(e) =>
                              void handleUpdateQuoteStatus(q.id, e.target.value as QuoteRow['status'])
                            }
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                          >
                            <option value="pendiente">Pendiente</option>
                            <option value="enviada">Enviada</option>
                            <option value="aprobada">Aprobada</option>
                            <option value="archivada">Archivada</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                          {formatTimestamp(q.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              generateProposalPdf({
                                lang: 'es',
                                referenceId: q.id,
                                clientName: q.clientName,
                                clientEmail: q.clientEmail,
                                clientPhone: q.clientPhone,
                                businessType: q.businessType,
                                projectLabel: q.projectType,
                                pagesCount: q.pagesCount,
                                urgencyLabel: q.urgency,
                                estimatedWeeks: q.estimatedWeeks,
                                extras: q.extras,
                                estimatedUsd: q.estimatedUsd,
                                estimatedCrc: Math.round(
                                  q.estimatedUsd * (contactSettings.usdToCrc || 515)
                                ),
                                aiRecommendation: q.aiRecommendation || undefined,
                                whatsappNumber: contactSettings.whatsappNumber,
                                contactEmail: contactSettings.contactEmail,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
                          >
                            <FileDown className="h-3.5 w-3.5" />
                            <span>PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'disponibilidad' && (
          <AvailabilityAdminPanel
            initialAvailability={availabilitySettings}
            onAvailabilitySaved={onAvailabilityUpdated}
          />
        )}

        {tab === 'logistica' && (
          <LogisticsOwnerPanel defaultWhatsapp={contactSettings.whatsappNumber} />
        )}

        {tab === 'automatizacion' && (
          <AutomationTelemetryPanel
            user={user}
            defaultEmail={contactSettings.contactEmail}
            defaultWhatsapp={contactSettings.whatsappNumber}
          />
        )}

        {tab === 'promo' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-slate-900">
                    <Gift className="h-4 w-4 text-amber-600" />
                    <h2 className="text-sm font-semibold">Vista previa en vivo</h2>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Así verán los visitantes la notificación pública. Solo el propietario (<span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span>) tiene permiso de escritura en Firestore.
                  </p>
                </div>
                <span
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    promoDraft.active
                      ? 'bg-emerald-50 text-[#15803D]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {promoDraft.active ? 'Visible en el sitio' : 'Oculta al público'}
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <PromoBanner
                  promo={promoDraft}
                  variant="bar"
                  dismissible={false}
                  previewMode
                  onClaimPromo={() => {}}
                />
              </div>

              {promoDraft.displayMode === 'barra_y_destacado' && (
                <PromoBanner
                  promo={promoDraft}
                  variant="card"
                  dismissible={false}
                  previewMode
                  onClaimPromo={() => {}}
                />
              )}
            </div>

            <form
              onSubmit={(e) => void handleSavePromo(e)}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Editor exclusivo de promoción
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cambia textos, vigencia, código, visibilidad o bono adicional en cualquier momento.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F6F8FB] px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoDraft.active}
                    onChange={(e) =>
                      setPromoDraft((prev) => ({ ...prev, active: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span>Mostrar notificación en el sitio</span>
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Etiqueta / campaña ({promoDraft.badge.length}/60)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={promoDraft.badge}
                    onChange={(e) =>
                      setPromoDraft((prev) => ({ ...prev, badge: e.target.value }))
                    }
                    placeholder="Promoción Inicio de Año 2027"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Código promocional ({promoDraft.promoCode.length}/40)
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={promoDraft.promoCode}
                    onChange={(e) =>
                      setPromoDraft((prev) => ({
                        ...prev,
                        promoCode: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="INICIO2027"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Título principal de la oferta ({promoDraft.title.length}/120)
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={promoDraft.title}
                  onChange={(e) =>
                    setPromoDraft((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="3 primeros meses de administración web GRATIS"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Descripción corta ({promoDraft.description.length}/300)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={promoDraft.description}
                  onChange={(e) =>
                    setPromoDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Bono adicional atractivo ({promoDraft.bonusText.length}/220)
                  </label>
                  <span className="text-[11px] text-slate-500">Ideas rápidas:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PROMO_BONUS_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setPromoDraft((prev) => ({ ...prev, bonusText: preset.text }))
                      }
                      className="rounded-md border border-slate-200 bg-[#F6F8FB] px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  maxLength={220}
                  value={promoDraft.bonusText}
                  onChange={(e) =>
                    setPromoDraft((prev) => ({ ...prev, bonusText: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Vigencia ({promoDraft.validUntilLabel.length}/80)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={promoDraft.validUntilLabel}
                    onChange={(e) =>
                      setPromoDraft((prev) => ({
                        ...prev,
                        validUntilLabel: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Texto del botón CTA ({promoDraft.ctaLabel.length}/40)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={promoDraft.ctaLabel}
                    onChange={(e) =>
                      setPromoDraft((prev) => ({ ...prev, ctaLabel: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dónde mostrar
                  </label>
                  <select
                    value={promoDraft.displayMode}
                    onChange={(e) =>
                      setPromoDraft((prev) => ({
                        ...prev,
                        displayMode: e.target.value as PromoDisplayMode,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="barra_y_destacado">Barra superior + tarjeta en Agenda</option>
                    <option value="barra">Solo barra superior</option>
                  </select>
                </div>
              </div>

              {promoErrorMsg && (
                <p className="text-xs font-medium text-rose-600">{promoErrorMsg}</p>
              )}
              {promoSavedMsg && (
                <p className="text-xs font-medium text-[#15803D]">{promoSavedMsg}</p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={savingPromo}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
                >
                  {savingPromo && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Guardar promoción</span>
                </button>
                <span className="text-[11px] text-slate-500">
                  Protegido con reglas de seguridad de Firestore: solo editable por el propietario.
                </span>
              </div>
            </form>
          </div>
        )}

        {tab === 'contenido' && (
          <ContentCmsPanel
            initialContent={siteContent}
            onContentSaved={onContentUpdated}
            initialCatalog={siteCatalog}
            onCatalogSaved={onCatalogUpdated}
          />
        )}

        {tab === 'config' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-xl rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-slate-900">
              <Settings className="h-4 w-4" />
              <h2 className="text-sm font-semibold">Datos de contacto del sitio</h2>
            </div>
            <p className="text-xs text-slate-500">
              Estos valores se reflejan en todos los botones de WhatsApp, correo electrónico y cálculo aproximado en colones.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Número de WhatsApp (con código de país, sin +)
              </label>
              <input
                type="text"
                required
                value={formWa}
                onChange={(e) => setFormWa(e.target.value)}
                placeholder="50670255586"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Correo electrónico de contacto
              </label>
              <input
                type="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ubicación / cobertura
                </label>
                <input
                  type="text"
                  required
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tipo de cambio USD a CRC
                </label>
                <input
                  type="number"
                  min={300}
                  max={1000}
                  required
                  value={formRate}
                  onChange={(e) => setFormRate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            {settingsSavedMsg && (
              <p className="text-xs font-medium text-[#15803D]">{settingsSavedMsg}</p>
            )}

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Guardar cambios</span>
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
