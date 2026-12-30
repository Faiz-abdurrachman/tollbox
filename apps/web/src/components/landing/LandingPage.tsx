"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowRight, ChevronDown, Wallet } from "lucide-react";
import { ConnectModal } from "../ConnectModal";
import { SiteFooter } from "../SiteFooter";
import { LedgerHeroStage } from "./LedgerHeroStage";
import { StoryActs } from "./StoryActs";

gsap.registerPlugin(ScrollTrigger);

const FAQ_ITEMS = [
  {
    q: "Do I need XLM or a browser wallet to try Tollbox?",
    a: "No. Demo mode generates an Ed25519, Passkey, or ML-DSA-65 key directly in your browser and drips 0.02 real Circle Testnet USDC so you can run a live zero-XLM transaction immediately.",
  },
  {
    q: "What happens if the Reflector price feed goes stale?",
    a: "Tollbox fails closed on-chain whenever the latest Reflector CEX tick is older than 900 seconds or older than your stricter per-call freshness bound.",
  },
  {
    q: "Can classic G... Stellar accounts hold 0.00 XLM too?",
    a: "No. Classic G... accounts always require Stellar's 1.5 XLM reserve (1.0 base + 0.5 USDC trustline). Only Protocol 30 C... smart accounts run at 0.0000000 XLM.",
  },
  {
    q: "Is Tollbox audited or launching a token?",
    a: "Neither. Tollbox is a 100% tokenless, open-source MIT / Apache-2.0 Stellar Testnet prototype with zero BN254 usage and no mainnet security audit yet.",
  },
] as const;

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [connectOpen, setConnectOpen] = useState(false);

  // Single Lenis smooth-scroll loop synced with all GSAP ScrollTriggers across the landing page
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      anchors: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F5F5F7] text-[#0A0B0E] overflow-x-clip flex flex-col">
        {/* Band 1 & 2: Porcelain Studio Hero + Pinned Dolly-Zoom Blueprint Stage */}
        <LedgerHeroStage onOpenConnect={() => setConnectOpen(true)} />

        {/* Bands 3–6: Cohesive 3-Surface Storytelling Sequence */}
        <StoryActs />

        {/* Band 7: Asymmetric Editorial FAQ (Alabaster #F5F5F7) */}
        <section id="faq" className="w-full bg-[#F5F5F7] scroll-mt-14">
          <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-28 grid gap-8 sm:gap-10 lg:grid-cols-[0.78fr_1.22fr] items-start">
            <div className="lg:sticky lg:top-16">
              <h2 className="display-tight text-[30px] sm:text-[44px] font-bold leading-[1.06] text-[#0A0B0E]">
                Straight answers.
              </h2>
              <p className="text-[14.5px] sm:text-[15.5px] text-[#52525B] mt-2.5 sm:mt-3 leading-[1.55] max-w-[340px]">
                <span className="sm:hidden">MIT / Apache-2.0 · Tokenless Testnet prototype.</span>
                <span className="hidden sm:inline">
                  Open-source MIT / Apache-2.0 Testnet prototype. Zero token, zero hidden custody.
                </span>
              </p>
            </div>

            <div className="divide-y divide-[#DFDFE4] border-y border-[#DFDFE4]">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full py-4 sm:py-5 flex items-center justify-between gap-4 text-left text-[15px] sm:text-[16px] font-semibold text-[#0A0B0E] cursor-pointer hover:text-[#0B5290] transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#71717A] shrink-0 transition-transform duration-200 ${
                          open ? "rotate-180 text-[#0B5290]" : ""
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
                          <p className="pb-4 sm:pb-5 pr-4 sm:pr-8 text-[14px] sm:text-[14.5px] text-[#52525B] leading-[1.6]">
                            {item.a}
                          </p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 8: Signature Cobalt Blueprint Closing Bookend */}
        <section className="blueprint-surface w-full text-white">
          <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-24 flex flex-col lg:flex-row lg:items-center justify-between gap-7 sm:gap-8">
            <div className="max-w-[620px]">
              <h2 className="display-tight text-[30px] sm:text-[46px] font-bold leading-[1.06] text-white">
                Send your first{" "}
                <span className="whitespace-nowrap">zero-XLM</span> transaction.
              </h2>
              <p className="text-[14.5px] sm:text-[17px] text-white/85 mt-2.5 sm:mt-3 leading-[1.55]">
                <span className="sm:hidden">Local key + 0.02 Circle Testnet USDC in seconds.</span>
                <span className="hidden sm:inline">
                  Demo mode creates a local key and drips 0.02 real Circle Testnet USDC in under ten seconds.
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/app"
                className="h-[48px] px-6 rounded-[12px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0B0E] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
              >
                Open Counter
                <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
              </Link>
              <button
                type="button"
                onClick={() => setConnectOpen(true)}
                className="h-[48px] px-5 rounded-[12px] bg-white/14 hover:bg-white/22 border border-white/25 text-white text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Wallet className="w-4 h-4 text-[#F4CE49]" strokeWidth={2} />
                Connect
              </button>
              <Link
                href="/app?tab=audit"
                className="h-[48px] px-4 rounded-[12px] text-white/90 hover:text-white text-[14px] font-semibold inline-flex items-center underline underline-offset-4 transition-colors"
              >
                Read Audit
              </Link>
            </div>
          </div>
        </section>

        {/* Band 9: Full-Bleed Architectural 4-Column Obsidian Footer */}
        <SiteFooter />

        <ConnectModal open={connectOpen} onClose={() => setConnectOpen(false)} />
      </div>
    </MotionConfig>
  );
}
