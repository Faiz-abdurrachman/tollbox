"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Cpu,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { CONTRACTS } from "@/lib/constants";
import { TollboxMark } from "../TollboxMark";
import { LedgerHeroStage } from "./LedgerHeroStage";
import { ProblemDataStrip } from "./ProblemDataStrip";

const CORE_FEATURES = [
  {
    num: "01",
    icon: ShieldAlert,
    title: "Replay-proof settlement",
    body: "Binds the payer address before calling any target contract, blocking OZ #1080 cross-account signature reuse on-chain.",
    href: "/app?tab=proof-lab",
    cta: "Test live attack",
  },
  {
    num: "02",
    icon: ShieldCheck,
    title: "Live pricing & tenant caps",
    body: "Quotes XLM/USD directly from Reflector SEP-40 with a 900s freshness guard, 200 bps buffer, and CAP-84 daily spend limits.",
    href: "/app",
    cta: "Open Counter",
  },
  {
    num: "03",
    icon: Cpu,
    title: "Zero allowance & PQ keys",
    body: "Direct Circle USDC transfers leave zero residual allowance (OZ #875 safe), with Ed25519, Passkey, and FIPS 204 ML-DSA-65 accounts.",
    href: "/app?tab=audit",
    cta: "Inspect proofs",
  },
] as const;

const METRICS = [
  { value: "0.0000", label: "User XLM required", sub: "C... smart accounts" },
  { value: "-94.1%", label: "Wasm RAM saved", sub: "1 MiB to 64 KiB stack" },
  { value: "0", label: "Allowance left", sub: "OZ #875 direct transfer" },
  { value: "4", label: "Live Testnet contracts", sub: "Protocol 30 verified" },
] as const;

const FAQ_ITEMS = [
  {
    q: "Do I need XLM or a wallet extension to try it?",
    a: "No. Demo mode generates an ephemeral smart account locally in your browser and drips 0.02 real Circle Testnet USDC.",
  },
  {
    q: "What happens if Reflector oracle prices go stale?",
    a: "Tollbox fails closed and rejects the relay whenever oracle timestamps exceed 900 seconds or a stricter caller bound.",
  },
  {
    q: "Are classic G... Stellar accounts zero-XLM too?",
    a: "No. Classic accounts require a 1.5 XLM base reserve on Stellar. Only C... contract accounts run at true 0.0000000 XLM.",
  },
  {
    q: "Is Tollbox audited or launching a token?",
    a: "No token and no mainnet audit yet. It is an open-source MIT / Apache-2.0 prototype running on Stellar Testnet.",
  },
] as const;

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F3F3F3] text-[#0A0A0A] overflow-x-clip">
        <LedgerHeroStage />

        {/* Problem vs Solution Clarity Section */}
        <section id="problem" className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-24 sm:pt-32 pb-12 sm:pb-16 scroll-mt-16">
          <div className="max-w-[680px]">
            <h2 className="text-[34px] sm:text-[46px] font-bold tracking-[-0.048em] leading-[1.03] text-[#0A0A0A]">
              Users hold USDC, not XLM.
              <br />
              <span className="text-[#737373]">First transactions stall anyway.</span>
            </h2>
            <p className="text-[15.5px] sm:text-[17px] text-[#525252] mt-4 leading-[1.55]">
              Every onboarding flow on Stellar breaks the moment a user has stablecoins
              but zero native XLM for gas. Apps either build fragile custom relayers or
              risk open replay bugs like OpenZeppelin #1080.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 mt-10">
            {/* Before */}
            <div className="rounded-[18px] bg-white border border-[#E5E5E5] p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold tracking-[-0.025em] text-[#0A0A0A]">
                  Without Tollbox
                </h3>
                <span className="w-8 h-8 rounded-[8px] bg-[#FEF2F2] text-[#DC2626] inline-flex items-center justify-center">
                  <X className="w-4 h-4" strokeWidth={2.5} />
                </span>
              </div>
              <div className="space-y-2.5 text-[14px] text-[#525252]">
                <div className="flex items-center justify-between rounded-[10px] bg-[#F7F7F7] border border-[#ECECEC] px-4 py-3">
                  <span>Wallet balance</span>
                  <span className="font-mono-num font-semibold text-[#0A0A0A]">$50.00 USDC · 0 XLM</span>
                </div>
                <div className="flex items-center justify-between rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-[#B91C1C]">
                  <span>Transaction attempt</span>
                  <span className="font-semibold">Blocked for gas</span>
                </div>
              </div>
              <p className="text-[13.5px] text-[#737373]">
                Users must leave your app, buy XLM on an exchange, withdraw, and retry.
              </p>
            </div>

            {/* After */}
            <div className="rounded-[18px] bg-[#0E1015] border border-white/10 p-6 sm:p-8 text-white flex flex-col gap-5 shadow-[0_20px_44px_-24px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold tracking-[-0.025em]">
                  With Tollbox
                </h3>
                <span className="w-8 h-8 rounded-[8px] bg-[#F4CE49] text-[#0A0A0A] inline-flex items-center justify-center">
                  <Check className="w-4 h-4" strokeWidth={2.6} />
                </span>
              </div>
              <div className="space-y-2.5 text-[14px]">
                <div className="flex items-center justify-between rounded-[10px] bg-white/[0.06] border border-white/10 px-4 py-3 text-[#D4D4D8]">
                  <span>Wallet balance</span>
                  <span className="font-mono-num font-semibold text-white">$50.00 USDC · 0 XLM</span>
                </div>
                <div className="flex items-center justify-between rounded-[10px] bg-[#16A34A]/18 border border-[#4ADE80]/30 px-4 py-3 text-[#4ADE80]">
                  <span>Atomic settlement</span>
                  <span className="font-mono-num font-semibold">Cleared · 0.005 USDC fee</span>
                </div>
              </div>
              <p className="text-[13.5px] text-[#A3A3A3]">
                One signed authorization pays gas in Circle USDC with zero lingering approval.
              </p>
            </div>
          </div>

          <ProblemDataStrip />
        </section>

        {/* Core Capabilities */}
        <section id="features" className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12 sm:py-16 scroll-mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <h2 className="text-[30px] sm:text-[40px] font-bold tracking-[-0.045em] leading-[1.04] text-[#0A0A0A]">
              One paymaster, built for abuse.
            </h2>
            <Link
              href="/app?tab=audit"
              className="inline-flex items-center gap-1.5 h-[40px] px-4 rounded-[10px] bg-white hover:bg-[#EAEAEA] border border-[#E2E2E2] text-[13px] font-semibold text-[#0A0A0A] transition-colors"
            >
              Read full audit
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CORE_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-[18px] bg-white border border-[#E5E5E5] p-6 sm:p-7 flex flex-col shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="w-10 h-10 rounded-[10px] bg-[#F3F3F3] border border-[#E5E5E5] text-[#0B5290] inline-flex items-center justify-center">
                      <Icon className="w-5 h-5" strokeWidth={1.9} />
                    </span>
                    <span className="font-mono-num text-[12px] font-semibold text-[#A3A3A3]">
                      {item.num}
                    </span>
                  </div>
                  <h3 className="text-[19px] font-bold tracking-[-0.03em] text-[#0A0A0A]">
                    {item.title}
                  </h3>
                  <p className="text-[14px] text-[#525252] leading-[1.55] mt-2 flex-1">
                    {item.body}
                  </p>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0B5290] hover:text-[#083D6E] mt-5 pt-4 border-t border-[#F0F0F0] transition-colors"
                  >
                    {item.cta}
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        {/* Verified On-Chain Blueprint Metrics Band */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div
            className="rounded-[20px] px-6 sm:px-10 py-10 sm:py-12 text-white border border-[#1E60A8]/50"
            style={{
              backgroundColor: "#0B5290",
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.14) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          >
            <p className="text-[13px] font-medium text-white/80 mb-6">
              Measured live on Stellar Testnet (Protocol 30)
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              {METRICS.map((m) => (
                <div key={m.label}>
                  <p className="font-mono-num text-[34px] sm:text-[42px] font-bold tracking-[-0.04em] leading-none text-white">
                    {m.value}
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#F4CE49] mt-2">{m.label}</p>
                  <p className="text-[12px] text-white/75 mt-0.5">{m.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Minimal Hairline FAQ Accordion */}
        <section id="faq" className="max-w-[780px] mx-auto px-4 sm:px-6 py-16 sm:py-20 scroll-mt-16">
          <div className="text-center mb-8">
            <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.04em] text-[#0A0A0A]">
              Quick answers
            </h2>
          </div>

          <div className="rounded-[18px] bg-white border border-[#E5E5E5] divide-y divide-[#EBEBEB] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {FAQ_ITEMS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="w-full px-5 sm:px-6 py-4.5 flex items-center justify-between gap-4 text-left text-[15px] font-semibold text-[#0A0A0A] cursor-pointer hover:bg-[#FAFAFA] transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#737373] shrink-0 transition-transform duration-200 ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 sm:px-6 pb-4.5 text-[14px] text-[#525252] leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Jet-Black Final CTA Band */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-14">
          <div className="rounded-[22px] bg-[#0B0B0D] text-white px-6 sm:px-10 py-10 sm:py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <TollboxMark variant="paper" size={44} className="hidden sm:block mt-0.5" />
              <div>
                <p className="text-[12px] font-semibold text-[#F4CE49] inline-flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" strokeWidth={2} />
                  No wallet required
                </p>
                <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.04em] mt-1.5">
                  Send your first zero-XLM tx.
                </h2>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/app"
                className="h-[46px] px-6 rounded-[10px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0A0A] text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                Open Tollbox App
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </Link>
              <Link
                href="/app?tab=audit"
                className="h-[46px] px-5 rounded-[10px] bg-white/10 hover:bg-white/16 border border-white/15 text-white text-[13.5px] font-semibold inline-flex items-center transition-colors"
              >
                Read Audit
              </Link>
            </div>
          </div>
        </section>

        <footer className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-10 pt-2 text-[12px] text-[#737373] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <TollboxMark variant="obsidian" size={18} />
            Tollbox · MIT / Apache-2.0 · Stellar Testnet Protocol 30
          </span>
          <a
            href="https://github.com/Faiz-abdurrachman/tollbox"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono-num hover:text-[#0A0A0A] transition-colors"
          >
            Paymaster {CONTRACTS.tollboxPaymaster.slice(0, 8)}...
            {CONTRACTS.tollboxPaymaster.slice(-6)}
          </a>
        </footer>
      </div>
    </MotionConfig>
  );
}
