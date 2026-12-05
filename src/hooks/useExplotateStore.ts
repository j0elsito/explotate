"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { extractHashtags } from "@/lib/habits";
import { INITIAL_STATE } from "@/lib/seed";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  buildFallbackAccount,
  fetchUserStateFromSupabase,
  migrateLocalStateToSupabase,
} from "@/lib/supabase/sync";
import {
  EntryKind,
  ExplotateState,
  Habit,
  HabitEntry,
  HabitGoal,
  TimeSlot,
  UserAccount,
} from "@/types/explotate";

const LOCAL_STORAGE_KEY = "explotate_utility_v3";
const ONBOARDING_DONE_KEY = "explotate_onboarding_done";
const STORE_EVENT = "explotate-utility-update";

export type AuthStatus =
  | "loading"
  | "onboarding"
  | "authenticated"
  | "auth"
  | "local";

export interface AppToast {
  id: number;
  title: string;
  subtitle: string;
  tone: "dark" | "orange" | "green" | "violet";
}

interface StoreSnapshot {
  state: ExplotateState;
  authStatus: AuthStatus;
  authReturnTo: "onboarding" | "local";
  activeUserId: string | null;
}

const SERVER_SNAPSHOT: StoreSnapshot = {
  state: INITIAL_STATE,
  authStatus: "loading",
  authReturnTo: "onboarding",
  activeUserId: null,
};

let currentSnapshot: StoreSnapshot = SERVER_SNAPSHOT;
let authBootstrapped = false;

function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Silencioso
  }
}

function safeRemoveStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Silencioso
  }
}

function createEntityId(prefix: string): string {
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${stamp}-${rand}`;
}

function cacheKeyForUser(userId: string | null): string {
  return userId ? `explotate_cloud_${userId}` : LOCAL_STORAGE_KEY;
}

function readCachedState(key: string): ExplotateState | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExplotateState;
    if (parsed && parsed.account && Array.isArray(parsed.habits)) {
      return parsed;
    }
  } catch {
    // Silencioso
  }
  return null;
}

function saveCachedState(key: string, data: ExplotateState) {
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Silencioso
  }
}

function getClientSnapshot(): StoreSnapshot {
  return currentSnapshot;
}

function getServerSnapshot(): StoreSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribeStore(callback: () => void): () => void {
  const onUpdate = () => callback();
  window.addEventListener("storage", onUpdate);
  window.addEventListener(STORE_EVENT, onUpdate);
  return () => {
    window.removeEventListener("storage", onUpdate);
    window.removeEventListener(STORE_EVENT, onUpdate);
  };
}

function setSnapshot(next: StoreSnapshot) {
  currentSnapshot = next;
  if (typeof window !== "undefined") {
    saveCachedState(cacheKeyForUser(next.activeUserId), next.state);
    window.dispatchEvent(new Event(STORE_EVENT));
  }
}

function writeStore(updater: (prev: ExplotateState) => ExplotateState) {
  const nextState = updater(currentSnapshot.state);
  if (nextState === currentSnapshot.state) return;
  setSnapshot({
    ...currentSnapshot,
    state: nextState,
  });
}

const emptySubscribe = () => () => {};

function mapAuthError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Correo o contraseña incorrectos.";
  }
  if (lower.includes("user already registered")) {
    return "Ese correo ya está registrado. Inicia sesión.";
  }
  if (lower.includes("email not confirmed")) {
    return "Confirma tu correo desde el enlace que te enviamos antes de entrar.";
  }
  if (lower.includes("provider is not enabled")) {
    return "Falta activar Google en Supabase (Authentication → Providers → Google).";
  }
  return raw;
}

export function useExplotateStore() {
  const snapshot = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [toast, setToast] = useState<AppToast | null>(null);

  const showToast = useCallback(
    (title: string, subtitle: string, tone: AppToast["tone"] = "dark") => {
      const id = Date.now();
      setToast({ id, title, subtitle, tone });
      window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3200);
    },
    []
  );

  const runCloudMutation = useCallback(
    (task: () => PromiseLike<{ error: { message: string } | null }>) => {
      if (currentSnapshot.authStatus !== "authenticated") return;
      void Promise.resolve(task()).then(({ error }) => {
        if (error) {
          showToast("Error al sincronizar", error.message, "orange");
        }
      });
    },
    [showToast]
  );

  useEffect(() => {
    if (authBootstrapped) return;
    authBootstrapped = true;

    const params = new URLSearchParams(window.location.search);
    const authErr = params.get("auth_error");
    if (authErr) {
      params.delete("auth_error");
      const cleanUrl = `${window.location.pathname}${
        params.toString() ? `?${params.toString()}` : ""
      }`;
      window.history.replaceState({}, "", cleanUrl);
    }

    if (!isSupabaseConfigured()) {
      const local = readCachedState(LOCAL_STORAGE_KEY) ?? INITIAL_STATE;
      const done = safeGetStorage(ONBOARDING_DONE_KEY) === "1";
      setSnapshot({
        state: local,
        authStatus: done ? "local" : "onboarding",
        authReturnTo: done ? "local" : "onboarding",
        activeUserId: null,
      });
      return;
    }

    const supabase = createClient();

    const loadAuthenticatedUser = async (sessionUser: User) => {
      safeSetStorage(ONBOARDING_DONE_KEY, "1");
      const cached = readCachedState(cacheKeyForUser(sessionUser.id));
      setSnapshot({
        state: cached ?? {
          account: buildFallbackAccount(sessionUser),
          habits: [],
          entries: [],
        },
        authStatus: "authenticated",
        authReturnTo: "local",
        activeUserId: sessionUser.id,
      });

      const {
        data: { user },
        error: userErr,
      } = await supabase.auth.getUser();

      if (!user) {
        if (
          userErr &&
          (userErr.status === 401 ||
            userErr.status === 403 ||
            userErr.name === "AuthSessionMissingError")
        ) {
          const local = readCachedState(LOCAL_STORAGE_KEY) ?? INITIAL_STATE;
          setSnapshot({
            state: local,
            authStatus: "local",
            authReturnTo: "local",
            activeUserId: null,
          });
        }
        return;
      }

      try {
        let cloudState = await fetchUserStateFromSupabase(supabase, user);
        const localGuest = readCachedState(LOCAL_STORAGE_KEY);
        if (
          cloudState.habits.length === 0 &&
          localGuest &&
          localGuest.habits.length > 0
        ) {
          await migrateLocalStateToSupabase(supabase, user.id, localGuest);
          safeRemoveStorage(LOCAL_STORAGE_KEY);
          cloudState = await fetchUserStateFromSupabase(supabase, user);
          showToast(
            "Hábitos sincronizados",
            "Guardamos tus hábitos locales en tu cuenta",
            "green"
          );
        }
        setSnapshot({
          state: cloudState,
          authStatus: "authenticated",
          authReturnTo: "local",
          activeUserId: user.id,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "No se pudo sincronizar tu cuenta";
        showToast("Modo sin conexión", message, "orange");
      }
    };

    const resolveFallbackScreen = () => {
      const done = safeGetStorage(ONBOARDING_DONE_KEY) === "1";
      const local = readCachedState(LOCAL_STORAGE_KEY) ?? INITIAL_STATE;
      setSnapshot({
        state: local,
        authStatus: done ? "local" : "onboarding",
        authReturnTo: done ? "local" : "onboarding",
        activeUserId: null,
      });
      if (authErr) {
        showToast(
          "No se pudo iniciar sesión",
          "Revisa los permisos o vuelve a intentarlo.",
          "orange"
        );
      }
    };

    void supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        await loadAuthenticatedUser(session.user);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await loadAuthenticatedUser(user);
      } else {
        resolveFallbackScreen();
      }
    });

    supabase.auth.onAuthStateChange((event, session) => {
      if (
        (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") &&
        session?.user
      ) {
        if (
          currentSnapshot.activeUserId !== session.user.id ||
          currentSnapshot.authStatus !== "authenticated"
        ) {
          void loadAuthenticatedUser(session.user);
        }
      } else if (event === "SIGNED_OUT") {
        safeSetStorage(ONBOARDING_DONE_KEY, "1");
        setSnapshot({
          state: INITIAL_STATE,
          authStatus: "auth",
          authReturnTo: "local",
          activeUserId: null,
        });
      }
    });
  }, [showToast]);

  const signInWithGoogle = useCallback(async (): Promise<string | null> => {
    if (!isSupabaseConfigured()) {
      return "Falta configurar las variables de Supabase.";
    }
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    return error ? mapAuthError(error.message) : null;
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      if (!isSupabaseConfigured()) {
        return "Falta configurar las variables de Supabase.";
      }
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return error ? mapAuthError(error.message) : null;
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      password: string,
      name: string
    ): Promise<{ error: string | null; needsConfirmation: boolean }> => {
      if (!isSupabaseConfigured()) {
        return {
          error: "Falta configurar las variables de Supabase.",
          needsConfirmation: false,
        };
      }
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: name ? { full_name: name } : undefined,
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
        },
      });
      if (error) {
        return { error: mapAuthError(error.message), needsConfirmation: false };
      }
      return {
        error: null,
        needsConfirmation: !data.session,
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    safeSetStorage(ONBOARDING_DONE_KEY, "1");
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setSnapshot({
      state: INITIAL_STATE,
      authStatus: "auth",
      authReturnTo: "local",
      activeUserId: null,
    });
    showToast("Sesión cerrada", "Vuelve cuando quieras", "dark");
  }, [showToast]);

  const finishOnboardingLocal = useCallback(() => {
    safeSetStorage(ONBOARDING_DONE_KEY, "1");
    const local = readCachedState(LOCAL_STORAGE_KEY) ?? INITIAL_STATE;
    setSnapshot({
      state: local,
      authStatus: "local",
      authReturnTo: "local",
      activeUserId: null,
    });
  }, []);

  const continueAsLocalGuest = useCallback(() => {
    finishOnboardingLocal();
  }, [finishOnboardingLocal]);

  const openAuthScreen = useCallback((from?: "onboarding" | "local") => {
    const returnTo =
      from ?? (safeGetStorage(ONBOARDING_DONE_KEY) === "1" ? "local" : "onboarding");
    setSnapshot({
      ...currentSnapshot,
      authStatus: "auth",
      authReturnTo: returnTo,
    });
  }, []);

  const closeAuthScreen = useCallback(() => {
    const returnTo = currentSnapshot.authReturnTo;
    const local = readCachedState(LOCAL_STORAGE_KEY) ?? INITIAL_STATE;
    setSnapshot({
      ...currentSnapshot,
      state: returnTo === "local" ? local : INITIAL_STATE,
      authStatus: returnTo,
    });
  }, []);

  // CRUD de Hábitos
  const addHabit = useCallback(
    (input: {
      title: string;
      emoji: string;
      slot: TimeSlot;
      estimatedMinutes: number;
      minimumMinutes: number;
      initialGoalText?: string;
    }) => {
      const userId = currentSnapshot.state.account.userId;
      const habitId = createEntityId("h");
      const initialGoal: HabitGoal | null = input.initialGoalText?.trim()
        ? {
            id: createEntityId("g"),
            text: input.initialGoalText.trim(),
            targetLabel: "Hoy",
            completed: false,
            source: "manual",
            createdDay: currentSnapshot.state.account.dayNumber,
          }
        : null;

      const created: Habit = {
        id: habitId,
        userId,
        title: input.title.trim(),
        emoji: input.emoji,
        slot: input.slot,
        estimatedMinutes: Math.max(5, input.estimatedMinutes),
        minimumMinutes: Math.max(1, input.minimumMinutes),
        streak: 0,
        bestStreak: 0,
        totalMinutes: 0,
        completedToday: false,
        todayMinutes: 0,
        todayWasRescue: false,
        history: Array.from({ length: 14 }, () => false),
        goals: initialGoal ? [initialGoal] : [],
      };

      writeStore((prev) => ({
        ...prev,
        habits: [created, ...prev.habits],
      }));

      if (currentSnapshot.authStatus === "authenticated") {
        const supabase = createClient();
        runCloudMutation(async () => {
          const { error: habitErr } = await supabase.from("habits").insert({
            id: created.id,
            user_id: userId,
            title: created.title,
            emoji: created.emoji,
            slot: created.slot,
            estimated_minutes: created.estimatedMinutes,
            minimum_minutes: created.minimumMinutes,
            streak: created.streak,
            best_streak: created.bestStreak,
            total_minutes: created.totalMinutes,
            completed_today: created.completedToday,
            today_minutes: created.todayMinutes,
            today_was_rescue: created.todayWasRescue,
            history: created.history,
          });
          if (habitErr || !initialGoal) return { error: habitErr };
          return await supabase.from("habit_goals").insert({
            id: initialGoal.id,
            habit_id: created.id,
            user_id: userId,
            text: initialGoal.text,
            target_label: initialGoal.targetLabel,
            completed: initialGoal.completed,
            source: initialGoal.source,
            created_day: initialGoal.createdDay,
          });
        });
      }

      showToast(
        "Hábito creado",
        `${created.emoji} ${created.title} (${created.estimatedMinutes} min)`,
        "green"
      );
      return created.id;
    },
    [runCloudMutation, showToast]
  );

  const updateHabit = useCallback(
    (
      habitId: string,
      patch: Partial<
        Pick<
          Habit,
          "title" | "emoji" | "slot" | "estimatedMinutes" | "minimumMinutes"
        >
      >
    ) => {
      writeStore((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId ? { ...h, ...patch } : h
        ),
      }));

      if (currentSnapshot.authStatus === "authenticated") {
        const supabase = createClient();
        const dbPatch: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.emoji !== undefined) dbPatch.emoji = patch.emoji;
        if (patch.slot !== undefined) dbPatch.slot = patch.slot;
        if (patch.estimatedMinutes !== undefined)
          dbPatch.estimated_minutes = patch.estimatedMinutes;
        if (patch.minimumMinutes !== undefined)
          dbPatch.minimum_minutes = patch.minimumMinutes;
        runCloudMutation(() =>
          supabase.from("habits").update(dbPatch).eq("id", habitId)
        );
      }

      showToast("Hábito actualizado", "Cambios guardados", "dark");
    },
    [runCloudMutation, showToast]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      writeStore((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        entries: prev.entries.filter((e) => e.habitId !== habitId),
      }));

      if (currentSnapshot.authStatus === "authenticated") {
        const supabase = createClient();
        runCloudMutation(() =>
          supabase.from("habits").delete().eq("id", habitId)
        );
      }

      showToast("Hábito eliminado", "Se limpiaron sus registros", "dark");
    },
    [runCloudMutation, showToast]
  );

  // Registro de cumplimiento diario con tiempo dedicado
  const logHabitTime = useCallback(
    (habitId: string, minutes: number, isRescue = false) => {
      const safeMins = Math.max(1, Math.round(minutes));
      let updatedHabit: Habit | null = null;

      writeStore((prev) => {
        const target = prev.habits.find((h) => h.id === habitId);
        if (!target) return prev;

        const firstTimeToday = !target.completedToday;
        const nextStreak = firstTimeToday ? target.streak + 1 : target.streak;
        const nextHistory = [...target.history];
        nextHistory[nextHistory.length - 1] = true;

        updatedHabit = {
          ...target,
          completedToday: true,
          todayMinutes: target.todayMinutes + safeMins,
          todayWasRescue: firstTimeToday ? isRescue : target.todayWasRescue,
          totalMinutes: target.totalMinutes + safeMins,
          streak: nextStreak,
          bestStreak: Math.max(target.bestStreak, nextStreak),
          history: nextHistory,
        };

        showToast(
          isRescue ? "Rescate mínimo guardado" : "Cumplimiento registrado",
          `${target.emoji} +${safeMins} min · Racha ${nextStreak}d`,
          "green"
        );

        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === habitId && updatedHabit ? updatedHabit : h
          ),
        };
      });

      if (updatedHabit && currentSnapshot.authStatus === "authenticated") {
        const h: Habit = updatedHabit;
        const supabase = createClient();
        runCloudMutation(() =>
          supabase
            .from("habits")
            .update({
              completed_today: h.completedToday,
              today_minutes: h.todayMinutes,
              today_was_rescue: h.todayWasRescue,
              total_minutes: h.totalMinutes,
              streak: h.streak,
              best_streak: h.bestStreak,
              history: h.history,
              updated_at: new Date().toISOString(),
            })
            .eq("id", habitId)
        );
      }
    },
    [runCloudMutation, showToast]
  );

  const undoHabitToday = useCallback(
    (habitId: string) => {
      let updatedHabit: Habit | null = null;

      writeStore((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== habitId || !h.completedToday) return h;
          const nextHistory = [...h.history];
          nextHistory[nextHistory.length - 1] = false;
          updatedHabit = {
            ...h,
            completedToday: false,
            totalMinutes: Math.max(0, h.totalMinutes - h.todayMinutes),
            todayMinutes: 0,
            todayWasRescue: false,
            streak: Math.max(0, h.streak - 1),
            history: nextHistory,
          };
          return updatedHabit;
        }),
      }));

      if (updatedHabit && currentSnapshot.authStatus === "authenticated") {
        const h: Habit = updatedHabit;
        const supabase = createClient();
        runCloudMutation(() =>
          supabase
            .from("habits")
            .update({
              completed_today: false,
              total_minutes: h.totalMinutes,
              today_minutes: 0,
              today_was_rescue: false,
              streak: h.streak,
              history: h.history,
              updated_at: new Date().toISOString(),
            })
            .eq("id", habitId)
        );
      }
    },
    [runCloudMutation]
  );

  // Metas autoimpuestas dentro del hábito
  const addGoal = useCallback(
    (habitId: string, text: string, targetLabel = "Hoy") => {
      if (!text.trim()) return;
      let createdGoal: HabitGoal | null = null;
      const userId = currentSnapshot.state.account.userId;

      writeStore((prev) => {
        createdGoal = {
          id: createEntityId("g"),
          text: text.trim(),
          targetLabel: targetLabel.trim() || "Hoy",
          completed: false,
          source: "manual",
          createdDay: prev.account.dayNumber,
        };
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === habitId && createdGoal
              ? { ...h, goals: [createdGoal, ...h.goals] }
              : h
          ),
        };
      });

      if (createdGoal && currentSnapshot.authStatus === "authenticated") {
        const g: HabitGoal = createdGoal;
        const supabase = createClient();
        runCloudMutation(() =>
          supabase.from("habit_goals").insert({
            id: g.id,
            habit_id: habitId,
            user_id: userId,
            text: g.text,
            target_label: g.targetLabel,
            completed: g.completed,
            source: g.source,
            created_day: g.createdDay,
          })
        );
      }

      showToast("Meta añadida", text.trim(), "orange");
    },
    [runCloudMutation, showToast]
  );

  const toggleGoal = useCallback(
    (habitId: string, goalId: string) => {
      let nextCompleted: boolean | null = null;

      writeStore((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id !== habitId
            ? h
            : {
                ...h,
                goals: h.goals.map((g) => {
                  if (g.id !== goalId) return g;
                  nextCompleted = !g.completed;
                  return { ...g, completed: nextCompleted };
                }),
              }
        ),
      }));

      if (
        nextCompleted !== null &&
        currentSnapshot.authStatus === "authenticated"
      ) {
        const completed = nextCompleted;
        const supabase = createClient();
        runCloudMutation(() =>
          supabase
            .from("habit_goals")
            .update({ completed })
            .eq("id", goalId)
        );
      }
    },
    [runCloudMutation]
  );

  const deleteGoal = useCallback(
    (habitId: string, goalId: string) => {
      writeStore((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id !== habitId
            ? h
            : { ...h, goals: h.goals.filter((g) => g.id !== goalId) }
        ),
      }));

      if (currentSnapshot.authStatus === "authenticated") {
        const supabase = createClient();
        runCloudMutation(() =>
          supabase.from("habit_goals").delete().eq("id", goalId)
        );
      }
    },
    [runCloudMutation]
  );

  // Apuntes libres y Notas negativas (desánimo)
  const addEntry = useCallback(
    (input: {
      habitId: string;
      kind: EntryKind;
      content: string;
      minutesSpent?: number;
      reviewEnabled?: boolean;
    }) => {
      if (!input.content.trim()) return;
      const tags = extractHashtags(input.content);
      const enableReview = input.kind === "note" && Boolean(input.reviewEnabled);
      const userId = currentSnapshot.state.account.userId;
      let createdEntry: HabitEntry | null = null;

      writeStore((prev) => {
        createdEntry = {
          id: createEntityId("e"),
          habitId: input.habitId,
          dayNumber: prev.account.dayNumber,
          dateLabel: `Día ${prev.account.dayNumber}`,
          kind: input.kind,
          content: input.content.trim(),
          tags,
          minutesSpent: Math.max(0, input.minutesSpent ?? 0),
          reviewEnabled: enableReview,
          reviewStage: 0,
          nextReviewDay: enableReview ? prev.account.dayNumber : null,
          lastReviewedDay: null,
        };

        return {
          ...prev,
          entries: [createdEntry, ...prev.entries],
        };
      });

      if (createdEntry && currentSnapshot.authStatus === "authenticated") {
        const e: HabitEntry = createdEntry;
        const supabase = createClient();
        runCloudMutation(() =>
          supabase.from("habit_entries").insert({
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
            last_reviewed_day: e.lastReviewedDay,
          })
        );
      }

      showToast(
        input.kind === "negative"
          ? "Nota de ánimo registrada"
          : enableReview
          ? "Apunte guardado + Repaso activo"
          : "Apunte guardado",
        input.kind === "negative"
          ? "Registrar los días difíciles también cuenta"
          : enableReview
          ? "Saldrá cada día en Repaso hasta que lo quites"
          : "Disponible en tu biblioteca",
        input.kind === "negative" ? "violet" : "green"
      );
    },
    [runCloudMutation, showToast]
  );

  const deleteEntry = useCallback(
    (entryId: string) => {
      writeStore((prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => e.id !== entryId),
      }));

      if (currentSnapshot.authStatus === "authenticated") {
        const supabase = createClient();
        runCloudMutation(() =>
          supabase.from("habit_entries").delete().eq("id", entryId)
        );
      }
    },
    [runCloudMutation]
  );

  const toggleEntryReview = useCallback(
    (entryId: string, enabled?: boolean) => {
      let nextEnabled = true;
      let nextEntry: HabitEntry | null = null;

      writeStore((prev) => {
        const nextEntries = prev.entries.map((entry) => {
          if (entry.id !== entryId) return entry;
          nextEnabled = enabled ?? !entry.reviewEnabled;
          nextEntry = {
            ...entry,
            reviewEnabled: nextEnabled,
            nextReviewDay: nextEnabled ? prev.account.dayNumber : null,
            lastReviewedDay: nextEnabled
              ? null
              : entry.lastReviewedDay ?? null,
          };
          return nextEntry;
        });

        return {
          ...prev,
          entries: nextEntries,
        };
      });

      if (nextEntry && currentSnapshot.authStatus === "authenticated") {
        const updated: HabitEntry = nextEntry;
        const supabase = createClient();
        runCloudMutation(() =>
          supabase
            .from("habit_entries")
            .update({
              review_enabled: updated.reviewEnabled,
              next_review_day: updated.nextReviewDay,
              last_reviewed_day: updated.lastReviewedDay ?? null,
            })
            .eq("id", entryId)
        );
      }

      showToast(
        nextEnabled ? "Marcado para repasar" : "Quitado de repaso",
        nextEnabled
          ? "Aparecerá todos los días en Repaso"
          : "Ya no aparecerá como repaso diario",
        nextEnabled ? "green" : "dark"
      );
    },
    [runCloudMutation, showToast]
  );

  const toggleEntryReviewedToday = useCallback(
    (entryId: string) => {
      let markedToday = false;
      let nextDayValue: number | null = null;

      writeStore((prev) => {
        const nextEntries = prev.entries.map((entry) => {
          if (entry.id !== entryId) return entry;
          const alreadyToday = entry.lastReviewedDay === prev.account.dayNumber;
          markedToday = !alreadyToday;
          nextDayValue = alreadyToday ? null : prev.account.dayNumber;
          return {
            ...entry,
            lastReviewedDay: nextDayValue,
          };
        });

        return {
          ...prev,
          entries: nextEntries,
        };
      });

      if (currentSnapshot.authStatus === "authenticated") {
        const supabase = createClient();
        runCloudMutation(() =>
          supabase
            .from("habit_entries")
            .update({ last_reviewed_day: nextDayValue })
            .eq("id", entryId)
        );
      }

      showToast(
        markedToday ? "Repasado hoy" : "Pendiente de repaso hoy",
        markedToday
          ? "Volverá a mostrarse mañana mientras siga activo"
          : "Listo para repasar",
        markedToday ? "green" : "dark"
      );
    },
    [runCloudMutation, showToast]
  );

  const updateAccount = useCallback(
    (patch: Partial<Pick<UserAccount, "name" | "handle" | "email">>) => {
      const userId = currentSnapshot.state.account.userId;
      writeStore((prev) => ({
        ...prev,
        account: { ...prev.account, ...patch },
      }));

      if (currentSnapshot.authStatus === "authenticated") {
        const supabase = createClient();
        runCloudMutation(() =>
          supabase
            .from("profiles")
            .update({
              name: patch.name,
              handle: patch.handle,
              updated_at: new Date().toISOString(),
            })
            .eq("id", userId)
        );
      }

      showToast("Perfil actualizado", "Listo para tu espacio", "dark");
    },
    [runCloudMutation, showToast]
  );

  const simulateNextDay = useCallback(() => {
    let nextStateSnapshot: ExplotateState | null = null;

    writeStore((prev) => {
      const nextDay = prev.account.dayNumber + 1;
      const nextHabits = prev.habits.map((h) => {
        const nextStreak = h.completedToday ? h.streak : 0;
        const nextHistory = [...h.history.slice(1), false];
        return {
          ...h,
          streak: nextStreak,
          completedToday: false,
          todayMinutes: 0,
          todayWasRescue: false,
          history: nextHistory,
          goals: h.goals.map((g) =>
            g.targetLabel === "Diaria" ? { ...g, completed: false } : g
          ),
        };
      });

      const dailyGoalsCount = nextHabits.reduce(
        (sum, h) =>
          sum +
          h.goals.filter(
            (g) => g.targetLabel === "Hoy" || g.targetLabel === "Diaria"
          ).length,
        0
      );

      showToast(
        `Día ${nextDay} iniciado`,
        dailyGoalsCount > 0
          ? `${dailyGoalsCount} meta${dailyGoalsCount === 1 ? "" : "s"} diaria${dailyGoalsCount === 1 ? "" : "s"} lista${dailyGoalsCount === 1 ? "" : "s"} en Hoy`
          : "Organiza tus franjas de Mañana, Tarde y Noche",
        "orange"
      );

      nextStateSnapshot = {
        ...prev,
        account: {
          ...prev.account,
          dayNumber: nextDay,
        },
        habits: nextHabits,
      };
      return nextStateSnapshot;
    });

    if (nextStateSnapshot && currentSnapshot.authStatus === "authenticated") {
      const next: ExplotateState = nextStateSnapshot;
      const supabase = createClient();
      const userId = next.account.userId;
      runCloudMutation(async () => {
        const { error: profErr } = await supabase
          .from("profiles")
          .update({
            day_number: next.account.dayNumber,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId);
        if (profErr) return { error: profErr };

        for (const h of next.habits) {
          const { error: habErr } = await supabase
            .from("habits")
            .update({
              streak: h.streak,
              completed_today: false,
              today_minutes: 0,
              today_was_rescue: false,
              history: h.history,
              updated_at: new Date().toISOString(),
            })
            .eq("id", h.id);
          if (habErr) return { error: habErr };

          const dailyIds = h.goals
            .filter((g) => g.targetLabel === "Diaria")
            .map((g) => g.id);
          if (dailyIds.length > 0) {
            const { error: goalErr } = await supabase
              .from("habit_goals")
              .update({ completed: false })
              .in("id", dailyIds);
            if (goalErr) return { error: goalErr };
          }
        }
        return { error: null };
      });
    }
  }, [runCloudMutation, showToast]);

  const resetDemo = useCallback(() => {
    const userId = currentSnapshot.state.account.userId;
    if (currentSnapshot.authStatus === "authenticated") {
      writeStore((prev) => ({
        account: { ...prev.account, dayNumber: 1 },
        habits: [],
        entries: [],
      }));
      const supabase = createClient();
      runCloudMutation(async () => {
        const { error: delErr } = await supabase
          .from("habits")
          .delete()
          .eq("user_id", userId);
        if (delErr) return { error: delErr };
        return await supabase
          .from("profiles")
          .update({ day_number: 1, updated_at: new Date().toISOString() })
          .eq("id", userId);
      });
      showToast("Cuenta vaciada", "Tus hábitos y notas fueron eliminados", "dark");
      return;
    }

    try {
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // ignore
    }
    setSnapshot({
      ...currentSnapshot,
      state: INITIAL_STATE,
    });
    showToast("Datos reiniciados", "Tu espacio local volvió a quedar en blanco", "dark");
  }, [runCloudMutation, showToast]);

  return {
    state: snapshot.state,
    authStatus: snapshot.authStatus,
    hydrated,
    toast,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    finishOnboardingLocal,
    continueAsLocalGuest,
    openAuthScreen,
    closeAuthScreen,
    addHabit,
    updateHabit,
    deleteHabit,
    logHabitTime,
    undoHabitToday,
    addGoal,
    toggleGoal,
    deleteGoal,
    addEntry,
    deleteEntry,
    toggleEntryReview,
    toggleEntryReviewedToday,
    updateAccount,
    simulateNextDay,
    resetDemo,
  };
}
