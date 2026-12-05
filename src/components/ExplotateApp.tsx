"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  CalendarCheck,
  Layers,
  Plus,
  User,
  Zap,
} from "lucide-react";
import { AccountTab } from "@/components/AccountTab";
import { AuthScreen } from "@/components/AuthScreen";
import { HabitDetailView } from "@/components/HabitDetailView";
import { HabitFormModal } from "@/components/HabitFormModal";
import { HabitsTab } from "@/components/HabitsTab";
import { LiquidNavDock, LiquidNavTab } from "@/components/LiquidNavDock";
import { ReviewTab } from "@/components/ReviewTab";
import { TodayTab } from "@/components/TodayTab";
import { WelcomeSlides } from "@/components/WelcomeSlides";
import { useExplotateStore } from "@/hooks/useExplotateStore";

type TabId = "hoy" | "repaso" | "habitos" | "cuenta";

const TABS: LiquidNavTab<TabId>[] = [
  { id: "hoy", label: "Hoy", icon: CalendarCheck },
  { id: "repaso", label: "Repaso", icon: BookOpenCheck },
  { id: "habitos", label: "Hábitos", icon: Layers },
  { id: "cuenta", label: "Cuenta", icon: User },
];

export function ExplotateApp() {
  const [activeTab, setActiveTab] = useState<TabId>("hoy");
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);

  const {
    state,
    authStatus,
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
  } = useExplotateStore();

  const selectedHabit = useMemo(
    () => state.habits.find((h) => h.id === selectedHabitId) ?? null,
    [selectedHabitId, state.habits]
  );

  const selectedHabitEntries = useMemo(
    () =>
      selectedHabit
        ? state.entries.filter((e) => e.habitId === selectedHabit.id)
        : [],
    [selectedHabit, state.entries]
  );

  const toastStyleMap = {
    dark: "btn-liquid-glass text-white",
    orange: "btn-liquid-accent",
    violet:
      "border border-[#A78BFA]/40 bg-[#1B1530]/90 text-[#EDE9FE] backdrop-blur-xl shadow-[0_12px_30px_rgba(139,92,246,0.35)]",
    green: "btn-liquid-accent",
  };

  const openHabitDetail = (habitId: string) => {
    setSelectedHabitId(habitId);
    mainRef.current?.scrollTo({ top: 0, behavior: "instant" });
  };

  if (hydrated && authStatus === "onboarding") {
    return (
      <>
        <WelcomeSlides
          onStartLocal={finishOnboardingLocal}
          onOpenAuth={() => openAuthScreen("onboarding")}
        />
        {toast && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
            <div
              className={`animate-liquid-pop w-full max-w-[388px] rounded-2xl px-4 py-3 ${
                toastStyleMap[toast.tone]
              }`}
            >
              <p className="text-sm font-bold leading-tight">{toast.title}</p>
              <p className="mt-0.5 text-xs font-medium opacity-85">
                {toast.subtitle}
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  if (hydrated && authStatus === "auth") {
    return (
      <>
        <AuthScreen
          onGoogleSignIn={signInWithGoogle}
          onEmailSignIn={signInWithEmail}
          onEmailSignUp={signUpWithEmail}
          onContinueLocal={continueAsLocalGuest}
          onBack={closeAuthScreen}
        />
        {toast && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
            <div
              className={`animate-liquid-pop w-full max-w-[388px] rounded-2xl px-4 py-3 ${
                toastStyleMap[toast.tone]
              }`}
            >
              <p className="text-sm font-bold leading-tight">{toast.title}</p>
              <p className="mt-0.5 text-xs font-medium opacity-85">
                {toast.subtitle}
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex min-h-dvh w-full justify-center overflow-x-hidden bg-[#050608] sm:py-5">
      <div className="bg-liquid-canvas relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden sm:h-[852px] sm:rounded-[44px] sm:border sm:border-white/15 sm:shadow-[0_32px_90px_rgba(0,0,0,0.9),0_0_60px_rgba(168,85,247,0.14)]">
        {/* Header Liquid Glass */}
        <header className="z-30 flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#0B0D12]/70 px-4 py-3 backdrop-blur-2xl">
          <div className="flex items-center gap-2.5">
            <div className="btn-liquid-accent flex h-9 w-9 items-center justify-center rounded-xl">
              <Zap className="h-4.5 w-4.5 fill-white text-white" />
            </div>
            <div>
              <h1 className="font-display text-[19px] font-bold leading-none text-white">
                Explotate
              </h1>
              <span className="text-[11px] font-medium text-[#94A3B8]">
                {state.account.name} · Día {state.account.dayNumber}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!selectedHabit && (activeTab === "hoy" || activeTab === "habitos") && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                aria-label="Nuevo hábito"
                title="Nuevo hábito"
                className="btn-liquid btn-liquid-glass flex h-8 w-8 items-center justify-center rounded-full text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Toast flotante Liquid Glass encima del dock */}
        {toast && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-50 flex justify-center px-4">
            <div
              className={`animate-liquid-pop w-full max-w-[388px] rounded-2xl px-4 py-3 ${
                toastStyleMap[toast.tone]
              }`}
            >
              <p className="text-sm font-bold leading-tight">{toast.title}</p>
              <p className="mt-0.5 text-xs font-medium opacity-85">
                {toast.subtitle}
              </p>
            </div>
          </div>
        )}

        {/* Contenido Principal */}
        <main
          ref={mainRef}
          tabIndex={0}
          className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden px-4 pt-4 pb-6 focus:outline-none"
        >
          {!hydrated || authStatus === "loading" ? (
            <div className="space-y-3">
              <div className="glass-card h-24 animate-pulse rounded-[22px]" />
              <div className="glass-card h-36 animate-pulse rounded-[22px]" />
            </div>
          ) : selectedHabit ? (
            <div key={selectedHabit.id} className="animate-liquid-pop">
              <HabitDetailView
                habit={selectedHabit}
                entries={selectedHabitEntries}
                onBack={() => setSelectedHabitId(null)}
                onUpdateHabit={updateHabit}
                onDeleteHabit={deleteHabit}
                onLogTime={logHabitTime}
                onUndoToday={undoHabitToday}
                onAddGoal={addGoal}
                onToggleGoal={toggleGoal}
                onDeleteGoal={deleteGoal}
                onAddEntry={addEntry}
                onDeleteEntry={deleteEntry}
                onToggleEntryReview={toggleEntryReview}
              />
            </div>
          ) : (
            <div key={activeTab} className="animate-liquid-pop">
              {activeTab === "hoy" && (
                <TodayTab
                  habits={state.habits}
                  onOpenHabit={openHabitDetail}
                  onOpenCreateHabit={() => setShowCreateModal(true)}
                  onToggleGoal={toggleGoal}
                />
              )}
              {activeTab === "repaso" && (
                <ReviewTab
                  dayNumber={state.account.dayNumber}
                  habits={state.habits}
                  entries={state.entries}
                  onToggleReview={toggleEntryReview}
                  onToggleReviewedToday={toggleEntryReviewedToday}
                  onDeleteEntry={deleteEntry}
                  onOpenHabit={openHabitDetail}
                />
              )}
              {activeTab === "habitos" && (
                <HabitsTab
                  habits={state.habits}
                  onOpenHabit={openHabitDetail}
                  onCreateHabit={addHabit}
                  onUpdateHabit={updateHabit}
                  onDeleteHabit={deleteHabit}
                />
              )}
              {activeTab === "cuenta" && (
                <AccountTab
                  state={state}
                  onUpdateAccount={updateAccount}
                  onSimulateNextDay={simulateNextDay}
                  onResetDemo={resetDemo}
                  onSignOut={signOut}
                  onOpenAuth={() => openAuthScreen("local")}
                />
              )}
            </div>
          )}
        </main>

        {/* Barra Inferior Gooey Liquid Glass */}
        <LiquidNavDock
          tabs={TABS}
          activeId={selectedHabit ? null : activeTab}
          onSelect={(id) => {
            setSelectedHabitId(null);
            setActiveTab(id);
            mainRef.current?.scrollTo({ top: 0, behavior: "instant" });
          }}
        />

        {showCreateModal && (
          <HabitFormModal
            onClose={() => setShowCreateModal(false)}
            onSubmit={addHabit}
          />
        )}
      </div>
    </div>
  );
}
