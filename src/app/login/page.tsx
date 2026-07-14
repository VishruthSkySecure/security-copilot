import Image from "next/image";
import {
  BrainCircuit,
  ShieldCheck,
  UserRoundCog,
  UsersRound,
  Zap,
} from "lucide-react";

import { BrandMark } from "@/components/layout/brand-mark";
import { LoginForm } from "@/components/login/login-form";

const roles = [
  {
    icon: UserRoundCog,
    label: "SOC Analyst",
    className: "border-blue-500/45 bg-blue-500/10 text-blue-300",
  },
  {
    icon: UsersRound,
    label: "SOC Manager",
    className: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
  },
  {
    icon: ShieldCheck,
    label: "CISO",
    className: "border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-300",
  },
];

const capabilities = [
  { icon: ShieldCheck, label: "Proactive Threat Detection", color: "text-blue-400" },
  { icon: BrainCircuit, label: "AI-powered Investigation", color: "text-cyan-300" },
  { icon: Zap, label: "Automated Response", color: "text-fuchsia-400" },
];

export default function LoginPage() {
  return (
    <main className="relative min-h-[100svh] overflow-hidden bg-[#020d24] text-white">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full lg:w-[66%]">
        <Image
          src="/brand/login-security-visual.png"
          alt="Digital security shield protecting a connected global network"
          fill
          priority
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="object-cover object-right"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,13,36,0.96)_0%,rgba(2,13,36,0.74)_42%,rgba(2,13,36,0.08)_78%,rgba(2,13,36,0.9)_100%)]" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent_60%,rgba(2,13,36,0.82)_72%,#020d24_100%)]" />

      <div className="relative z-10 grid min-h-[calc(100svh-76px)] lg:grid-cols-[minmax(0,1.58fr)_minmax(470px,1fr)]">
        <section className="hidden min-w-0 flex-col px-10 pb-12 pt-9 lg:flex xl:px-[72px] xl:pb-[70px] xl:pt-11">
          <BrandMark inverse size="large" />

          <div className="my-auto max-w-[620px] py-10">
            <h1 className="text-[48px] font-bold leading-[1.08] xl:text-[58px]">
              Bajaj SOC
              <span className="mt-1 block text-[#4898ff]">Command Center</span>
            </h1>
            <span className="mt-6 block h-[3px] w-16 rounded-full bg-[#3d8cff]" />
            <p className="mt-5 max-w-[460px] text-lg leading-8 text-slate-300 xl:text-xl">
              AI-assisted security operations,
              <span className="block">investigation and response</span>
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {roles.map(({ icon: Icon, label, className }) => (
                <div
                  key={label}
                  className={`flex h-[62px] min-w-[150px] items-center gap-3 rounded-md border px-4 text-sm font-medium text-white ${className}`}
                >
                  <Icon className="size-6 shrink-0" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid max-w-[660px] grid-cols-3 divide-x divide-white/20">
            {capabilities.map(({ icon: Icon, label, color }) => (
              <div key={label} className="flex min-w-0 items-center gap-4 px-7 first:pl-0 last:pr-0">
                <Icon className={`size-8 shrink-0 ${color}`} strokeWidth={1.7} />
                <span className="text-sm leading-6 text-slate-300">{label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="relative flex min-h-[calc(100svh-76px)] items-center justify-center px-5 py-7 sm:px-8 lg:px-8 xl:px-12">
          <div className="w-full max-w-[610px]">
            <BrandMark inverse size="large" className="mb-8 lg:hidden" />
            <div className="rounded-lg border border-[#496486] bg-[#091832]/95 px-6 py-8 shadow-[0_28px_70px_rgba(0,0,0,0.3)] backdrop-blur-sm sm:px-10 sm:py-10 xl:px-16 xl:py-14">
              <div className="mb-9">
                <h2 className="text-[32px] font-semibold leading-tight">Welcome back</h2>
                <p className="mt-3 text-base text-slate-300">
                  Sign in to access Bajaj SOC Command Center
                </p>
              </div>

              <LoginForm />

              <div className="mt-6 flex items-center gap-4 rounded-md border border-blue-300/15 bg-blue-400/[0.07] px-4 py-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-blue-400/35 text-blue-300">
                  <ShieldCheck className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-200">MFA required for all privileged roles</p>
                  <p className="mt-1 text-xs text-slate-400">
                    For your security, multi-factor authentication is enforced.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <footer className="relative z-10 hidden h-[76px] grid-cols-[1fr_auto_1fr] items-center border-t border-white/10 px-10 text-xs text-slate-400 lg:grid xl:px-[72px]">
        <div className="flex items-center gap-2 text-blue-400">
          <ShieldCheck className="size-4" />
          <span>Your security. Our priority.</span>
        </div>
        <p>Powered by Microsoft Sentinel, Security Copilot and automation workflows</p>
        <span />
      </footer>
    </main>
  );
}
