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
import { DemoFilmBand, DemoFilmModal } from "./DemoFilmModal";
import { LedgerHeroStage } from "./LedgerHeroStage";
import { StoryActs } from "./StoryActs";

gsap.registerPlugin(ScrollTrigger);

const FAQ_ITEMS = [
  {
    q: "Need XLM or a wallet?",
    a: "No. Demo mode drips 0.02 real Circle Testnet USDC locally.",
  },
  {
    q: "If Reflector goes stale?",
    a: "Fails closed past 900 seconds.",
  },
  {
    q: "Do classic G... hold 0 XLM?",
    a: "No. Classic G... locks 1.5 XLM. Only C... runs at 0.00.",
  },
  {
    q: "Audited or token?",
    a: "Tokenless MIT prototype. Unaudited. Zero BN254.",
  },
] as const;

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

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
        <LedgerHeroStage
          onOpenConnect={() => setConnectOpen(true)}
          onOpenDemo={() => setDemoOpen(true)}
        />

        <StoryActs />

        <DemoFilmBand onOpen={() => setDemoOpen(true)} />

        {/* Asymmetric Minimal FAQ */}
        <section id="faq" className="w-full bg-[#F5F5F7] scroll-mt-14">
          <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-24 grid gap-8 lg:grid-cols-[0.72fr_1.28fr] items-start">
            <div className="lg:sticky lg:top-16">
              <h2 className="display-tight text-[30px] sm:text-[42px] font-bold leading-[1.06] text-[#0A0B0E]">
                FAQ.
              </h2>
              <p className="text-[14px] text-[#52525B] mt-2">
                MIT / Apache-2.0 · Tokenless Testnet.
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
                      className="w-full py-4 sm:py-5 flex items-center justify-between gap-4 text-left text-[15.5px] font-semibold text-[#0A0B0E] cursor-pointer hover:text-[#0B5290] transition-colors"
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
                          <p className="pb-4 sm:pb-5 pr-4 text-[14px] text-[#52525B] leading-[1.55]">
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

        {/* Full-Bleed Cobalt Blueprint Closing Bookend */}
        <section className="blueprint-surface w-full text-white">
          <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-22 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div>
              <h2 className="display-tight text-[32px] sm:text-[46px] font-bold leading-[1.06] text-white">
                Try <span className="whitespace-nowrap">zero-XLM</span> now.
              </h2>
              <p className="text-[15px] sm:text-[16.5px] text-white/85 mt-2">
                0.02 real Circle Testnet USDC in seconds.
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
                Audit
              </Link>
            </div>
          </div>
        </section>

        <SiteFooter />

        <ConnectModal open={connectOpen} onClose={() => setConnectOpen(false)} />
        <DemoFilmModal open={demoOpen} onClose={() => setDemoOpen(false)} />
      </div>
    </MotionConfig>
  );
}
