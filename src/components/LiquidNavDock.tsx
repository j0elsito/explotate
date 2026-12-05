"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export interface LiquidNavTab<T extends string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface LiquidNavDockProps<T extends string> {
  tabs: LiquidNavTab<T>[];
  activeId: T | null;
  onSelect: (id: T) => void;
}

/**
 * Barra inferior Liquid Glass con efecto metaball/gooey y estiramiento elástico
 * al cambiar de pestaña (inspirado en el video de referencia).
 */
export function LiquidNavDock<T extends string>({
  tabs,
  activeId,
  onSelect,
}: LiquidNavDockProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillRect, setPillRect] = useState<{ left: number; width: number }>({
    left: 6,
    width: 120,
  });
  const [trailRect, setTrailRect] = useState<{ left: number; width: number }>({
    left: 6,
    width: 120,
  });

  const measureActive = useCallback(() => {
    if (!activeId) return;
    const btn = btnRefs.current[activeId];
    if (!btn) return;
    const next = { left: btn.offsetLeft, width: btn.offsetWidth };
    setPillRect(next);
    const t = window.setTimeout(() => {
      setTrailRect(next);
    }, 90);
    return () => window.clearTimeout(t);
  }, [activeId]);

  useLayoutEffect(() => {
    const cleanup = measureActive();
    // Re-medir tras la transición de flex-grow para cuadrar exactamente el ancho expandido
    const settleId = window.setTimeout(() => {
      if (!activeId) return;
      const btn = btnRefs.current[activeId];
      if (!btn) return;
      const settled = { left: btn.offsetLeft, width: btn.offsetWidth };
      setPillRect(settled);
      setTrailRect(settled);
    }, 260);
    return () => {
      cleanup?.();
      window.clearTimeout(settleId);
    };
  }, [activeId, measureActive]);

  useEffect(() => {
    const onResize = () => measureActive();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measureActive]);

  return (
    <nav
      aria-label="Navegación principal"
      className="z-30 shrink-0 bg-gradient-to-t from-[#050608] via-[#050608]/90 to-transparent px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      {/* Filtro SVG Gooey para el puente líquido entre gotas */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="explotate-liquid-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        ref={trackRef}
        className={`liquid-dock-track relative flex h-[62px] w-full items-center rounded-full p-1.5 ${
          activeId ? "gap-1.5" : "justify-between px-3"
        }`}
      >
        {/* Capa Gooey de fondo (gota principal + gota rezagada que crea el cuello líquido) */}
        {activeId && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
            style={{ filter: "url(#explotate-liquid-goo)" }}
          >
            {/* Gota rezagada para efecto viscoso de desprendimiento */}
            <div
              className="absolute top-1.5 bottom-1.5 rounded-full bg-[#8B3DFF]"
              style={{
                left: `${trailRect.left}px`,
                width: `${trailRect.width}px`,
                transition:
                  "left 440ms cubic-bezier(0.22, 1, 0.36, 1), width 440ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
            {/* Gota líder con resorte elástico */}
            <div
              className="absolute top-1.5 bottom-1.5 rounded-full bg-[#A855F7]"
              style={{
                left: `${pillRect.left}px`,
                width: `${pillRect.width}px`,
                transition:
                  "left 340ms cubic-bezier(0.34, 1.38, 0.64, 1), width 340ms cubic-bezier(0.34, 1.38, 0.64, 1)",
              }}
            />
          </div>
        )}

        {/* Capa de brillo luminoso + especular sobre la píldora activa */}
        {activeId && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 bottom-1.5 rounded-full border border-[#E9D5FF]/50 shadow-[0_0_28px_rgba(168,85,247,0.52),inset_0_2px_4px_rgba(255,255,255,0.48),inset_0_-3px_6px_rgba(46,16,101,0.45)]"
            style={{
              left: `${pillRect.left}px`,
              width: `${pillRect.width}px`,
              background:
                "radial-gradient(ellipse at 50% 28%, rgba(216,180,254,0.45) 0%, rgba(168,85,247,0.28) 60%, rgba(109,40,217,0.35) 100%)",
              transition:
                "left 340ms cubic-bezier(0.34, 1.38, 0.64, 1), width 340ms cubic-bezier(0.34, 1.38, 0.64, 1)",
            }}
          />
        )}

        {/* Botones interactivos */}
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeId === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                btnRefs.current[tab.id] = el;
              }}
              type="button"
              onClick={() => onSelect(tab.id)}
              aria-label={tab.label}
              className={`btn-liquid relative z-10 flex h-[48px] items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)] ${
                isActive
                  ? "flex-[2.2] gap-2 px-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                  : "liquid-inactive-circle w-[50px] shrink-0 text-[#94A3B8] hover:text-white"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-transform duration-300 ${
                  isActive ? "scale-105 stroke-[2.4]" : "stroke-[1.9]"
                }`}
              />
              {isActive && (
                <span className="truncate text-[13px] font-bold tracking-tight">
                  {tab.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
