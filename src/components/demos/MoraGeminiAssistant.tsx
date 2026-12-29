import { useEffect, useRef, useState, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Calendar,
  Check,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  UserPlus,
  Video,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { buildWhatsAppUrl, getAnalyticsContext, trackEvent } from '../../lib/analytics';
import type { MoraPrefillData } from './MoraVideoCallScheduler';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface MoraFunnelState {
  funnelStage: 'exploracion' | 'interesado' | 'calificado' | 'listo-para-reunion';
  projectCategory: string;
  locationDetected: string;
  estimatedBudget: string;
  urgency: string;
  suggestedAction: 'agendar-videollamada' | 'capturar-datos' | 'whatsapp' | 'continuar-chat';
  crmSummary: string;
}

interface MoraGeminiAssistantProps {
  isMobile: boolean;
  whatsappNumber: string;
  onScheduleWithFunnel: (prefill: MoraPrefillData) => void;
}

const FUNNEL_STEPS: Array<{
  id: MoraFunnelState['funnelStage'];
  label: string;
  short: string;
}> = [
  { id: 'exploracion', label: 'Exploración inicial', short: '1. Exploración' },
  { id: 'interesado', label: 'Prospecto interesado', short: '2. Interesado' },
  { id: 'calificado', label: 'Lead calificado', short: '3. Calificado' },
  { id: 'listo-para-reunion', label: 'Listo para videollamada', short: '4. Reunión' },
];

const QUICK_PROMPTS = [
  'Quiero construir una residencia en Santa Ana de ~400 m²',
  '¿Cuánto cuesta un anteproyecto y planos BIM para un hotel boutique?',
  'Busco agendar una videollamada sin costo para evaluar mi terreno',
  'Quiero remodelar unas oficinas corporativas en La Sabana',
];

const INITIAL_FUNNEL: MoraFunnelState = {
  funnelStage: 'exploracion',
  projectCategory: 'Por definir',
  locationDetected: 'Por confirmar',
  estimatedBudget: 'Por definir',
  urgency: 'Por definir',
  suggestedAction: 'continuar-chat',
  crmSummary: 'Esperando primera consulta para clasificar al prospecto.',
};

function mapCategoryToScale(cat: string): string {
  if (cat === 'Hospitalidad') return 'Proyecto de hospitalidad / hotel boutique';
  if (cat === 'Interiores' || cat === 'Remodelación') return 'Remodelación e interiorismo corporativo';
  if (cat === 'Asesoría de terreno') return 'Asesoría y análisis previo de terreno';
  return 'Residencia nueva (250 – 500 m²)';
}

function getFunnelStageLabel(id: MoraFunnelState['funnelStage']): string {
  return FUNNEL_STEPS.find((s) => s.id === id)?.label || id;
}

export function MoraGeminiAssistant({
  isMobile,
  whatsappNumber,
  onScheduleWithFunnel,
}: MoraGeminiAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hola, soy el Asistente Arquitectónico 24/7 de Estudio Mora & Asociados, potenciado por Google Gemini. Cuéntame sobre tu terreno, idea de obra o remodelación y te ayudo a orientar tu presupuesto y agendar una videollamada sin costo.',
    },
  ]);
  const [funnel, setFunnel] = useState<MoraFunnelState>(INITIAL_FUNNEL);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [showCapture, setShowCapture] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [savingLead, setSavingLead] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const [leadError, setLeadError] = useState('');

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, showCapture, leadSaved]);

  const currentStageIndex = FUNNEL_STEPS.findIndex((s) => s.id === funnel.funnelStage);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    setErrorMsg('');
    const historySnapshot = messages;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    const { meta } = getAnalyticsContext();
    void trackEvent(
      'chatbot_open',
      `Mora Gemini 24/7 (${meta.deviceType}): ${text.slice(0, 80)}`
    );

    try {
      const response = await fetch('/api/mora-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          messages: historySnapshot,
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        funnel?: MoraFunnelState;
        error?: string;
      };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'No se pudo conectar con Google Gemini.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply! }]);
      if (data.funnel) {
        setFunnel(data.funnel);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error al consultar al asistente virtual.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleSaveFunnelLead = async (e: FormEvent) => {
    e.preventDefault();
    setLeadError('');
    const cleanName = leadName.trim();
    const cleanEmail = leadEmail.trim();
    if (cleanName.length < 2) {
      setLeadError('Ingresa tu nombre.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLeadError('Ingresa un correo electrónico válido.');
      return;
    }

    setSavingLead(true);
    const { sessionId, meta } = getAnalyticsContext();
    const stageLabel = getFunnelStageLabel(funnel.funnelStage);

    const fullMessage = [
      `Captado vía Asistente Gemini 24/7 — Estudio Mora & Asociados`,
      `Etapa del embudo: ${stageLabel}`,
      `Categoría: ${funnel.projectCategory} · Ubicación: ${funnel.locationDetected}`,
      `Presupuesto ref.: ${funnel.estimatedBudget} · Plazo: ${funnel.urgency}`,
      `Resumen IA: ${funnel.crmSummary}`,
    ]
      .join('\n')
      .slice(0, 1200);

    try {
      await addDoc(collection(db, 'leads'), {
        name: cleanName.slice(0, 120),
        email: cleanEmail.slice(0, 160),
        phone: leadPhone.trim().slice(0, 40),
        company: `Estudio Mora · ${stageLabel}`.slice(0, 120),
        serviceInterest: `Gemini 24/7 · ${funnel.projectCategory}`.slice(0, 120),
        message: fullMessage,
        source: `${meta.source} · ${meta.deviceType} · Mora Gemini 24/7`.slice(0, 80),
        sessionId,
        status: 'nuevo',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setLeadSaved(true);
      setShowCapture(false);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Listo ${cleanName}. Guardamos tu perfil en el embudo comercial (${stageLabel}). ¿Deseas elegir ahora fecha y hora para tu videollamada sin costo?`,
        },
      ]);
      void trackEvent('lead_submit', `Mora Gemini 24/7 [${stageLabel}]: ${funnel.projectCategory}`);
    } catch {
      setLeadError('No se pudo guardar tu ficha en el CRM. Intenta de nuevo.');
    } finally {
      setSavingLead(false);
    }
  };

  const handleJumpToScheduler = () => {
    onScheduleWithFunnel({
      location: funnel.locationDetected !== 'Por confirmar' ? funnel.locationDetected : '',
      projectScale: mapCategoryToScale(funnel.projectCategory),
      funnelTag: `${getFunnelStageLabel(funnel.funnelStage)} · ${funnel.projectCategory}`,
      notes: funnel.crmSummary !== INITIAL_FUNNEL.crmSummary ? funnel.crmSummary : '',
    });
  };

  const waFunnelUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Hola Estudio Mora & Asociados, conversé con su Asistente Gemini 24/7 (${getFunnelStageLabel(funnel.funnelStage)}). Proyecto: ${funnel.projectCategory} · Ubicación: ${funnel.locationDetected} · Resumen: ${funnel.crmSummary}`
  );

  return (
    <div className={`p-5 ${isMobile ? 'space-y-4' : 'max-w-5xl mx-auto py-8'}`}>
      <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-stretch'}`}>
        {/* Panel izquierdo: Chat 24/7 con Google Gemini */}
        <div
          className={`${
            isMobile ? 'h-[500px]' : 'col-span-7 h-[560px]'
          } flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm`}
        >
          <div className="flex items-center justify-between gap-2 bg-stone-900 px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 font-display text-sm font-bold">
                <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                Asistente Arquitectónico 24/7
              </p>
              <p className="text-[11px] text-stone-300 truncate">
                Atención inmediata con Google Gemini · Clasificación automática CRM
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowCapture((v) => !v);
                setLeadSaved(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-white/20 whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Dejar datos</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF9F6]">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-white text-stone-800'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && (
              <div className="grid gap-1.5 pt-1">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-left text-xs text-stone-700 hover:border-amber-700 hover:text-stone-900 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {showCapture && (
              <form
                onSubmit={(e) => void handleSaveFunnelLead(e)}
                className="rounded-xl border border-amber-300 bg-white p-3.5 space-y-2.5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-stone-900">
                    Registrar mi proyecto en el embudo
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCapture(false)}
                    className="text-[11px] text-stone-400 hover:text-stone-700"
                  >
                    Cerrar
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Tu nombre completo"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs focus:border-stone-900 focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="Correo electrónico"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs focus:border-stone-900 focus:outline-none"
                />
                <input
                  type="tel"
                  placeholder="WhatsApp (ej. +506 8888 0000)"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs focus:border-stone-900 focus:outline-none"
                />
                {leadError && <p className="text-[11px] text-rose-600">{leadError}</p>}
                <button
                  type="submit"
                  disabled={savingLead}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
                >
                  {savingLead ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>Guardar en CRM de Estudio Mora</span>
                </button>
              </form>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-700" />
                <span>Analizando con Google Gemini...</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-stone-200 bg-white p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ej. Tengo un lote de 800 m² en Nosara..."
              className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs sm:text-sm focus:border-stone-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Enviar consulta"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-900 text-white hover:bg-amber-800 disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Panel derecho: Embudo de ventas en tiempo real + Acciones de conversión */}
        <div className={`${isMobile ? '' : 'col-span-5'} flex flex-col gap-4`}>
          <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4 flex-1">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                Embudo de ventas · Gemini IA
              </p>
              <h3 className="mt-0.5 text-base font-bold text-stone-900">
                Clasificación automática del prospecto
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                A medida que conversas, Gemini cataloga tu proyecto para enviarlo listo al CRM y preparar tu cotización.
              </p>
            </div>

            {/* Barra de progreso del embudo */}
            <div className="grid grid-cols-4 gap-1.5">
              {FUNNEL_STEPS.map((st, idx) => {
                const reached = idx <= currentStageIndex;
                return (
                  <div key={st.id} className="space-y-1">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        reached ? 'bg-amber-700' : 'bg-stone-200'
                      }`}
                    />
                    <p
                      className={`text-[10px] leading-tight ${
                        reached ? 'font-bold text-stone-900' : 'text-stone-400'
                      }`}
                    >
                      {st.short}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Ficha catalogada por Gemini */}
            <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Etapa actual</span>
                <span className="font-semibold text-amber-800">
                  {getFunnelStageLabel(funnel.funnelStage)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Categoría</span>
                <span className="font-semibold text-stone-900">{funnel.projectCategory}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Ubicación</span>
                <span className="font-medium text-stone-900 truncate max-w-[160px]">
                  {funnel.locationDetected}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Presupuesto est.</span>
                <span className="font-mono font-semibold text-stone-900">
                  {funnel.estimatedBudget}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Plazo estimado</span>
                <span className="font-medium text-stone-900">{funnel.urgency}</span>
              </div>
              <div className="pt-2 border-t border-stone-200">
                <p className="text-[10px] font-semibold text-stone-500 uppercase">Resumen CRM</p>
                <p className="mt-0.5 text-stone-700 leading-relaxed">{funnel.crmSummary}</p>
              </div>
            </div>

            {leadSaved && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 inline-flex items-center gap-1.5 w-full">
                <Check className="h-3.5 w-3.5 shrink-0" />
                Lead guardado en el CRM correctamente.
              </div>
            )}

            {/* Llamados a la acción del embudo */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleJumpToScheduler}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-800 transition-colors"
              >
                <Video className="h-4 w-4 text-amber-300" />
                <span>Agendar videollamada sin costo</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCapture(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Guardar mis datos para cotización</span>
              </button>

              <a
                href={waFunnelUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackEvent('whatsapp_click', 'Mora Gemini Funnel WA', 'whatsappClicks')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enviar resumen por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
