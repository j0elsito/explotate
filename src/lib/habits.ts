import { ExplotateState, Habit, TimeSlot } from "@/types/explotate";

export const TIME_SLOT_META: Record<
  TimeSlot,
  { label: string; emoji: string; defaultHour: string; hint: string }
> = {
  manana: {
    label: "Mañana",
    emoji: "☀️",
    defaultHour: "08:00",
    hint: "Arranque del día",
  },
  tarde: {
    label: "Tarde",
    emoji: "⚡",
    defaultHour: "15:00",
    hint: "Bloque principal",
  },
  noche: {
    label: "Noche",
    emoji: "🌙",
    defaultHour: "21:00",
    hint: "Cierre y repaso",
  },
};

const REVIEW_INTERVALS = [1, 3, 7, 15];

export function getNextReviewInterval(stage: number): number {
  const safeIdx = Math.max(0, Math.min(REVIEW_INTERVALS.length - 1, stage));
  return REVIEW_INTERVALS[safeIdx];
}

/**
 * Extrae #etiquetas automáticamente desde texto libre sin obligar al usuario a llenar formularios.
 */
export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[\p{L}\p{N}_-]+/gu);
  if (!matches) return [];
  const unique = new Set(matches.map((tag) => tag.toLowerCase()));
  return Array.from(unique);
}

export function getWeeklyConsistency(history: boolean[]): {
  done: number;
  total: number;
  pct: number;
} {
  const last7 = history.slice(-7);
  const done = last7.filter(Boolean).length;
  const total = Math.max(1, last7.length);
  return {
    done,
    total,
    pct: Math.round((done / total) * 100),
  };
}

export function formatMinutes(totalMinutes: number): string {
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

export function formatTimerClock(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function downloadIcsReminder(habit: Habit): void {
  const slotHourMap: Record<TimeSlot, number> = {
    manana: 8,
    tarde: 15,
    noche: 21,
  };
  const now = new Date();
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    slotHourMap[habit.slot],
    0,
    0
  );
  const end = new Date(start.getTime() + habit.estimatedMinutes * 60000);

  const pad = (n: number) => String(n).padStart(2, "0");
  const fmt = (d: Date) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(
      d.getHours()
    )}${pad(d.getMinutes())}00`;

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Explotate//Habit Reminder//ES",
    "BEGIN:VEVENT",
    `UID:${habit.id}@explotate.app`,
    `DTSTAMP:${fmt(now)}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${habit.emoji} ${habit.title} (${habit.estimatedMinutes} min)`,
    `DESCRIPTION:Versión mínima anti-pereza: ${habit.minimumMinutes} min. Registra tus notas en Explotate.`,
    "RRULE:FREQ=DAILY",
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    `DESCRIPTION:Hora de ${habit.title}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  triggerDownload(
    `${habit.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`,
    ics,
    "text/calendar;charset=utf-8"
  );
}

export function exportNotesMarkdown(state: ExplotateState): string {
  const lines: string[] = [
    `# Explotate — Respaldo de Hábitos y Apuntes`,
    `Usuario: ${state.account.name} (${state.account.handle}) · Día ${state.account.dayNumber}`,
    ``,
  ];

  for (const habit of state.habits) {
    lines.push(`## ${habit.emoji} ${habit.title}`);
    lines.push(
      `- Franja: ${TIME_SLOT_META[habit.slot].label} · Racha: ${habit.streak}d (Mejor: ${habit.bestStreak}d) · Tiempo total: ${formatMinutes(habit.totalMinutes)}`
    );
    if (habit.goals.length > 0) {
      lines.push(`### Metas autoimpuestas`);
      for (const goal of habit.goals) {
        lines.push(
          `- [${goal.completed ? "x" : " "}] ${goal.text} (${goal.targetLabel})`
        );
      }
    }
    const habitEntries = state.entries.filter((e) => e.habitId === habit.id);
    if (habitEntries.length > 0) {
      lines.push(`### Apuntes y registro`);
      for (const entry of habitEntries) {
        const prefix =
          entry.kind === "negative" ? "🌧️ Nota de desánimo" : "✍️ Apunte";
        lines.push(
          `- **${entry.dateLabel}** (${prefix}${
            entry.minutesSpent > 0 ? ` · ${entry.minutesSpent} min` : ""
          }): ${entry.content}`
        );
      }
    }
    lines.push(``);
  }

  return lines.join("\n");
}

export function triggerDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
