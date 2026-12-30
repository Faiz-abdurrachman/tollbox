"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  TicketCheck,
  Unlock,
} from "lucide-react";
import { EXPLORER_BASE } from "@/lib/constants";
import { TollboxMark } from "../TollboxMark";

gsap.registerPlugin(ScrollTrigger);

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const SIGNER_SPECS = {
  ed25519: {
    id: "ed25519",
    label: "Ed25519",
    sublabel: "Standard smart account",
    icon: KeyRound,
    headline: "Fastest zero-XLM onboarding with minimal footprint.",
    feeXlm: "0.0269707 XLM",
    feeUsd: 0.00295,
    feeUsdLabel: "$0.00295",
    shortfallPct: "-69.5%",
    size: "2,588 B",
    metricLabel: "CPU instructions",
    metricValue: "4,705,551",
    hash: "80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93",
  },
  passkey: {
    id: "passkey",
    label: "Passkey",
    sublabel: "WebAuthn · secp256r1",
    icon: Fingerprint,
    headline: "Face ID and Touch ID verified natively on-chain.",
    feeXlm: "0.0274285 XLM",
    feeUsd: 0.003,
    feeUsdLabel: "$0.00300",
    shortfallPct: "-70.0%",
    size: "2,852 B",
    metricLabel: "On-chain checks",
    metricValue: "UP=0x01 · low-S",
    hash: "b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76",
  },
  mldsa65: {
    id: "mldsa65",
    label: "ML-DSA-65",
    sublabel: "CAP-87 · Post-Quantum",
    icon: ShieldCheck,
    headline: "FIPS 204 signatures with enforced domain separation.",
    feeXlm: "0.0277399 XLM",
    feeUsd: 0.00304,
    feeUsdLabel: "$0.00304",
    shortfallPct: "-70.4%",
    size: "5,836 B",
    metricLabel: "CPU instructions",
    metricValue: "6,748,927",
    hash: "f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c",
  },
} as const;

type SignerId = keyof typeof SIGNER_SPECS;

const FLOW_STEPS = [
  {
    icon: KeyRound,
    title: "Sign on your device",
    short: "Ed25519, Passkey, or ML-DSA-65 signs locally.",
    body: "Ed25519, Passkey, or ML-DSA-65 authorizes one call locally. Private keys never leave your browser or enclave.",
  },
  {
    icon: Activity,
    title: "Quote Reflector live",
    short: "On-chain SEP-40 rate, fails closed past 900s.",
    body: "Tollbox reads Reflector SEP-40 on-chain with a 200 bps FX buffer and fails closed past 900 seconds.",
  },
  {
    icon: TicketCheck,
    title: "Settle atomically",
    short: "Direct USDC fee, nonce + 1, zero allowance.",
    body: "One direct Circle USDC transfer reimburses the relayer, increments your nonce, and leaves zero allowance.",
  },
] as const;

interface LiveCheckState {
  busy: boolean;
  ledger: number | null;
  errorLine: string | null;
  blocked: boolean | null;
  errMsg: string | null;
}

export function StoryActs() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [signer, setSigner] = useState<SignerId>("passkey");
  const [liveCheck, setLiveCheck] = useState<LiveCheckState>({
    busy: false,
    ledger: null,
    errorLine: null,
    blocked: null,
    errMsg: null,
  });

  const active = SIGNER_SPECS[signer];
  const ActiveIcon = active.icon;
  const breakEvenPct = Math.round((active.feeUsd / 0.005) * 100);
  const flatPct = Math.round((0.0009 / 0.005) * 100);

  async function runLiveOzCheck() {
    if (liveCheck.busy) return;
    setLiveCheck({ busy: true, ledger: null, errorLine: null, blocked: null, errMsg: null });
    try {
      const res = await fetch("/api/attack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attack: "oz1080" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLiveCheck({
          busy: false,
          ledger: null,
          errorLine: null,
          blocked: null,
          errMsg: json.error || "Check failed. Open Proof Lab to retry.",
        });
        return;
      }
      setLiveCheck({
        busy: false,
        ledger: typeof json.checkedLedger === "number" ? json.checkedLedger : null,
        errorLine: typeof json.tollboxError === "string" ? json.tollboxError : "Error(Auth, InvalidAction)",
        blocked: Boolean(json.tollboxBlocked),
        errMsg: null,
      });
    } catch {
      setLiveCheck({
        busy: false,
        ledger: null,
        errorLine: null,
        blocked: null,
        errMsg: "Network unavailable. Open Proof Lab to retry.",
      });
    }
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".story-reveal").forEach((el) => {
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 24 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.75,
              ease: "power3.out",
              scrollTrigger: {
                trigger: el,
                start: "top 86%",
                once: true,
              },
            },
          );
        });

        // Subtle opposite entrance on the two hardware account passes
        gsap.fromTo(
          ".pass-classic",
          { autoAlpha: 0, x: -20, y: 12 },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: ".passes-stage", start: "top 82%", once: true },
          },
        );
        gsap.fromTo(
          ".pass-smart",
          { autoAlpha: 0, x: 20, y: 12 },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            duration: 0.8,
            delay: 0.1,
            ease: "power3.out",
            scrollTrigger: { trigger: ".passes-stage", start: "top 82%", once: true },
          },
        );

        // Staggered 20-cell #2091 context audit matrix
        gsap.fromTo(
          ".ctx-cell",
          { autoAlpha: 0, scale: 0.55 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.35,
            stagger: 0.024,
            ease: "power2.out",
            scrollTrigger: { trigger: ".ctx-grid", start: "top 86%", once: true },
          },
        );

        // Live scroll-drawn settlement rail hairline
        gsap.fromTo(
          ".settlement-rail-fill",
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            transformOrigin: "left center",
            scrollTrigger: {
              trigger: ".settlement-rail",
              start: "top 82%",
              end: "bottom 58%",
              scrub: 0.6,
            },
          },
        );
      });

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  return (
    <div ref={containerRef}>
      {/* CHAPTER 1: THE ACCOUNT SHIFT (Pure Porcelain #FFFFFF) */}
      <section
        id="why"
        className="w-full bg-white border-y border-[#E5E5E7] scroll-mt-14"
      >
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-32">
          <div className="story-reveal max-w-[680px]">
            <h2 className="display-tight text-[30px] sm:text-[52px] font-bold leading-[1.06] text-[#0A0B0E]">
              New users bring USDC.{" "}
              <span className="text-[#71717A]">Never ask them for XLM.</span>
            </h2>
            <p className="text-[14.5px] sm:text-[18px] text-[#52525B] mt-3 sm:mt-4 leading-[1.55] max-w-[560px]">
              <span className="sm:hidden">
                Classic accounts freeze 1.5 XLM. Smart accounts transact at zero.
              </span>
              <span className="hidden sm:inline">
                Classic Stellar accounts freeze 1.5 XLM before the very first transfer can run. Tollbox smart accounts transact directly in Circle USDC at zero native balance.
              </span>
            </p>
          </div>

          {/* Sculptural Hardware Account Pass Comparison */}
          <div className="passes-stage mt-9 sm:mt-14 grid gap-4 sm:gap-6 md:grid-cols-2 items-stretch">
            {/* Classic G... Locked Pass */}
            <div className="pass-classic rounded-[20px] sm:rounded-[22px] bg-[#F5F5F7] border border-[#E5E5E7] p-6 sm:p-9 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-[11px] bg-white border border-[#E2E2E6] text-[#71717A] inline-flex items-center justify-center shrink-0">
                    <Lock className="w-[18px] h-[18px]" strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-[14.5px] sm:text-[15px] font-bold text-[#0A0B0E]">
                      Classic G... Account
                    </p>
                    <p className="font-mono-code text-[11px] sm:text-[11.5px] text-[#71717A] mt-0.5">
                      Mandatory reserve
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#E8E8EC] px-2.5 py-1 text-[10.5px] sm:text-[11px] font-semibold text-[#52525B] shrink-0">
                  Blocked at $0
                </span>
              </div>

              <div className="my-6 sm:my-9">
                <p className="font-mono-num text-[44px] sm:text-[64px] font-bold tracking-[-0.035em] leading-none text-[#71717A]">
                  1.5000 <span className="text-[20px] sm:text-[26px] font-semibold">XLM</span>
                </p>
                <p className="hidden sm:block text-[13.5px] text-[#71717A] mt-2">
                  Locked before your user can send a single cent.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 sm:pt-5 border-t border-[#E2E2E6] text-[12.5px] sm:text-[13px]">
                <div>
                  <p className="text-[#71717A]">Base reserve</p>
                  <p className="font-mono-num font-semibold text-[#0A0B0E] mt-0.5">1.0 XLM</p>
                </div>
                <div>
                  <p className="text-[#71717A]">USDC trustline</p>
                  <p className="font-mono-num font-semibold text-[#0A0B0E] mt-0.5">+0.5 XLM</p>
                </div>
              </div>
            </div>

            {/* Tollbox C... Obsidian-Cobalt Smart Pass */}
            <div className="pass-smart obsidian-liquid-glass rounded-[20px] sm:rounded-[22px] p-6 sm:p-9 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <TollboxMark variant="cobalt" size={38} />
                  <div>
                    <p className="text-[14.5px] sm:text-[15px] font-bold text-white">
                      Tollbox C... Account
                    </p>
                    <p className="font-mono-code text-[11px] sm:text-[11.5px] text-[#93C5FD] mt-0.5">
                      CAP-71 · Protocol 30
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/25 border border-[#4ADE80]/30 px-2.5 py-1 text-[10.5px] sm:text-[11px] font-semibold text-[#4ADE80] shrink-0">
                  <Unlock className="w-3 h-3" strokeWidth={2.2} />
                  Zero reserve
                </span>
              </div>

              <div className="my-6 sm:my-9">
                <p className="font-mono-num text-[44px] sm:text-[64px] font-bold tracking-[-0.035em] leading-none text-[#4ADE80]">
                  0.0000 <span className="text-[20px] sm:text-[26px] font-semibold text-white">XLM</span>
                </p>
                <p className="hidden sm:block text-[13.5px] text-white/75 mt-2">
                  Holds genuine Circle USDC directly and pays its own gas atomically.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 sm:pt-5 border-t border-white/12 text-[12.5px] sm:text-[13px]">
                <div className="flex items-center gap-5">
                  <div>
                    <p className="text-white/55">Native XLM</p>
                    <p className="font-mono-num font-semibold text-white mt-0.5">0.0000000</p>
                  </div>
                  <div>
                    <p className="text-white/55">Fee paid</p>
                    <p className="font-mono-num font-semibold text-[#F4CE49] mt-0.5">0.005 USDC</p>
                  </div>
                </div>
                <a
                  href={`${EXPLORER_BASE}/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono-code text-[12px] font-medium text-[#93C5FD] hover:text-white hover:underline underline-offset-4 transition-colors"
                >
                  b1e63215...
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 2: REAL ECONOMICS & THREE SIGNERS (Alabaster #F5F5F7) */}
      <section id="economics" className="w-full bg-[#F5F5F7] scroll-mt-14">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-32">
          <div className="story-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
            <div className="max-w-[640px]">
              <h2 className="display-tight text-[30px] sm:text-[50px] font-bold leading-[1.06] text-[#0A0B0E]">
                Metered to the stroop.{" "}
                <span className="text-[#71717A]">Signed on any key.</span>
              </h2>
              <p className="text-[14.5px] sm:text-[17.5px] text-[#52525B] mt-3 sm:mt-4 leading-[1.55]">
                <span className="sm:hidden">
                  Live Reflector quotes + 3 signers in one 9.2 KB Wasm.
                </span>
                <span className="hidden sm:inline">
                  A flat $0.0009 fee loses nearly 70% on first-tx Persistent rent. Tollbox quotes Reflector live and verifies three signature schemes in one 9.2 KB Wasm.
                </span>
              </p>
            </div>

            {/* Interactive Signer Selector */}
            <div
              className="inline-flex p-1 rounded-[12px] bg-[#E8E8EC] border border-[#DFDFE4] gap-1 self-start lg:self-auto"
              role="tablist"
              aria-label="Compare smart account signers"
            >
              {(Object.keys(SIGNER_SPECS) as SignerId[]).map((key) => {
                const isSelected = signer === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSigner(key)}
                    className={`relative px-4 py-2 rounded-[9px] text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      isSelected ? "text-[#0A0B0E]" : "text-[#52525B] hover:text-[#0A0B0E]"
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="economicsSignerPill"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                        className="liquid-tab-bubble absolute inset-0 rounded-[9px]"
                      />
                    ) : null}
                    <span className="relative z-10">{SIGNER_SPECS[key].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unified Architectural Precision Instrument */}
          <div className="story-reveal mt-10 rounded-[22px] bg-white border border-[#E5E5E7] overflow-hidden grid lg:grid-cols-[1.12fr_0.88fr]">
            {/* Left: Precision Financial Scale Ruler */}
            <div className="p-7 sm:p-10 flex flex-col justify-between gap-8">
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="display-tight text-[20px] font-bold text-[#0A0B0E]">
                    First-transaction rent vs. fee charged
                  </h3>
                  <span className="font-mono-code text-[11.5px] text-[#71717A] shrink-0">
                    $0.1095 / XLM
                  </span>
                </div>

                {/* Precision Axis Plot */}
                <div
                  className="relative mt-8 space-y-6"
                  role="img"
                  aria-label={`Cost comparison for ${active.label}: flat $0.00090 versus measured ${active.feeUsdLabel} and Tollbox $0.00500 floor`}
                >
                  {/* Break-even vertical guide line */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block pointer-events-none absolute top-0 bottom-6 border-l border-dashed border-[#0B5290]/45 z-10 transition-all duration-300"
                    style={{ left: `${breakEvenPct}%` }}
                  >
                    <span className="absolute -top-6 -translate-x-1/2 font-mono-code text-[10px] font-semibold text-[#0B5290] bg-[#EFF6FF] px-1.5 py-0.5 rounded whitespace-nowrap">
                      Actual rent
                    </span>
                  </div>

                  {/* Row 1: soroban-gaskit flat */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#0A0B0E]">soroban-gaskit flat</span>
                        <span className="rounded-full bg-[#FEF2F2] text-[#B91C1C] px-2 py-0.5 font-mono-code text-[11px] font-semibold">
                          {active.shortfallPct}
                        </span>
                      </div>
                      <span className="font-mono-code font-semibold text-[#B91C1C]">$0.00090</span>
                    </div>
                    <div className="h-[10px] w-full rounded-full bg-[#F2F2F5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#DC2626] transition-all duration-300"
                        style={{ width: `${flatPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Row 2: Selected live Horizon Testnet measured signer */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#0A0B0E]">
                          {active.label} first tx
                        </span>
                        <span className="font-mono-code text-[11.5px] text-[#71717A]">
                          {active.feeXlm}
                        </span>
                      </div>
                      <span className="font-mono-code font-semibold text-[#0B5290]">
                        {active.feeUsdLabel}
                      </span>
                    </div>
                    <div className="h-[10px] w-full rounded-full bg-[#F2F2F5] overflow-hidden">
                      <motion.div
                        key={`bar-${active.id}`}
                        initial={{ width: "48%" }}
                        animate={{ width: `${breakEvenPct}%` }}
                        transition={{ duration: 0.45, ease: EASE_OUT }}
                        className="h-full rounded-full bg-[#0B5290]"
                      />
                    </div>
                  </div>

                  {/* Row 3: Tollbox metered floor */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#0A0B0E]">Tollbox metered floor</span>
                        <span className="rounded-full bg-[#E8F8EE] text-[#15803D] px-2 py-0.5 text-[11px] font-semibold">
                          Covers rent + 200 bps
                        </span>
                      </div>
                      <span className="font-mono-code font-semibold text-[#15803D]">$0.00500</span>
                    </div>
                    <div className="h-[10px] w-full rounded-full bg-[#F2F2F5] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-[#15803D]" />
                    </div>
                  </div>

                  {/* Ruler ticks */}
                  <div className="flex justify-between pt-2 border-t border-[#EFEFF2] font-mono-code text-[11px] text-[#A1A1AA]">
                    <span>$0.000</span>
                    <span>$0.0025</span>
                    <span>$0.0050</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0F0F2] text-[12px] text-[#71717A]">
                <span>Measured Horizon Testnet · Dec 30, 2026</span>
                <a
                  href="https://github.com/yigitturaan/soroban-gaskit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0B5290] hover:underline underline-offset-4"
                >
                  soroban-gaskit baseline
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Right: Recessed Active Signer Detail Tray */}
            <div className="bg-[#FAFAFC] border-t lg:border-t-0 lg:border-l border-[#E5E5E7] p-7 sm:p-10 flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-[11px] bg-[#0A0B0E] text-[#F4CE49] inline-flex items-center justify-center shrink-0">
                      <ActiveIcon className="w-5 h-5" strokeWidth={2} />
                    </span>
                    <div>
                      <p className="text-[15px] font-bold text-[#0A0B0E]">{active.label}</p>
                      <p className="text-[12px] text-[#71717A]">{active.sublabel}</p>
                    </div>
                  </div>

                  <p className="display-tight text-[24px] font-bold leading-[1.2] text-[#0A0B0E]">
                    {active.headline}
                  </p>

                  <dl className="divide-y divide-[#EAEAEF] text-[13.5px]">
                    <div className="flex justify-between gap-4 py-3">
                      <dt className="text-[#71717A]">Live Testnet fee</dt>
                      <dd className="font-mono-code font-semibold text-[#0A0B0E]">
                        {active.feeXlm}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-3">
                      <dt className="text-[#71717A]">Raw transaction</dt>
                      <dd className="font-mono-code font-semibold text-[#0A0B0E]">{active.size}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-3">
                      <dt className="text-[#71717A]">{active.metricLabel}</dt>
                      <dd className="font-mono-code font-semibold text-[#0B5290]">
                        {active.metricValue}
                      </dd>
                    </div>
                  </dl>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-7 mt-2">
                <Link
                  href={`/app?signer=${active.id}`}
                  className="inline-flex items-center gap-2 h-[44px] px-5 rounded-[11px] bg-[#0A0B0E] hover:bg-[#1F2229] text-white text-[13px] font-semibold transition-colors"
                >
                  Try {active.label} live
                  <ArrowRight className="w-4 h-4 text-[#F4CE49]" strokeWidth={2.2} />
                </Link>
                <a
                  href={`${EXPLORER_BASE}/tx/${active.hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono-code text-[12px] font-medium text-[#0B5290] hover:underline underline-offset-4"
                >
                  {active.hash.slice(0, 10)}...
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 3: LIVE SECURITY & PROTOCOL 30 PROOF (Space Obsidian #0A0C10) */}
      <section id="security" className="dark-surface w-full bg-[#0A0C10] text-white scroll-mt-14">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-32">
          <div className="story-reveal max-w-[660px]">
            <h2 className="display-tight text-[30px] sm:text-[52px] font-bold leading-[1.06] text-white">
              Built for the exploits{" "}
              <span className="text-[#9CA3AF]">still live today.</span>
            </h2>
            <p className="text-[14.5px] sm:text-[18px] text-[#A1A1AA] mt-3 sm:mt-4 leading-[1.55]">
              <span className="sm:hidden">
                Replay bugs, empty PQ contexts, and 1 MiB stacks — closed on-chain.
              </span>
              <span className="hidden sm:inline">
                Cross-account fee replays, empty post-quantum contexts, and default 1 MiB Rust stacks remain active across Stellar right now.
              </span>
            </p>
          </div>

          <div className="mt-10 sm:mt-14 grid gap-8 sm:gap-10 lg:grid-cols-[1.14fr_0.86fr] items-start">
            {/* Left: Interactive OpenZeppelin #1080 Replay Trace Console */}
            <div className="story-reveal rounded-[20px] sm:rounded-[22px] bg-[#12151C] border border-white/10 p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-white/10">
                <div>
                  <h3 className="display-tight text-[19px] sm:text-[21px] font-bold text-white">
                    OpenZeppelin #1080 Replay Diff
                  </h3>
                  <p className="hidden sm:block text-[13px] text-[#9CA3AF] mt-1">
                    Swapped V1 preimage-9 payer on shared-signer classic accounts.
                  </p>
                </div>
                <span className="font-mono-code text-[11px] sm:text-[11.5px] text-[#F87171]">
                  OPEN Dec 28 · PR #1081 unmerged
                </span>
              </div>

              <div className="space-y-3 font-mono-code text-[12px] sm:text-[13px]">
                {/* Unpatched Baseline */}
                <div className="rounded-[14px] bg-[#0A0C10] border border-[#EF4444]/30 p-3.5 sm:p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] sm:text-[11.5px] text-[#9CA3AF]">
                      oz1080-repro · unpatched Lazy
                    </p>
                    <p className="text-[#F87171] font-semibold">
                      EXPLOITED · victimB -0.005 USDC
                    </p>
                  </div>
                  <a
                    href={`${EXPLORER_BASE}/tx/3c3f0e4b6b77d3ac5cf21ac2c8830a7388bcca31378a9954ce21fdc3ac7727d9`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#93C5FD] hover:text-white hover:underline shrink-0 inline-flex items-center gap-0.5"
                  >
                    3c3f0e4b
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Patched Tollbox */}
                <div className="rounded-[14px] bg-[#0A0C10] border border-[#22C55E]/35 p-3.5 sm:p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] sm:text-[11.5px] text-[#9CA3AF]">
                      tollbox-paymaster · payer bound
                    </p>
                    <p className="text-[#4ADE80] font-semibold break-words">
                      {liveCheck.errorLine
                        ? `REVERTED · ${liveCheck.errorLine.slice(0, 72)}`
                        : "REVERTED · Error(Auth, InvalidAction)"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[#4ADE80] text-[11.5px] sm:text-[12px] font-semibold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {liveCheck.ledger ? `#${liveCheck.ledger.toLocaleString("en-US")}` : "Blocked"}
                  </span>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {liveCheck.busy ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    role="status"
                    aria-live="polite"
                    className="overflow-hidden"
                  >
                    <div className="rounded-[12px] bg-[#0A0C10] border border-[#F4CE49]/30 p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="text-white font-medium">
                          Replaying V1 preimage-9 on live Testnet RPC...
                        </span>
                        <span className="font-mono-code text-[11px] text-[#F4CE49]">Live</span>
                      </div>
                      <div className="relative h-[3px] w-full rounded-full bg-white/10 overflow-hidden">
                        <span className="progress-shimmer absolute inset-y-0 left-0 w-[42%] rounded-full bg-[#F4CE49]" />
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {liveCheck.errMsg ? (
                <p className="text-[12.5px] text-[#F87171]">{liveCheck.errMsg}</p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={runLiveOzCheck}
                  disabled={liveCheck.busy}
                  className="inline-flex items-center gap-2 h-[44px] px-5 rounded-[11px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0B0E] text-[13px] font-semibold cursor-pointer transition-colors disabled:opacity-60"
                >
                  {liveCheck.busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Replaying on Testnet...
                    </>
                  ) : (
                    <>
                      Simulate OZ #1080 live
                      <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
                    </>
                  )}
                </button>
                <Link
                  href="/app?tab=proof-lab"
                  className="inline-flex items-center justify-center h-[44px] px-4 rounded-[11px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-white text-[13px] font-semibold transition-colors"
                >
                  Full Proof Lab
                </Link>
                <a
                  href="https://github.com/OpenZeppelin/stellar-contracts/issues/1080"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#9CA3AF] hover:text-white underline underline-offset-4 ml-auto"
                >
                  Issue #1080
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Right: #2091 Context Audit + 16 KiB Systems Headroom */}
            <div className="story-reveal space-y-8 sm:space-y-9 lg:pl-6 lg:border-l lg:border-white/10">
              {/* #2091 Empty FIPS 204 Context Audit */}
              <div className="space-y-3.5 sm:space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-mono-num text-[44px] sm:text-[54px] font-bold tracking-[-0.035em] leading-none text-white">
                    13<span className="text-[#52525B]">/20</span>
                  </p>
                  <span className="font-mono-code text-[12px] sm:text-[12.5px] font-semibold text-[#F87171]">
                    65% empty context
                  </span>
                </div>

                <div
                  className="ctx-grid grid grid-cols-10 gap-1.5 sm:gap-2 w-fit"
                  aria-label="13 of 20 Mainnet ML-DSA Wasms pass an empty FIPS 204 context"
                >
                  {Array.from({ length: 20 }, (_, i) => (
                    <span
                      key={i}
                      className={`ctx-cell w-5 h-5 sm:w-[22px] sm:h-[22px] rounded-[5px] ${
                        i < 13 ? "bg-[#EF4444]" : "bg-[#2563EB]"
                      }`}
                    />
                  ))}
                </div>

                <p className="text-[13.5px] sm:text-[14px] text-[#A1A1AA] leading-[1.55]">
                  Mainnet ML-DSA Wasms with empty context. Tollbox enforces{" "}
                  <span className="font-mono-code text-white text-[12.5px]">
                    stellar-soroban-auth/v1
                  </span>
                  .
                </p>

                <a
                  href="https://github.com/orgs/stellar/discussions/2091"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#93C5FD] hover:text-white hover:underline underline-offset-4"
                >
                  Protocol Discussion #2091
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* 16 KiB Stack Memory Headroom */}
              <div className="pt-7 sm:pt-8 border-t border-white/10 space-y-3.5 sm:space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="display-tight text-[19px] sm:text-[20px] font-bold text-white">
                    16 KiB Wasm stack
                  </h3>
                  <span className="font-mono-code text-[12px] sm:text-[12.5px] font-semibold text-[#F4CE49]">
                    -94.1% min RAM
                  </span>
                </div>

                <p className="text-[13.5px] sm:text-[14px] text-[#A1A1AA] leading-[1.55]">
                  <span className="sm:hidden">
                    74/75 Mainnet contracts ship 1 MiB stack. Tollbox frees 1.0 MiB/call.
                  </span>
                  <span className="hidden sm:inline">
                    74 of 75 active Mainnet contracts ship Rust&apos;s default 1 MiB stack. Tollbox compiles to 16 KiB — freeing 1.0 MiB of headroom for nested calls.
                  </span>
                </p>

                <div className="space-y-2.5 pt-1 font-mono-code text-[11px] sm:text-[11.5px]">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[#9CA3AF]">
                      <span>Default Rust stack (74/75)</span>
                      <span>1,114 KiB</span>
                    </div>
                    <div className="h-[8px] w-full rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-full rounded-full bg-white/30" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[#F4CE49]">
                      <span>Tollbox (-zstack-size=16384)</span>
                      <span>64 KiB</span>
                    </div>
                    <div className="h-[8px] w-full rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-[6%] rounded-full bg-[#F4CE49]" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:gap-3 pt-3 border-t border-white/10 text-[11.5px] sm:text-[12px]">
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">29.6 KB</p>
                    <p className="text-[#9CA3AF] mt-0.5">Wasm</p>
                  </div>
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">28 / 28</p>
                    <p className="text-[#9CA3AF] mt-0.5">Tests</p>
                  </div>
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">0</p>
                    <p className="text-[#9CA3AF] mt-0.5">BN254</p>
                  </div>
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">4</p>
                    <p className="text-[#9CA3AF] mt-0.5">Live</p>
                  </div>
                </div>

                <a
                  href="https://github.com/kalepail/contract-lang-compare"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#93C5FD] hover:text-white hover:underline underline-offset-4"
                >
                  kalepail Mainnet stack survey
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 4: ATOMIC SETTLEMENT RAIL (Pure Porcelain #FFFFFF) */}
      <section className="w-full bg-white border-b border-[#E5E5E7]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-32">
          <div className="story-reveal max-w-[660px]">
            <h2 className="display-tight text-[30px] sm:text-[50px] font-bold leading-[1.06] text-[#0A0B0E]">
              One signature.{" "}
              <span className="text-[#71717A]">Zero leftover allowance.</span>
            </h2>
            <p className="text-[14.5px] sm:text-[18px] text-[#52525B] mt-3 sm:mt-4 leading-[1.55]">
              <span className="sm:hidden">Every fee settles inside one Soroban call.</span>
              <span className="hidden sm:inline">
                No recurring approve() traps and no lingering allowances. Every fee settles inside a single Soroban invocation.
              </span>
            </p>
          </div>

          <div className="settlement-rail mt-10 sm:mt-14 relative">
            {/* Scroll-scrubbed hairline progress track */}
            <div
              aria-hidden="true"
              className="hidden md:block relative h-[2px] w-full bg-[#ECECEF] mb-10 overflow-hidden"
            >
              <div className="settlement-rail-fill absolute inset-0 bg-[#0B5290]" />
            </div>

            <div className="grid gap-7 sm:gap-10 md:grid-cols-3">
              {FLOW_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="story-reveal space-y-2.5 sm:space-y-3.5">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-[11px] bg-[#0A0B0E] text-[#F4CE49] inline-flex items-center justify-center">
                        <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
                      </span>
                      <span className="font-mono-code text-[12px] font-medium text-[#71717A]">
                        Step {idx + 1}
                      </span>
                    </div>
                    <h3 className="display-tight text-[19px] sm:text-[21px] font-bold text-[#0A0B0E]">
                      {step.title}
                    </h3>
                    <p className="text-[14px] sm:text-[14.5px] text-[#52525B] leading-[1.6]">
                      <span className="sm:hidden">{step.short}</span>
                      <span className="hidden sm:inline">{step.body}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sleek Perforated Receipt Strip */}
          <div className="story-reveal relative mt-10 sm:mt-14 rounded-[18px] bg-[#F5F5F7] border border-dashed border-[#D2D2D7] px-5 sm:px-9 py-5 sm:py-6 grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
            <div>
              <p className="text-[11.5px] sm:text-[12px] font-medium text-[#71717A]">User XLM</p>
              <p className="font-mono-num text-[18px] sm:text-[20px] font-bold text-[#15803D] mt-1">
                0.0000000
              </p>
            </div>
            <div>
              <p className="text-[11.5px] sm:text-[12px] font-medium text-[#71717A]">Fee settled</p>
              <p className="font-mono-num text-[18px] sm:text-[20px] font-bold text-[#0A0B0E] mt-1">
                0.005 USDC
              </p>
            </div>
            <div>
              <p className="text-[11.5px] sm:text-[12px] font-medium text-[#71717A]">Allowance</p>
              <p className="font-mono-num text-[18px] sm:text-[20px] font-bold text-[#0A0B0E] mt-1">
                0
              </p>
            </div>
            <div>
              <p className="text-[11.5px] sm:text-[12px] font-medium text-[#71717A]">Replay guard</p>
              <p className="font-mono-code text-[17px] sm:text-[19px] font-semibold text-[#0B5290] mt-1">
                Nonce + 1
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
