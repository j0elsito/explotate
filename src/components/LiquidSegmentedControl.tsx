"use client";

import React, { useLayoutEffect, useRef, useState } from "react";

interface SegmentOption<T extends string> {
  id: T;
  label: string;
}

interface LiquidSegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Control segmentado Liquid Glass con píldora deslizante elástica.
 */
export function LiquidSegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: LiquidSegmentedControlProps<T>) {
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [rect, setRect] = useState<{ left: number; width: number }>({
    left: 4,
    width: 80,
  });

  useLayoutEffect(() => {
    const el = btnRefs.current[value];
    if (!el) return;
    setRect({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, options.length]);

  return (
    <div className="glass-recessed relative flex w-full items-center rounded-full p-1">
      <div
        aria-hidden="true"
        className="btn-liquid-accent pointer-events-none absolute top-1 bottom-1 rounded-full"
        style={{
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          transition:
            "left 320ms cubic-bezier(0.34, 1.38, 0.64, 1), width 320ms cubic-bezier(0.34, 1.38, 0.64, 1)",
        }}
      />
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[opt.id] = el;
            }}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`relative z-10 flex-1 rounded-full py-1.5 text-[11px] transition-colors duration-200 ${
              active
                ? "font-bold text-white"
                : "font-semibold text-[#94A3B8] hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
