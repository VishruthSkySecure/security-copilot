"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function openDashboard() {
    router.push("/dashboard");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError("Enter an email and password to continue.");
      return;
    }

    setError("");
    openDashboard();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <label className="block">
        <span className="mb-2.5 block text-sm font-medium text-slate-200">Corporate Email</span>
        <span className="flex h-14 items-center gap-3 rounded-md border border-[#526987] bg-[#07142e] px-4 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20">
          <Mail className="size-5 shrink-0 text-slate-400" />
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your corporate email"
            autoComplete="email"
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
        </span>
      </label>

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-200">Password</span>
        <span className="flex h-14 items-center gap-3 rounded-md border border-[#526987] bg-[#07142e] px-4 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20">
          <LockKeyhole className="size-5 shrink-0 text-slate-400" />
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter any password"
            autoComplete="current-password"
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            className="grid size-8 shrink-0 place-items-center rounded text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </span>
      </label>

      <div className="flex items-center justify-between gap-4 text-sm">
        <label className="flex items-center gap-2 text-slate-300">
          <input type="checkbox" defaultChecked className="size-4 accent-blue-600" />
          Remember me
        </label>
        <button type="button" className="text-blue-400 transition hover:text-blue-300">
          Forgot password?
        </button>
      </div>

      {error && (
        <p className="rounded-md border border-red-400/25 bg-red-500/10 px-3 py-2 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-md bg-[#0866e9] px-4 text-base font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-[#0759cb] active:translate-y-px"
      >
        <LockKeyhole className="size-4" />
        Sign in
      </button>

      <div className="flex items-center gap-3 text-sm uppercase text-slate-400">
        <span className="h-px flex-1 bg-slate-700" />
        or
        <span className="h-px flex-1 bg-slate-700" />
      </div>

      <button
        type="button"
        onClick={openDashboard}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-md border border-[#6b7e99] bg-white/[0.02] px-4 text-base font-semibold text-slate-100 transition hover:border-blue-400 hover:bg-blue-500/5"
      >
        <ShieldCheck className="size-5" />
        Sign in with SSO
      </button>
    </form>
  );
}
