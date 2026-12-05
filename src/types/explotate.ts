export type TimeSlot = "manana" | "tarde" | "noche";

export interface HabitGoal {
  id: string;
  text: string;
  targetLabel: string;
  completed: boolean;
  source: "manual" | "ai";
  createdDay: number;
}

export type EntryKind = "note" | "negative";

export interface HabitEntry {
  id: string;
  habitId: string;
  dayNumber: number;
  dateLabel: string;
  kind: EntryKind;
  content: string;
  tags: string[];
  minutesSpent: number;
  reviewEnabled: boolean;
  reviewStage: number; // Compatibilidad histórica
  nextReviewDay: number | null;
  lastReviewedDay?: number | null;
}

export interface Habit {
  id: string;
  userId: string;
  title: string;
  emoji: string;
  slot: TimeSlot;
  estimatedMinutes: number;
  minimumMinutes: number;
  streak: number;
  bestStreak: number;
  totalMinutes: number;
  completedToday: boolean;
  todayMinutes: number;
  todayWasRescue: boolean;
  history: boolean[]; // Últimos 14 días (más reciente al final)
  goals: HabitGoal[];
}

export interface UserAccount {
  userId: string;
  name: string;
  handle: string;
  email: string;
  dayNumber: number;
  authMode: "local" | "supabase";
}

export interface ExplotateState {
  account: UserAccount;
  habits: Habit[];
  entries: HabitEntry[];
}
