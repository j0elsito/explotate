"use client";

import React, { useState } from "react";
import {
  Clock,
  Flame,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { HabitFormModal } from "@/components/HabitFormModal";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import {
  formatMinutes,
  getWeeklyConsistency,
  TIME_SLOT_META,
} from "@/lib/habits";
import { Habit, TimeSlot } from "@/types/explotate";

interface HabitsTabProps {
  habits: Habit[];
  onOpenHabit: (habitId: string) => void;
  onCreateHabit: (data: {
    title: string;
    emoji: string;
    slot: TimeSlot;
    estimatedMinutes: number;
    minimumMinutes: number;
    initialGoalText?: string;
  }) => void;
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
}

const SLOT_OPTIONS = [
  { id: "all", label: "Todos" },
  { id: "manana", label: "Mañana" },
  { id: "tarde", label: "Tarde" },
  { id: "noche", label: "Noche" },
] as const;

export function HabitsTab({
  habits,
  onOpenHabit,
  onCreateHabit,
  onUpdateHabit,
  onDeleteHabit,
}: HabitsTabProps) {
  const [slotFilter, setSlotFilter] = useState<"all" | TimeSlot>("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const totalMinutes = habits.reduce((sum, h) => sum + h.totalMinutes, 0);
  const filteredHabits =
    slotFilter === "all"
      ? habits
      : habits.filter((h) => h.slot === slotFilter);

  return (
    <div className="space-y-4 pb-6">
      <section className="glass-card rounded-[28px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              <SlidersHorizontal className="h-3 w-3" /> Gestión de Hábitos
            </span>
            <h2 className="font-display mt-0.5 text-xl font-bold text-white">
              {habits.length} hábito{habits.length === 1 ? "" : "s"} activo
              {habits.length === 1 ? "" : "s"}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#94A3B8]">
              Total invertido:{" "}
              <strong className="text-[#D8B4FE]">
                {formatMinutes(totalMinutes)}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn-liquid btn-liquid-accent inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold"
          >
            <Plus className="h-4 w-4 stroke-[2.6]" />
            Añadir
          </button>
        </div>

        <LiquidSegmentedControl
          options={SLOT_OPTIONS}
          value={slotFilter}
          onChange={setSlotFilter}
        />
      </section>

      <section className="space-y-3">
        {filteredHabits.length === 0 ? (
          <div className="glass-card rounded-[24px] p-6 text-center">
            <p className="text-sm font-bold text-white">
              {habits.length === 0
                ? "Aún no tienes hábitos"
                : "No hay hábitos en esta franja"}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {habits.length === 0
                ? "Crea tu primer hábito para empezar a medir tiempo, metas y notas."
                : "Crea un nuevo hábito o cambia el filtro de arriba."}
            </p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="btn-liquid btn-liquid-accent mt-4 rounded-full px-5 py-2.5 text-xs font-bold"
            >
              + Añadir hábito
            </button>
          </div>
        ) : (
          filteredHabits.map((habit) => {
            const slotMeta = TIME_SLOT_META[habit.slot];
            const weekly = getWeeklyConsistency(habit.history);
            const completedGoals = habit.goals.filter((g) => g.completed).length;
            const isDeleting = confirmDeleteId === habit.id;

            return (
              <div
                key={habit.id}
                className="glass-card rounded-[24px] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenHabit(habit.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="glass-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl">
                      {habit.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="glass-recessed inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-[#CBD5E1]">
                        {slotMeta.emoji} {slotMeta.label} ·{" "}
                        {habit.estimatedMinutes}m (mín {habit.minimumMinutes}m)
                      </span>
                      <h3 className="mt-1 truncate text-[15px] font-bold text-white">
                        {habit.title}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] font-medium text-[#94A3B8]">
                        <span className="inline-flex items-center gap-0.5 font-bold text-[#D8B4FE]">
                          <Flame className="h-3 w-3 fill-[#D8B4FE]" />
                          {habit.streak}d
                        </span>
                        <span>· {weekly.pct}% sem.</span>
                        <span className="inline-flex items-center gap-0.5">
                          · <Clock className="h-3 w-3" />{" "}
                          {formatMinutes(habit.totalMinutes)}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingHabit(habit)}
                      aria-label={`Editar ${habit.title}`}
                      className="btn-liquid btn-liquid-glass flex h-8 w-8 items-center justify-center rounded-full"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId(isDeleting ? null : habit.id)
                      }
                      aria-label={`Borrar ${habit.title}`}
                      className="btn-liquid btn-liquid-danger flex h-8 w-8 items-center justify-center rounded-full"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex flex-1 items-center gap-1">
                    {habit.history.map((done, idx) => (
                      <div
                        key={idx}
                        className={`h-2 flex-1 rounded-full ${
                          done ? "liquid-progress-fill" : "glass-recessed"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-bold text-[#94A3B8]">
                    {completedGoals}/{habit.goals.length} metas
                  </span>
                </div>

                {isDeleting ? (
                  <div className="glass-card-warm flex items-center justify-between gap-2 rounded-2xl p-2.5">
                    <span className="text-[11px] font-bold text-[#FCA5A5]">
                      ¿Borrar hábito y sus apuntes?
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-liquid btn-liquid-glass rounded-full px-2.5 py-1 text-[11px] font-bold"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteHabit(habit.id);
                          setConfirmDeleteId(null);
                        }}
                        className="btn-liquid btn-liquid-danger rounded-full px-3 py-1 text-[11px] font-bold"
                      >
                        Sí, borrar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenHabit(habit.id)}
                      className="btn-liquid btn-liquid-glass rounded-full px-3.5 py-1.5 text-[11px] font-bold text-[#D8B4FE]"
                    >
                      Entrar a notas y metas →
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {showCreateModal && (
        <HabitFormModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={onCreateHabit}
        />
      )}

      {editingHabit && (
        <HabitFormModal
          initialHabit={editingHabit}
          onClose={() => setEditingHabit(null)}
          onSubmit={(data) => {
            onUpdateHabit(editingHabit.id, data);
            setEditingHabit(null);
          }}
        />
      )}
    </div>
  );
}
