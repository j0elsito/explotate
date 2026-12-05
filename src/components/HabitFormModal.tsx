"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import { TIME_SLOT_META } from "@/lib/habits";
import { Habit, TimeSlot } from "@/types/explotate";

interface HabitFormModalProps {
  initialHabit?: Habit;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    emoji: string;
    slot: TimeSlot;
    estimatedMinutes: number;
    minimumMinutes: number;
    initialGoalText?: string;
  }) => void;
}

const EMOJIS = ["🔬", "🏃", "📖", "🧠", "⚡", "🎸", "🧘", "✍️", "💧", "🛠️"];

const SLOT_OPTIONS = [
  { id: "manana", label: `${TIME_SLOT_META.manana.emoji} Mañana` },
  { id: "tarde", label: `${TIME_SLOT_META.tarde.emoji} Tarde` },
  { id: "noche", label: `${TIME_SLOT_META.noche.emoji} Noche` },
] as const;

export function HabitFormModal({
  initialHabit,
  onClose,
  onSubmit,
}: HabitFormModalProps) {
  const isEditing = Boolean(initialHabit);

  const [title, setTitle] = useState(initialHabit?.title ?? "");
  const [emoji, setEmoji] = useState(initialHabit?.emoji ?? "🔬");
  const [slot, setSlot] = useState<TimeSlot>(initialHabit?.slot ?? "tarde");
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    initialHabit?.estimatedMinutes ?? 30
  );
  const [minimumMinutes, setMinimumMinutes] = useState(
    initialHabit?.minimumMinutes ?? 5
  );
  const [initialGoalText, setInitialGoalText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      emoji,
      slot,
      estimatedMinutes: Math.max(5, estimatedMinutes),
      minimumMinutes: Math.max(1, minimumMinutes),
      initialGoalText: isEditing ? undefined : initialGoalText,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-md sm:items-center sm:p-4">
      <div className="animate-sheet-up bg-liquid-canvas max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-[30px] border border-white/15 p-5 shadow-2xl sm:rounded-[30px]">
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-white/20 sm:hidden" />
        <div className="flex items-center justify-between pb-3">
          <h3 className="font-display text-lg font-bold text-white">
            {isEditing ? "Modificar hábito" : "Nuevo hábito"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="btn-liquid btn-liquid-glass flex h-8 w-8 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="glass-card rounded-[24px] p-4 space-y-3.5">
            <div>
              <label className="text-xs font-semibold text-[#94A3B8]">
                Nombre del hábito
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Curso de soldadura de placas"
                className="glass-recessed mt-1.5 w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#D8B4FE]/45"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#94A3B8]">
                Icono
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`btn-liquid flex h-10 w-10 items-center justify-center rounded-2xl text-lg ${
                      emoji === em ? "btn-liquid-accent" : "glass-icon"
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Franja del día
              </label>
              <LiquidSegmentedControl
                options={SLOT_OPTIONS}
                value={slot}
                onChange={setSlot}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-[#94A3B8]">
                  Tiempo objetivo (min)
                </label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="glass-recessed mt-1 w-full rounded-2xl px-3 py-2 font-mono-num text-sm font-bold text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#94A3B8]">
                  Rescate anti-pereza (min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={minimumMinutes}
                  onChange={(e) => setMinimumMinutes(Number(e.target.value))}
                  className="glass-recessed mt-1 w-full rounded-2xl px-3 py-2 font-mono-num text-sm font-bold text-white focus:outline-none"
                />
              </div>
            </div>

            {!isEditing && (
              <div>
                <label className="text-xs font-semibold text-[#94A3B8]">
                  Primera meta autoimpuesta (opcional)
                </label>
                <input
                  type="text"
                  value={initialGoalText}
                  onChange={(e) => setInitialGoalText(e.target.value)}
                  placeholder="Ej: Mañana correr 1 km / Estudiar módulo 1"
                  className="glass-recessed mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-[#64748B] focus:outline-none"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn-liquid btn-liquid-accent w-full rounded-full py-3.5 text-sm font-bold"
          >
            {isEditing ? "Guardar cambios" : "Crear hábito"}
          </button>
        </form>
      </div>
    </div>
  );
}
