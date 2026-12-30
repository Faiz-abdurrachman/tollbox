"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowRight, ChevronDown, KeyRound } from "lucide-react";
import { TollboxMark } from "../TollboxMark";
import { SiteFooter } from "../SiteFooter";
import { LedgerHeroStage } from "./LedgerHeroStage";
import { StoryActs } from "./StoryActs";

const FAQ_ITEMS = [
  {
    q: "Do I need XLM or a wallet extension to try this?",
    a: "No. Demo mode generates a key in your browser or device and drips 0.02 real Circle Testnet USDC so you can run a live zero-XLM transaction immediately.",
  },
  {
    q: "What happens if the Reflector oracle goes stale?",
    a: "Tollbox fails closed and rejects any relay when oracle timestamps exceed 900 seconds or a stricter caller-defined freshness limit.",
  },
  {
    q: "Can classic G... Stellar accounts hold 0.00 XLM too?",
    a: "No. Classic accounts carry Stellar's 1.5 XLM base and USDC trustline reserve. Only C... smart accounts run at true 0.0000000 XLM.",
  },
  {
    q: "Is Tollbox audited or launching a token?",
    a: "There is no token and no mainnet audit yet. Tollbox is an open-source MIT / Apache-2.0 prototype deployed on Stellar Testnet.",
  },
] as const;

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F3F3F3] text-[#0A0A0A] overflow-x-clip flex flex-col">
        {/* Band 1 & 2: Establishing Hero + Pinned Dolly-Zoom Blueprint Stage */}
        <LedgerHeroStage />

        {/* Bands 3–8: 6 Distinct Multi-Surface Storytelling Chapters */}
        <StoryActs />

        {/* Band 9: Quick Answers + Final CTA Banner */}
        <section id="faq" className="w-full bg-[#F3F3F3] scroll-mt-12">
          <div className="max-w-[780px] mx-auto px-5 sm:px-6 pt-24 pb-16">
            <div className="text-center mb-10">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#737373]">
                FAQ
              </p>
              <h2 className="text-[30px] sm:text-[40px] font-bold tracking-[-0.045em] text-[#0A0A0A] mt-2">
                Straight answers.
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
                      className="w-full px-5 sm:px-6 py-5 flex items-center justify-between gap-4 text-left text-[15.5px] font-semibold text-[#0A0A0A] cursor-pointer hover:bg-[#FAFAFA] transition-colors"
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
                          <p className="px-5 sm:px-6 pb-5 text-[14.5px] text-[#525252] leading-[1.6]">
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

          <div className="max-w-[1120px] mx-auto px-5 sm:px-6 pb-20">
            <div className="rounded-[24px] bg-[#0B0B0D] text-white px-7 sm:px-12 py-12 sm:py-14 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8">
              <div className="flex items-start gap-4">
                <TollboxMark variant="paper" size={46} className="hidden sm:block mt-0.5" />
                <div>
                  <p className="text-[12.5px] font-semibold text-[#F4CE49] inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" strokeWidth={2} />
                    No wallet or XLM required
                  </p>
                  <h2 className="text-[30px] sm:text-[38px] font-bold tracking-[-0.04em] leading-[1.08] mt-1.5">
                    Send your first zero-XLM transaction.
                  </h2>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <Link
                  href="/app"
                  className="h-[48px] px-6 rounded-[10px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0A0A] text-[14px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  Open Counter
                  <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                </Link>
                <Link
                  href="/app?tab=audit"
                  className="h-[48px] px-5 rounded-[10px] bg-white/10 hover:bg-white/16 border border-white/15 text-white text-[14px] font-semibold inline-flex items-center transition-colors"
                >
                  Read Audit
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Band 10: Full-Bleed Architectural 4-Column Footer */}
        <SiteFooter />
      </div>
    </MotionConfig>
  );
}
