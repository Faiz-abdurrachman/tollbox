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
    sublabel: "Standard",
    icon: KeyRound,
    headline: "Fastest zero-XLM account.",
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
    sublabel: "WebAuthn · P-256",
    icon: Fingerprint,
    headline: "Face ID & Touch ID.",
    feeXlm: "0.0274285 XLM",
    feeUsd: 0.003,
    feeUsdLabel: "$0.00300",
    shortfallPct: "-70.0%",
    size: "2,852 B",
    metricLabel: "Checks",
    metricValue: "UP=0x01 · low-S",
    hash: "b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76",
  },
  mldsa65: {
    id: "mldsa65",
    label: "ML-DSA-65",
    sublabel: "CAP-87 · PQ",
    icon: ShieldCheck,
    headline: "Post-quantum FIPS 204.",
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

const FLOW_STEPS = [
  {
    icon: KeyRound,
    title: "Sign locally",
    copy: "Ed25519, Passkey, or ML-DSA-65.",
  },
  {
    icon: Activity,
    title: "Quote live",
    copy: "Reflector SEP-40 · 900s max.",
  },
  {
    icon: TicketCheck,
    title: "Settle in 1 tx",
    copy: "Direct USDC · Nonce + 1.",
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
            { autoAlpha: 0, y: 22 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.72,
              ease: "power3.out",
              scrollTrigger: {
                trigger: el,
                start: "top 86%",
                once: true,
              },
            },
          );
        });

        gsap.fromTo(
          ".pass-classic",
          { autoAlpha: 0, x: -18, y: 10 },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            duration: 0.75,
            ease: "power3.out",
            scrollTrigger: { trigger: ".passes-stage", start: "top 84%", once: true },
          },
        );
        gsap.fromTo(
          ".pass-smart",
          { autoAlpha: 0, x: 18, y: 10 },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            duration: 0.75,
            delay: 0.08,
            ease: "power3.out",
            scrollTrigger: { trigger: ".passes-stage", start: "top 84%", once: true },
          },
        );

        gsap.fromTo(
          ".ctx-cell",
          { autoAlpha: 0, scale: 0.55 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.32,
            stagger: 0.022,
            ease: "power2.out",
            scrollTrigger: { trigger: ".ctx-grid", start: "top 86%", once: true },
          },
        );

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
      {/* CHAPTER 1: THE ACCOUNT SHIFT (Pure Porcelain #FFFFFF — Visual-First, Zero Paragraph) */}
      <section
        id="why"
        className="w-full bg-white border-y border-[#E5E5E7] scroll-mt-14"
      >
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-28">
          <div className="story-reveal max-w-[600px]">
            <h2 className="display-tight text-[32px] sm:text-[52px] font-bold leading-[1.06] text-[#0A0B0E]">
              Users hold USDC.{" "}
              <span className="text-[#71717A]">Not XLM.</span>
            </h2>
          </div>

          <div className="passes-stage mt-9 sm:mt-12 grid gap-4 sm:gap-6 md:grid-cols-2 items-stretch">
            {/* Classic G... Locked Pass */}
            <div className="pass-classic rounded-[20px] sm:rounded-[22px] bg-[#F5F5F7] border border-[#E5E5E7] p-6 sm:p-9 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-[11px] bg-white border border-[#E2E2E6] text-[#71717A] inline-flex items-center justify-center shrink-0">
                    <Lock className="w-[18px] h-[18px]" strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-[14.5px] sm:text-[15px] font-bold text-[#0A0B0E]">
                      Classic G...
                    </p>
                    <p className="font-mono-code text-[11px] text-[#71717A] mt-0.5">
                      Locked reserve
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#E8E8EC] px-2.5 py-1 text-[11px] font-semibold text-[#52525B] shrink-0">
                  Blocked at $0
                </span>
              </div>

              <p className="font-mono-num text-[46px] sm:text-[64px] font-bold tracking-[-0.035em] leading-none text-[#71717A] my-7 sm:my-10">
                1.5000 <span className="text-[20px] sm:text-[26px] font-semibold">XLM</span>
              </p>

              <div className="grid grid-cols-2 gap-4 pt-4 sm:pt-5 border-t border-[#E2E2E6] text-[12.5px] sm:text-[13px]">
                <div>
                  <p className="text-[#71717A]">Base</p>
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
                      Tollbox C...
                    </p>
                    <p className="font-mono-code text-[11px] text-[#93C5FD] mt-0.5">
                      CAP-71 · Protocol 30
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/25 border border-[#4ADE80]/30 px-2.5 py-1 text-[11px] font-semibold text-[#4ADE80] shrink-0">
                  <Unlock className="w-3 h-3" strokeWidth={2.2} />
                  Zero reserve
                </span>
              </div>

              <p className="font-mono-num text-[46px] sm:text-[64px] font-bold tracking-[-0.035em] leading-none text-[#4ADE80] my-7 sm:my-10">
                0.0000 <span className="text-[20px] sm:text-[26px] font-semibold text-white">XLM</span>
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 sm:pt-5 border-t border-white/12 text-[12.5px] sm:text-[13px]">
                <div className="flex items-center gap-5">
                  <div>
                    <p className="text-white/55">Native XLM</p>
                    <p className="font-mono-num font-semibold text-white mt-0.5">0.0000000</p>
                  </div>
                  <div>
                    <p className="text-white/55">Fee</p>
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
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-28">
          <div className="story-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
            <div>
              <h2 className="display-tight text-[32px] sm:text-[50px] font-bold leading-[1.06] text-[#0A0B0E]">
                Metered live.{" "}
                <span className="text-[#71717A]">Any key.</span>
              </h2>
              <p className="text-[14.5px] sm:text-[17px] text-[#52525B] mt-2.5 leading-[1.5]">
                Flat $0.0009 loses 70%. Reflector prices live.
              </p>
            </div>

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

          <div className="story-reveal mt-8 sm:mt-10 rounded-[22px] bg-white border border-[#E5E5E7] overflow-hidden grid lg:grid-cols-[1.12fr_0.88fr]">
            {/* Left: Precision Cost Scale */}
            <div className="p-6 sm:p-10 flex flex-col justify-between gap-7">
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="display-tight text-[18px] sm:text-[20px] font-bold text-[#0A0B0E]">
                    First-tx rent vs. fee
                  </h3>
                  <span className="font-mono-code text-[11.5px] text-[#71717A] shrink-0">
                    $0.1095 / XLM
                  </span>
                </div>

                <div
                  className="relative mt-8 space-y-6"
                  role="img"
                  aria-label={`Cost comparison for ${active.label}: flat $0.00090 versus measured ${active.feeUsdLabel} and Tollbox $0.00500 floor`}
                >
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
                        <span className="font-semibold text-[#0A0B0E]">soroban-gaskit</span>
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

                  {/* Row 2: Selected signer measured */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#0A0B0E]">{active.label}</span>
                        <span className="font-mono-code text-[11.5px] text-[#71717A] hidden sm:inline">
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

                  {/* Row 3: Tollbox floor */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#0A0B0E]">Tollbox floor</span>
                        <span className="rounded-full bg-[#E8F8EE] text-[#15803D] px-2 py-0.5 text-[11px] font-semibold">
                          +200 bps
                        </span>
                      </div>
                      <span className="font-mono-code font-semibold text-[#15803D]">$0.00500</span>
                    </div>
                    <div className="h-[10px] w-full rounded-full bg-[#F2F2F5] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-[#15803D]" />
                    </div>
                  </div>

                  <div className="flex justify-between pt-2 border-t border-[#EFEFF2] font-mono-code text-[11px] text-[#A1A1AA]">
                    <span>$0.000</span>
                    <span>$0.0025</span>
                    <span>$0.0050</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0F0F2] text-[12px] text-[#71717A]">
                <span>Horizon Testnet · Dec 30</span>
                <a
                  href="https://github.com/yigitturaan/soroban-gaskit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0B5290] hover:underline underline-offset-4"
                >
                  soroban-gaskit
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Right: Recessed Active Signer Tray */}
            <div className="bg-[#FAFAFC] border-t lg:border-t-0 lg:border-l border-[#E5E5E7] p-6 sm:p-10 flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="space-y-5"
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

                  <p className="display-tight text-[24px] font-bold leading-[1.18] text-[#0A0B0E]">
                    {active.headline}
                  </p>

                  <dl className="divide-y divide-[#EAEAEF] text-[13.5px]">
                    <div className="flex justify-between gap-4 py-3">
                      <dt className="text-[#71717A]">Testnet fee</dt>
                      <dd className="font-mono-code font-semibold text-[#0A0B0E]">
                        {active.feeXlm}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-3">
                      <dt className="text-[#71717A]">Tx size</dt>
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

              <div className="flex flex-wrap items-center justify-between gap-3 pt-6 mt-2">
                <Link
                  href={`/app?signer=${active.id}`}
                  className="inline-flex items-center gap-2 h-[44px] px-5 rounded-[11px] bg-[#0A0B0E] hover:bg-[#1F2229] text-white text-[13px] font-semibold transition-colors"
                >
                  Try {active.label}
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

      {/* CHAPTER 3: LIVE SECURITY & PROTOCOL 30 PROOF (Space Obsidian #0A0C10 — Zero Paragraph Wall) */}
      <section id="security" className="dark-surface w-full bg-[#0A0C10] text-white scroll-mt-14">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-28">
          <div className="story-reveal max-w-[540px]">
            <h2 className="display-tight text-[32px] sm:text-[52px] font-bold leading-[1.06] text-white">
              Live exploits,{" "}
              <span className="text-[#9CA3AF]">blocked.</span>
            </h2>
          </div>

          <div className="mt-9 sm:mt-12 grid gap-8 sm:gap-10 lg:grid-cols-[1.14fr_0.86fr] items-start">
            {/* Left: Interactive OpenZeppelin #1080 Replay Diff */}
            <div className="story-reveal rounded-[20px] sm:rounded-[22px] bg-[#12151C] border border-white/10 p-5 sm:p-8 flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-white/10">
                <h3 className="display-tight text-[19px] sm:text-[21px] font-bold text-white">
                  OpenZeppelin #1080
                </h3>
                <span className="font-mono-code text-[11px] sm:text-[11.5px] text-[#F87171]">
                  OPEN Dec 28 · PR #1081 unmerged
                </span>
              </div>

              <div className="space-y-3 font-mono-code text-[12px] sm:text-[13px]">
                <div className="rounded-[14px] bg-[#0A0C10] border border-[#EF4444]/30 p-3.5 sm:p-4 flex items-start justify-between gap-3">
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

                <div className="rounded-[14px] bg-[#0A0C10] border border-[#22C55E]/35 p-3.5 sm:p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] text-[#9CA3AF]">tollbox-paymaster</p>
                    <p className="text-[#4ADE80] font-semibold break-words">
                      {liveCheck.errorLine
                        ? `REVERTED · ${liveCheck.errorLine.slice(0, 60)}`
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
                        <span className="text-white font-medium">Replaying on Testnet RPC...</span>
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

            {/* Right: #2091 Matrix + 16 KiB Stack Bar */}
            <div className="story-reveal space-y-8 lg:pl-6 lg:border-l lg:border-white/10">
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

              <div className="pt-7 border-t border-white/10 space-y-4">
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

      {/* CHAPTER 4: ATOMIC SETTLEMENT RAIL (Pure Porcelain #FFFFFF — Minimal Visual Rail) */}
      <section className="w-full bg-white border-b border-[#E5E5E7]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-28">
          <div className="story-reveal max-w-[540px]">
            <h2 className="display-tight text-[32px] sm:text-[50px] font-bold leading-[1.06] text-[#0A0B0E]">
              One sign.{" "}
              <span className="text-[#71717A]">Zero allowance.</span>
            </h2>
          </div>

          <div className="settlement-rail mt-10 sm:mt-12 relative">
            <div
              aria-hidden="true"
              className="hidden md:block relative h-[2px] w-full bg-[#ECECEF] mb-9 overflow-hidden"
            >
              <div className="settlement-rail-fill absolute inset-0 bg-[#0B5290]" />
            </div>

            <div className="grid gap-7 sm:gap-10 md:grid-cols-3">
              {FLOW_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="story-reveal space-y-2.5">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-[11px] bg-[#0A0B0E] text-[#F4CE49] inline-flex items-center justify-center">
                        <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
                      </span>
                      <span className="font-mono-code text-[12px] font-medium text-[#71717A]">
                        0{idx + 1}
                      </span>
                    </div>
                    <h3 className="display-tight text-[19px] sm:text-[21px] font-bold text-[#0A0B0E]">
                      {step.title}
                    </h3>
                    <p className="text-[14px] text-[#52525B]">{step.copy}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="story-reveal relative mt-10 sm:mt-12 rounded-[18px] bg-[#F5F5F7] border border-dashed border-[#D2D2D7] px-5 sm:px-9 py-5 sm:py-6 grid grid-cols-2 md:grid-cols-4 gap-5">
            <div>
              <p className="text-[11.5px] font-medium text-[#71717A]">User XLM</p>
              <p className="font-mono-num text-[18px] sm:text-[20px] font-bold text-[#15803D] mt-0.5">
                0.0000000
              </p>
            </div>
            <div>
              <p className="text-[11.5px] font-medium text-[#71717A]">Fee</p>
              <p className="font-mono-num text-[18px] sm:text-[20px] font-bold text-[#0A0B0E] mt-0.5">
                0.005 USDC
              </p>
            </div>
            <div>
              <p className="text-[11.5px] font-medium text-[#71717A]">Allowance</p>
              <p className="font-mono-num text-[18px] sm:text-[20px] font-bold text-[#0A0B0E] mt-0.5">
                0
              </p>
            </div>
            <div>
              <p className="text-[11.5px] font-medium text-[#71717A]">Replay guard</p>
              <p className="font-mono-code text-[17px] sm:text-[19px] font-semibold text-[#0B5290] mt-0.5">
                Nonce + 1
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
