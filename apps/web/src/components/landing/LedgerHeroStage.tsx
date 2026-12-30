"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import {
  ArrowUpRight,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Play,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { ProtocolCardsCluster } from "./ProtocolCardsCluster";
import { CoinsCluster } from "./CoinsCluster";

gsap.registerPlugin(ScrollTrigger);

const BARS = [36, 48, 42, 68, 52, 60, 92] as const;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"] as const;

export function LedgerHeroStage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [quote, setQuote] = useState({
    xlm: "0.1102",
    eurc: "1.0609",
    age: "32s",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.oracle) return;
        const xlm = data.oracle.xlm?.usd;
        const eurc = data.oracle.eurc?.usd;
        const age = data.oracle.ageSecs;
        setQuote({
          xlm: typeof xlm === "number" ? xlm.toFixed(4) : "0.1102",
          eurc: typeof eurc === "number" ? eurc.toFixed(4) : "1.0609",
          age: typeof age === "number" ? `${age}s` : "32s",
        });
      })
      .catch(() => {
        // Keep initial verified snapshot
      });
    return () => {
      active = false;
    };
  }, []);

  // Silky Lenis smooth scroll synced straight into GSAP ticker + ScrollTrigger
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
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

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {};

          // Hero entrance
          if (!reduceMotion) {
            gsap.fromTo(
              ".ledger-hero-in",
              { autoAlpha: 0, y: 18 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.72,
                stagger: 0.08,
                ease: "power3.out",
                clearProps: "transform",
              },
            );
          }

          if (!isDesktop || reduceMotion) {
            gsap.set(".stage-toast-left, .stage-toast-dark, .stage-toast-final", {
              autoAlpha: 0,
            });
            return;
          }

          // Initial rested plane-breaking phone peek state
          gsap.set(".phone-shell-wrap", { y: -136, scale: 0.94 });
          gsap.set(".phone-scroll-track", { y: 0 });
          gsap.set(".stage-toast-left", { autoAlpha: 0, x: -24, scale: 0.94 });
          gsap.set(".stage-toast-dark", { autoAlpha: 0, x: 24, scale: 0.94 });
          gsap.set(".stage-toast-final", { autoAlpha: 0, x: 28, scale: 0.94 });
          gsap.set(".chart-bar", { scaleY: 0.22, transformOrigin: "bottom center" });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: stageRef.current,
              start: "top top",
              end: "+=2500",
              pin: true,
              scrub: 0.95,
              anticipatePin: 1,
            },
          });

          // 0.0 -> 0.9: Phone glides seamlessly down into center spotlight, flank clusters breathe inward/vertically
          tl.to(
            ".phone-shell-wrap",
            { y: 0, scale: 1.0, duration: 0.9, ease: "power2.out" },
            0,
          )
            .to(".card-left-1", { x: 14, y: -16, rotation: -9, duration: 2.2, ease: "none" }, 0)
            .to(".card-left-2", { x: 10, y: -6, rotation: -4, duration: 2.2, ease: "none" }, 0)
            .to(".card-left-3", { x: 12, y: 8, rotation: -11, duration: 2.2, ease: "none" }, 0)
            .to(".card-left-4", { x: 8, y: 18, rotation: -16, duration: 2.2, ease: "none" }, 0)
            .to(".coin-right-1", { x: -10, y: -18, rotation: 18, duration: 2.2, ease: "none" }, 0)
            .to(".coin-right-2", { x: -8, y: -6, rotation: -12, duration: 2.2, ease: "none" }, 0)
            .to(".coin-right-3", { x: -12, y: 10, rotation: -18, duration: 2.2, ease: "none" }, 0)
            .to(".coin-right-4", { x: -6, y: 20, rotation: 20, duration: 2.2, ease: "none" }, 0)

            // 0.7 -> 1.35: Left white toast slides out across left bezel (matching f_2.0 -> f_3.0)
            .to(
              ".stage-toast-left",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.48, ease: "power3.out" },
              0.7,
            )
            // Continuous zoom-in + inner phone screen begins smooth vertical scroll
            .to(
              ".phone-shell-wrap",
              { scale: 1.07, duration: 0.9, ease: "power2.inOut" },
              1.1,
            )
            .to(
              ".phone-scroll-track",
              { y: -320, duration: 1.15, ease: "power2.inOut" },
              1.05,
            )
            .to(
              ".stage-toast-left",
              { autoAlpha: 0, x: -18, duration: 0.32, ease: "power2.in" },
              1.5,
            )

            // 1.5 -> 2.35: Reflector Overview bar chart grows + dark Replay Blocked toast enters right
            .to(
              ".chart-bar",
              { scaleY: 1, stagger: 0.045, duration: 0.55, ease: "power2.out" },
              1.55,
            )
            .to(
              ".stage-toast-dark",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.45, ease: "power3.out" },
              1.75,
            )

            // 2.35 -> 3.45: Inner phone glides continuously to bottom of chart + Obsidian Receipt + gold CTA
            .to(
              ".stage-toast-dark",
              { autoAlpha: 0, x: 20, duration: 0.32, ease: "power2.in" },
              2.35,
            )
            .to(
              ".phone-scroll-track",
              { y: -478, duration: 0.95, ease: "power2.inOut" },
              2.35,
            )
            .to(
              ".phone-shell-wrap",
              { scale: 1.04, duration: 0.85, ease: "power2.out" },
              2.45,
            )
            .to(
              ".stage-toast-final",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.5, ease: "power3.out" },
              2.85,
            )
            // Brief serene hold on payoff frame before unpinning
            .to(".phone-shell-wrap", { scale: 1.04, duration: 0.55 }, 3.4);
        },
        rootRef,
      );

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="relative">
      {/* Matte off-white editorial hero (matching Ledger #F3F3F3 canvas) */}
      <section className="relative z-10 bg-[#F3F3F3] pt-5 sm:pt-7 pb-[136px] sm:pb-[160px] lg:pb-[108px] px-4">
        {/* Flat centered white bar navbar (exact Ledger geometry) */}
        <header className="ledger-hero-in mx-auto max-w-[680px] rounded-[14px] bg-white border border-[#E5E5E5] h-[52px] px-3 sm:px-4 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 rounded-[8px] bg-[#0A0A0A] inline-flex items-center justify-center">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="#FFFFFF" strokeWidth="2.2" />
                <line x1="9" y1="6.5" x2="9" y2="17.5" stroke="#F4CE49" strokeWidth="2.2" strokeDasharray="2.6 2" />
              </svg>
            </span>
            <span className="text-[16px] font-bold tracking-[-0.03em] text-[#0A0A0A]">
              Tollbox
            </span>
          </Link>

          <Link
            href="/app"
            className="inline-flex items-center justify-center h-[34px] px-4 rounded-[9px] bg-[#E3E3E3] hover:bg-[#D5D5D5] text-[#0A0A0A] text-[12.5px] font-semibold transition-colors"
          >
            Open App
          </Link>
        </header>

        {/* Tight editorial hero copy */}
        <div className="max-w-[780px] mx-auto text-center pt-10 sm:pt-12">
          <p className="ledger-hero-in text-[11px] font-semibold uppercase tracking-[0.14em] text-[#525252]">
            / Stellar Protocol 30
          </p>
          <h1 className="ledger-hero-in text-[44px] sm:text-[66px] lg:text-[72px] font-bold tracking-[-0.052em] leading-[0.98] text-[#0A0A0A] mt-3.5">
            Pay Stellar fees
            <br />
            in Circle USDC
          </h1>
          <p className="ledger-hero-in text-[14.5px] sm:text-[16px] text-[#525252] mt-4 max-w-[490px] mx-auto leading-[1.5]">
            Send transactions with zero XLM in your wallet. Quoted live on Reflector
            and replay-safe on-chain.
          </p>

          <div className="ledger-hero-in mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/app"
              className="inline-flex items-center gap-2.5 h-[44px] pl-5 pr-2 rounded-[10px] bg-[#0A0A0A] hover:bg-[#1C1C1C] text-white text-[13px] font-semibold transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
            >
              <span>Try live demo</span>
              <span className="w-[28px] h-[28px] rounded-[6px] bg-[#F4CE49] text-[#0A0A0A] inline-flex items-center justify-center">
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              </span>
            </Link>
            <Link
              href="/app?tab=audit"
              className="inline-flex items-center justify-center h-[44px] px-5 rounded-[10px] bg-[#E2E2E2] hover:bg-[#D4D4D4] text-[#0A0A0A] text-[13px] font-semibold transition-colors"
            >
              Read Audit
            </Link>
          </div>
        </div>
      </section>

      {/* Full-width Cobalt Blueprint Stage where iPhone breaks out into hero above */}
      <div
        ref={stageRef}
        id="how-it-works"
        className="relative z-20 bg-[#F3F3F3] px-0 sm:px-3 lg:px-4"
      >
        <div className="relative w-full lg:h-screen lg:min-h-[680px] flex items-center justify-center py-12 lg:py-0">
          {/* Clipped cobalt architectural blueprint backdrop + edge-bleeding 3D flanks */}
          <div
            className="absolute inset-0 overflow-hidden rounded-none sm:rounded-[18px] lg:rounded-[16px]"
            style={{
              backgroundColor: "#0B5290",
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.28) 1px, transparent 1px), radial-gradient(780px 520px at 50% 48%, rgba(56,189,248,0.18), transparent 72%)",
              backgroundSize: "54px 54px, 54px 54px, 100% 100%",
            }}
          >
            {/* Left tactile overlapping 3D protocol card stack */}
            <ProtocolCardsCluster />

            {/* Right overlapping photorealistic 3D studio coins */}
            <CoinsCluster />
          </div>

          {/* Center Realistic iPhone 16 Pro (unclipped so top breaks straight into hero!) */}
          <div className="phone-shell-wrap relative z-30 w-[328px] sm:w-[356px] xl:w-[372px] -mt-[142px] sm:-mt-[168px] lg:mt-0">
            {/* Toast 1 (Left white, slides out over bezel at Beat 1) */}
            <div className="stage-toast-left hidden lg:flex items-center gap-2.5 absolute -left-[186px] top-[36%] z-40 rounded-[12px] bg-white border border-[#E5E5E5] px-3.5 py-2.5 shadow-[0_18px_36px_-10px_rgba(0,18,40,0.45)] w-[244px]">
              <span className="w-7 h-7 rounded-[7px] bg-[#E8F8EE] text-[#15803D] inline-flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" strokeWidth={2.5} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-bold text-[#0A0A0A] truncate">
                    Zero-XLM paid
                  </span>
                  <span className="text-[11.5px] font-bold text-[#15803D] font-mono-num shrink-0">
                    -0.005 USDC
                  </span>
                </div>
                <p className="text-[10.5px] text-[#6B7280] truncate">
                  Circle Testnet USDC · Just now
                </p>
              </div>
            </div>

            {/* Toast 2 (Right obsidian, slides out at Overview chart beat) */}
            <div className="stage-toast-dark hidden lg:flex items-center gap-2.5 absolute -right-[196px] top-[52%] z-40 rounded-[12px] bg-[#141414] border border-white/15 px-3.5 py-2.5 shadow-[0_20px_42px_-10px_rgba(0,10,28,0.65)] w-[248px]">
              <span className="w-8 h-8 rounded-full bg-[#F4CE49] text-[#0A0A0A] inline-flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" strokeWidth={2.2} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-bold text-white truncate">
                    Replay blocked
                  </span>
                  <span className="text-[11px] font-semibold text-[#F4CE49] font-mono-num shrink-0">
                    OZ #1080
                  </span>
                </div>
                <p className="text-[10.5px] text-[#A3A3A3] truncate">
                  Payer bound before invoke
                </p>
              </div>
            </div>

            {/* Toast 3 (Right white payoff toast over silver/gold coins) */}
            <div className="stage-toast-final hidden lg:flex items-center gap-2.5 absolute -right-[202px] bottom-[27%] z-40 rounded-[12px] bg-white border border-[#E5E5E5] px-3.5 py-2.5 shadow-[0_18px_38px_-10px_rgba(0,18,40,0.48)] w-[252px]">
              <span className="w-7 h-7 rounded-[7px] bg-[#E8F8EE] text-[#15803D] inline-flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" strokeWidth={2.5} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-bold text-[#0A0A0A] truncate">
                    Receipt #6512
                  </span>
                  <span className="text-[11.5px] font-bold text-[#0A0A0A] font-mono-num shrink-0">
                    0.005 USDC
                  </span>
                </div>
                <p className="text-[10.5px] text-[#6B7280] truncate">
                  Cleared on-chain · Allowance 0
                </p>
              </div>
            </div>

            {/* Hardware Shell: Titanium outer frame + crisp glossy black bezel */}
            <div
              className="rounded-[52px] p-[3px]"
              style={{
                background:
                  "linear-gradient(145deg, #D4D4D8 0%, #71717A 22%, #3F3F46 50%, #A1A1AA 80%, #E4E4E7 100%)",
                boxShadow:
                  "0 36px 80px -20px rgba(2,14,34,0.72), 0 12px 24px -8px rgba(0,0,0,0.42)",
              }}
            >
              <div className="rounded-[49px] bg-[#0B0B0D] p-[9px]">
                {/* Inner OLED Viewport */}
                <div className="relative rounded-[40px] bg-[#F5F5F7] overflow-hidden h-[584px] sm:h-[620px]">
                  {/* Crisp Fixed iOS Status Bar */}
                  <div className="relative z-30 h-[44px] px-6 flex items-center justify-between bg-gradient-to-b from-[#F5F5F7] via-[#F5F5F7]/95 to-transparent text-[#0A0A0A]">
                    <span className="text-[12.5px] font-semibold tracking-[-0.02em]">9:41</span>
                    <div className="absolute left-1/2 -translate-x-1/2 top-[9px] w-[96px] h-[25px] rounded-full bg-[#0A0A0A]" />
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <svg width="16" height="10" viewBox="0 0 16 10" fill="#0A0A0A">
                        <rect x="0" y="6" width="2.5" height="4" rx="0.8" />
                        <rect x="4" y="4" width="2.5" height="6" rx="0.8" />
                        <rect x="8" y="2" width="2.5" height="8" rx="0.8" />
                        <rect x="12" y="0" width="2.5" height="10" rx="0.8" />
                      </svg>
                      <svg width="20" height="10" viewBox="0 0 20 10" fill="none">
                        <rect x="0.6" y="0.6" width="16.8" height="8.8" rx="2.4" stroke="#0A0A0A" strokeWidth="1.1" />
                        <rect x="2.2" y="2.2" width="12.6" height="5.6" rx="1.2" fill="#0A0A0A" />
                        <path d="M18.6 3.5V6.5" stroke="#0A0A0A" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </div>
                  </div>

                  {/* Single Continuous Tall Inner Scroll Sheet (NO jarring fade cuts!) */}
                  <div className="phone-scroll-track px-4 pt-1 pb-10 space-y-5">
                    {/* SECTION A: Apple-Wallet Smart Account Stack (Hero Peek) */}
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-9 h-9 rounded-full bg-[#0B5290] text-white text-[12px] font-bold inline-flex items-center justify-center shadow-sm">
                            TB
                          </span>
                          <div>
                            <p className="text-[10.5px] text-[#737373] leading-none">
                              Protocol 30
                            </p>
                            <p className="text-[13.5px] font-semibold text-[#0A0A0A] leading-tight mt-0.5">
                              Smart Account
                            </p>
                          </div>
                        </div>
                        <span className="w-8 h-8 rounded-full bg-white border border-[#E5E5E5] inline-flex items-center justify-center text-[#0A0A0A]">
                          <Bell className="w-3.5 h-3.5" strokeWidth={2} />
                        </span>
                      </div>

                      <p className="text-[11px] font-medium text-[#737373]">Native XLM balance</p>
                      <p className="font-mono-num text-[38px] font-bold tracking-[-0.045em] text-[#0A0A0A] leading-none mt-1">
                        0.0000
                        <span className="text-[16px] font-semibold text-[#737373] ml-1">XLM</span>
                      </p>

                      {/* Overlapping Apple-Wallet vertical pass stack */}
                      <div className="mt-4">
                        <div className="rounded-t-[18px] px-4 pt-3.5 pb-9 bg-gradient-to-br from-[#FFFFFF] via-[#EAECEF] to-[#D4D8DF] border border-white shadow-[0_-1px_4px_rgba(0,0,0,0.04)] flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-[6px] bg-[#2563EB] text-white text-[10px] font-bold inline-flex items-center justify-center">
                              Ed
                            </span>
                            <div>
                              <p className="text-[11.5px] font-semibold text-[#0A0A0A] leading-none">
                                Ed25519 Account
                              </p>
                              <p className="text-[10px] text-[#64748B] font-mono-num mt-0.5">
                                C...PAYM
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-[#475569]">Active</span>
                        </div>

                        <div className="-mt-6 rounded-t-[18px] px-4 pt-3.5 pb-10 bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] text-white shadow-[0_-6px_18px_rgba(15,23,42,0.18)] flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-[6px] bg-[#EC4899] text-white text-[10px] font-bold inline-flex items-center justify-center">
                              $
                            </span>
                            <div>
                              <p className="text-[11.5px] font-semibold leading-none">
                                Circle USDC
                              </p>
                              <p className="text-[10px] text-white/75 font-mono-num mt-0.5">
                                0.0200 ready
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono-num font-semibold text-white/90">
                            Testnet
                          </span>
                        </div>

                        <div className="-mt-6 rounded-[18px] px-4 pt-3.5 pb-5 bg-gradient-to-br from-[#1A1C23] via-[#0B0C10] to-[#181B24] text-white shadow-[0_-8px_22px_rgba(0,0,0,0.28)] border border-white/10">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-[6px] bg-[#F4CE49] text-[#0A0A0A] text-[10px] font-bold inline-flex items-center justify-center">
                                Q
                              </span>
                              <div>
                                <p className="text-[11.5px] font-semibold leading-none">
                                  ML-DSA-65
                                </p>
                                <p className="text-[10px] text-[#A1A1AA] mt-0.5">CAP-87 PQ</p>
                              </div>
                            </div>
                            <span className="text-[10.5px] font-mono-num text-[#6EE7B7]">
                              2-pass sim
                            </span>
                          </div>
                          <div className="mt-4 pt-3 border-t border-white/10 flex justify-between text-[10.5px] font-mono-num text-[#D4D4D8]">
                            <span>Fee: 0.005</span>
                            <span>CAP-84 OK</span>
                            <span className="text-[#6EE7B7]">Allow: 0</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* SECTION B: Reflector CEX Overview + Rising 7-Bar Chart */}
                    <div className="rounded-[24px] bg-white border border-[#E5E5E5] p-4 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.08)]">
                      <div className="flex items-center justify-between mb-3">
                        <span className="w-7 h-7 rounded-full bg-[#F5F5F5] inline-flex items-center justify-center text-[#0A0A0A]">
                          <ChevronLeft className="w-4 h-4" />
                        </span>
                        <span className="text-[13px] font-semibold text-[#0A0A0A]">Overview</span>
                        <span className="w-7 h-7 rounded-full bg-[#F5F5F5] inline-flex items-center justify-center text-[#0A0A0A]">
                          <MoreHorizontal className="w-4 h-4" />
                        </span>
                      </div>

                      <p className="text-[10.5px] text-[#737373]">Reflector CEX · XLM / USD</p>
                      <div className="flex items-end justify-between gap-2 mt-1">
                        <p className="font-mono-num text-[28px] font-bold tracking-[-0.04em] text-[#0A0A0A] leading-none">
                          ${quote.xlm}
                        </p>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E8F8EE] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                          <TrendingUp className="w-3 h-3" />
                          200 bps
                        </span>
                      </div>
                      <p className="text-[10px] font-mono-num text-[#737373] mt-1">
                        EURC ${quote.eurc} · Age {quote.age} / 900s
                      </p>

                      {/* 7-bar minimalist chart (matching f_4.0 & f_6.2!) */}
                      <div className="mt-4 h-[108px] flex items-end justify-between gap-2 px-1">
                        {BARS.map((h, i) => (
                          <div
                            key={`${DAYS[i]}-${i}`}
                            className="flex-1 h-full flex flex-col items-center justify-end gap-1.5"
                          >
                            <div
                              className={`chart-bar w-full rounded-[6px] ${
                                i === BARS.length - 1 ? "bg-[#0A0A0A]" : "bg-[#E2E4E8]"
                              }`}
                              style={{ height: `${h}%` }}
                            />
                            <span className="text-[9.5px] font-semibold text-[#737373]">
                              {DAYS[i]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* SECTION C: Expanded Dark Obsidian Receipt + Signature Yellow Bordered CTA */}
                    <div className="rounded-[24px] bg-white border border-[#E5E5E5] p-3 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.12)]">
                      <div
                        className="rounded-[18px] p-4 text-white"
                        style={{
                          background:
                            "radial-gradient(120% 90% at 80% 10%, rgba(59,130,246,0.22), transparent 55%), linear-gradient(155deg, #272B3B 0%, #151822 60%, #0C0E14 100%)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-[7px] bg-[#2563EB] text-white text-[11px] font-bold inline-flex items-center justify-center">
                              T
                            </span>
                            <div>
                              <p className="text-[11.5px] font-semibold leading-none">
                                Tollbox Receipt
                              </p>
                              <p className="text-[9.5px] text-white/60 font-mono-num mt-0.5">
                                Ledger #6,512,035
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold text-[#4ADE80]">Cleared</span>
                        </div>

                        <p className="font-mono-num text-[34px] font-bold tracking-[-0.04em] mt-5 leading-none">
                          0.005 <span className="text-[14px] text-[#7DD3FC]">USDC</span>
                        </p>
                        <p className="text-[10.5px] text-white/60 mt-1">
                          Atomic gas fee · Allowance left 0
                        </p>

                        <div className="grid grid-cols-2 gap-2 mt-4">
                          <div className="rounded-[12px] bg-white/[0.08] border border-white/10 p-3">
                            <p className="text-[9.5px] text-white/60">User XLM</p>
                            <p className="font-mono-num text-[16px] font-bold mt-1">0.0000</p>
                          </div>
                          <div className="rounded-[12px] bg-white/[0.08] border border-white/10 p-3">
                            <p className="text-[9.5px] text-white/60">RAM Saved</p>
                            <p className="font-mono-num text-[16px] font-bold text-[#4ADE80] mt-1">
                              -94.1%
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Signature Ledger matte-gold bordered CTA */}
                      <Link
                        href="/app"
                        className="mt-3 w-full h-[46px] rounded-[11px] bg-[#F4CE49] hover:bg-[#ECC436] border-[1.5px] border-[#0A0A0A] px-4 text-[#0A0A0A] text-[13px] font-semibold flex items-center justify-between transition-colors"
                      >
                        <span className="w-4" aria-hidden="true" />
                        <span>Open Tollbox App</span>
                        <ChevronRight className="w-4 h-4 fill-[#0A0A0A]" />
                      </Link>
                    </div>
                  </div>

                  {/* Subtle bottom iOS home bar */}
                  <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-[112px] h-[4px] rounded-full bg-[#0A0A0A]/80 z-30" />
                </div>
              </div>
            </div>

            {/* Mobile shortcut pill */}
            <div className="lg:hidden mt-5 flex justify-center">
              <Link
                href="/app?tab=proof-lab"
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-white/15 border border-white/30 px-4 py-2 text-[12.5px] font-semibold text-white"
              >
                Try OZ #1080 Proof Lab
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
