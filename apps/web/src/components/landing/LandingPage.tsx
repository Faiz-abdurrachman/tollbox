"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { CONTRACTS } from "@/lib/constants";
import { LedgerHeroStage } from "./LedgerHeroStage";

const SECURITY_PILLARS = [
  {
    icon: ShieldAlert,
    title: "Blocks replay",
    body: "Binds the payer address before invocation to stop OZ #1080 cross-account reuse.",
  },
  {
    icon: ShieldCheck,
    title: "Zero allowance",
    body: "Direct Circle USDC transfer leaves zero lingering approval (OZ #875 safe).",
  },
  {
    icon: Cpu,
    title: "Quantum ready",
    body: "Verifies both Ed25519 and FIPS 204 ML-DSA-65 smart accounts via 2-pass simulation.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Do I need XLM or a wallet extension?",
    a: "No. Demo mode generates a zero-XLM smart account locally in your browser and drips 0.02 real Circle Testnet USDC.",
  },
  {
    q: "What happens if Reflector prices go stale?",
    a: "Tollbox fails closed and rejects the relay whenever oracle timestamps exceed 900 seconds or a stricter caller bound.",
  },
  {
    q: "Are classic G... accounts zero-XLM too?",
    a: "No. Classic Stellar accounts carry a 1.5 XLM reserve. Only C... contract accounts run at true 0.0000000 XLM.",
  },
  {
    q: "Is Tollbox audited or launching a token?",
    a: "No token and no mainnet audit yet. It is an open-source MIT / Apache-2.0 Testnet prototype.",
  },
] as const;

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F3F3F3] text-[#0A0A0A] overflow-x-clip">
        <LedgerHeroStage />

        {/* Editorial Security Section (matte neutral architectural cards) */}
        <section id="security" className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-16 sm:pb-24">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B5290]">
                / Security
              </p>
              <h2 className="text-[32px] sm:text-[42px] font-bold tracking-[-0.045em] leading-[1.04] text-[#0A0A0A] mt-2">
                Built to reject abuse.
              </h2>
            </div>
            <Link
              href="/app?tab=proof-lab"
              className="inline-flex items-center gap-1.5 h-[42px] px-4 rounded-[10px] bg-white hover:bg-[#EAEAEA] border border-[#DFDFDF] text-[13px] font-semibold text-[#0A0A0A] transition-colors"
            >
              Open Proof Lab
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {SECURITY_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-[18px] bg-white border border-[#E5E5E5] p-6 sm:p-7 flex flex-col gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                >
                  <span className="w-10 h-10 rounded-[10px] bg-[#F3F3F3] border border-[#E5E5E5] text-[#0B5290] inline-flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.9} />
                  </span>
                  <h3 className="text-[19px] font-bold tracking-[-0.03em] text-[#0A0A0A] mt-1">
                    {item.title}
                  </h3>
                  <p className="text-[14px] text-[#525252] leading-[1.55]">{item.body}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Minimal Hairline FAQ Accordion */}
        <section id="faq" className="max-w-[780px] mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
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

        {/* Crisp Jet-Black Final CTA Band matching Ledger buttons */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-14">
          <div className="rounded-[22px] bg-[#0B0B0D] text-white px-6 sm:px-10 py-10 sm:py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <p className="text-[12px] font-semibold text-[#F4CE49] inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" strokeWidth={2} />
                No wallet required
              </p>
              <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.04em] mt-1.5">
                Send your first zero-XLM tx.
              </h2>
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

        <footer className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-10 pt-2 text-[12px] text-[#737373] flex flex-wrap justify-between gap-2">
          <span>Tollbox · MIT / Apache-2.0 · Stellar Testnet Protocol 30</span>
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
