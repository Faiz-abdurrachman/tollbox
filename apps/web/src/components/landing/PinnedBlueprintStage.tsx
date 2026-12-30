"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { FlankPassCard, TokenCoin } from "./TokenArt";

gsap.registerPlugin(ScrollTrigger);

const FEE_BARS = [42, 58, 38, 66, 52, 46, 84] as const;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"] as const;

export function PinnedBlueprintStage() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const [quote, setQuote] = useState<{ xlm: string; eurc: string; age: string }>({
    xlm: "$0.1102",
    eurc: "$1.0609",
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
          xlm: typeof xlm === "number" ? `$${xlm.toFixed(4)}` : "$0.1102",
          eurc: typeof eurc === "number" ? `$${eurc.toFixed(4)}` : "$1.0609",
          age: typeof age === "number" ? `${age}s` : "32s",
        });
      })
      .catch(() => {
        // Keep initial snapshot quote if RPC briefly stalls
      });
    return () => {
      active = false;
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
          if (!isDesktop || reduceMotion) {
            gsap.set(".stage-beat-1", { autoAlpha: 0 });
            gsap.set(".stage-beat-2", { autoAlpha: 0 });
            gsap.set(".stage-beat-3", { autoAlpha: 1, y: 0 });
            gsap.set(".stage-toast-1, .stage-toast-2", { autoAlpha: 0 });
            gsap.set(".stage-toast-3", { autoAlpha: 1, x: 0 });
            return;
          }

          // Initial calm overlapping hero peek state
          gsap.set(".stage-phone", { y: 18, scale: 0.94 });
          gsap.set(".stage-beat-1", { autoAlpha: 1, y: 0 });
          gsap.set(".stage-beat-2", { autoAlpha: 0, y: 28 });
          gsap.set(".stage-beat-3", { autoAlpha: 0, y: 28 });
          gsap.set(".stage-toast-1", { autoAlpha: 0, x: -34, scale: 0.92 });
          gsap.set(".stage-toast-2", { autoAlpha: 0, x: 34, scale: 0.92 });
          gsap.set(".stage-toast-3", { autoAlpha: 0, x: 34, scale: 0.92 });
          gsap.set(".stage-bar", { scaleY: 0.15, transformOrigin: "bottom center" });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: pinRef.current,
              start: "top 86px",
              end: "+=1900",
              pin: true,
              scrub: 0.65,
              anticipatePin: 1,
            },
          });

          // Beat 0 -> 1: Zoom focal phone into center + subtle vertical/tilt parallax on flank cards & coins
          tl.to(".stage-phone", { y: 0, scale: 1.03, duration: 0.9, ease: "power2.out" }, 0)
            .to(".flank-left-1", { x: -4, y: -18, rotation: -6, duration: 1.2, ease: "none" }, 0)
            .to(".flank-left-2", { x: 6, y: -8, rotation: -3, duration: 1.2, ease: "none" }, 0)
            .to(".flank-left-3", { x: -4, y: 12, rotation: -8, duration: 1.2, ease: "none" }, 0)
            .to(".flank-left-4", { x: 4, y: 20, rotation: -10, duration: 1.2, ease: "none" }, 0)
            .to(".flank-right-1", { x: 10, y: -20, rotation: 16, duration: 1.2, ease: "none" }, 0)
            .to(".flank-right-2", { x: -4, y: 8, rotation: -10, duration: 1.2, ease: "none" }, 0)
            .to(".flank-right-3", { x: 12, y: 20, rotation: 20, duration: 1.2, ease: "none" }, 0)
            .to(".flank-right-4", { x: -2, y: 22, rotation: -6, duration: 1.2, ease: "none" }, 0)
            .to(
              ".stage-toast-1",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" },
              0.3,
            )

            // Beat 1 -> 2: Reflector CEX live pricing + animated bars + dark obsidian OZ#1080 block toast
            .to(".stage-beat-1", { autoAlpha: 0, y: -24, duration: 0.35, ease: "power2.in" }, 1.15)
            .to(".stage-toast-1", { autoAlpha: 0, x: -22, duration: 0.3 }, 1.2)
            .to(".stage-beat-2", { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out" }, 1.35)
            .to(
              ".stage-bar",
              { scaleY: 1, stagger: 0.04, duration: 0.45, ease: "power2.out" },
              1.45,
            )
            .to(
              ".stage-toast-2",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" },
              1.65,
            )

            // Beat 2 -> 3: Dark Obsidian Cleared Receipt + warm gold CTA + final confirmation toast
            .to(".stage-beat-2", { autoAlpha: 0, y: -24, duration: 0.35, ease: "power2.in" }, 2.45)
            .to(".stage-toast-2", { autoAlpha: 0, x: 22, duration: 0.3 }, 2.5)
            .to(".stage-beat-3", { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out" }, 2.65)
            .to(
              ".stage-toast-3",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" },
              2.95,
            )
            // Short hold at payoff state before releasing scroll
            .to(".stage-phone", { y: 0, duration: 0.5 }, 3.35);
        },
        wrapRef,
      );

      return () => mm.revert();
    },
    { scope: wrapRef },
  );

  return (
    <div ref={wrapRef} id="how-it-works" className="relative scroll-mt-20">
      <div
        ref={pinRef}
        className="relative max-w-[1160px] mx-auto px-4 sm:px-6 pt-2 pb-10 lg:pb-6"
      >
        {/* Cobalt Architectural Blueprint Stage (matched to reference #0E4882 + crisp grid) */}
        <div
          className="relative rounded-[28px] sm:rounded-[34px] overflow-hidden border border-[#1E60A8]/60 shadow-[0_28px_64px_-22px_rgba(14,72,130,0.52),inset_0_1px_0_rgba(255,255,255,0.22)] px-4 sm:px-8 py-10 lg:py-0 lg:h-[calc(100vh-124px)] lg:min-h-[590px] lg:max-h-[690px] flex items-center justify-center"
          style={{
            backgroundColor: "#0E4882",
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px), radial-gradient(760px 420px at 50% 45%, rgba(56,189,248,0.22), transparent 72%)",
            backgroundSize: "42px 42px, 42px 42px, 100% 100%",
          }}
        >
          {/* Left Flank: Fanned Tilted Protocol Cards (Desktop) */}
          <div aria-hidden="true" className="hidden lg:block pointer-events-none">
            <FlankPassCard
              label="Signer"
              title="Ed25519"
              accent="#38BDF8"
              surface="dark"
              className="flank-left-1 absolute left-6 xl:left-9 top-[12%] -rotate-[6deg]"
            />
            <FlankPassCard
              label="Post-Quantum"
              title="ML-DSA-65"
              accent="#34D399"
              surface="cobalt"
              className="flank-left-2 absolute left-12 xl:left-16 top-[34%] -rotate-[3deg]"
            />
            <FlankPassCard
              label="Multi-Tenant"
              title="CAP-84 W..."
              accent="#0D9488"
              surface="frost"
              className="flank-left-3 absolute left-5 xl:left-7 top-[56%] -rotate-[7deg]"
            />
            <FlankPassCard
              label="Replay Guard"
              title="OZ #1080"
              accent="#1C1917"
              surface="gold"
              className="flank-left-4 absolute left-10 xl:left-14 bottom-[9%] -rotate-[8deg]"
            />
          </div>

          {/* Right Flank: Floating 3D-Shaded Token Coins (Desktop) */}
          <div aria-hidden="true" className="hidden lg:block pointer-events-none">
            <TokenCoin
              symbol="$"
              sub="USDC"
              tone="cobalt"
              className="flank-right-1 absolute right-6 xl:right-12 top-[13%] rotate-[12deg]"
            />
            <TokenCoin
              symbol="EUR"
              sub="EURC"
              tone="silver"
              className="flank-right-2 absolute right-24 xl:right-32 top-[38%] -rotate-[10deg]"
            />
            <TokenCoin
              symbol="0.00"
              sub="XLM"
              tone="gold"
              className="flank-right-3 absolute right-6 xl:right-14 top-[56%] rotate-[14deg]"
            />
            <TokenCoin
              symbol="P30"
              sub="Bell"
              tone="copper"
              className="flank-right-4 absolute right-20 xl:right-28 bottom-[8%] -rotate-[6deg]"
            />
          </div>

          {/* Center Focal Phone + Border-Crossing Toasts */}
          <div className="stage-phone relative z-10 w-full max-w-[330px] sm:max-w-[344px]">
            {/* Toast #1 - Solid White, Left Bezel Overlap */}
            <div className="stage-toast-1 hidden lg:flex items-center gap-2.5 absolute -left-[182px] top-[31%] z-20 rounded-2xl bg-white border border-[#E2E8F0] px-3.5 py-2.5 shadow-[0_18px_36px_-10px_rgba(2,18,38,0.45)] w-[212px]">
              <span className="w-7 h-7 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] inline-flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" strokeWidth={2.5} />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#0F172A] leading-tight">
                  Zero-XLM ready
                </p>
                <p className="text-[11px] text-[#64748B] truncate">Circle Testnet USDC</p>
              </div>
            </div>

            {/* Toast #2 - Dark Obsidian, Right Bezel Overlap */}
            <div className="stage-toast-2 hidden lg:flex items-center gap-2.5 absolute -right-[166px] top-[56%] z-20 rounded-2xl bg-[#0F172A] border border-white/18 px-3.5 py-2.5 shadow-[0_20px_40px_-10px_rgba(2,10,28,0.65)] w-[218px]">
              <span className="w-7 h-7 rounded-xl bg-[#FACC15] text-[#0F172A] inline-flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-white leading-tight">
                  Replay blocked
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">OZ #1080 rejected</p>
              </div>
            </div>

            {/* Toast #3 - Solid White, Lower Right Overlap */}
            <div className="stage-toast-3 hidden lg:flex items-center gap-2.5 absolute -right-[170px] bottom-[20%] z-20 rounded-2xl bg-white border border-[#E2E8F0] px-3.5 py-2.5 shadow-[0_18px_36px_-10px_rgba(2,18,38,0.45)] w-[224px]">
              <span className="w-7 h-7 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] inline-flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" strokeWidth={2.5} />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#0F172A] leading-tight">
                  Cleared on-chain
                </p>
                <p className="text-[11px] text-[#64748B] truncate font-mono-num">
                  Ledger #6,512,035
                </p>
              </div>
            </div>

            {/* Phone Shell */}
            <div className="rounded-[44px] bg-[#0B1220] p-[9px] border border-white/25 shadow-[0_32px_70px_-18px_rgba(2,12,32,0.72),inset_0_1px_1px_rgba(255,255,255,0.28)]">
              <div className="relative rounded-[36px] bg-[#F8FAFC] overflow-hidden h-[508px] sm:h-[528px]">
                {/* Dynamic Island Notch */}
                <div className="pt-2.5 flex justify-center">
                  <div className="w-[92px] h-[24px] rounded-full bg-[#0F172A]" />
                </div>

                {/* BEAT 1: Zero-XLM Smart Account Stack */}
                <div className="stage-beat-1 absolute inset-x-0 top-[44px] bottom-0 p-5 flex flex-col justify-between">
                  <div>
                    <p className="text-[12px] font-medium text-[#64748B]">Smart account balance</p>
                    <p className="font-mono-num text-[32px] font-bold tracking-[-0.04em] text-[#0F172A] mt-0.5">
                      0.0000 <span className="text-[15px] font-semibold text-[#2563EB]">XLM</span>
                    </p>
                    <div className="mt-5 space-y-2.5">
                      <div className="rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1E3A8A] p-4 text-white shadow-lg">
                        <p className="text-[11px] opacity-75">Circle Testnet USDC</p>
                        <p className="font-mono-num text-[22px] font-bold mt-1">0.0200 USDC</p>
                      </div>
                      <div className="rounded-2xl bg-gradient-to-br from-[#1E293B] to-[#0F172A] p-4 text-white shadow-md">
                        <p className="text-[11px] text-[#94A3B8]">Quantum signer ready</p>
                        <p className="text-[16px] font-semibold mt-0.5">ML-DSA-65 (CAP-87)</p>
                      </div>
                      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-4 text-[#0F172A] shadow-sm">
                        <p className="text-[11px] text-[#64748B]">Tenant budget</p>
                        <p className="text-[16px] font-semibold mt-0.5">CAP-84 daily cap</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11.5px] text-center text-[#64748B]">
                    Scroll to watch live settlement
                  </p>
                </div>

                {/* BEAT 2: Live Reflector CEX Pricing + Mini Bar Chart */}
                <div className="stage-beat-2 absolute inset-x-0 top-[44px] bottom-0 p-5 flex flex-col justify-between bg-white">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[#64748B]">
                        Reflector CEX
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                        <TrendingUp className="w-3 h-3" strokeWidth={2.2} />
                        200 bps buffer
                      </span>
                    </div>
                    <p className="font-mono-num text-[32px] font-bold tracking-[-0.04em] text-[#0F172A] mt-2">
                      {quote.xlm} <span className="text-[14px] font-semibold text-[#64748B]">/ XLM</span>
                    </p>
                    <p className="text-[12px] text-[#64748B] mt-0.5 font-mono-num">
                      EURC {quote.eurc} · Age {quote.age} / 900s
                    </p>

                    {/* Rising Bar Chart */}
                    <div className="mt-6 rounded-2xl bg-[#F1F5F9] p-4 border border-[#E2E8F0]">
                      <div className="h-[140px] flex items-end justify-between gap-2">
                        {FEE_BARS.map((h, i) => (
                          <div
                            key={`${DAYS[i]}-${i}`}
                            className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                          >
                            <div
                              className={`stage-bar w-full rounded-t-lg ${
                                i === FEE_BARS.length - 1 ? "bg-[#0F172A]" : "bg-[#2563EB]/75"
                              }`}
                              style={{ height: `${h}%` }}
                            />
                            <span className="text-[10.5px] font-semibold text-[#64748B]">
                              {DAYS[i]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#0F172A] text-white p-4">
                    <p className="text-[11px] text-[#94A3B8]">Security gate</p>
                    <p className="text-[14px] font-semibold mt-0.5 inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#34D399]" strokeWidth={2} />
                      Payer bound before invoke
                    </p>
                  </div>
                </div>

                {/* BEAT 3: Dark Obsidian Cleared Receipt + Gold CTA Payoff */}
                <div className="stage-beat-3 absolute inset-x-0 top-[44px] bottom-0 p-4 flex flex-col justify-between bg-[#F1F5F9]">
                  <div className="rounded-[26px] bg-gradient-to-br from-[#16213B] via-[#0C1324] to-[#0E192F] p-5 text-white border border-white/15 shadow-xl flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-semibold text-[#7DD3FC]">
                          Verified receipt
                        </span>
                        <span className="rounded-full bg-[#10B981]/20 border border-[#34D399]/35 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#6EE7B7]">
                          Cleared
                        </span>
                      </div>
                      <p className="font-mono-num text-[34px] font-bold tracking-[-0.04em] mt-4">
                        0.005 <span className="text-[15px] text-[#7DD3FC]">USDC</span>
                      </p>
                      <p className="text-[12px] text-[#94A3B8]">Atomic gas fee charged</p>

                      <div className="grid grid-cols-2 gap-2.5 mt-5">
                        <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-3">
                          <p className="text-[10.5px] text-[#94A3B8]">User XLM</p>
                          <p className="font-mono-num text-[16px] font-bold text-[#6EE7B7] mt-0.5">
                            0.0000
                          </p>
                        </div>
                        <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-3">
                          <p className="text-[10.5px] text-[#94A3B8]">RAM saved</p>
                          <p className="font-mono-num text-[16px] font-bold text-white mt-0.5">
                            -94.1%
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 rounded-2xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5 flex items-center justify-between text-[12px]">
                        <span className="text-[#94A3B8]">Allowance left</span>
                        <span className="font-mono-num font-semibold text-[#6EE7B7]">
                          0 (OZ #875 safe)
                        </span>
                      </div>
                    </div>

                    <Link
                      href="/app"
                      className="mt-4 w-full min-h-[46px] rounded-full bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#EAB308] text-[#0F172A] font-semibold text-[13.5px] inline-flex items-center justify-center gap-1.5 shadow-[0_10px_24px_-8px_rgba(250,204,21,0.55)] hover:brightness-105 transition"
                    >
                      Open Tollbox App
                      <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile quiet receipt link pill */}
            <div className="lg:hidden mt-4 flex justify-center">
              <Link
                href="/app?tab=audit"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/14 border border-white/25 px-4 py-2 text-[12.5px] font-semibold text-white"
              >
                Verify live Explorer proofs
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
