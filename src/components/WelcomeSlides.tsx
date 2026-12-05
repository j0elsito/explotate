"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck,
  Clock,
  Cloud,
  Flame,
  LogIn,
  Target,
  Zap,
} from "lucide-react";
import { DottedWaveBg } from "@/components/DottedWaveBg";

interface WelcomeSlidesProps {
  onStartLocal: () => void;
  onOpenAuth: () => void;
}

const SLIDES = [
  {
    id: "hoy",
    badge: "1 · Enfoque diario",
    title: "Tu día claro, sin ruido visual",
    description:
      "Organiza tus hábitos en Mañana, Tarde y Noche y marca tus metas diarias con un toque desde el inicio.",
    highlights: ["Checks rápidos de metas diarias", "Franjas flexibles sin presión"],
  },
  {
    id: "habito",
    badge: "2 · Constancia real",
    title: "Mide tu tiempo y rescata el día",
    description:
      "Cada hábito tiene su propio espacio con cronómetro en vivo, versión mínima anti-pereza y bitácora libre con #etiquetas.",
    highlights: ["Rescate mínimo cuando falten ganas", "Notas libres y registro de ánimo"],
  },
  {
    id: "repaso",
    badge: "3 · Memoria y nube",
    title: "Repaso diario que no se pierde",
    description:
      "Las notas que marques para repasar aparecen cada día hasta que decidas quitarlas. Úsalo aquí o sincroniza con tu cuenta.",
    highlights: ["Google o correo para tu cuenta", "Modo local inmediato si prefieres"],
  },
] as const;

export function WelcomeSlides({ onStartLocal, onOpenAuth }: WelcomeSlidesProps) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const current = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = endX - touchStartX.current;
    touchStartX.current = null;
    if (diff < -40 && index < SLIDES.length - 1) {
      setIndex((i) => i + 1);
    } else if (diff > 40 && index > 0) {
      setIndex((i) => i - 1);
    }
  };

  return (
    <div className="flex min-h-dvh w-full justify-center overflow-x-hidden bg-[#050608] sm:py-5">
      <div className="bg-liquid-canvas relative flex min-h-dvh w-full max-w-[430px] flex-col justify-between overflow-hidden px-5 py-6 sm:min-h-[852px] sm:rounded-[44px] sm:border sm:border-white/15 sm:shadow-[0_32px_90px_rgba(0,0,0,0.9),0_0_60px_rgba(168,85,247,0.14)]">
        {/* Top brand + Saltar */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="btn-liquid-accent flex h-9 w-9 items-center justify-center rounded-xl">
              <Zap className="h-4.5 w-4.5 fill-white text-white" />
            </div>
            <span className="font-display text-lg font-bold text-white">
              Explotate
            </span>
          </div>

          <button
            type="button"
            onClick={onStartLocal}
            className="btn-liquid rounded-full px-3 py-1.5 text-xs font-semibold text-[#94A3B8] hover:bg-white/[0.06] hover:text-white"
          >
            Saltar
          </button>
        </header>

        {/* Tarjeta interactiva del slide */}
        <section
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="my-auto space-y-5 py-4"
        >
          <div className="glass-card relative overflow-hidden rounded-[28px] p-6">
            <DottedWaveBg />

            <div className="relative z-10 space-y-5">
              <div className="flex items-center justify-between">
                <span className="glass-recessed rounded-full px-3 py-1 text-[11px] font-bold text-[#D8B4FE]">
                  {current.badge}
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#94A3B8]">
                  {index + 1}/{SLIDES.length}
                </span>
              </div>

              {/* Ilustración minimalista de íconos Liquid Glass */}
              <div className="flex items-center gap-3 pt-1">
                {index === 0 && (
                  <>
                    <div className="btn-liquid-accent flex h-13 w-13 items-center justify-center rounded-2xl">
                      <CalendarCheck className="h-6 w-6 text-white" />
                    </div>
                    <div className="glass-icon flex h-11 w-11 items-center justify-center rounded-2xl text-[#D8B4FE]">
                      <Target className="h-5 w-5" />
                    </div>
                  </>
                )}
                {index === 1 && (
                  <>
                    <div className="btn-liquid-accent flex h-13 w-13 items-center justify-center rounded-2xl">
                      <Clock className="h-6 w-6 text-white" />
                    </div>
                    <div className="glass-icon flex h-11 w-11 items-center justify-center rounded-2xl text-[#D8B4FE]">
                      <Flame className="h-5 w-5" />
                    </div>
                  </>
                )}
                {index === 2 && (
                  <>
                    <div className="btn-liquid-accent flex h-13 w-13 items-center justify-center rounded-2xl">
                      <BookOpenCheck className="h-6 w-6 text-white" />
                    </div>
                    <div className="glass-icon flex h-11 w-11 items-center justify-center rounded-2xl text-[#38BDF8]">
                      <Cloud className="h-5 w-5" />
                    </div>
                  </>
                )}
              </div>

              <div key={current.id} className="animate-liquid-pop space-y-2.5">
                <h1 className="font-display text-2xl font-bold leading-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]">
                  {current.title}
                </h1>
                <p className="text-sm leading-relaxed text-[#CBD5E1]">
                  {current.description}
                </p>

                <ul className="space-y-1.5 pt-1">
                  {current.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-xs font-semibold text-[#E2E8F0]"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#A855F7]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Indicadores */}
          <div className="flex items-center justify-center gap-2">
            {SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Ir al slide ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === index
                    ? "w-7 bg-[#A855F7] shadow-[0_0_12px_rgba(168,85,247,0.7)]"
                    : "w-2 bg-white/20 hover:bg-white/35"
                }`}
              />
            ))}
          </div>
        </section>

        {/* Acciones inferiores */}
        <footer className="space-y-2.5">
          {isLast ? (
            <>
              <button
                type="button"
                onClick={onStartLocal}
                className="btn-liquid btn-liquid-accent flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold"
              >
                Empezar ahora
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="btn-liquid btn-liquid-glass flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-bold text-white"
              >
                <LogIn className="h-3.5 w-3.5 text-[#D8B4FE]" />
                Iniciar sesión o crear cuenta (Google / Correo)
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
                className="btn-liquid btn-liquid-accent flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold"
              >
                Siguiente
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="w-full py-2 text-center text-xs font-semibold text-[#94A3B8] transition-colors hover:text-white"
              >
                Ya tengo cuenta · Iniciar sesión
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
