"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  CloudRain,
  EyeOff,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import { Habit, HabitEntry } from "@/types/explotate";

interface ReviewTabProps {
  dayNumber: number;
  habits: Habit[];
  entries: HabitEntry[];
  onToggleReview: (entryId: string, enabled?: boolean) => void;
  onToggleReviewedToday: (entryId: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onOpenHabit: (habitId: string) => void;
}

export function ReviewTab({
  dayNumber,
  habits,
  entries,
  onToggleReview,
  onToggleReviewedToday,
  onDeleteEntry,
  onOpenHabit,
}: ReviewTabProps) {
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"review" | "all" | "negative">(
    "review"
  );
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const modeEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (filterMode === "review") return entry.reviewEnabled;
      if (filterMode === "negative") return entry.kind === "negative";
      return true;
    });
  }, [entries, filterMode]);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    modeEntries.forEach((e) => e.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet);
  }, [modeEntries]);

  const activeTag =
    selectedTag && availableTags.includes(selectedTag) ? selectedTag : null;

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return modeEntries.filter((entry) => {
      if (activeTag && !entry.tags.includes(activeTag)) return false;
      if (!q) return true;

      const habit = habits.find((h) => h.id === entry.habitId);
      const haystack = `${entry.content} ${entry.tags.join(" ")} ${
        habit?.title ?? ""
      }`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activeTag, habits, modeEntries, query]);

  const groupedEntries = useMemo(() => {
    const groups: { habit: Habit | null; items: HabitEntry[] }[] = [];
    const seenHabitIds = new Set<string>();

    for (const habit of habits) {
      const items = filteredEntries.filter((e) => e.habitId === habit.id);
      if (items.length > 0) {
        groups.push({ habit, items });
        seenHabitIds.add(habit.id);
      }
    }

    const orphanItems = filteredEntries.filter(
      (e) => !seenHabitIds.has(e.habitId)
    );
    if (orphanItems.length > 0) {
      groups.push({ habit: null, items: orphanItems });
    }

    return groups;
  }, [filteredEntries, habits]);

  const reviewCount = entries.filter((e) => e.reviewEnabled).length;
  const negativeCount = entries.filter((e) => e.kind === "negative").length;

  const filterOptions = [
    { id: "review", label: `Para repasar (${reviewCount})` },
    { id: "all", label: `Todas (${entries.length})` },
    { id: "negative", label: `Desánimo (${negativeCount})` },
  ] as const;

  const subtitleText =
    filterMode === "review"
      ? "Se muestran todos los días hasta que las quites de repaso."
      : filterMode === "negative"
      ? "Notas de días difíciles para entender tus bloqueos."
      : "Todos tus apuntes por hábito. Activa o quita el repaso cuando quieras.";

  return (
    <div className="space-y-4 pb-6">
      <section className="glass-card rounded-[24px] p-4 space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            {filterMode === "review" ? "Notas para repasar" : "Biblioteca de notas"}
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">{subtitleText}</p>
        </div>

        <div className="glass-recessed flex items-center gap-2 rounded-full px-3.5 py-2">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar apuntes o #tags..."
            className="w-full bg-transparent text-xs font-medium text-white placeholder:text-[#64748B] focus:outline-none"
          />
        </div>

        <LiquidSegmentedControl
          options={filterOptions}
          value={filterMode}
          onChange={setFilterMode}
        />

        {availableTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {availableTags.map((tag) => {
              const active = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={`btn-liquid shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    active ? "btn-liquid-accent" : "btn-liquid-glass"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        {groupedEntries.length === 0 ? (
          <div className="glass-card rounded-[22px] p-6 text-center">
            <p className="text-sm font-bold text-white">
              {filterMode === "review"
                ? "No hay notas marcadas para repasar"
                : "No hay apuntes con ese filtro"}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {filterMode === "review"
                ? "Activa el repaso en cualquier apunte desde Todas o dentro de un hábito."
                : "Entra en cualquier hábito para escribir apuntes o notas de ánimo."}
            </p>
          </div>
        ) : (
          groupedEntries.map(({ habit, items }) => (
            <div key={habit?.id ?? "otros"} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                {habit ? (
                  <button
                    type="button"
                    onClick={() => onOpenHabit(habit.id)}
                    className="flex min-w-0 items-center gap-2 text-left text-xs font-bold uppercase tracking-wider text-[#CBD5E1] hover:text-white"
                  >
                    <span className="shrink-0">{habit.emoji}</span>
                    <span className="truncate">{habit.title}</span>
                  </button>
                ) : (
                  <span className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1]">
                    📝 Otros apuntes
                  </span>
                )}
                <span className="font-mono-num shrink-0 text-[11px] font-bold text-[#D8B4FE]">
                  {items.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {items.map((entry) => {
                  const reviewedToday = entry.lastReviewedDay === dayNumber;
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-[22px] p-3.5 ${
                        entry.kind === "negative"
                          ? "glass-card-violet"
                          : "glass-card"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-[#94A3B8]">
                            {entry.dateLabel}
                          </span>
                          {entry.kind === "negative" && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#A78BFA]/35 bg-[#A78BFA]/15 px-2 py-0.5 text-[10px] font-bold text-[#DDD6FE]">
                              <CloudRain className="h-2.5 w-2.5" /> Ánimo
                            </span>
                          )}
                          {filterMode === "all" && entry.reviewEnabled && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D8B4FE]/35 bg-[#D8B4FE]/10 px-2 py-0.5 text-[10px] font-bold text-[#D8B4FE]">
                              <Repeat className="h-2.5 w-2.5" /> En repaso
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label="Eliminar apunte"
                          className="shrink-0 p-0.5 text-[#64748B] hover:text-[#FCA5A5]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[#E2E8F0]">
                        {entry.content}
                      </p>

                      {entry.kind === "note" && (
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                          {entry.reviewEnabled ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onToggleReview(entry.id, false)}
                                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#94A3B8] transition-colors hover:bg-white/[0.06] hover:text-white"
                              >
                                <EyeOff className="h-3 w-3" />
                                No repasar más
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleReviewedToday(entry.id)}
                                className={`btn-liquid inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                                  reviewedToday
                                    ? "btn-liquid-glass text-[#D8B4FE]"
                                    : "btn-liquid-accent"
                                }`}
                              >
                                <Check className="h-3 w-3 stroke-[2.8]" />
                                {reviewedToday
                                  ? "Repasado hoy"
                                  : "Marcar repasado"}
                              </button>
                            </>
                          ) : (
                            <div className="flex w-full justify-end">
                              <button
                                type="button"
                                onClick={() => onToggleReview(entry.id, true)}
                                className="btn-liquid btn-liquid-glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-[#D8B4FE]"
                              >
                                <Repeat className="h-3 w-3" />
                                Marcar para repasar
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
