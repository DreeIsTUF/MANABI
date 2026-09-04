"use client";

import { useActionState, useState } from "react";
import { Mail, Lock, Eye, EyeOff, LogIn, ChevronDown, Users } from "lucide-react";
import { signInAction, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    signInAction,
    {}
  );
  const [role, setRole] = useState("");
  const [show, setShow] = useState(false);

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-8 sm:px-6 sm:py-10">
      {/* Navy ground — 学 watermark, seigaiha waves, gold accent lines.
          A portrait viewport (phone, tablet upright) would have to zoom this
          1.87:1 landscape art hard enough to slice the 学 in half, so there the
          art is contained and anchored to the bottom edge — waves sit on the
          floor, the 学 stays whole — over a ground gradient sampled from the
          image's own top edge, which makes the join invisible. The switch is on
          orientation, not width, because that is what actually decides whether
          a cover crop keeps the 学. */}
      <div
        className="fixed inset-0 -z-20 landscape:hidden"
        style={{
          background:
            "url('/manabi-bg.png') bottom center / 100% auto no-repeat, linear-gradient(100deg,#051F58 0%,#07225D 45%,#011542 100%)",
        }}
      />
      {/* Landscape (laptop, desktop, tablet turned): the art covers, anchored
          top-left so the 学 leads. */}
      <div
        className="fixed inset-0 -z-20 hidden bg-[#071A4D] bg-cover bg-left-top landscape:block"
        style={{ backgroundImage: "url('/manabi-bg.png')" }}
      />
      {/* subtle navy wash for depth + to lift the glass card */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-[#071A4D]/25 via-transparent to-[#071A4D]/45" />

      {/* Glass sign-in card */}
      <main className="relative w-full max-w-sm rounded-[28px] bg-gradient-to-b from-white/25 via-white/10 to-white/[0.04] p-px shadow-[0_40px_100px_-30px_rgba(3,10,40,0.92)]">
        <div className="relative overflow-hidden rounded-[27px] border border-white/10 bg-[#10275F]/60 p-6 backdrop-blur-2xl sm:p-8">
          {/* minimal gold accent hairline + top light edge + soft blue sheen */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -left-20 -top-24 h-52 w-52 rounded-full bg-[#3B82F6]/20 blur-3xl"
          />

          <div className="relative">
            {/* Brand */}
            <div className="text-center">
              <p
                className="text-[0.68rem] font-medium uppercase tracking-[0.26em] text-[#CBD5E1]/80"
                style={{ fontFamily: "var(--font-helv)" }}
              >
                Learning Management System
              </p>
              <h1
                className="mt-2 text-[2.75rem] leading-none text-white sm:text-5xl"
                style={{ fontFamily: "var(--font-brand)", letterSpacing: "0.02em" }}
              >
                MANABI
              </h1>
              <p
                className="mt-2.5 text-sm text-[#CBD5E1]"
                style={{ fontFamily: "var(--font-helv)" }}
              >
                学ぶ。成長する。輝く。
              </p>
            </div>

            <form action={formAction} className="mt-7 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[#CBD5E1]">
                  Sign in as
                </span>
                <span className="relative flex items-center rounded-xl border border-[#2C4D9C]/70 bg-white/[0.06] transition focus-within:border-[#3B82F6] focus-within:bg-white/10 focus-within:shadow-[0_0_0_3px_rgba(59,130,246,0.25)]">
                  <Users
                    size={17}
                    className="pointer-events-none absolute left-3 text-[#CBD5E1]/70"
                    aria-hidden
                  />
                  <select
                    name="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="field-glass h-11 w-full appearance-none rounded-xl bg-transparent pl-10 pr-9 text-sm text-white outline-none [&>option]:text-sumi"
                  >
                    <option value="" disabled>
                      Select your role
                    </option>
                    <option value="admin">Administrator</option>
                    <option value="teacher">Teacher</option>
                    <option value="student">Student</option>
                  </select>
                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-3 text-[#CBD5E1]/70"
                    aria-hidden
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[#CBD5E1]">
                  Email address
                </span>
                <span className="flex items-center gap-2.5 rounded-xl border border-[#2C4D9C]/70 bg-white/[0.06] px-3 transition focus-within:border-[#3B82F6] focus-within:bg-white/10 focus-within:shadow-[0_0_0_3px_rgba(59,130,246,0.25)]">
                  <Mail size={17} className="shrink-0 text-[#CBD5E1]/70" aria-hidden />
                  <input
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@lingua.nest"
                    className="field-glass h-11 min-w-0 flex-1 border-0 bg-transparent text-sm text-white outline-none placeholder:text-[#CBD5E1]/45"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[#CBD5E1]">
                  Password
                </span>
                <span className="flex items-center gap-2.5 rounded-xl border border-[#2C4D9C]/70 bg-white/[0.06] px-3 transition focus-within:border-[#3B82F6] focus-within:bg-white/10 focus-within:shadow-[0_0_0_3px_rgba(59,130,246,0.25)]">
                  <Lock size={17} className="shrink-0 text-[#CBD5E1]/70" aria-hidden />
                  <input
                    name="password"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="field-glass h-11 min-w-0 flex-1 border-0 bg-transparent text-sm text-white outline-none placeholder:text-[#CBD5E1]/45"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="-mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#CBD5E1]/70 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label={show ? "Hide password" : "Show password"}
                  >
                    {show ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
              </label>

              {state.error && (
                <p
                  className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/20 px-3 py-2 text-sm text-white backdrop-blur-md"
                  role="alert"
                >
                  {state.error}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="group/btn relative mt-1 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6] py-3 text-sm font-semibold text-white shadow-[0_12px_30px_-8px_rgba(37,99,235,0.75)] ring-1 ring-inset ring-white/15 transition-all duration-200 hover:from-[#3B82F6] hover:to-[#60A5FA] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-8px_rgba(59,130,246,0.9)] active:translate-y-0 disabled:opacity-70"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-full"
                />
                <span className="relative inline-flex items-center justify-center gap-2">
                  <LogIn size={17} /> {pending ? "Signing in…" : "Sign in"}
                </span>
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
