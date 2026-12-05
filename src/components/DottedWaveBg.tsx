"use client";

import React, { useEffect, useRef } from "react";

/**
 * Fondo animado de matriz de puntos blancos con onda fluida (Canvas 2D ligero).
 * Compatible con iOS Safari, Android WebView y escritorio sin requerir WebGPU
 * ni máscaras SVG pesadas.
 */
export function DottedWaveBg() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    const startTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now: number) => {
      if (width > 0 && height > 0) {
        ctx.clearRect(0, 0, width, height);

        const t = reducedMotion ? 1.2 : (now - startTime) * 0.001 * 0.85;
        const spacing = 7;
        const radius = 1.25;
        const cols = Math.ceil(width / spacing);
        const rows = Math.ceil(height / spacing);
        const offsetX = (width - (cols - 1) * spacing) * 0.5;
        const offsetY = (height - (rows - 1) * spacing) * 0.5;

        for (let r = 0; r < rows; r++) {
          const y = offsetY + r * spacing;
          const ny = y / height;

          for (let c = 0; c < cols; c++) {
            const x = offsetX + c * spacing;
            const nx = x / width;

            // Onda diagonal con domain-warp ligero inspirado en Liquid Metal
            const warpX =
              nx * 2.8 + 0.45 * Math.sin(ny * 4.2 + t * 1.15);
            const warpY =
              ny * 2.2 + 0.4 * Math.cos(nx * 3.6 - t * 0.9);
            const band =
              Math.sin((warpX + warpY) * 2.6 - t * 1.35) * 0.5 + 0.5;
            const secondary =
              Math.sin((warpX * 1.4 - warpY * 1.7) * 2.1 + t * 0.9) * 0.5 + 0.5;

            const raw = band * 0.72 + secondary * 0.28;
            const intensity = Math.max(0, Math.min(1, (raw - 0.34) / 0.52));

            if (intensity <= 0.03) continue;

            const alpha = 0.08 + intensity * intensity * 0.62;
            const rCol = Math.round(188 + intensity * 67);
            const gCol = Math.round(212 + intensity * 43);
            const bCol = 255;

            ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, radius * (0.75 + intensity * 0.35), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (!reducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    rafId = window.requestAnimationFrame(drawFrame);

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            if (reducedMotion) drawFrame(performance.now());
          })
        : null;
    if (observer && canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    const onVisibility = () => {
      if (!document.hidden && !reducedMotion) {
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <canvas ref={canvasRef} className="block h-full w-full opacity-95" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#07080D]/80 via-[#07080D]/45 to-transparent" />
    </div>
  );
}
