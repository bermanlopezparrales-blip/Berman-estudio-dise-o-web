import { useEffect, useRef, useState, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Check, Loader2, MessageSquare, Send, UserPlus, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { getAnalyticsContext, trackEvent } from '../lib/analytics';
import { useLanguage } from '../lib/i18n';
import { CHATBOT_COPY } from '../lib/i18nDeep';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export function GeminiChatbot() {
  const { lang } = useLanguage();
  const copy = CHATBOT_COPY[lang];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: CHATBOT_COPY.es.welcome,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [showCaptureForm, setShowCaptureForm] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadDetail, setLeadDetail] = useState('');
  const [savingLead, setSavingLead] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const [leadError, setLeadError] = useState('');

  const endRef = useRef<HTMLDivElement | null>(null);

  // Sync welcome greeting when user switches language before chatting
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [{ role: 'assistant', text: CHATBOT_COPY[lang].welcome }];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, showCaptureForm, leadSaved]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const { meta } = getAnalyticsContext();
      void trackEvent('chatbot_open', `Apertura chat (${meta.deviceType} · ${meta.source})`);
    }
  };

  const openLeadCapture = () => {
    const lastUserText = [...messages].reverse().find((m) => m.role === 'user')?.text || '';
    if (!leadDetail && lastUserText) {
      setLeadDetail(lastUserText.slice(0, 260));
    }
    setLeadSaved(false);
    setLeadError('');
    setShowCaptureForm((prev) => !prev);
  };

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
      `Consulta [${meta.deviceType} · ${meta.source}]: ${text.slice(0, 95)}`
    );

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          messages: historySnapshot,
          lang,
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || copy.errFetch);
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply! }]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : copy.errConnect);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleSaveLead = async (e: FormEvent) => {
    e.preventDefault();
    setLeadError('');
    const cleanName = leadName.trim();
    const cleanEmail = leadEmail.trim();
    if (cleanName.length < 2) {
      setLeadError(copy.errName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLeadError(copy.errEmail);
      return;
    }

    setSavingLead(true);
    const { sessionId, meta } = getAnalyticsContext();
    const userTurns = messages
      .filter((m) => m.role === 'user')
      .slice(-4)
      .map((m) => `• ${m.text}`)
      .join('\n');

    const fullMessage = [
      `Captado vía Asistente Gemini (${meta.deviceType} · Origen: ${meta.source}${meta.utmSource ? ` / ${meta.utmSource}` : ''} · Idioma: ${lang.toUpperCase()})`,
      `Solicitud principal: ${leadDetail.trim() || 'Asesoría / cotización general'}`,
      userTurns ? `Resumen de consultas en el chat:\n${userTurns}` : '',
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 1200);

    try {
      await addDoc(collection(db, 'leads'), {
        name: cleanName.slice(0, 120),
        email: cleanEmail.slice(0, 160),
        phone: leadPhone.trim().slice(0, 40),
        company: 'Asistente Gemini',
        serviceInterest: (leadDetail.trim() || 'Cotización vía Asistente Gemini').slice(0, 120),
        message: fullMessage,
        source: `${meta.source} · ${meta.deviceType} · Asistente Gemini`.slice(0, 80),
        sessionId,
        status: 'nuevo',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setLeadSaved(true);
      setShowCaptureForm(false);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `${copy.savedPrefix}${cleanName}${copy.savedSuffix}`,
        },
      ]);
      void trackEvent(
        'lead_submit',
        `Asistente Gemini (${meta.deviceType} · ${meta.source}): ${(leadDetail || cleanName).slice(0, 80)}`
      );
    } catch {
      setLeadError(copy.errSave);
    } finally {
      setSavingLead(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label={copy.dialogAria}
          className="flex h-[510px] max-h-[78vh] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 bg-[#0B1220] px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold truncate">{copy.headerTitle}</p>
              <p className="text-[11px] text-slate-300">{copy.headerSub}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={openLeadCapture}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-sky-200 hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{copy.leaveDetails}</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={copy.closeAria}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && !showCaptureForm && (
              <div className="flex flex-col gap-1.5 pt-1">
                {copy.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void sendMessage(s)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.length >= 3 && !showCaptureForm && !leadSaved && !loading && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={openLeadCapture}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100 transition-colors"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{copy.saveCta}</span>
                </button>
              </div>
            )}

            {showCaptureForm && (
              <form
                onSubmit={(e) => void handleSaveLead(e)}
                className="rounded-xl border border-blue-200 bg-white p-3.5 space-y-2.5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{copy.formTitle}</p>
                  <button
                    type="button"
                    onClick={() => setShowCaptureForm(false)}
                    className="text-[11px] text-slate-400 hover:text-slate-700"
                  >
                    {copy.cancel}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder={copy.namePh}
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder={copy.emailPh}
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
                <input
                  type="tel"
                  placeholder={copy.phonePh}
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder={copy.detailPh}
                  value={leadDetail}
                  onChange={(e) => setLeadDetail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
                {leadError && <p className="text-[11px] text-rose-600">{leadError}</p>}
                <button
                  type="submit"
                  disabled={savingLead}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
                >
                  {savingLead ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>{copy.submitBtn}</span>
                </button>
              </form>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" />
                <span>{copy.thinking}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.inputPh}
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={copy.sendAria}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0B1220] px-4 text-sm font-semibold text-white shadow-lg ring-1 ring-white/10 hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
      >
        <MessageSquare className="h-4 w-4" />
        <span>{open ? copy.toggleOpen : copy.toggleClosed}</span>
      </button>
    </div>
  );
}
