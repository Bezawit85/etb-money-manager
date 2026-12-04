"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { api } from "../lib/api";

interface AuthResponse {
  token: string;
  user: { id: number; name: string; email: string };
}

interface AuthScreenProps {
  onSuccess: (token: string, email: string) => void;
}

const inputCls =
  "w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-sm text-[#ECECEF] placeholder:text-[#5E5E68] [color-scheme:dark] transition focus:border-[#E5262B]/60 focus:ring-2 focus:ring-[#E5262B]/20 focus:outline-none";

const labelCls = "block text-xs font-medium text-[#8A8A94] mb-1.5";

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };
      const { data } = await api.post<AuthResponse>(endpoint, payload);
      onSuccess(data.token, data.user.email);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Authentication failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0C0C0E] text-[#ECECEF] flex items-center justify-center p-4 selection:bg-[#E5262B]/40">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[620px] rounded-full bg-[#E5262B]/20 blur-[120px]" />

      <div className="relative w-full max-w-md rounded-3xl bg-[#141417]/90 border border-white/[0.06] p-7 sm:p-8 space-y-7 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-[#F03A3F] to-[#9F0F13] text-white font-bold flex items-center justify-center shadow-[0_0_28px_-4px_rgba(229,38,43,0.6)] ring-1 ring-white/10">
            Br
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#F4F4F6]">
              BirrFlow
            </h1>
            <p className="text-xs text-[#7C7C86]">
              Know what you can safely spend
            </p>
          </div>
        </div>

        <div
          role="tablist"
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04]"
        >
          {(
            [
              { id: "login", label: "Sign in" },
              { id: "register", label: "Create account" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => {
                setMode(tab.id);
                setError(null);
              }}
              className={`py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                mode === tab.id
                  ? "bg-white/10 text-[#ECECEF]"
                  : "text-[#8A8A94] hover:text-[#ECECEF]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-[#E5262B]/10 border border-[#E5262B]/25 px-3.5 py-3 text-sm text-[#F58A8D]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className={labelCls}>
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                className={inputCls}
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className={labelCls}>
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="auth-password" className={labelCls}>
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              className={inputCls}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-b from-[#F03A3F] to-[#C41A1F] hover:brightness-110 text-white font-semibold py-2.5 text-sm shadow-[0_8px_24px_-8px_rgba(229,38,43,0.7)] transition disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
