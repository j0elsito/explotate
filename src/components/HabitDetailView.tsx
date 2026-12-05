"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  CloudRain,
  Flame,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Square,
  Target,
  Trash2,
} from "lucide-react";
import { HabitFormModal } from "@/components/HabitFormModal";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import {
  downloadIcsReminder,
  formatMinutes,
  formatTimerClock,
  getWeeklyConsistency,
  TIME_SLOT_META,
} from "@/lib/habits";
import { EntryKind, Habit, HabitEntry, TimeSlot } from "@/types/explotate";

interface HabitDetailViewProps {
  habit: Habit;
  entries: HabitEntry[];
  onBack: () => void;
  onUpdateHabit: (
    habitId: string,
    patch: Partial<
      Pick<
        Habit,
        "title" | "emoji" | "slot" | "estimatedMinutes" | "minimumMinutes"
      >
    >
  ) => void;
  onDeleteHabit: (habitId: string) => void;
  onLogTime: (habitId: string, minutes: number, isRescue?: boolean) => void;
  onUndoToday: (habitId: string) => void;
  onAddGoal: (habitId: string, text: string, targetLabel?: string) => void;
  onToggleGoal: (habitId: string, goalId: string) => void;
  onDeleteGoal: (habitId: string, goalId: string) => void;
  onAddEntry: (input: {
    habitId: string;
    kind: EntryKind;
    content: string;
    minutesSpent?: number;
    reviewEnabled?: boolean;
  }) => void;
  onDeleteEntry: (entryId: string) => void;
  onToggleEntryReview: (entryId: string, enabled?: boolean) => void;
}

const ENTRY_KIND_OPTIONS = [
  { id: "note", label: "✍️ Apunte libre" },
  { id: "negative", label: "🌧️ Nota negativa" },
] as const;

export function HabitDetailView({
  habit,
  entries,
  onBack,
  onUpdateHabit,
  onDeleteHabit,
  onLogTime,
  onUndoToday,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  onAddEntry,
  onDeleteEntry,
  onToggleEntryReview,
}: HabitDetailViewProps) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [manualMinutes, setManualMinutes] = useState(habit.estimatedMinutes);

  const [goalText, setGoalText] = useState("");
  const [goalTargetLabel, setGoalTargetLabel] = useState("Hoy");

  const [entryKind, setEntryKind] = useState<EntryKind>("note");
  const [noteContent, setNoteContent] = useState("");
  const [reviewEnabled, setReviewEnabled] = useState(true);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const weekly = getWeeklyConsistency(habit.history);
  const slotMeta = TIME_SLOT_META[habit.slot];

  const handleSaveTimer = () => {
    setTimerRunning(false);
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    onLogTime(habit.id, mins, mins < habit.estimatedMinutes);
    setElapsedSeconds(0);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalText.trim()) return;
    onAddGoal(habit.id, goalText, goalTargetLabel);
    setGoalText("");
  };

  const handleEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    onAddEntry({
      habitId: habit.id,
      kind: entryKind,
      content: noteContent,
      minutesSpent: habit.todayMinutes,
      reviewEnabled: entryKind === "note" ? reviewEnabled : false,
    });
    setNoteContent("");
  };

  const handleEditSubmit = (data: {
    title: string;
    emoji: string;
    slot: TimeSlot;
    estimatedMinutes: number;
    minimumMinutes: number;
  }) => {
    onUpdateHabit(habit.id, data);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="btn-liquid btn-liquid-glass inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          Hoy
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadIcsReminder(habit)}
            title="Añadir recordatorio al calendario"
            className="btn-liquid btn-liquid-glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[#D8B4FE]"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Recordatorio
          </button>
          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            aria-label="Editar hábito"
            className="btn-liquid btn-liquid-glass flex h-8 w-8 items-center justify-center rounded-full"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete((v) => !v)}
            aria-label="Borrar hábito"
            className="btn-liquid btn-liquid-danger flex h-8 w-8 items-center justify-center rounded-full"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {confirmDelete && (
        <div className="glass-card-warm flex items-center justify-between gap-2 rounded-2xl p-3.5">
          <span className="text-xs font-bold text-[#FCA5A5]">
            ¿Eliminar hábito y todas sus notas?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="btn-liquid btn-liquid-glass rounded-full px-3 py-1 text-xs font-bold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onDeleteHabit(habit.id);
                onBack();
              }}
              className="btn-liquid btn-liquid-danger rounded-full px-3 py-1 text-xs font-bold"
            >
              Eliminar
            </button>
          </div>
        </div>
      )}

      {/* Cabecera + Racha */}
      <section className="glass-card rounded-[28px] p-4">
        <div className="flex items-start gap-3">
          <div className="glass-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl">
            {habit.emoji}
          </div>
          <div className="min-w-0 flex-1">
            <span className="glass-recessed inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#CBD5E1]">
              {slotMeta.emoji} {slotMeta.label} · {habit.estimatedMinutes} min
            </span>
            <h2 className="font-display mt-1.5 text-xl font-bold leading-tight text-white">
              {habit.title}
            </h2>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="glass-recessed rounded-2xl p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#94A3B8]">
              <Flame className="h-3.5 w-3.5 text-[#D8B4FE]" /> Racha
            </div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-white">
              {habit.streak}d
            </div>
            <div className="text-[10px] text-[#64748B]">
              Mejor: {habit.bestStreak}d
            </div>
          </div>

          <div className="glass-recessed rounded-2xl p-2.5 text-center">
            <div className="text-[11px] font-semibold text-[#94A3B8]">
              Consistencia
            </div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-white">
              {weekly.done}/{weekly.total}d
            </div>
            <div className="text-[10px] text-[#64748B]">{weekly.pct}% sem.</div>
          </div>

          <div className="glass-recessed rounded-2xl p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#94A3B8]">
              <Clock className="h-3.5 w-3.5 text-[#38BDF8]" /> Invertido
            </div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-white">
              {formatMinutes(habit.totalMinutes)}
            </div>
            <div className="text-[10px] text-[#64748B]">Acumulado</div>
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-1">
          {habit.history.map((done, idx) => (
            <div
              key={idx}
              className={`h-2.5 flex-1 rounded-full ${
                done ? "liquid-progress-fill" : "glass-recessed"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Registro de Cumplimiento Diario + Timer */}
      <section className="glass-card rounded-[26px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            Registro de hoy & Tiempo
          </h3>
          {habit.completedToday && (
            <div className="flex items-center gap-2">
              <span className="btn-liquid-accent rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                ✓ {habit.todayMinutes} min hoy
              </span>
              <button
                type="button"
                onClick={() => onUndoToday(habit.id)}
                title="Deshacer registro de hoy"
                className="text-[#94A3B8] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="glass-recessed flex items-center justify-between rounded-2xl px-4 py-3">
          <div>
            <span className="text-[11px] font-semibold text-[#94A3B8]">
              Sesión en vivo
            </span>
            <div className="font-mono-num text-2xl font-bold text-white">
              {formatTimerClock(elapsedSeconds)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className={`btn-liquid inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold ${
                timerRunning ? "btn-liquid-glass text-[#FDE68A]" : "btn-liquid-accent"
              }`}
            >
              {timerRunning ? (
                <>
                  <Square className="h-3 w-3 fill-current" /> Pausar
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />{" "}
                  {elapsedSeconds > 0 ? "Seguir" : "Iniciar"}
                </>
              )}
            </button>
            {elapsedSeconds > 0 && (
              <button
                type="button"
                onClick={handleSaveTimer}
                className="btn-liquid btn-liquid-glass rounded-full px-3.5 py-2 text-xs font-bold"
              >
                Guardar
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-recessed flex items-center gap-1 rounded-full px-3 py-1.5">
            <input
              type="number"
              min={1}
              max={300}
              value={manualMinutes}
              onChange={(e) => setManualMinutes(Number(e.target.value))}
              className="w-12 bg-transparent font-mono-num text-xs font-bold text-white focus:outline-none"
            />
            <span className="text-xs font-semibold text-[#94A3B8]">min</span>
          </div>

          <button
            type="button"
            onClick={() => onLogTime(habit.id, manualMinutes, false)}
            className="btn-liquid btn-liquid-accent inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-bold"
          >
            <Check className="h-3.5 w-3.5" /> Registrar {manualMinutes}m
          </button>

          <button
            type="button"
            onClick={() => onLogTime(habit.id, habit.minimumMinutes, true)}
            className="btn-liquid btn-liquid-glass rounded-full px-3.5 py-2 text-xs font-bold text-[#D8B4FE]"
          >
            Rescate ({habit.minimumMinutes}m)
          </button>
        </div>
      </section>

      {/* Metas Autoimpuestas */}
      <section className="glass-card rounded-[26px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Target className="h-4 w-4 text-[#D8B4FE]" />
            <h3 className="text-sm font-bold text-white">Metas autoimpuestas</h3>
          </div>
        </div>

        <form onSubmit={handleGoalSubmit} className="flex gap-2">
          <input
            type="text"
            value={goalText}
            onChange={(e) => setGoalText(e.target.value)}
            placeholder="Ej: Mañana correr 5 km y cuerda"
            className="glass-recessed min-w-0 flex-1 rounded-2xl px-3 py-2 text-xs font-medium text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#D8B4FE]/40"
          />
          <select
            value={goalTargetLabel}
            onChange={(e) => setGoalTargetLabel(e.target.value)}
            className="glass-recessed rounded-2xl bg-[#0D1016] px-2.5 py-2 text-[11px] font-bold text-white"
          >
            <option value="Hoy">Hoy</option>
            <option value="Diaria">Diaria</option>
            <option value="Mañana">Mañana</option>
            <option value="Semana">Semana</option>
          </select>
          <button
            type="submit"
            aria-label="Agregar meta"
            className="btn-liquid btn-liquid-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        {habit.goals.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">
            Sin metas aún. Define una meta concreta para hoy o mañana.
          </p>
        ) : (
          <div className="space-y-2">
            {habit.goals.map((goal) => (
              <div
                key={goal.id}
                className="glass-recessed flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleGoal(habit.id, goal.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      goal.completed ? "btn-liquid-accent" : "btn-liquid-glass"
                    }`}
                  >
                    {goal.completed && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold ${
                        goal.completed
                          ? "text-[#64748B] line-through"
                          : "text-white"
                      }`}
                    >
                      {goal.text}
                    </p>
                    <span className="text-[10px] font-medium text-[#94A3B8]">
                      {goal.targetLabel}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteGoal(habit.id, goal.id)}
                  aria-label="Borrar meta"
                  className="p-1 text-[#64748B] hover:text-[#FCA5A5]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bitácora de notas libres y notas negativas */}
      <section className="glass-card rounded-[26px] p-4 space-y-3">
        <h3 className="text-sm font-bold text-white">
          Bitácora de notas y ánimo
        </h3>

        <LiquidSegmentedControl
          options={ENTRY_KIND_OPTIONS}
          value={entryKind}
          onChange={setEntryKind}
        />

        <form onSubmit={handleEntrySubmit} className="space-y-2.5">
          <textarea
            rows={3}
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder={
              entryKind === "note"
                ? "Escribe libremente lo que aprendiste o hiciste hoy. Usa #tags si quieres (ej: #temperatura #reballing)..."
                : "Si hoy te desanimaste o no pudiste cumplir, anota qué pasó sin culpa..."
            }
            className="glass-recessed w-full resize-none rounded-2xl p-3 text-xs font-medium leading-relaxed text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#D8B4FE]/40"
          />

          <div className="flex items-center justify-between gap-2">
            {entryKind === "note" ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={reviewEnabled}
                  onChange={(e) => setReviewEnabled(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#A855F7]"
                />
                Marcar para repasar
              </label>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C4B5FD]">
                <CloudRain className="h-3.5 w-3.5" /> Registro de fricción / ánimo
              </span>
            )}

            <button
              type="submit"
              className="btn-liquid btn-liquid-accent rounded-full px-4 py-2 text-xs font-bold"
            >
              Guardar
            </button>
          </div>
        </form>

        <div className="space-y-2.5 pt-1">
          {entries.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">
              Aún no hay notas en este hábito.
            </p>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-2xl p-3.5 ${
                  entry.kind === "negative" ? "glass-card-violet" : "glass-card"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-white">
                      {entry.kind === "negative"
                        ? "🌧️ Nota de desánimo"
                        : "✍️ Apunte"}
                    </span>
                    <span className="text-[11px] text-[#94A3B8]">
                      · {entry.dateLabel}
                    </span>
                    {entry.kind === "note" && (
                      <button
                        type="button"
                        onClick={() =>
                          onToggleEntryReview(entry.id, !entry.reviewEnabled)
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                          entry.reviewEnabled
                            ? "border border-[#D8B4FE]/35 bg-[#D8B4FE]/10 text-[#D8B4FE] hover:bg-[#D8B4FE]/20"
                            : "border border-white/10 bg-white/[0.04] text-[#94A3B8] hover:text-white"
                        }`}
                      >
                        <Repeat className="h-2.5 w-2.5" />
                        {entry.reviewEnabled ? "En repaso · Quitar" : "+ Repasar"}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="Eliminar nota"
                    className="shrink-0 text-[#64748B] hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-[#E2E8F0]">
                  {entry.content}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {showEditModal && (
        <HabitFormModal
          initialHabit={habit}
          onClose={() => setShowEditModal(false)}
          onSubmit={handleEditSubmit}
        />
      )}
    </div>
  );
}
