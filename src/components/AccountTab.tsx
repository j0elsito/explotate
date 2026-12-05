"use client";

import React, { useState } from "react";
import {
  ChevronRight,
  Clock,
  Cloud,
  Download,
  FastForward,
  FileJson,
  FileText,
  LogIn,
  LogOut,
  NotebookPen,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import {
  exportNotesMarkdown,
  formatMinutes,
  triggerDownload,
} from "@/lib/habits";
import { ExplotateState, UserAccount } from "@/types/explotate";

interface AccountTabProps {
  state: ExplotateState;
  onUpdateAccount: (
    patch: Partial<Pick<UserAccount, "name" | "handle" | "email">>
  ) => void;
  onSimulateNextDay: () => void;
  onResetDemo: () => void;
  onSignOut: () => void;
  onOpenAuth: () => void;
}

export function AccountTab({
  state,
  onUpdateAccount,
  onSimulateNextDay,
  onResetDemo,
  onSignOut,
  onOpenAuth,
}: AccountTabProps) {
  const { account } = state;
  const [editing, setEditing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [name, setName] = useState(account.name);
  const [handle, setHandle] = useState(account.handle);

  const totalMinutes = state.habits.reduce((s, h) => s + h.totalMinutes, 0);
  const totalNotes = state.entries.filter((e) => e.kind === "note").length;
  const negativeNotes = state.entries.filter(
    (e) => e.kind === "negative"
  ).length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAccount({
      name: name.trim() || account.name,
      handle: handle.trim() || account.handle,
    });
    setEditing(false);
  };

  const handleExportMarkdown = () => {
    const md = exportNotesMarkdown(state);
    triggerDownload(
      `explotate-respaldo-dia-${account.dayNumber}.md`,
      md,
      "text/markdown;charset=utf-8"
    );
  };

  const handleExportJson = () => {
    triggerDownload(
      `explotate-backup-dia-${account.dayNumber}.json`,
      JSON.stringify(state, null, 2),
      "application/json;charset=utf-8"
    );
  };

  return (
    <div className="space-y-4 pb-6">
      <section className="glass-card rounded-[28px] p-5">
        <div className="flex items-center gap-4">
          <div className="btn-liquid-accent flex h-15 w-15 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold">
            {account.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-white">
              {account.name}
            </h2>
            <p className="text-xs font-semibold text-[#94A3B8]">
              {account.handle} · Día {account.dayNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setName(account.name);
              setHandle(account.handle);
              setEditing((v) => !v);
            }}
            className="btn-liquid btn-liquid-glass rounded-full px-3.5 py-1.5 text-xs font-bold"
          >
            {editing ? "Cerrar" : "Editar"}
          </button>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="mt-4 space-y-2.5 border-t border-white/10 pt-3.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tu nombre"
                className="glass-recessed rounded-2xl px-3 py-2 text-xs font-semibold text-white focus:outline-none"
              />
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@usuario"
                className="glass-recessed rounded-2xl px-3 py-2 text-xs font-semibold text-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="btn-liquid btn-liquid-accent w-full rounded-full py-2.5 text-xs font-bold"
            >
              Guardar perfil
            </button>
          </form>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="glass-recessed rounded-2xl p-2.5 text-center">
            <Clock className="mx-auto h-3.5 w-3.5 text-[#D8B4FE]" />
            <div className="font-mono-num mt-0.5 text-sm font-bold text-white">
              {formatMinutes(totalMinutes)}
            </div>
            <div className="text-[10px] font-semibold text-[#94A3B8]">
              Invertido
            </div>
          </div>
          <div className="glass-recessed rounded-2xl p-2.5 text-center">
            <NotebookPen className="mx-auto h-3.5 w-3.5 text-[#38BDF8]" />
            <div className="font-mono-num mt-0.5 text-sm font-bold text-white">
              {totalNotes}
            </div>
            <div className="text-[10px] font-semibold text-[#94A3B8]">
              Apuntes
            </div>
          </div>
          <div className="glass-recessed rounded-2xl p-2.5 text-center">
            <span className="text-xs">🌧️</span>
            <div className="font-mono-num mt-0.5 text-sm font-bold text-white">
              {negativeNotes}
            </div>
            <div className="text-[10px] font-semibold text-[#94A3B8]">
              Desánimos
            </div>
          </div>
        </div>
      </section>

      <section className="glass-card rounded-[26px] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Download className="h-4 w-4 text-[#D8B4FE]" />
          <h3 className="text-sm font-bold text-white">
            Respaldar apuntes y metas
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-[#94A3B8]">
          Descarga todos tus hábitos, metas y apuntes en Markdown (compatible
          con Obsidian) o JSON completo.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="btn-liquid btn-liquid-accent inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
          >
            <FileText className="h-3.5 w-3.5" /> Exportar .MD
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="btn-liquid btn-liquid-glass inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
          >
            <FileJson className="h-3.5 w-3.5" /> Backup .JSON
          </button>
        </div>
      </section>

      <section className="glass-card rounded-[26px] p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="glass-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#38BDF8]">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-white">
                {account.authMode === "supabase"
                  ? "Cuenta sincronizada"
                  : "Modo solo en este dispositivo"}
              </h3>
              <span className="rounded-full border border-[#D8B4FE]/35 bg-[#D8B4FE]/10 px-2 py-0.5 text-[10px] font-bold text-[#D8B4FE]">
                {account.authMode === "supabase" ? "Nube activa" : "Local"}
              </span>
            </div>
            <p className="mt-1 truncate text-xs leading-relaxed text-[#94A3B8]">
              {account.authMode === "supabase"
                ? `${account.email} · Tus hábitos, metas y apuntes se guardan en Supabase.`
                : "Inicia sesión con Google o correo para guardar tus datos en la nube."}
            </p>
          </div>
        </div>

        {account.authMode === "supabase" ? (
          <button
            type="button"
            onClick={onSignOut}
            className="btn-liquid btn-liquid-glass flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="btn-liquid btn-liquid-accent flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold"
          >
            <LogIn className="h-3.5 w-3.5" />
            Iniciar sesión o crear cuenta
          </button>
        )}
      </section>

      <section className="glass-card overflow-hidden rounded-[26px]">
        <div className="border-b border-white/10 px-4 py-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
            Control del espacio
          </span>
        </div>

        <button
          type="button"
          onClick={onSimulateNextDay}
          className="flex w-full items-center justify-between border-b border-white/10 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
        >
          <div className="flex items-center gap-3">
            <div className="glass-icon flex h-9 w-9 items-center justify-center rounded-xl text-[#D8B4FE]">
              <FastForward className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-white">
              Ir al Día {account.dayNumber + 1}
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-[#64748B]" />
        </button>

        {confirmClear ? (
          <div className="flex items-center justify-between gap-2 px-4 py-3.5">
            <span className="text-xs font-bold text-[#FCA5A5]">
              ¿Borrar todos los hábitos y notas?
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="btn-liquid btn-liquid-glass rounded-full px-3 py-1 text-xs font-bold"
              >
                No
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmClear(false);
                }}
                className="btn-liquid btn-liquid-danger rounded-full px-3 py-1 text-xs font-bold"
              >
                Sí, vaciar
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <div className="flex items-center gap-3">
              <div className="glass-icon flex h-9 w-9 items-center justify-center rounded-xl text-[#FCA5A5]">
                <RotateCcw className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-[#FCA5A5]">
                {account.authMode === "supabase"
                  ? "Vaciar todos mis hábitos"
                  : "Vaciar datos locales"}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
          </button>
        )}
      </section>

      <section className="glass-card rounded-[26px] p-4">
        <div className="flex items-center gap-2.5">
          <div className="glass-icon flex h-9 w-9 items-center justify-center rounded-xl text-[#C4B5FD]">
            <Smartphone className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-white">
            Instalar en iPhone o Android
          </h3>
        </div>
        <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#94A3B8]">
          <li>
            <strong className="text-white">iPhone (Safari):</strong> Compartir →
            Añadir a pantalla de inicio.
          </li>
          <li>
            <strong className="text-white">Android (Chrome):</strong> Menú ⋮ →
            Instalar aplicación.
          </li>
        </ul>
      </section>
    </div>
  );
}
