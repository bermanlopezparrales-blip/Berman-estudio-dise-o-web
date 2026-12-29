import { useEffect, useState } from 'react';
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
  where,
} from 'firebase/firestore';
import { CalendarOff, Check, Clock, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../lib/firebase';
import {
  SCHEDULE_TIME_SLOTS,
  slotDocId,
  type AvailabilitySettings,
} from '../lib/siteCatalog';

interface AvailabilityAdminPanelProps {
  initialAvailability: AvailabilitySettings;
  onAvailabilitySaved: (next: AvailabilitySettings) => void;
}

interface BookedSlotRow {
  id: string;
  dateIso: string;
  timeSlot: string;
  source: 'cliente' | 'admin';
}

const WEEKDAY_OPTIONS = [
  { day: 1, label: 'Lunes' },
  { day: 2, label: 'Martes' },
  { day: 3, label: 'Miércoles' },
  { day: 4, label: 'Jueves' },
  { day: 5, label: 'Viernes' },
  { day: 6, label: 'Sábado' },
  { day: 0, label: 'Domingo' },
];

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function AvailabilityAdminPanel({
  initialAvailability,
  onAvailabilitySaved,
}: AvailabilityAdminPanelProps) {
  const [blockedWeekdays, setBlockedWeekdays] = useState<number[]>(
    initialAvailability.blockedWeekdays
  );
  const [blockedDates, setBlockedDates] = useState<string[]>(initialAvailability.blockedDates);
  const [disabledSlots, setDisabledSlots] = useState<string[]>(initialAvailability.disabledSlots);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  const [bookedSlots, setBookedSlots] = useState<BookedSlotRow[]>([]);
  const [manualDate, setManualDate] = useState('');
  const [manualSlot, setManualSlot] = useState<string>(SCHEDULE_TIME_SLOTS[1].id);

  const [saving, setSaving] = useState(false);
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setBlockedWeekdays(initialAvailability.blockedWeekdays);
    setBlockedDates(initialAvailability.blockedDates);
    setDisabledSlots(initialAvailability.disabledSlots);
  }, [initialAvailability]);

  useEffect(() => {
    const q = query(
      collection(db, 'booked_slots'),
      where('dateIso', '>=', todayIso()),
      orderBy('dateIso', 'asc'),
      limit(120)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setBookedSlots(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BookedSlotRow, 'id'>),
          }))
        );
      },
      () => {
        // Ignore transient permission/index states
      }
    );
    return unsub;
  }, []);

  const toggleWeekday = (day: number) => {
    setBlockedWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleDailySlot = (slotId: string) => {
    setDisabledSlots((prev) =>
      prev.includes(slotId) ? prev.filter((s) => s !== slotId) : [...prev, slotId]
    );
  };

  const handleAddBlockedDate = () => {
    const clean = newBlockedDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
    if (!blockedDates.includes(clean)) {
      setBlockedDates((prev) => [...prev, clean].sort().slice(0, 120));
    }
    setNewBlockedDate('');
  };

  const handleSaveRules = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const next: AvailabilitySettings = {
        blockedDates: Array.from(new Set(blockedDates)).sort().slice(0, 120),
        blockedWeekdays: Array.from(new Set(blockedWeekdays)).sort(),
        disabledSlots: Array.from(new Set(disabledSlots)).sort(),
      };
      await setDoc(doc(db, 'site_settings', 'availability'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      onAvailabilitySaved(next);
      setFeedback({
        type: 'ok',
        text: 'Reglas de disponibilidad guardadas. El calendario público se actualizó al instante.',
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'No se pudo guardar la disponibilidad. Verifica tus permisos de administrador.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleBlockSingleSlot = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(manualDate)) {
      setFeedback({ type: 'err', text: 'Selecciona una fecha válida para bloquear la hora.' });
      return;
    }
    const id = slotDocId(manualDate, manualSlot);
    setBusySlotId(id);
    setFeedback(null);
    try {
      await setDoc(doc(db, 'booked_slots', id), {
        dateIso: manualDate,
        timeSlot: manualSlot,
        source: 'admin',
        createdAt: serverTimestamp(),
      });
      setFeedback({
        type: 'ok',
        text: `Horario ${manualDate} · ${manualSlot} bloqueado correctamente.`,
      });
      setManualDate('');
    } catch {
      setFeedback({
        type: 'err',
        text: 'Ese horario ya está bloqueado o no se pudo registrar.',
      });
    } finally {
      setBusySlotId(null);
    }
  };

  const handleReleaseSlot = async (id: string) => {
    setBusySlotId(id);
    setFeedback(null);
    try {
      await deleteDoc(doc(db, 'booked_slots', id));
      setFeedback({ type: 'ok', text: 'Horario liberado nuevamente en el calendario público.' });
    } catch {
      setFeedback({ type: 'err', text: 'No se pudo liberar el horario.' });
    } finally {
      setBusySlotId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Disponibilidad y bloqueo de agenda
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Configura días no laborables, feriados y horarios ocupados. Los clientes nunca ven datos personales de otras citas, solo qué espacios están disponibles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSaveRules()}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>Guardar reglas</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' && <Check className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Días semanales cerrados */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <CalendarOff className="h-4 w-4 text-[#1D4ED8]" />
            <h3 className="text-sm font-semibold">Días semanales no laborables</h3>
          </div>
          <p className="text-xs text-slate-500">
            Marca los días en que no deseas recibir reuniones cada semana.
          </p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAY_OPTIONS.map(({ day, label }) => {
              const blocked = blockedWeekdays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleWeekday(day)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    blocked
                      ? 'border-rose-300 bg-rose-50 text-rose-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label} {blocked ? '(Cerrado)' : ''}
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center gap-2 text-slate-900">
              <Clock className="h-4 w-4 text-[#1D4ED8]" />
              <h3 className="text-sm font-semibold">Franjas horarias deshabilitadas</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {SCHEDULE_TIME_SLOTS.map((slot) => {
                const disabled = disabledSlots.includes(slot.id);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => toggleDailySlot(slot.id)}
                    className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-colors ${
                      disabled
                        ? 'border-rose-300 bg-rose-50 text-rose-800 line-through'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {slot.labelEs}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Fechas específicas bloqueadas (feriados / vacaciones) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Fechas específicas bloqueadas (feriados o vacaciones)
          </h3>
          <div className="flex gap-2">
            <input
              type="date"
              value={newBlockedDate}
              onChange={(e) => setNewBlockedDate(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddBlockedDate}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Bloquear día</span>
            </button>
          </div>
          {blockedDates.length === 0 ? (
            <p className="text-xs text-slate-400">No hay fechas específicas bloqueadas.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {blockedDates.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-mono text-xs font-semibold text-amber-900"
                >
                  {d}
                  <button
                    type="button"
                    aria-label={`Desbloquear ${d}`}
                    onClick={() => setBlockedDates((prev) => prev.filter((x) => x !== d))}
                    className="text-amber-700 hover:text-rose-700"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bloqueo manual de un horario puntual y lista de espacios ocupados */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Horarios ocupados / reservados ({bookedSlots.length})
            </h3>
            <p className="text-xs text-slate-500">
              Incluye citas reservadas automáticamente por clientes y bloqueos manuales del administrador.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              min={todayIso()}
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono"
            />
            <select
              value={manualSlot}
              onChange={(e) => setManualSlot(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
            >
              {SCHEDULE_TIME_SLOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.labelEs}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleBlockSingleSlot()}
              disabled={busySlotId !== null}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B1220] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Bloquear hora</span>
            </button>
          </div>
        </div>

        {bookedSlots.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No hay horarios reservados próximos.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {bookedSlots.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-mono font-semibold text-slate-900">
                    {slot.dateIso} · {slot.timeSlot}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {slot.source === 'admin' ? 'Bloqueo manual (Admin)' : 'Reservado por cliente'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busySlotId === slot.id}
                  onClick={() => void handleReleaseSlot(slot.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Liberar</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
