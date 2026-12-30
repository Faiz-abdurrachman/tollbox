"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  TicketCheck,
  Unlock,
} from "lucide-react";
import { EXPLORER_BASE } from "@/lib/constants";

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

const FEE_BARS = [
  {
    label: "soroban-gaskit flat",
    value: "$0.00090",
    detail: "Loses 69.5% on first tx",
    scale: 0.18,
    color: "bg-[#DC2626]",
    textColor: "text-[#B91C1C]",
  },
  {
    label: "Ed25519 smart account",
    value: "$0.00295",
    detail: "0.02697 XLM live Testnet",
    scale: 0.59,
    color: "bg-[#0A0A0A]",
    textColor: "text-[#0A0A0A]",
  },
  {
    label: "Passkey (secp256r1)",
    value: "$0.00300",
    detail: "0.02743 XLM live Testnet",
    scale: 0.6,
    color: "bg-[#0B5290]",
    textColor: "text-[#0B5290]",
  },
  {
    label: "ML-DSA-65 post-quantum",
    value: "$0.00304",
    detail: "0.02774 XLM live Testnet",
    scale: 0.608,
    color: "bg-[#525252]",
    textColor: "text-[#525252]",
  },
  {
    label: "Tollbox minimum floor",
    value: "$0.00500",
    detail: "Covers first-tx rent",
    scale: 1,
    color: "bg-[#15803D]",
    textColor: "text-[#15803D]",
  },
] as const;

const SIGNER_SPECS = {
  ed25519: {
    id: "ed25519",
    label: "Ed25519",
    badge: "Standard · Fastest",
    icon: KeyRound,
    headline: "Lowest footprint for instant zero-XLM onboarding.",
    fee: "0.0269707 XLM",
    usd: "$0.00295",
    size: "2,588 B",
    metricLabel: "CPU instructions",
    metricValue: "4,705,551",
    hash: "80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93",
  },
  passkey: {
    id: "passkey",
    label: "Passkey",
    badge: "WebAuthn · P-256",
    icon: Fingerprint,
    headline: "Face ID or Touch ID signs directly inside __check_auth.",
    fee: "0.0274285 XLM",
    usd: "$0.00300",
    size: "2,852 B",
    metricLabel: "Verification checks",
    metricValue: "UP=0x01 · low-S",
    hash: "b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76",
  },
  mldsa65: {
    id: "mldsa65",
    label: "ML-DSA-65",
    badge: "CAP-87 · Post-Quantum",
    icon: ShieldCheck,
    headline: "NIST FIPS 204 signatures with domain-separated context.",
    fee: "0.0277399 XLM",
    usd: "$0.00304",
    size: "5,836 B",
    metricLabel: "CPU instructions",
    metricValue: "6,748,927",
    hash: "f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c",
  },
} as const;

type SignerId = keyof typeof SIGNER_SPECS;

const FLOW_STEPS = [
  {
    num: "01",
    icon: KeyRound,
    title: "Sign locally",
    body: "Ed25519, a device Passkey, or ML-DSA-65 authorizes the call. Private keys never touch our server.",
  },
  {
    num: "02",
    icon: Activity,
    title: "Quote live",
    body: "Tollbox reads Reflector SEP-40 on-chain and fails closed if prices are older than 900 seconds.",
  },
  {
    num: "03",
    icon: TicketCheck,
    title: "Settle atomically",
    body: "A direct Circle USDC transfer reimburses the relayer and leaves zero lingering allowance.",
  },
] as const;

export function StoryActs() {
  const [signer, setSigner] = useState<SignerId>("passkey");
  const active = SIGNER_SPECS[signer];
  const ActiveIcon = active.icon;

  return (
    <>
      {/* ACT 1: THE ONBOARDING WALL (#FFFFFF Pure Paper, Open Editorial Split — zero card soup) */}
      <section
        id="problem"
        className="w-full bg-white border-y border-[#E8E8E8] scroll-mt-12"
      >
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 py-24 sm:py-32">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
            className="max-w-[700px]"
          >
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#0B5290]">
              01 · The onboarding wall
            </p>
            <h2 className="text-[36px] sm:text-[52px] font-bold tracking-[-0.048em] leading-[1.03] text-[#0A0A0A] mt-3">
              New users arrive with USDC,{" "}
              <span className="text-[#737373]">not XLM.</span>
            </h2>
            <p className="text-[16.5px] sm:text-[18px] text-[#525252] mt-4 leading-[1.6] max-w-[580px]">
              Traditional Stellar accounts lock native XLM reserves before the very first
              transaction can run — forcing stablecoin users off your app just to buy gas.
            </p>
          </motion.div>

          {/* Open typographic contrast split (NO nested cards) */}
          <div className="mt-14 grid gap-10 md:grid-cols-[1fr_auto_1fr] items-center">
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, ease: APPLE_EASE }}
              className="space-y-4"
            >
              <span className="w-11 h-11 rounded-[12px] bg-[#F3F3F3] border border-[#E5E5E5] text-[#737373] inline-flex items-center justify-center">
                <Lock className="w-5 h-5" strokeWidth={1.9} />
              </span>
              <p className="font-mono-num text-[52px] sm:text-[68px] font-bold tracking-[-0.055em] leading-none text-[#737373]">
                1.5 <span className="text-[28px] sm:text-[34px]">XLM</span>
              </p>
              <div>
                <p className="text-[17px] font-bold text-[#0A0A0A]">Classic G... account</p>
                <p className="text-[14.5px] text-[#737373] mt-1">
                  1.0 XLM base reserve plus 0.5 XLM USDC trustline before sending a cent.
                </p>
              </div>
            </motion.div>

            {/* Center hairline divider + gold baton */}
            <div className="hidden md:flex flex-col items-center gap-3 self-stretch py-2" aria-hidden="true">
              <motion.span
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, ease: APPLE_EASE }}
                style={{ transformOrigin: "top" }}
                className="w-px flex-1 bg-[#E5E5E5]"
              />
              <span className="w-10 h-10 rounded-full bg-[#F4CE49] text-[#0A0A0A] border-[1.5px] border-[#0A0A0A] inline-flex items-center justify-center">
                <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
              </span>
              <motion.span
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: 0.1, ease: APPLE_EASE }}
                style={{ transformOrigin: "bottom" }}
                className="w-px flex-1 bg-[#E5E5E5]"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, x: 16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, ease: APPLE_EASE }}
              className="space-y-4 md:pl-4"
            >
              <span className="w-11 h-11 rounded-[12px] bg-[#E8F8EE] border border-[#BBF7D0] text-[#15803D] inline-flex items-center justify-center">
                <Unlock className="w-5 h-5" strokeWidth={2} />
              </span>
              <p className="font-mono-num text-[52px] sm:text-[68px] font-bold tracking-[-0.055em] leading-none text-[#15803D]">
                0.00 <span className="text-[28px] sm:text-[34px] text-[#0A0A0A]">XLM</span>
              </p>
              <div>
                <p className="text-[17px] font-bold text-[#0A0A0A]">Tollbox C... smart account</p>
                <p className="text-[14.5px] text-[#525252] mt-1">
                  Holds genuine Circle USDC directly and pays its own gas atomically.
                </p>
                <a
                  href={`${EXPLORER_BASE}/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0B5290] hover:underline underline-offset-4 mt-3"
                >
                  Inspect live 0.00 XLM tx
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ACT 2: WHY FLAT FEES LOSE MONEY (#F3F3F3 Neutral Canvas, One Giant Hero Chart) */}
      <section className="w-full bg-[#F3F3F3]">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 py-24 sm:py-32 grid gap-12 lg:grid-cols-[0.82fr_1.18fr] items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
          >
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#B91C1C]">
              02 · Real economics
            </p>
            <h2 className="text-[36px] sm:text-[48px] font-bold tracking-[-0.048em] leading-[1.03] text-[#0A0A0A] mt-3">
              A flat $0.0009 fee loses money on day one.
            </h2>
            <p className="text-[16px] text-[#525252] mt-4 leading-[1.6]">
              Creating a new user&apos;s first Persistent state on Stellar carries real rent.
              Charging a flat $0.0009 under-recovers nearly 70% — so Tollbox prices dynamically
              from Reflector with a $0.005 floor.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 mt-6 text-[13px] font-semibold text-[#0B5290]">
              <a
                href="https://github.com/yigitturaan/soroban-gaskit"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline underline-offset-4"
              >
                soroban-gaskit
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <a
                href={`${EXPLORER_BASE}/tx/80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline underline-offset-4"
              >
                Ed25519 tx
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <a
                href={`${EXPLORER_BASE}/tx/f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline underline-offset-4"
              >
                ML-DSA-65 tx
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
            <p className="text-[12px] text-[#737373] mt-3 font-mono-num">
              Measured Horizon Testnet · Dec 30, 2026 · $0.1095/XLM
            </p>
          </motion.div>

          {/* Giant breathable bar chart */}
          <div
            className="space-y-5"
            role="img"
            aria-label="Measured first-transaction cost versus flat 0.0009 USDC fee"
          >
            {FEE_BARS.map((row, idx) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[14px] font-semibold text-[#0A0A0A]">{row.label}</span>
                  <span className={`font-mono-num text-[16px] font-bold ${row.textColor}`}>
                    {row.value}
                  </span>
                </div>
                <div className="h-8 sm:h-9 w-full rounded-[9px] bg-[#E6E6E6] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: row.scale }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.65, delay: 0.07 * idx, ease: APPLE_EASE }}
                    style={{ transformOrigin: "left" }}
                    className={`h-full w-full rounded-[9px] ${row.color}`}
                  />
                </div>
                <p className="text-[12px] text-[#737373]">{row.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT 3: WHY THIS MATTERS TODAY (#0E1015 Obsidian Dark Mood Shift!) */}
      <section className="w-full bg-[#0E1015] text-white">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 py-24 sm:py-32">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
            className="max-w-[680px]"
          >
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#F4CE49]">
              03 · Live threats today
            </p>
            <h2 className="text-[36px] sm:text-[50px] font-bold tracking-[-0.048em] leading-[1.03] text-white mt-3">
              A rushed relayer creates real bugs.
            </h2>
            <p className="text-[16.5px] text-[#A3A3A3] mt-4 leading-[1.6]">
              Fee abstraction isn&apos;t just UX polish. Open cross-account replay bugs and
              empty post-quantum signature contexts are still live in the ecosystem right now.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-12 lg:grid-cols-[1.15fr_0.85fr] items-start">
            {/* Left: Authentic side-by-side terminal log contrast */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: APPLE_EASE }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-white/10">
                <h3 className="text-[20px] font-bold tracking-[-0.025em]">
                  OpenZeppelin #1080
                </h3>
                <span className="font-mono-num text-[12px] text-[#F87171]">
                  OPEN since Dec 28 · PR #1081 unmerged
                </span>
              </div>

              <div className="rounded-[16px] bg-[#161922] border border-white/10 p-5 sm:p-6 font-mono-num text-[12.5px] sm:text-[13px] space-y-4">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
                  <div className="space-y-1">
                    <p className="text-[#A3A3A3]">oz1080-repro (unpatched Lazy)</p>
                    <p className="text-[#F87171] font-semibold">
                      EXPLOITED · victimB -0.005 USDC
                    </p>
                  </div>
                  <a
                    href={`${EXPLORER_BASE}/tx/3c3f0e4b6b77d3ac5cf21ac2c8830a7388bcca31378a9954ce21fdc3ac7727d9`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#93C5FD] hover:underline shrink-0 inline-flex items-center gap-0.5"
                  >
                    3c3f0e4b
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[#A3A3A3]">tollbox-paymaster (user bound)</p>
                    <p className="text-[#4ADE80] font-semibold">
                      REVERTED · Error(Auth, InvalidAction)
                    </p>
                  </div>
                  <span className="text-[#4ADE80] text-[12px] shrink-0">Blocked</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/app?tab=proof-lab"
                  className="inline-flex items-center gap-1.5 h-[44px] px-5 rounded-[10px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0A0A] text-[13.5px] font-semibold transition-colors"
                >
                  Replay it in Proof Lab
                  <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
                </Link>
                <a
                  href="https://github.com/OpenZeppelin/stellar-contracts/issues/1080"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#D4D4D8] hover:text-white underline underline-offset-4"
                >
                  Read issue #1080
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>

            {/* Right: Dramatic 20-dot ML-DSA empty-context matrix */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: 0.08, ease: APPLE_EASE }}
              className="space-y-5 lg:pl-6 lg:border-l lg:border-white/10"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono-num text-[52px] sm:text-[60px] font-bold tracking-[-0.05em] leading-none text-white">
                  13<span className="text-[#737373]">/20</span>
                </p>
                <span className="font-mono-num text-[14px] font-semibold text-[#F87171]">
                  65% empty
                </span>
              </div>

              <div
                className="grid grid-cols-10 gap-2 w-fit"
                aria-label="13 of 20 mainnet ML-DSA Wasms pass empty context"
              >
                {Array.from({ length: 20 }, (_, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, scale: 0.4 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.22, delay: i * 0.022, ease: APPLE_EASE }}
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[6px] ${
                      i < 13 ? "bg-[#EF4444]" : "bg-[#2563EB]"
                    }`}
                  />
                ))}
              </div>

              <p className="text-[14.5px] text-[#A3A3A3] leading-[1.6]">
                Of 20 Mainnet ML-DSA Wasms (42+ instances), 13 pass an empty FIPS 204 context.
                Tollbox enforces{" "}
                <span className="font-mono-num text-white">stellar-soroban-auth/v1</span>.
              </p>

              <a
                href="https://github.com/orgs/stellar/discussions/2091"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#93C5FD] hover:text-white hover:underline underline-offset-4"
              >
                Stellar Protocol discussion #2091
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ACT 4: HOW TOLLBOX CLEARS A TX (#FFFFFF Pure Paper, Connected Metro Rail Timeline) */}
      <section id="features" className="w-full bg-white border-b border-[#E8E8E8] scroll-mt-12">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 py-24 sm:py-32">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
            className="max-w-[660px]"
          >
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#0B5290]">
              04 · How it works
            </p>
            <h2 className="text-[36px] sm:text-[48px] font-bold tracking-[-0.048em] leading-[1.03] text-[#0A0A0A] mt-3">
              One signed request.{" "}
              <span className="text-[#737373]">Zero leftover approval.</span>
            </h2>
          </motion.div>

          {/* Animated horizontal metro rail connecting 3 open columns */}
          <div className="mt-14 relative">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.85, ease: APPLE_EASE }}
              style={{ transformOrigin: "left" }}
              className="hidden md:block h-[2px] w-full bg-[#0A0A0A] mb-10"
              aria-hidden="true"
            />

            <div className="grid gap-10 md:grid-cols-3">
              {FLOW_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.45, delay: idx * 0.1, ease: APPLE_EASE }}
                    className="space-y-4 relative"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-[10px] bg-[#0A0A0A] text-[#F4CE49] inline-flex items-center justify-center">
                        <Icon className="w-5 h-5" strokeWidth={2} />
                      </span>
                      <span className="font-mono-num text-[13px] font-bold text-[#737373]">
                        STEP {step.num}
                      </span>
                    </div>
                    <h3 className="text-[22px] font-bold tracking-[-0.03em] text-[#0A0A0A]">
                      {step.title}
                    </h3>
                    <p className="text-[15px] text-[#525252] leading-[1.6]">{step.body}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Signature perforated horizontal toll-receipt strip */}
          <div className="mt-14 relative rounded-[16px] bg-[#F7F7F7] border border-dashed border-[#D4D4D4] px-6 sm:px-8 py-5 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-[11.5px] font-semibold text-[#737373]">User XLM</p>
              <p className="font-mono-num text-[19px] font-bold text-[#15803D] mt-0.5">0.0000000</p>
            </div>
            <div>
              <p className="text-[11.5px] font-semibold text-[#737373]">Fee charged</p>
              <p className="font-mono-num text-[19px] font-bold text-[#0A0A0A] mt-0.5">0.005 USDC</p>
            </div>
            <div>
              <p className="text-[11.5px] font-semibold text-[#737373]">Allowance left (OZ #875)</p>
              <p className="font-mono-num text-[19px] font-bold text-[#0A0A0A] mt-0.5">0</p>
            </div>
            <div>
              <p className="text-[11.5px] font-semibold text-[#737373]">Replay guard</p>
              <p className="font-mono-num text-[19px] font-bold text-[#0B5290] mt-0.5">Nonce + 1</p>
            </div>
          </div>
        </div>
      </section>

      {/* ACT 5: THREE SIGNERS INTERACTIVE SHOWCASE (#FAF5E4 Warm Gold Ticket Cream!) */}
      <section className="w-full bg-[#FAF5E4] border-b border-[#EAE0BF]">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 py-24 sm:py-32">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-[540px]">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#8A6D0B]">
                05 · Three signers, one Wasm
              </p>
              <h2 className="text-[36px] sm:text-[46px] font-bold tracking-[-0.048em] leading-[1.03] text-[#0A0A0A] mt-3">
                Pick how users sign.
              </h2>
            </div>

            {/* Interactive signer tabs */}
            <div
              className="inline-flex p-1 rounded-[12px] bg-white/80 border border-[#E5D9B0] gap-1"
              role="tablist"
              aria-label="Smart account signers"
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
                    className={`relative px-4 py-2 rounded-[9px] text-[13px] font-semibold cursor-pointer transition-colors ${
                      isSelected ? "text-[#0A0A0A]" : "text-[#6E5C1D] hover:text-[#0A0A0A]"
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="landingSignerPill"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                        className="absolute inset-0 rounded-[9px] bg-[#F4CE49] border border-[#0A0A0A]/15"
                      />
                    ) : null}
                    <span className="relative z-10">{SIGNER_SPECS[key].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: APPLE_EASE }}
              className="mt-10 rounded-[22px] bg-white border border-[#E5D9B0] p-7 sm:p-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] items-center"
            >
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-[10px] bg-[#0A0A0A] text-[#F4CE49] inline-flex items-center justify-center">
                    <ActiveIcon className="w-5 h-5" strokeWidth={2} />
                  </span>
                  <span className="text-[13px] font-semibold text-[#8A6D0B]">{active.badge}</span>
                </div>
                <h3 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.035em] leading-[1.1] text-[#0A0A0A]">
                  {active.headline}
                </h3>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/app"
                    className="inline-flex items-center gap-1.5 h-[42px] px-5 rounded-[10px] bg-[#0A0A0A] hover:bg-[#1E1E1E] text-white text-[13px] font-semibold transition-colors"
                  >
                    Try {active.label} live
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={`${EXPLORER_BASE}/tx/${active.hash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono-num text-[13px] font-semibold text-[#0B5290] hover:underline underline-offset-4"
                  >
                    {active.hash.slice(0, 12)}...
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <dl className="divide-y divide-[#F0EAD2] text-[14px]">
                <div className="flex justify-between gap-4 py-3.5">
                  <dt className="text-[#737373]">Live Testnet fee</dt>
                  <dd className="font-mono-num font-bold text-[#0A0A0A]">
                    {active.fee}{" "}
                    <span className="text-[#15803D] font-semibold">({active.usd})</span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3.5">
                  <dt className="text-[#737373]">Raw tx size</dt>
                  <dd className="font-mono-num font-bold text-[#0A0A0A]">{active.size}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3.5">
                  <dt className="text-[#737373]">{active.metricLabel}</dt>
                  <dd className="font-mono-num font-bold text-[#0B5290]">{active.metricValue}</dd>
                </div>
              </dl>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* ACT 6: BUILT LIKE SYSTEMS CODE (#0B5290 Cobalt Blueprint Engineering Finale!) */}
      <section
        className="w-full text-white"
        style={{
          backgroundColor: "#0B5290",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      >
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 py-24 sm:py-32 grid gap-12 lg:grid-cols-[1.15fr_0.85fr] items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
            className="space-y-6"
          >
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#F4CE49]">
              06 · Systems engineering
            </p>
            <h2 className="text-[36px] sm:text-[48px] font-bold tracking-[-0.048em] leading-[1.03] text-white">
              Lean enough for nested Soroban calls.
            </h2>
            <p className="text-[16px] text-white/80 leading-[1.6] max-w-[540px]">
              74 of 75 active Mainnet contracts still ship Rust&apos;s default 1 MiB stack.
              Tollbox compiles down to 16 KiB — buying 1.0 MiB of RAM headroom on every invocation.
            </p>

            {/* Blueprint stacked RAM comparison */}
            <div className="space-y-3 max-w-[520px] pt-2">
              <div className="space-y-1">
                <div className="flex justify-between text-[12.5px] font-mono-num text-white/75">
                  <span>Rust default stack (74/75 contracts)</span>
                  <span>1,114 KiB</span>
                </div>
                <div className="h-5 w-full rounded-[6px] bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.65, ease: APPLE_EASE }}
                    style={{ transformOrigin: "left" }}
                    className="h-full w-full bg-white/35 rounded-[6px]"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[12.5px] font-mono-num text-[#F4CE49] font-semibold">
                  <span>Tollbox (-zstack-size=16384)</span>
                  <span>64 KiB (-94.1%)</span>
                </div>
                <div className="h-5 w-full rounded-[6px] bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 0.059 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.65, delay: 0.12, ease: APPLE_EASE }}
                    style={{ transformOrigin: "left" }}
                    className="h-full w-full bg-[#F4CE49] rounded-[6px]"
                  />
                </div>
              </div>
            </div>

            <a
              href="https://github.com/kalepail/contract-lang-compare"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-white hover:text-[#F4CE49] underline underline-offset-4 transition-colors"
            >
              Read kalepail&apos;s Mainnet stack survey
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </motion.div>

          {/* 2x2 clean hairline spec ledger (zero boxes) */}
          <div className="grid grid-cols-2 border-t border-l border-white/20">
            {[
              { value: "29.6 KB", label: "Paymaster Wasm" },
              { value: "28 / 28", label: "Rust tests green" },
              { value: "0", label: "BN254 usage" },
              { value: "4", label: "Live contracts" },
            ].map((item) => (
              <div
                key={item.label}
                className="p-6 sm:p-8 border-r border-b border-white/20"
              >
                <p className="font-mono-num text-[32px] sm:text-[38px] font-bold tracking-[-0.04em] leading-none text-white">
                  {item.value}
                </p>
                <p className="text-[13px] font-medium text-[#F4CE49] mt-2">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
