"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Lock, User } from "lucide-react";
import { loginAction, type LoginState } from "@/lib/actions/auth";
import ColonyPlate from "@/components/ColonyPlate";
import SampleJourney from "@/components/SampleJourney";
import Button from "@/components/ui/Button";

const initialState: LoginState = {};

const inputClass =
  "w-full h-12 rounded-xl border-[1.5px] border-border bg-surface-alt/50 pl-11 pr-4 text-[15px] md:text-sm text-text placeholder:text-faint outline-none transition focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/15";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [identifier, setIdentifier] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-dvh flex flex-col bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel: a band on phones, the left half on wide screens */}
      <aside className="relative overflow-hidden bg-[linear-gradient(150deg,#2b8db8_0%,#1a5f7a_45%,#0d3446_100%)] text-white px-7 pt-10 pb-16 lg:p-14 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="aurora aurora-a" />
        <div aria-hidden="true" className="aurora aurora-b" />
        <div className="absolute w-[260px] -right-20 -top-16 lg:w-[min(70%,460px)] lg:-right-28 lg:top-auto lg:-bottom-32">
          <ColonyPlate className="dish w-full" />
        </div>
        {/* The logo file is blue and black; the filter turns it solid white. */}
        <Image src="/zekindo-logo.png" alt="Zekindo Chemicals" width={140} height={47} className="relative self-start h-10 lg:h-12 w-auto brightness-0 invert" priority />
        <div className="relative mt-8 lg:my-auto lg:max-w-[440px] rise">
          <h1 className="text-[26px] lg:text-[40px] font-bold leading-[1.18] tracking-tight">
            Every sample,
            <br />
            traced to the result.
          </h1>
          <p className="mt-3 text-[13px] lg:text-[15px] text-white/70 leading-relaxed max-w-[300px] lg:max-w-[380px]">
            Laboratory Information Management System for testing, review and certificates of analysis.
          </p>
          <SampleJourney className="hidden lg:block mt-9 max-w-[420px]" />
        </div>
        <p className="relative hidden lg:block text-[11px] text-white/50 tracking-wide">Powered by Product Specialist Microbiology</p>
      </aside>

      {/* Sign-in form */}
      <main className="relative -mt-7 rounded-t-[28px] bg-white px-7 pt-8 pb-8 flex-1 flex flex-col lg:mt-0 lg:rounded-none lg:justify-center lg:px-16">
        <div className="w-full max-w-[380px] mx-auto flex flex-col gap-7 stagger">
          <div>
            <h2 className="text-[22px] lg:text-[26px] font-bold text-text tracking-tight">Welcome back</h2>
            <p className="text-[13px] text-muted mt-1">Sign in with your lab account.</p>
          </div>

          <form action={formAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="identifier" className="text-xs font-semibold text-text">Email or Employee ID</label>
              <div className="relative">
                <User aria-hidden size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
                {/* Controlled so a wrong password doesn't clear it. */}
                <input
                  id="identifier"
                  name="identifier"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@company.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="password" className="text-xs font-semibold text-text">Password</label>
                <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">Forgot password?</Link>
              </div>
              <div className="relative">
                <Lock aria-hidden size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  className={`${inputClass} !pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center rounded-lg text-faint hover:text-primary cursor-pointer"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {state.error && (
              <div role="alert" className="text-xs font-medium text-danger bg-danger-bg rounded-xl px-3.5 py-2.5">{state.error}</div>
            )}

            <Button type="submit" disabled={pending} className="mt-1 !h-12 !text-sm">
              {pending ? "Signing in…" : "Sign In"}
            </Button>
          </form>

          <div className="border-t border-border pt-5">
            <p className="text-xs text-muted mb-2.5">Not a lab user?</p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link href="/request" className="text-center text-xs font-semibold text-primary-dark border border-primary-soft rounded-xl py-3 hover:bg-primary-soft transition-colors">
                Request testing
              </Link>
              <Link href="/track" className="text-center text-xs font-semibold text-primary-dark border border-primary-soft rounded-xl py-3 hover:bg-primary-soft transition-colors">
                Track a sample
              </Link>
            </div>
          </div>
          <p className="lg:hidden text-center text-[10px] text-faint tracking-wide">Powered by Product Specialist Microbiology</p>
        </div>
      </main>
    </div>
  );
}
