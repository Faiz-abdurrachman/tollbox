"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  KeyRound,
  Play,
  ShieldAlert,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { CONTRACTS } from "@/lib/constants";
import { LiquidBackdrop, LiquidCard } from "../glass/LiquidPrimitives";
import { JELLY_GENTLE } from "../glass/jelly";
import { PinnedBlueprintStage } from "./PinnedBlueprintStage";

const SECURITY_PILLARS = [
  {
    icon: ShieldAlert,
    title: "Blocks replay",
    body: "Binds the payer address first to stop OZ #1080 cross-account reuse.",
  },
  {
    icon: ShieldCheck,
    title: "Zero allowance",
    body: "Direct Circle USDC transfer leaves zero lingering approval (OZ #875).",
  },
  {
    icon: Cpu,
    title: "Quantum ready",
    body: "Supports both Ed25519 and FIPS 204 ML-DSA-65 smart accounts.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Do I need XLM or a wallet extension?",
    a: "No. Demo mode creates a zero-XLM smart account locally in your browser and drips 0.02 real Circle Testnet USDC.",
  },
  {
    q: "What happens if Reflector prices go stale?",
    a: "Tollbox fails closed and rejects the relay whenever oracle timestamps pass 900 seconds or a stricter caller bound.",
  },
  {
    q: "Are classic G... accounts zero-XLM too?",
    a: "No. Classic Stellar accounts require a 1.5 XLM reserve. Only C... smart accounts run at true 0.0000000 XLM.",
  },
  {
    q: "Is Tollbox audited or launching a token?",
    a: "No token and no mainnet audit yet. It is an open-source MIT / Apache-2.0 Testnet prototype.",
  },
] as const;

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        { reduceMotion: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          if (ctx.conditions?.reduceMotion) return;
          gsap.fromTo(
            ".hero-stagger",
            { autoAlpha: 0, y: 18 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.7,
              stagger: 0.09,
              ease: "power3.out",
              clearProps: "transform",
            },
          );
        },
        rootRef,
      );
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <MotionConfig reducedMotion="user">
      <div ref={rootRef} className="min-h-screen relative overflow-x-clip">
        <LiquidBackdrop />

        {/* Quiet Floating Marketing Dock (Zero telemetry/wallet clutter!) */}
        <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
          <div className="pointer-events-auto mx-auto max-w-[1080px] floating-dock rounded-full h-[56px] sm:h-[60px] px-2.5 sm:px-4 flex items-center justify-between gap-2">
            <Link href="/" className="flex items-center gap-2.5 pl-0.5 shrink-0">
              <span className="jelly-btn-primary w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0">
                <Ticket className="relative z-10 w-4 h-4 text-white" strokeWidth={2} />
              </span>
              <span className="text-[16px] sm:text-[17px] font-bold tracking-[-0.03em] text-[#0F172A]">
                Tollbox
              </span>
            </Link>

            <nav
              aria-label="Landing navigation"
              className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#475569]"
            >
              <a href="#how-it-works" className="hover:text-[#0F172A] transition-colors">
                How it works
              </a>
              <a href="#security" className="hover:text-[#0F172A] transition-colors">
                Security
              </a>
              <a href="#faq" className="hover:text-[#0F172A] transition-colors">
                FAQ
              </a>
            </nav>

            <Link
              href="/app"
              className="jelly-btn-dark inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
            >
              <span className="relative z-10 inline-flex items-center gap-1.5">
                Open App
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
              </span>
            </Link>
          </div>
        </header>

        <div className="h-[82px] sm:h-[94px]" aria-hidden="true" />

        {/* Centered Editorial Hero (Mirroring Ledger Reference Rhythm) */}
        <section className="max-w-[820px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-8 sm:pb-10 text-center">
          <p className="hero-stagger text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#64748B]">
            / Stellar Protocol 30
          </p>
          <h1 className="hero-stagger text-[42px] sm:text-[62px] font-semibold tracking-[-0.045em] leading-[1.03] text-[#0F172A] mt-3.5">
            Pay Stellar fees
            <br />
            in USDC.
          </h1>
          <p className="hero-stagger text-[16px] sm:text-[18px] text-[#475569] mt-4 max-w-xl mx-auto leading-relaxed">
            Zero XLM in your wallet. Quoted live on Reflector and replay-safe on-chain.
          </p>

          <div className="hero-stagger mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app"
              className="jelly-btn-dark inline-flex items-center gap-2 min-h-[46px] pl-5 pr-2.5 rounded-full text-[13.5px] font-semibold hover:opacity-95 transition-opacity"
            >
              <span className="relative z-10 inline-flex items-center gap-2.5">
                Try live demo
                <span className="w-7 h-7 rounded-full bg-[#FACC15] text-[#0F172A] inline-flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </span>
              </span>
            </Link>

            <a
              href="#how-it-works"
              className="jelly-btn-glass inline-flex items-center gap-1.5 min-h-[46px] px-5 rounded-full text-[13.5px] font-semibold text-[#0F172A]"
            >
              How it works
            </a>
          </div>
        </section>

        {/* Pinned GSAP ScrollTrigger Blueprint Cinema Stage */}
        <PinnedBlueprintStage />

        {/* Calm Security Pillars */}
        <section id="security" className="max-w-[1080px] mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
                Security
              </p>
              <h2 className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.035em] text-[#0F172A] mt-1">
                Built to reject abuse.
              </h2>
            </div>
            <Link
              href="/app?tab=proof-lab"
              className="jelly-btn-glass inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full text-[13px] font-semibold text-[#0F172A]"
            >
              Open Proof Lab
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {SECURITY_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <LiquidCard key={item.title} className="p-6 h-full" innerClassName="flex flex-col gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] inline-flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.8} />
                  </span>
                  <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#0F172A] mt-1">
                    {item.title}
                  </h3>
                  <p className="text-[14px] text-[#475569] leading-relaxed">{item.body}</p>
                </LiquidCard>
              );
            })}
          </div>
        </section>

        {/* Minimal FAQ Accordion */}
        <section id="faq" className="max-w-[780px] mx-auto px-4 sm:px-6 pb-16 sm:pb-24 scroll-mt-20">
          <div className="text-center mb-8">
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.035em] text-[#0F172A]">
              Quick answers
            </h2>
          </div>

          <LiquidCard className="overflow-hidden" innerClassName="divide-y divide-[#CBD5E1]/65">
            {FAQ_ITEMS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left text-[15px] font-semibold text-[#0F172A] cursor-pointer hover:bg-[#EFF6FF]/45 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform duration-200 ${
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
                        transition={JELLY_GENTLE}
                        className="overflow-hidden"
                      >
                        <p className="px-5 sm:px-6 pb-4 text-[14px] text-[#475569] leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </LiquidCard>
        </section>

        {/* Final Call to Action */}
        <section className="max-w-[1080px] mx-auto px-4 sm:px-6 pb-16">
          <div className="obsidian-liquid-glass px-6 sm:px-10 py-10 sm:py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="relative z-10">
              <p className="text-[12px] font-semibold text-[#7DD3FC] inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" strokeWidth={2} />
                No wallet required
              </p>
              <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] text-white mt-1.5">
                Send your first zero-XLM tx.
              </h2>
            </div>
            <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
              <Link
                href="/app"
                className="min-h-[46px] px-6 rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#EAB308] text-[#0F172A] text-[13.5px] font-semibold inline-flex items-center gap-1.5 shadow-[0_12px_28px_-10px_rgba(250,204,21,0.5)] hover:brightness-105 transition"
              >
                Open Tollbox App
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </Link>
              <Link
                href="/app?tab=audit"
                className="min-h-[46px] px-5 rounded-full bg-white/10 hover:bg-white/16 border border-white/20 text-white text-[13.5px] font-semibold inline-flex items-center transition"
              >
                Read Audit
              </Link>
            </div>
          </div>
        </section>

        <footer className="max-w-[1080px] mx-auto px-4 sm:px-6 pb-10 pt-2 text-[12px] text-[#64748B] flex flex-wrap justify-between gap-2">
          <span>Tollbox · MIT / Apache-2.0 · Stellar Testnet Protocol 30</span>
          <a
            href="https://github.com/Faiz-abdurrachman/tollbox"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono-num hover:text-[#0F172A] transition-colors"
          >
            Paymaster {CONTRACTS.tollboxPaymaster.slice(0, 8)}...
            {CONTRACTS.tollboxPaymaster.slice(-6)}
          </a>
        </footer>
      </div>
    </MotionConfig>
  );
}
