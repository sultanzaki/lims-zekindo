"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { loginAction, type LoginState } from "@/lib/actions/auth";
import Field, { inputClass } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const initialState: LoginState = {};

// Same surfaces as the dashboard: page background, one white card, primary blue.
export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [identifier, setIdentifier] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="min-h-dvh flex flex-col items-center bg-page-bg bg-[radial-gradient(90%_60%_at_0%_0%,rgba(43,141,184,0.18),transparent_70%),radial-gradient(80%_60%_at_100%_100%,rgba(47,190,170,0.14),transparent_70%)] px-5 py-8">
      <div className="w-full max-w-[400px] my-auto flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3">
          <Image src="/zekindo-logo.png" alt="Zekindo Chemicals" width={140} height={47} className="h-11 w-auto" priority />
          <p className="text-[11px] font-semibold text-muted uppercase tracking-[0.14em] text-center">
            Laboratory Information Management System
          </p>
        </div>

        <div className="bg-white border border-border rounded-2xl shadow-card p-6 sm:p-8 flex flex-col gap-6">
          <div>
            <h1 className="text-xl font-bold text-text tracking-tight">Sign in</h1>
            <p className="text-[13px] text-muted mt-1">Use your lab account to continue.</p>
          </div>

          <form action={formAction} className="flex flex-col gap-4">
            <Field label="Email or Employee ID" htmlFor="identifier">
              {/* Controlled so a wrong password doesn't clear it. */}
              <input
                id="identifier"
                name="identifier"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Password" htmlFor="password">
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className={`${inputClass} !pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-primary cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            {state.error && (
              <div role="alert" className="text-xs font-medium text-danger bg-danger-bg rounded-[10px] px-3.5 py-2.5">{state.error}</div>
            )}

            <Button type="submit" disabled={pending} className="mt-1 bg-[linear-gradient(135deg,#2b8db8,#1a5f7a)] hover:brightness-110">
              {pending ? "Signing in…" : "Sign In"}
            </Button>
            <Link href="/forgot-password" className="self-center text-xs font-semibold text-primary hover:underline">
              Forgot password?
            </Link>
          </form>
        </div>

        <nav aria-label="For requestors" className="flex justify-center gap-6 text-xs font-semibold text-muted">
          <Link href="/request" className="hover:text-primary">Request testing</Link>
          <Link href="/track" className="hover:text-primary">Track a sample</Link>
        </nav>
      </div>
      <p className="text-[10px] text-faint tracking-wide pt-6">Powered by Product Specialist Microbiology</p>
    </main>
  );
}
