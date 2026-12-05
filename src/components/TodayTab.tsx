"use client";

import React from "react";
import { Check, ChevronRight, Clock, Flame, Target } from "lucide-react";
import { DottedWaveBg } from "@/components/DottedWaveBg";
import {
  formatMinutes,
  getWeeklyConsistency,
  TIME_SLOT_META,
} from "@/lib/habits";
import { Habit, TimeSlot } from "@/types/explotate";

interface TodayTabProps {
  habits: Habit[];
  onOpenHabit: (habitId: string) => void;
  onOpenCreateHabit: () => void;
  onToggleGoal: (habitId: string, goalId: string) => void;
}

const SLOTS: TimeSlot[] = ["manana", "tarde", "noche"];

export function TodayTab({
  habits,
  onOpenHabit,
  onOpenCreateHabit,
  onToggleGoal,
}: TodayTabProps) {
  const completedCount = habits.filter((h) => h.completedToday).length;
  const totalCount = habits.length;
  const todayMinutes = habits.reduce((sum, h) => sum + h.todayMinutes, 0);
  const pct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const dailyGoals = habits.flatMap((habit) =>
    habit.goals
      .filter((g) => g.targetLabel === "Hoy" || g.targetLabel === "Diaria")
      .map((goal) => ({ habit, goal }))
  );
  const completedDailyGoals = dailyGoals.filter((d) => d.goal.completed).length;

  return (
    <div className="space-y-4 pb-6">
      {/* Resumen compacto con animación de puntos wave */}
      <section className="glass-card relative overflow-hidden rounded-[22px] p-4">
        <DottedWaveBg />

        <div className="relative z-10">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display truncate text-[17px] font-bold leading-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]">
              {totalCount === 0
                ? "Sin hábitos aún"
                : completedCount === totalCount
                ? "Todo cumplido hoy"
                : `${completedCount} de ${totalCount} hábitos hoy`}
            </h2>
            <span className="font-mono-num shrink-0 text-xs font-bold text-[#D8B4FE] drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
              {pct}%
            </span>
          </div>

          <p className="mt-0.5 text-xs font-medium text-[#CBD5E1] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
            {formatMinutes(todayMinutes)} invertidos hoy
          </p>

          <div className="glass-recessed mt-3 h-1.5 w-full overflow-hidden rounded-full">
            <div
              className="liquid-progress-fill h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
              style={{ width: `${Math.max(pct > 0 ? 6 : 0, pct)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Checks rápidos de metas diarias */}
      {habits.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
              <Target className="h-3.5 w-3.5 text-[#D8B4FE]" />
              Metas diarias
            </h3>
            {dailyGoals.length > 0 && (
              <span className="font-mono-num text-[11px] font-bold text-[#D8B4FE]">
                {completedDailyGoals}/{dailyGoals.length}
              </span>
            )}
          </div>

          {dailyGoals.length === 0 ? (
            <div className="glass-card rounded-[20px] px-3.5 py-2.5 text-xs text-[#94A3B8]">
              Sin metas diarias hoy. Añade una dentro de cualquier hábito.
            </div>
          ) : (
            <div className="glass-card divide-y divide-white/[0.06] overflow-hidden rounded-[22px]">
              {dailyGoals.map(({ habit, goal }) => (
                <div
                  key={`${habit.id}-${goal.id}`}
                  className="flex items-center gap-2.5 px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleGoal(habit.id, goal.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all ${
                        goal.completed
                          ? "btn-liquid-accent"
                          : "border border-white/25 bg-white/[0.04]"
                      }`}
                    >
                      {goal.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={`min-w-0 flex-1 text-[13px] font-medium leading-snug ${
                        goal.completed
                          ? "text-[#64748B] line-through"
                          : "text-[#F8FAFC]"
                      }`}
                    >
                      {goal.text}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenHabit(habit.id)}
                    title={`Ir a ${habit.title}`}
                    aria-label={`Abrir ${habit.title}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm opacity-80 transition-opacity hover:bg-white/[0.06] hover:opacity-100"
                  >
                    {habit.emoji}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Franjas: Mañana / Tarde / Noche */}
      {habits.length === 0 ? (
        <div className="glass-card rounded-[24px] p-6 text-center">
          <p className="font-display text-base font-bold text-white">
            Crea tu primer hábito
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Organiza tu día en Mañana, Tarde y Noche y registra tus avances y
            metas dentro de cada hábito.
          </p>
          <button
            type="button"
            onClick={onOpenCreateHabit}
            className="btn-liquid btn-liquid-accent mt-4 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            + Crear primer hábito
          </button>
        </div>
      ) : (
        SLOTS.map((slot) => {
          const slotHabits = habits.filter((h) => h.slot === slot);
          if (slotHabits.length === 0) return null;
          const meta = TIME_SLOT_META[slot];

          return (
            <section key={slot} className="space-y-2">
              <div className="px-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                  {meta.emoji} {meta.label}
                </h3>
              </div>

              <div className="space-y-2.5">
                {slotHabits.map((habit) => {
                  const weekly = getWeeklyConsistency(habit.history);

                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => onOpenHabit(habit.id)}
                      className={`btn-liquid w-full rounded-[20px] px-3.5 py-3 text-left ${
                        habit.completedToday ? "glass-card-accent" : "glass-card"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="glass-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xl">
                            {habit.emoji}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4 className="truncate text-[14px] font-bold text-white">
                              {habit.title}
                            </h4>

                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-[#94A3B8]">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3 shrink-0" />
                                {habit.estimatedMinutes}m
                              </span>
                              <span className="inline-flex items-center gap-0.5 font-bold text-[#D8B4FE]">
                                <Flame className="h-3 w-3 shrink-0 fill-[#D8B4FE]" />
                                {habit.streak}d
                              </span>
                              <span>· {weekly.done}/7d</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {habit.completedToday && (
                            <span className="btn-liquid-accent rounded-full px-2.5 py-0.5 font-mono-num text-[11px] font-bold">
                              ✓ {habit.todayMinutes}m
                            </span>
                          )}
                          <ChevronRight className="h-4 w-4 text-[#64748B]" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
