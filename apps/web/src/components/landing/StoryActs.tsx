"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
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
    tag: "Standard",
    icon: KeyRound,
    feeXlm: "0.0269707 XLM",
    feeUsd: 0.00295,
    feeUsdLabel: "$0.00295",
    shortfallPct: "-69.5%",
    size: "2,588 B",
    metricLabel: "CPU",
    metricValue: "4,705,551",
    hash: "80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93",
  },
  passkey: {
    id: "passkey",
    label: "Passkey",
    tag: "Face ID / P-256",
    icon: Fingerprint,
    feeXlm: "0.0274285 XLM",
    feeUsd: 0.003,
    feeUsdLabel: "$0.00300",
    shortfallPct: "-70.0%",
    size: "2,852 B",
    metricLabel: "Verify",
    metricValue: "UP=0x01 · low-S",
    hash: "b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76",
  },
  mldsa65: {
    id: "mldsa65",
    label: "ML-DSA-65",
    tag: "CAP-87 PQ",
    icon: ShieldCheck,
    feeXlm: "0.0277399 XLM",
    feeUsd: 0.00304,
    feeUsdLabel: "$0.00304",
    shortfallPct: "-70.4%",
    size: "5,836 B",
    metricLabel: "CPU",
    metricValue: "6,748,927",
    hash: "f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c",
  },
} as const;

type SignerId = keyof typeof SIGNER_SPECS;

const WALKTHROUGH_STEPS = [
  {
    num: "01",
    title: "Pick a key",
    meta: "Ed25519 · Passkey · ML-DSA-65",
  },
  {
    num: "02",
    title: "Auto-drip 0.02 USDC",
    meta: "0.00 XLM account deployed",
  },
  {
    num: "03",
    title: "Sign & clear",
    meta: "0.005 USDC · Allowance 0",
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
  const [flowStep, setFlowStep] = useState<0 | 1 | 2>(0);
  const [flowPaused, setFlowPaused] = useState(false);
  const [signer, setSigner] = useState<SignerId>("passkey");
  const [liveCheck, setLiveCheck] = useState<LiveCheckState>({
    busy: false,
    ledger: null,
    errorLine: null,
    blocked: null,
    errMsg: null,
  });

  // Gentle auto-play across the 3 interactive app steps until visitor clicks one
  useEffect(() => {
    if (flowPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setFlowStep((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 3600);
    return () => window.clearInterval(id);
  }, [flowPaused]);

  const active = SIGNER_SPECS[signer];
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
          errMsg: json.error || "Check failed.",
        });
        return;
      }
      setLiveCheck({
        busy: false,
        ledger: typeof json.checkedLedger === "number" ? json.checkedLedger : null,
        errorLine:
          typeof json.tollboxError === "string"
            ? json.tollboxError
            : "Error(Auth, InvalidAction)",
        blocked: Boolean(json.tollboxBlocked),
        errMsg: null,
      });
    } catch {
      setLiveCheck({
        busy: false,
        ledger: null,
        errorLine: null,
        blocked: null,
        errMsg: "RPC unavailable.",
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
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: "power3.out",
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            },
          );
        });

        gsap.fromTo(
          ".split-divider-line",
          { scaleY: 0 },
          {
            scaleY: 1,
            duration: 0.85,
            ease: "power3.out",
            transformOrigin: "top center",
            scrollTrigger: { trigger: ".why-split", start: "top 80%", once: true },
          },
        );

        gsap.fromTo(
          ".ctx-cell",
          { autoAlpha: 0, scale: 0.5 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.3,
            stagger: 0.022,
            ease: "power2.out",
            scrollTrigger: { trigger: ".ctx-grid", start: "top 86%", once: true },
          },
        );
      });

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  return (
    <div ref={containerRef}>
      {/* =========================================================================
          ACT 1: PROBLEM -> SOLUTION (Unboxed Monumental Architectural Diptych)
          Zero rectangle cards — pure typographic scale contrast on #FFFFFF
         ========================================================================= */}
      <section
        id="why"
        className="w-full bg-white border-y border-[#E5E5E7] scroll-mt-14"
      >
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
          <div className="story-reveal text-left sm:text-center max-w-[660px] sm:mx-auto">
            <h2 className="display-tight text-[34px] sm:text-[56px] font-extrabold leading-[1.04] text-[#0A0B0E]">
              Users hold USDC.{" "}
              <span className="text-[#71717A]">Not XLM.</span>
            </h2>
          </div>

          <div className="why-split mt-12 sm:mt-16 grid gap-10 md:grid-cols-[1fr_auto_1fr] items-center">
            {/* Left: Classic G... Locked (Open canvas — no box!) */}
            <div className="story-reveal flex flex-col items-start md:items-end md:text-right md:pr-8">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#71717A] uppercase tracking-[0.06em]">
                <Lock className="w-3.5 h-3.5" strokeWidth={2.2} />
                Classic G...
              </span>
              <p className="font-mono-num text-[64px] sm:text-[88px] lg:text-[100px] font-extrabold tracking-[-0.04em] leading-[0.95] text-[#A1A1AA] mt-3">
                1.5<span className="text-[28px] sm:text-[36px] font-bold ml-1.5">XLM</span>
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-4 font-mono-code text-[12px] text-[#71717A]">
                <span className="px-2.5 py-1 rounded-full bg-[#F5F5F7]">1.0 base</span>
                <span>+</span>
                <span className="px-2.5 py-1 rounded-full bg-[#F5F5F7]">0.5 trustline</span>
              </div>
            </div>

            {/* Center: Kinetic Vertical Hairline + Matte Gold Pivot */}
            <div
              className="hidden md:flex flex-col items-center self-stretch py-2"
              aria-hidden="true"
            >
              <span className="split-divider-line w-px flex-1 bg-[#E2E2E6]" />
              <span className="my-3 w-11 h-11 rounded-full bg-[#F4CE49] text-[#0A0B0E] inline-flex items-center justify-center shadow-[0_8px_20px_-8px_rgba(244,206,73,0.9)]">
                <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
              </span>
              <span className="split-divider-line w-px flex-1 bg-[#E2E2E6]" />
            </div>

            {/* Mobile horizontal divider */}
            <div className="flex md:hidden items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-[#E5E5E7]" />
              <span className="w-9 h-9 rounded-full bg-[#F4CE49] text-[#0A0B0E] inline-flex items-center justify-center">
                <ArrowRight className="w-4 h-4 rotate-90" strokeWidth={2.5} />
              </span>
              <span className="h-px flex-1 bg-[#E5E5E7]" />
            </div>

            {/* Right: Tollbox C... Unlocked (Open canvas — no box!) */}
            <div className="story-reveal flex flex-col items-start md:pl-8">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#15803D] uppercase tracking-[0.06em]">
                <Unlock className="w-3.5 h-3.5" strokeWidth={2.2} />
                Tollbox C... Smart Account
              </span>
              <p className="font-mono-num text-[64px] sm:text-[88px] lg:text-[100px] font-extrabold tracking-[-0.04em] leading-[0.95] text-[#15803D] mt-3">
                0.00<span className="text-[28px] sm:text-[36px] font-bold text-[#0A0B0E] ml-1.5">XLM</span>
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-4">
                <span className="font-mono-code text-[12px] font-semibold text-[#0A0B0E] px-2.5 py-1 rounded-full bg-[#E8F8EE]">
                  0.005 USDC fee
                </span>
                <a
                  href={`${EXPLORER_BASE}/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono-code text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4"
                >
                  b1e63215...
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          ACT 2: INTERACTIVE 3-TAP USER FLOW (How It Works + Cara Pakai in 1!)
          Playable visual stage that morphs through Pick Key -> Drip -> Cleared Ticket
         ========================================================================= */}
      <section id="flow" className="w-full bg-[#F5F5F7] scroll-mt-14">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
          <div className="story-reveal flex flex-wrap items-end justify-between gap-4">
            <h2 className="display-tight text-[34px] sm:text-[52px] font-extrabold leading-[1.05] text-[#0A0B0E]">
              Three taps.{" "}
              <span className="text-[#71717A]">Zero XLM.</span>
            </h2>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B5290] hover:underline underline-offset-4"
            >
              Run live in Counter
              <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
            </Link>
          </div>

          <div className="mt-10 sm:mt-14 grid gap-10 lg:grid-cols-[0.82fr_1.18fr] items-center">
            {/* Left: Unboxed Interactive 3-Step Rail */}
            <div className="story-reveal divide-y divide-[#DFDFE4] border-y border-[#DFDFE4]">
              {WALKTHROUGH_STEPS.map((item, idx) => {
                const isActive = flowStep === idx;
                return (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => {
                      setFlowPaused(true);
                      setFlowStep(idx as 0 | 1 | 2);
                    }}
                    className={`group relative w-full py-5 sm:py-6 pl-5 pr-3 text-left flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isActive ? "text-[#0A0B0E]" : "text-[#71717A] hover:text-[#0A0B0E]"
                    }`}
                  >
                    {/* Crisp active cobalt progress marker on the left edge of the rail */}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-full transition-colors ${
                        isActive ? "bg-[#0B5290]" : "bg-transparent group-hover:bg-[#D2D2D7]"
                      }`}
                    />
                    <div>
                      <div className="flex items-baseline gap-3">
                        <span
                          className={`font-mono-code text-[12px] font-semibold ${
                            isActive ? "text-[#0B5290]" : "text-[#A1A1AA]"
                          }`}
                        >
                          {item.num}
                        </span>
                        <span className="display-tight text-[21px] sm:text-[24px] font-bold">
                          {item.title}
                        </span>
                      </div>
                      <p className="font-mono-code text-[12px] text-[#71717A] mt-1 pl-7">
                        {item.meta}
                      </p>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isActive
                          ? "text-[#0B5290] translate-x-0.5"
                          : "text-[#C4C4CC] group-hover:text-[#71717A]"
                      }`}
                      strokeWidth={2.2}
                    />
                  </button>
                );
              })}
            </div>

            {/* Right: Morphing Visual App Stage (Sculpted Blueprint/Obsidian Frame) */}
            <div className="story-reveal relative rounded-[26px] blueprint-surface px-5 py-7 sm:p-8 min-h-[360px] sm:min-h-[396px] flex flex-col items-center justify-center gap-5 overflow-hidden">
              {flowStep === 0 ? (
                <motion.div
                  key="step-0"
                  initial={{ opacity: 0.2, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="w-full max-w-[430px] rounded-[20px] bg-white p-5 sm:p-6 shadow-[0_28px_60px_-18px_rgba(2,18,40,0.52)] space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TollboxMark variant="obsidian" size={24} />
                      <span className="text-[13px] font-bold text-[#0A0B0E]">Counter</span>
                    </div>
                    <span className="font-mono-code text-[11px] font-semibold text-[#15803D] bg-[#E8F8EE] px-2.5 py-0.5 rounded-full">
                      0.00 XLM
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "Ed25519", sub: "Fastest", icon: KeyRound, active: false },
                      { label: "Passkey", sub: "Face ID", icon: Fingerprint, active: true },
                      { label: "ML-DSA", sub: "CAP-87", icon: ShieldCheck, active: false },
                    ].map((k) => {
                      const KIcon = k.icon;
                      return (
                        <div
                          key={k.label}
                          className={`rounded-[12px] p-3 border ${
                            k.active
                              ? "bg-[#EFF6FF] border-[#0B5290]"
                              : "bg-[#F5F5F7] border-[#E5E5E7]"
                          }`}
                        >
                          <KIcon
                            className={`w-4 h-4 mb-2 ${
                              k.active ? "text-[#0B5290]" : "text-[#71717A]"
                            }`}
                            strokeWidth={2}
                          />
                          <p className="text-[12.5px] font-bold text-[#0A0B0E]">{k.label}</p>
                          <p className="text-[10.5px] text-[#71717A]">{k.sub}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="h-[42px] rounded-[11px] bg-[#0A0B0E] text-white text-[13px] font-semibold flex items-center justify-center gap-2">
                    <span>Create free demo account</span>
                    <span className="w-5 h-5 rounded-[5px] bg-[#F4CE49] text-[#0A0B0E] inline-flex items-center justify-center">
                      <ArrowRight className="w-3 h-3" strokeWidth={2.5} />
                    </span>
                  </div>
                </motion.div>
              ) : flowStep === 1 ? (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0.2, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="w-full max-w-[430px] rounded-[20px] bg-white p-5 sm:p-6 shadow-[0_28px_60px_-18px_rgba(2,18,40,0.52)] space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Loader2
                        className="w-4 h-4 text-[#0B5290] animate-spin"
                        strokeWidth={2.4}
                      />
                      <span className="text-[13.5px] font-bold text-[#0A0B0E]">
                        Creating zero-XLM account
                      </span>
                    </div>
                    <span className="font-mono-code text-[11px] font-semibold bg-[#EFF6FF] text-[#0B5290] px-2 py-0.5 rounded-full">
                      3/3
                    </span>
                  </div>

                  <div className="relative h-[5px] w-full rounded-full bg-[#E5E5EA] overflow-hidden">
                    <div className="h-full w-[82%] rounded-full bg-[#0B5290]" />
                    <span className="progress-shimmer absolute inset-y-0 left-0 w-[36%] rounded-full bg-gradient-to-r from-transparent via-white/80 to-transparent" />
                  </div>

                  <div className="space-y-2.5 text-[12.5px]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-[#71717A]">
                        <span className="w-4 h-4 rounded-full bg-[#15803D] text-white inline-flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </span>
                        Device Passkey (P-256)
                      </span>
                      <span className="font-mono-code text-[11px] text-[#15803D]">Done</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-[#71717A]">
                        <span className="w-4 h-4 rounded-full bg-[#15803D] text-white inline-flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </span>
                        Deploy C... smart account
                      </span>
                      <span className="font-mono-code text-[11px] text-[#15803D]">Done</span>
                    </div>
                    <div className="flex items-center justify-between font-semibold text-[#0A0B0E]">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-[#0B5290] text-white inline-flex items-center justify-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        </span>
                        Drip 0.02 real Circle USDC
                      </span>
                      <span className="font-mono-code text-[11px] text-[#0B5290]">Testnet</span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0.2, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="w-full max-w-[430px] obsidian-liquid-glass rounded-[20px] p-5 sm:p-6 shadow-[0_28px_60px_-18px_rgba(2,14,32,0.7)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <TollboxMark variant="emerald" size={28} />
                      <div>
                        <p className="font-mono-code text-[10.5px] text-[#A1A1AA]">Protocol 30</p>
                        <p className="text-[16px] font-bold text-white leading-tight">
                          Payment cleared
                        </p>
                      </div>
                    </div>
                    <span className="jelly-badge-mint-dark px-2.5 py-1 rounded-[7px] text-[11px] font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Cleared
                    </span>
                  </div>

                  <div className="my-4 border-t border-dashed border-white/20" />

                  <div className="grid grid-cols-2 gap-3 rounded-[12px] bg-white/[0.06] border border-white/10 p-3.5">
                    <div>
                      <p className="text-[11px] text-[#A1A1AA]">User XLM</p>
                      <p className="font-mono-num text-[22px] font-bold text-[#4ADE80]">
                        0.0000000
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-[#A1A1AA]">Fee paid</p>
                      <p className="font-mono-num text-[19px] font-bold text-white">
                        0.005 <span className="text-[#F4CE49] text-[13px]">USDC</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-[12px] font-mono-code">
                    <span className="text-[#A1A1AA]">Allowance: 0 · Nonce + 1</span>
                    <Link
                      href="/app"
                      className="inline-flex items-center gap-1 font-sans font-semibold text-[#F4CE49] hover:underline underline-offset-4"
                    >
                      Try now
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              )}

              {/* Direct interactive step pills on the cobalt stage */}
              <div
                className="flex items-center gap-2"
                role="tablist"
                aria-label="Walkthrough step preview"
              >
                {WALKTHROUGH_STEPS.map((item, idx) => {
                  const isActive = flowStep === idx;
                  return (
                    <button
                      key={`pill-${item.num}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Step ${item.num}: ${item.title}`}
                      onClick={() => {
                        setFlowPaused(true);
                        setFlowStep(idx as 0 | 1 | 2);
                      }}
                      className={`h-[7px] rounded-full transition-all cursor-pointer ${
                        isActive
                          ? "w-7 bg-[#F4CE49]"
                          : "w-2 bg-white/35 hover:bg-white/65"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          ACT 3: OPEN APPLE-KEYNOTE COST RULER & 3 SIGNERS (Pure #FFFFFF, ZERO Box!)
         ========================================================================= */}
      <section
        id="economics"
        className="w-full bg-white border-y border-[#E5E5E7] scroll-mt-14"
      >
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
          <div className="story-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <h2 className="display-tight text-[34px] sm:text-[52px] font-extrabold leading-[1.05] text-[#0A0B0E]">
                Metered live.{" "}
                <span className="text-[#71717A]">Any key.</span>
              </h2>
              <p className="text-[15px] text-[#52525B] mt-2">
                Flat $0.0009 loses 70% on first-tx rent.
              </p>
            </div>

            <div
              className="inline-flex p-1 rounded-[12px] bg-[#F0F0F4] border border-[#E2E2E8] gap-1 self-start lg:self-auto"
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
                    className={`relative px-3.5 sm:px-4 py-2 rounded-[9px] text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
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

          {/* Open Full-Width Precision Scale (Zero Outer Card Box!) */}
          <div
            className="story-reveal relative mt-12 sm:mt-14 space-y-7"
            role="img"
            aria-label={`Cost comparison for ${active.label}: flat $0.00090 versus measured ${active.feeUsdLabel} and Tollbox $0.00500 floor`}
          >
            <div
              aria-hidden="true"
              className="hidden sm:block pointer-events-none absolute top-0 bottom-8 border-l border-dashed border-[#0B5290]/45 z-10 transition-all duration-300"
              style={{ left: `${breakEvenPct}%` }}
            >
              <span className="absolute -top-6 -translate-x-1/2 font-mono-code text-[10.5px] font-semibold text-[#0B5290] bg-[#EFF6FF] px-2 py-0.5 rounded whitespace-nowrap">
                Actual rent
              </span>
            </div>

            {/* Track 1 */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-[#0A0B0E]">soroban-gaskit</span>
                  <span className="rounded-full bg-[#FEF2F2] text-[#B91C1C] px-2 py-0.5 font-mono-code text-[11px] font-semibold">
                    {active.shortfallPct}
                  </span>
                </div>
                <span className="font-mono-code font-bold text-[#B91C1C]">$0.00090</span>
              </div>
              <div className="h-[11px] w-full rounded-full bg-[#F2F2F5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#DC2626] transition-all duration-300"
                  style={{ width: `${flatPct}%` }}
                />
              </div>
            </div>

            {/* Track 2 */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-[#0A0B0E]">{active.label} first tx</span>
                  <span className="font-mono-code text-[12px] text-[#71717A] hidden sm:inline">
                    {active.feeXlm}
                  </span>
                </div>
                <span className="font-mono-code font-bold text-[#0B5290]">
                  {active.feeUsdLabel}
                </span>
              </div>
              <div className="h-[11px] w-full rounded-full bg-[#F2F2F5] overflow-hidden">
                <motion.div
                  key={`open-bar-${active.id}`}
                  initial={{ width: "48%" }}
                  animate={{ width: `${breakEvenPct}%` }}
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                  className="h-full rounded-full bg-[#0B5290]"
                />
              </div>
            </div>

            {/* Track 3 */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-[#0A0B0E]">Tollbox floor</span>
                  <span className="rounded-full bg-[#E8F8EE] text-[#15803D] px-2 py-0.5 text-[11px] font-semibold">
                    +200 bps buffer
                  </span>
                </div>
                <span className="font-mono-code font-bold text-[#15803D]">$0.00500</span>
              </div>
              <div className="h-[11px] w-full rounded-full bg-[#F2F2F5] overflow-hidden">
                <div className="h-full w-full rounded-full bg-[#15803D]" />
              </div>
            </div>

            <div className="flex justify-between pt-1 font-mono-code text-[11px] text-[#A1A1AA]">
              <span>$0.000</span>
              <span>$0.0025</span>
              <span>$0.0050</span>
            </div>
          </div>

          {/* Open 4-Column Architectural Spec Strip (No box!) */}
          <div className="story-reveal mt-10 pt-7 border-t border-[#E5E5E7] grid grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-6 items-center">
            <div>
              <p className="text-[11.5px] text-[#71717A]">Live Testnet fee</p>
              <p className="font-mono-code text-[15px] font-semibold text-[#0A0B0E] mt-0.5">
                {active.feeXlm}
              </p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#71717A]">Raw tx · {active.metricLabel}</p>
              <p className="font-mono-code text-[15px] font-semibold text-[#0A0B0E] mt-0.5">
                {active.size} · <span className="text-[#0B5290]">{active.metricValue}</span>
              </p>
            </div>
            <div>
              <p className="text-[11.5px] text-[#71717A]">Verified proof · $0.1095/XLM</p>
              <div className="flex items-center gap-3 mt-0.5">
                <a
                  href={`${EXPLORER_BASE}/tx/${active.hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-mono-code text-[13px] font-semibold text-[#0B5290] hover:underline underline-offset-4"
                >
                  {active.hash.slice(0, 10)}...
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://github.com/yigitturaan/soroban-gaskit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] text-[#71717A] hover:text-[#0A0B0E] hover:underline underline-offset-4"
                >
                  gaskit ↗
                </a>
              </div>
            </div>
            <Link
              href={`/app?signer=${active.id}`}
              className="col-span-2 lg:col-span-1 inline-flex items-center justify-center gap-2 h-[44px] px-5 rounded-[11px] bg-[#0A0B0E] hover:bg-[#1F2229] text-white text-[13px] font-semibold transition-colors shrink-0"
            >
              Try {active.label}
              <ArrowRight className="w-4 h-4 text-[#F4CE49]" strokeWidth={2.2} />
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================================
          ACT 4: SPACE OBSIDIAN SECURITY THEATER (#0A0C10 — Unboxed Hairline Console)
         ========================================================================= */}
      <section id="security" className="dark-surface w-full bg-[#0A0C10] text-white scroll-mt-14">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
          <div className="story-reveal max-w-[540px]">
            <h2 className="display-tight text-[34px] sm:text-[54px] font-extrabold leading-[1.05] text-white">
              Live exploits,{" "}
              <span className="text-[#9CA3AF]">blocked.</span>
            </h2>
          </div>

          <div className="mt-10 sm:mt-14 grid gap-10 lg:grid-cols-[1.12fr_0.88fr] items-start">
            {/* Left: Open Live OZ #1080 Trace Stream */}
            <div className="story-reveal space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-white/12">
                <h3 className="display-tight text-[21px] font-bold text-white">
                  OpenZeppelin #1080
                </h3>
                <span className="font-mono-code text-[11.5px] text-[#F87171]">
                  OPEN Dec 28 · PR #1081 unmerged
                </span>
              </div>

              <div className="divide-y divide-white/10 font-mono-code text-[12.5px] sm:text-[13px]">
                <div className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] text-[#9CA3AF]">oz1080-repro</p>
                    <p className="text-[#F87171] font-semibold">EXPLOITED · -0.005 USDC</p>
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

                <div className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] text-[#9CA3AF]">tollbox-paymaster</p>
                    <p className="text-[#4ADE80] font-semibold break-words">
                      {liveCheck.errorLine
                        ? `REVERTED · ${liveCheck.errorLine.slice(0, 62)}`
                        : "REVERTED · Error(Auth, InvalidAction)"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[#4ADE80] text-[12px] font-semibold shrink-0">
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
                    <div className="py-2 space-y-2">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-white/90 font-medium">
                          Replaying on live Testnet RPC...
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

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={runLiveOzCheck}
                  disabled={liveCheck.busy}
                  className="inline-flex items-center gap-2 h-[44px] px-5 rounded-[11px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0B0E] text-[13px] font-semibold cursor-pointer transition-colors disabled:opacity-60"
                >
                  {liveCheck.busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Replaying...
                    </>
                  ) : (
                    <>
                      Simulate live
                      <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
                    </>
                  )}
                </button>
                <Link
                  href="/app?tab=proof-lab"
                  className="inline-flex items-center justify-center h-[44px] px-4 rounded-[11px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-white text-[13px] font-semibold transition-colors"
                >
                  Proof Lab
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

            {/* Right: #2091 Matrix + 16 KiB Stack Gauge */}
            <div className="story-reveal space-y-8 lg:pl-8 lg:border-l lg:border-white/12">
              <div className="space-y-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-mono-num text-[44px] sm:text-[52px] font-bold tracking-[-0.035em] leading-none text-white">
                    13<span className="text-[#52525B]">/20</span>
                  </p>
                  <span className="font-mono-code text-[12px] font-semibold text-[#F87171]">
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

                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <span className="font-mono-code text-white/90 text-[12.5px]">
                    stellar-soroban-auth/v1
                  </span>
                  <a
                    href="https://github.com/orgs/stellar/discussions/2091"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#93C5FD] hover:text-white hover:underline underline-offset-4"
                  >
                    Discussion #2091
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="pt-7 border-t border-white/12 space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="display-tight text-[19px] sm:text-[20px] font-bold text-white">
                    16 KiB stack
                  </h3>
                  <span className="font-mono-code text-[12px] font-semibold text-[#F4CE49]">
                    -94.1% RAM
                  </span>
                </div>

                <div className="space-y-2.5 font-mono-code text-[11px] sm:text-[11.5px]">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[#9CA3AF]">
                      <span>74/75 Mainnet</span>
                      <span>1,114 KiB</span>
                    </div>
                    <div className="h-[8px] w-full rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-full rounded-full bg-white/30" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[#F4CE49]">
                      <span>Tollbox</span>
                      <span>64 KiB</span>
                    </div>
                    <div className="h-[8px] w-full rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-[6%] rounded-full bg-[#F4CE49]" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-white/10 text-[11.5px]">
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">
                      29.6 KB
                    </p>
                    <p className="text-[#9CA3AF] mt-0.5">Wasm</p>
                  </div>
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">
                      28 / 28
                    </p>
                    <p className="text-[#9CA3AF] mt-0.5">Tests</p>
                  </div>
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">
                      0
                    </p>
                    <p className="text-[#9CA3AF] mt-0.5">BN254</p>
                  </div>
                  <div>
                    <p className="font-mono-num font-bold text-white text-[14px] sm:text-[15px]">
                      4
                    </p>
                    <p className="text-[#9CA3AF] mt-0.5">Live</p>
                  </div>
                </div>

                <a
                  href="https://github.com/kalepail/contract-lang-compare"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#93C5FD] hover:text-white hover:underline underline-offset-4"
                >
                  Stack survey
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
