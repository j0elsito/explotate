"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Lock, Mail, User, Zap } from "lucide-react";
import { DottedWaveBg } from "@/components/DottedWaveBg";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";

interface AuthScreenProps {
  onGoogleSignIn: () => Promise<string | null>;
  onEmailSignIn: (email: string, password: string) => Promise<string | null>;
  onEmailSignUp: (
    email: string,
    password: string,
    name: string
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  onContinueLocal: () => void;
  onBack?: () => void;
}

const MODE_OPTIONS = [
  { id: "login", label: "Iniciar sesión" },
  { id: "signup", label: "Crear cuenta" },
] as const;

export function AuthScreen({
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onContinueLocal,
  onBack,
}: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy("google");
    const err = await onGoogleSignIn();
    if (err) {
      setErrorMsg(err);
      setBusy(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 6) {
      setErrorMsg("Ingresa un correo válido y una contraseña de al menos 6 caracteres.");
      return;
    }

    setBusy("email");
    if (mode === "login") {
      const err = await onEmailSignIn(cleanEmail, password);
      if (err) {
        setErrorMsg(err);
      }
    } else {
      const res = await onEmailSignUp(cleanEmail, password, name.trim());
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.needsConfirmation) {
        setInfoMsg(
          "Te enviamos un enlace de confirmación a tu correo. Ábrelo para activar tu cuenta."
        );
      }
    }
    setBusy(null);
  };

  return (
    <div className="flex min-h-dvh w-full justify-center overflow-x-hidden bg-[#050608] sm:py-5">
      <div className="bg-liquid-canvas relative flex min-h-dvh w-full max-w-[430px] flex-col justify-between overflow-hidden px-5 py-7 sm:min-h-[852px] sm:rounded-[44px] sm:border sm:border-white/15 sm:shadow-[0_32px_90px_rgba(0,0,0,0.9),0_0_60px_rgba(168,85,247,0.14)]">
        <div className="space-y-4">
          {onBack && (
            <div>
              <button
                type="button"
                onClick={onBack}
                className="btn-liquid btn-liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver
              </button>
            </div>
          )}

          {/* Cabecera compacta con wave */}
          <section className="glass-card relative overflow-hidden rounded-[26px] p-5">
            <DottedWaveBg />
            <div className="relative z-10 flex items-center gap-3">
              <div className="btn-liquid-accent flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                <Zap className="h-5 w-5 fill-white text-white" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold leading-none text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]">
                  Explotate
                </h1>
                <p className="mt-1 text-xs font-medium text-[#CBD5E1] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                  Hábitos diarios, metas y apuntes sincronizados
                </p>
              </div>
            </div>
          </section>

          {/* Tarjeta Auth */}
          <section className="glass-card rounded-[26px] p-5 space-y-4">
            <LiquidSegmentedControl
              options={MODE_OPTIONS}
              value={mode}
              onChange={(next) => {
                setMode(next);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
            />

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy !== null}
              className="btn-liquid btn-liquid-glass flex w-full items-center justify-center gap-2.5 rounded-full py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                />
                <path
                  fill="#34A853"
                  d="M3.6 7.4l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.4z"
                />
                <path
                  fill="#FBBC05"
                  d="M12 21.5c2.5 0 4.6-.8 6.1-2.3l-2.8-2.3c-.8.5-1.8.9-3.3.9-2.5 0-4.6-1.7-5.4-4l-3.2 2.5c1.5 3.1 4.7 5.2 8.6 5.2z"
                />
                <path
                  fill="#4285F4"
                  d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.2-1 2.2-2.1 2.9l2.8 2.3c1.7-1.6 3-4.1 3-7.5z"
                />
              </svg>
              {busy === "google" ? "Conectando con Google..." : "Continuar con Google"}
            </button>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-[#64748B]">
              <div className="h-px flex-1 bg-white/10" />
              <span>o con tu correo</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "signup" && (
                <div className="glass-recessed flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                  <User className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tu nombre (opcional)"
                    className="w-full bg-transparent text-sm font-medium text-white placeholder:text-[#64748B] focus:outline-none"
                  />
                </div>
              )}

              <div className="glass-recessed flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="w-full bg-transparent text-sm font-medium text-white placeholder:text-[#64748B] focus:outline-none"
                />
              </div>

              <div className="glass-recessed flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                <Lock className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Contraseña (mín. 6 caracteres)"
                  className="w-full bg-transparent text-sm font-medium text-white placeholder:text-[#64748B] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5]">
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div className="rounded-2xl border border-[#D8B4FE]/35 bg-[#D8B4FE]/10 px-3.5 py-2.5 text-xs font-semibold text-[#EDE9FE]">
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy !== null}
                className="btn-liquid btn-liquid-accent flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:opacity-60"
              >
                {busy === "email"
                  ? "Procesando..."
                  : mode === "login"
                  ? "Entrar"
                  : "Crear cuenta"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </section>
        </div>

        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={onContinueLocal}
            className="text-xs font-semibold text-[#94A3B8] underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            Continuar solo en este dispositivo (sin cuenta)
          </button>
        </div>
      </div>
    </div>
  );
}
