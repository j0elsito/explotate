import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  ExplotateState,
  Habit,
  HabitEntry,
  HabitGoal,
  TimeSlot,
  UserAccount,
} from "@/types/explotate";

interface ProfileRow {
  id: string;
  name: string;
  handle: string;
  email: string | null;
  day_number: number;
}

interface HabitRow {
  id: string;
  user_id: string;
  title: string;
  emoji: string;
  slot: TimeSlot;
  estimated_minutes: number;
  minimum_minutes: number;
  streak: number;
  best_streak: number;
  total_minutes: number;
  completed_today: boolean;
  today_minutes: number;
  today_was_rescue: boolean;
  history: boolean[];
}

interface GoalRow {
  id: string;
  habit_id: string;
  user_id: string;
  text: string;
  target_label: string;
  completed: boolean;
  source: "manual" | "ai";
  created_day: number;
}

interface EntryRow {
  id: string;
  habit_id: string;
  user_id: string;
  day_number: number;
  date_label: string;
  kind: "note" | "negative";
  content: string;
  tags: string[];
  minutes_spent: number;
  review_enabled: boolean;
  review_stage: number;
  next_review_day: number | null;
  last_reviewed_day: number | null;
}

export function buildFallbackAccount(user: User): UserAccount {
  const email = user.email ?? "";
  const prefix = email.split("@")[0] || "usuario";
  const rawName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    prefix;
  const cleanHandle = `@${prefix.toLowerCase().replace(/[^a-z0-9_]/g, "") || "usuario"}`;

  return {
    userId: user.id,
    name: rawName.trim() || "Mi Espacio",
    handle: cleanHandle,
    email,
    dayNumber: 1,
    authMode: "supabase",
  };
}

export async function fetchUserStateFromSupabase(
  supabase: SupabaseClient,
  user: User
): Promise<ExplotateState> {
  const fallbackAccount = buildFallbackAccount(user);

  const [profileRes, habitsRes, goalsRes, entriesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, name, handle, email, day_number")
      .eq("id", user.id)
      .maybeSingle<ProfileRow>(),
    supabase
      .from("habits")
      .select(
        "id, user_id, title, emoji, slot, estimated_minutes, minimum_minutes, streak, best_streak, total_minutes, completed_today, today_minutes, today_was_rescue, history"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("habit_goals")
      .select(
        "id, habit_id, user_id, text, target_label, completed, source, created_day"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("habit_entries")
      .select(
        "id, habit_id, user_id, day_number, date_label, kind, content, tags, minutes_spent, review_enabled, review_stage, next_review_day, last_reviewed_day"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  if (habitsRes.error) throw habitsRes.error;
  if (goalsRes.error) throw goalsRes.error;
  if (entriesRes.error) throw entriesRes.error;

  let account = fallbackAccount;
  if (profileRes.data) {
    account = {
      userId: user.id,
      name: profileRes.data.name,
      handle: profileRes.data.handle,
      email: profileRes.data.email ?? fallbackAccount.email,
      dayNumber: profileRes.data.day_number,
      authMode: "supabase",
    };
  } else {
    await supabase.from("profiles").upsert({
      id: user.id,
      name: fallbackAccount.name,
      handle: fallbackAccount.handle,
      email: fallbackAccount.email,
      day_number: 1,
    });
  }

  const goalsByHabit = new Map<string, HabitGoal[]>();
  for (const g of (goalsRes.data ?? []) as GoalRow[]) {
    const list = goalsByHabit.get(g.habit_id) ?? [];
    list.push({
      id: g.id,
      text: g.text,
      targetLabel: g.target_label,
      completed: g.completed,
      source: g.source,
      createdDay: g.created_day,
    });
    goalsByHabit.set(g.habit_id, list);
  }

  const habits: Habit[] = ((habitsRes.data ?? []) as HabitRow[]).map((h) => ({
    id: h.id,
    userId: h.user_id,
    title: h.title,
    emoji: h.emoji,
    slot: h.slot,
    estimatedMinutes: h.estimated_minutes,
    minimumMinutes: h.minimum_minutes,
    streak: h.streak,
    bestStreak: h.best_streak,
    totalMinutes: h.total_minutes,
    completedToday: h.completed_today,
    todayMinutes: h.today_minutes,
    todayWasRescue: h.today_was_rescue,
    history:
      Array.isArray(h.history) && h.history.length === 14
        ? h.history
        : Array.from({ length: 14 }, () => false),
    goals: goalsByHabit.get(h.id) ?? [],
  }));

  const entries: HabitEntry[] = ((entriesRes.data ?? []) as EntryRow[]).map(
    (e) => ({
      id: e.id,
      habitId: e.habit_id,
      dayNumber: e.day_number,
      dateLabel: e.date_label,
      kind: e.kind,
      content: e.content,
      tags: Array.isArray(e.tags) ? e.tags : [],
      minutesSpent: e.minutes_spent,
      reviewEnabled: e.review_enabled,
      reviewStage: e.review_stage,
      nextReviewDay: e.next_review_day,
      lastReviewedDay: e.last_reviewed_day,
    })
  );

  return {
    account,
    habits,
    entries,
  };
}

export async function migrateLocalStateToSupabase(
  supabase: SupabaseClient,
  userId: string,
  localState: ExplotateState
): Promise<void> {
  if (localState.habits.length === 0) return;

  const habitRows = localState.habits.map((h) => ({
    id: h.id,
    user_id: userId,
    title: h.title,
    emoji: h.emoji,
    slot: h.slot,
    estimated_minutes: h.estimatedMinutes,
    minimum_minutes: h.minimumMinutes,
    streak: h.streak,
    best_streak: h.bestStreak,
    total_minutes: h.totalMinutes,
    completed_today: h.completedToday,
    today_minutes: h.todayMinutes,
    today_was_rescue: h.todayWasRescue,
    history: h.history,
  }));

  const { error: habErr } = await supabase
    .from("habits")
    .upsert(habitRows, { onConflict: "id" });
  if (habErr) throw habErr;

  const goalRows = localState.habits.flatMap((h) =>
    h.goals.map((g) => ({
      id: g.id,
      habit_id: h.id,
      user_id: userId,
      text: g.text,
      target_label: g.targetLabel,
      completed: g.completed,
      source: g.source,
      created_day: g.createdDay,
    }))
  );
  if (goalRows.length > 0) {
    const { error: goalErr } = await supabase
      .from("habit_goals")
      .upsert(goalRows, { onConflict: "id" });
    if (goalErr) throw goalErr;
  }

  const entryRows = localState.entries.map((e) => ({
    id: e.id,
    habit_id: e.habitId,
    user_id: userId,
    day_number: e.dayNumber,
    date_label: e.dateLabel,
    kind: e.kind,
    content: e.content,
    tags: e.tags,
    minutes_spent: e.minutesSpent,
    review_enabled: e.reviewEnabled,
    review_stage: e.reviewStage,
    next_review_day: e.nextReviewDay,
    last_reviewed_day: e.lastReviewedDay ?? null,
  }));
  if (entryRows.length > 0) {
    const { error: entErr } = await supabase
      .from("habit_entries")
      .upsert(entryRows, { onConflict: "id" });
    if (entErr) throw entErr;
  }
}
