"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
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
import { TollboxMark } from "../TollboxMark";
import { HeroConnectMenu } from "./HeroConnectMenu";

gsap.registerPlugin(ScrollTrigger);

const BARS = [36, 50, 42, 70, 54, 62, 92] as const;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"] as const;

export function LedgerHeroStage({
  onOpenConnect,
  onOpenDemo,
}: {
  onOpenConnect: () => void;
  onOpenDemo: () => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const counterElRef = useRef<HTMLSpanElement | null>(null);
  const targetXlmRef = useRef(0.1102);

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
        if (typeof xlm === "number" && xlm > 0) {
          targetXlmRef.current = xlm;
        }
        setQuote({
          xlm: typeof xlm === "number" ? xlm.toFixed(4) : "0.1102",
          eurc: typeof eurc === "number" ? eurc.toFixed(4) : "1.0609",
          age: typeof age === "number" ? `${age}s` : "32s",
        });
      })
      .catch(() => {
        // Keep verified snapshot if RPC briefly stalls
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

          // Crisp staggered editorial hero reveal
          if (!reduceMotion) {
            gsap.fromTo(
              ".ledger-hero-in",
              { autoAlpha: 0, y: 16 },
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
            gsap.set(".overview-layer", { xPercent: 0 });
            gsap.set(".receipt-sweep-fill", { scaleX: 1 });
            gsap.set(".receipt-sweep-ink", { color: "#0A0B0E" });
            return;
          }

          // Strict wrapper isolation:
          // Trigger 1 owns: .phone-glide, .hero-copy-drift, .handoff-grid, .handoff-left-*, .handoff-right-*
          // Trigger 2 owns: .phone-rig, .pin-grid, .pin-left-*, .pin-right-*, inner phone layers & toasts
          gsap.set(".phone-glide", { y: -152, scale: 0.85, transformOrigin: "50% 50%" });
          gsap.set(".phone-rig", { scale: 1.0, transformOrigin: "50% 50%" });
          gsap.set(".handoff-grid", { scale: 1.0, transformOrigin: "50% 50%" });
          gsap.set(".pin-grid", { scale: 1.0, transformOrigin: "50% 50%" });
          gsap.set(".wallet-layer", { xPercent: 0, autoAlpha: 1 });
          gsap.set(".pass-usdc", { y: 0 });
          gsap.set(".pass-mldsa", { y: 0 });
          gsap.set(".pass-mldsa-stats", { autoAlpha: 0, y: -6 });
          gsap.set(".overview-layer", { xPercent: 104 });
          gsap.set(".overview-scroll", { y: 0 });
          gsap.set(".stage-toast-left", { autoAlpha: 0, x: -24, scale: 0.95 });
          gsap.set(".stage-toast-dark", { autoAlpha: 0, x: 24, scale: 0.95 });
          gsap.set(".stage-toast-final", { autoAlpha: 0, x: 26, scale: 0.95 });
          gsap.set(".chart-bar", { scaleY: 0.14, transformOrigin: "bottom center" });
          gsap.set(".receipt-sweep-fill", { scaleX: 0, transformOrigin: "left center" });
          gsap.set(".receipt-sweep-ink", { color: "#FFFFFF" });

          // TRIGGER 1: Unpinned smooth hand-off from scrollY = 0 until stage docks at viewport top
          const handoff = gsap.timeline({
            scrollTrigger: {
              trigger: rootRef.current,
              start: "top top",
              endTrigger: stageRef.current,
              end: "top top",
              scrub: 0.65,
            },
          });

          handoff
            .to(".phone-glide", { y: 0, scale: 1.0, ease: "none" }, 0)
            .to(".hero-copy-drift", { y: -32, autoAlpha: 0.22, ease: "none" }, 0)
            .to(".handoff-grid", { scale: 1.06, ease: "none" }, 0)
            .to(".handoff-left-1", { x: -12, y: -8, ease: "none" }, 0)
            .to(".handoff-left-2", { x: -16, y: -4, ease: "none" }, 0)
            .to(".handoff-right-1", { x: 12, y: -8, ease: "none" }, 0)
            .to(".handoff-right-2", { x: 14, y: -3, ease: "none" }, 0);

          // TRIGGER 2: Pinned 3-Act Blueprint Cinema (zero overlapping targets with Trigger 1!)
          const priceProxy = { val: 0 };

          const pinTl = gsap.timeline({
            scrollTrigger: {
              trigger: stageRef.current,
              start: "top top",
              end: "+=2700",
              pin: true,
              scrub: 0.9,
              anticipatePin: 1,
            },
          });

          pinTl
            .to(".pin-grid", { scale: 1.24, duration: 3.6, ease: "none" }, 0)
            .to(".pin-left-1", { x: -16, y: -18, rotation: -11, duration: 3.6, ease: "none" }, 0)
            .to(".pin-left-2", { x: -20, y: -10, rotation: -7, duration: 3.6, ease: "none" }, 0)
            .to(".pin-left-3", { x: -20, y: 12, rotation: -14, duration: 3.6, ease: "none" }, 0)
            .to(".pin-left-4", { x: -16, y: 22, rotation: -19, duration: 3.6, ease: "none" }, 0)
            .to(".pin-right-1", { x: 34, y: -20, rotation: 18, duration: 3.6, ease: "none" }, 0)
            .to(".pin-right-2", { x: 42, y: -8, rotation: -14, duration: 3.6, ease: "none" }, 0)
            .to(".pin-right-3", { x: 42, y: 12, rotation: -18, duration: 3.6, ease: "none" }, 0)
            .to(".pin-right-4", { x: 36, y: 24, rotation: 20, duration: 3.6, ease: "none" }, 0)

            // ACT 1 (0.06 -> 1.12): Apple-Wallet accordion opens + white paid toast
            .to(".pass-usdc", { y: 12, duration: 0.44, ease: "power2.out" }, 0.08)
            .to(".pass-mldsa", { y: 34, duration: 0.48, ease: "power2.out" }, 0.14)
            .to(".pass-mldsa-stats", { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 0.24)
            .to(
              ".stage-toast-left",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.42, ease: "power3.out" },
              0.22,
            )

            // ACT 2 (1.05 -> 2.32): iOS push into < Overview + Reflector counter + rising bars + obsidian toast
            .to(".stage-toast-left", { autoAlpha: 0, x: -20, duration: 0.26, ease: "power2.in" }, 1.05)
            .to(".phone-rig", { scale: 1.06, duration: 0.85, ease: "power2.inOut" }, 1.05)
            .to(".wallet-layer", { xPercent: -24, autoAlpha: 0.2, duration: 0.6, ease: "power3.inOut" }, 1.1)
            .to(".overview-layer", { xPercent: 0, duration: 0.6, ease: "power3.inOut" }, 1.1)
            .to(
              priceProxy,
              {
                val: 1,
                duration: 0.62,
                ease: "power2.out",
                onUpdate: () => {
                  if (counterElRef.current) {
                    const current = (targetXlmRef.current * priceProxy.val).toFixed(4);
                    counterElRef.current.textContent = `$${current}`;
                  }
                },
              },
              1.35,
            )
            .to(
              ".chart-bar",
              { scaleY: 1, stagger: 0.04, duration: 0.46, ease: "power2.out" },
              1.35,
            )
            .to(
              ".stage-toast-dark",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.44, ease: "power3.out" },
              1.56,
            )

            // ACT 3 (2.26 -> 3.6): Climax zoom + Receipt + living black->gold sweep button
            .to(".stage-toast-dark", { autoAlpha: 0, x: 20, duration: 0.26, ease: "power2.in" }, 2.26)
            .to(".phone-rig", { scale: 1.1, duration: 0.78, ease: "power2.out" }, 2.32)
            .to(".overview-scroll", { y: -168, duration: 0.78, ease: "power3.inOut" }, 2.32)
            .to(
              ".stage-toast-final",
              { autoAlpha: 1, x: 0, scale: 1, duration: 0.44, ease: "power3.out" },
              2.66,
            )
            .to(".receipt-sweep-fill", { scaleX: 1, duration: 0.56, ease: "power2.inOut" }, 2.78)
            .to(".receipt-sweep-ink", { color: "#0A0B0E", duration: 0.28, ease: "none" }, 2.96)
            .to(".phone-rig", { scale: 1.1, duration: 0.44 }, 3.18);
        },
        rootRef,
      );

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="relative">
      {/* Porcelain Studio Hero */}
      <section className="relative z-10 bg-[#F5F5F7] pt-5 sm:pt-7 pb-[126px] sm:pb-[148px] lg:pb-[102px] px-4">
        <header className="ledger-hero-in floating-dock relative z-40 mx-auto max-w-[740px] rounded-[16px] h-[54px] px-3 sm:px-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <TollboxMark variant="obsidian" size={29} />
            <span className="display-tight text-[16px] font-bold text-[#0A0B0E]">
              Tollbox
            </span>
          </Link>

          <nav
            aria-label="Page sections"
            className="hidden sm:flex items-center gap-6 text-[13px] font-medium text-[#52525B]"
          >
            <a href="#why" className="hover:text-[#0A0B0E] transition-colors">
              Why
            </a>
            <a href="#flow" className="hover:text-[#0A0B0E] transition-colors">
              How to use
            </a>
            <a href="#economics" className="hover:text-[#0A0B0E] transition-colors">
              Economics
            </a>
            <a href="#security" className="hover:text-[#0A0B0E] transition-colors">
              Security
            </a>
          </nav>

          <HeroConnectMenu onOpen={onOpenConnect} />
        </header>

        <div className="hero-copy-drift will-change-transform max-w-[820px] mx-auto text-center pt-10 sm:pt-14">
          <h1 className="ledger-hero-in display-hero text-[40px] sm:text-[64px] lg:text-[72px] font-extrabold leading-[1.03] text-[#0A0B0E]">
            Pay Stellar fees
            <br />
            in Circle USDC.
          </h1>
          <p className="ledger-hero-in text-[15.5px] sm:text-[18px] text-[#52525B] mt-3.5 max-w-[440px] mx-auto font-normal leading-[1.45]">
            Zero XLM. Live quotes. Replay-proof.
          </p>

          <div className="ledger-hero-in mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-2.5 h-[46px] pl-5 pr-2 rounded-[12px] bg-[#0A0B0E] hover:bg-[#1F2229] text-white text-[13.5px] font-semibold transition-colors"
            >
              <span>Launch Counter</span>
              <span className="w-[30px] h-[30px] rounded-[7px] bg-[#F4CE49] text-[#0A0B0E] inline-flex items-center justify-center">
                <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
              </span>
            </Link>
            <Link
              href="/app?tab=proof-lab"
              className="inline-flex items-center justify-center h-[46px] px-5 rounded-[12px] bg-white hover:bg-[#ECECEF] border border-[#E2E2E6] text-[#0A0B0E] text-[13.5px] font-semibold transition-colors"
            >
              Proof Lab
            </Link>
            <button
              type="button"
              onClick={onOpenDemo}
              className="inline-flex items-center justify-center gap-2 h-[46px] px-4 rounded-[12px] text-[#0B5290] hover:bg-[#0B5290]/8 text-[13.5px] font-semibold cursor-pointer transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" strokeWidth={1.8} />
              <span>Watch 1:57</span>
            </button>
          </div>
        </div>
      </section>

      {/* Pinned True Dolly-Zoom Cobalt Blueprint Stage */}
      <div
        ref={stageRef}
        id="how-it-works"
        className="relative z-20 bg-[#F5F5F7] px-0 sm:px-3 lg:px-4"
      >
        <div className="relative w-full lg:h-screen lg:min-h-[680px] flex items-center justify-center py-12 lg:py-0">
          <div className="absolute inset-0 overflow-hidden rounded-none sm:rounded-[20px] lg:rounded-[18px] bg-[#0B5290]">
            <div className="handoff-grid absolute inset-0 will-change-transform">
              <div
                className="pin-grid absolute inset-0 will-change-transform"
                style={{
                  backgroundColor: "#0B5290",
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.24) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.24) 1px, transparent 1px), radial-gradient(760px 520px at 50% 48%, rgba(56,189,248,0.20), transparent 72%)",
                  backgroundSize: "54px 54px, 54px 54px, 100% 100%",
                }}
              />
            </div>

            <ProtocolCardsCluster />
            <CoinsCluster />
          </div>

          {/* Outer wrapper (.phone-glide) handles Hero -> Stage hand-off; inner (.phone-rig) handles Pinned zoom */}
          <div className="phone-glide relative z-30 will-change-transform -mt-[140px] sm:-mt-[158px] lg:mt-0">
            <div className="phone-rig relative will-change-transform w-[328px] sm:w-[356px] xl:w-[372px]">
              {/* Toast 1 (Left white, Act 1) */}
              <div className="stage-toast-left hidden lg:flex items-center gap-2.5 absolute -left-[192px] top-[34%] z-40 rounded-[13px] bg-white border border-[#E5E5E7] px-3.5 py-2.5 shadow-[0_20px_38px_-12px_rgba(2,18,40,0.42)] w-[250px]">
                <span className="w-7 h-7 rounded-[8px] bg-[#E8F8EE] text-[#15803D] inline-flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-[#0A0B0E] truncate">
                      Zero-XLM paid
                    </span>
                    <span className="text-[11.5px] font-bold text-[#15803D] font-mono-num shrink-0">
                      -0.005 USDC
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#71717A] truncate">
                    Circle Testnet USDC · Settled
                  </p>
                </div>
              </div>

              {/* Toast 2 (Right obsidian, Act 2) */}
              <div className="stage-toast-dark hidden lg:flex items-center gap-2.5 absolute -right-[202px] top-[50%] z-40 rounded-[13px] bg-[#101218] border border-white/14 px-3.5 py-2.5 shadow-[0_22px_44px_-12px_rgba(2,10,28,0.65)] w-[254px]">
                <span className="w-8 h-8 rounded-full bg-[#F4CE49] text-[#0A0B0E] inline-flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" strokeWidth={2.2} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-white truncate">
                      Replay blocked
                    </span>
                    <span className="font-mono-code text-[10.5px] font-semibold text-[#F4CE49] shrink-0">
                      OZ #1080
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#A1A1AA] truncate">
                    Payer bound before invoke
                  </p>
                </div>
              </div>

              {/* Toast 3 (Right white payoff toast, Act 3) */}
              <div className="stage-toast-final hidden lg:flex items-center gap-2.5 absolute -right-[202px] bottom-[28%] z-40 rounded-[13px] bg-white border border-[#E5E5E7] px-3.5 py-2.5 shadow-[0_20px_38px_-12px_rgba(2,18,40,0.46)] w-[254px]">
                <span className="w-7 h-7 rounded-[8px] bg-[#E8F8EE] text-[#15803D] inline-flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-[#0A0B0E] truncate">
                      Ledger #6,512,035
                    </span>
                    <span className="text-[11.5px] font-bold text-[#0A0B0E] font-mono-num shrink-0">
                      0.005 USDC
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#71717A] truncate">
                    Allowance left: 0 · Nonce + 1
                  </p>
                </div>
              </div>

              {/* Brushed Titanium Hardware Frame */}
              <div
                className="rounded-[52px] p-[3px]"
                style={{
                  background:
                    "linear-gradient(145deg, #E4E4E7 0%, #71717A 22%, #3F3F46 50%, #A1A1AA 80%, #F4F4F5 100%)",
                  boxShadow:
                    "0 38px 82px -20px rgba(2,14,34,0.72), 0 12px 26px -8px rgba(0,0,0,0.44)",
                }}
              >
                <div className="rounded-[49px] bg-[#0B0B0D] p-[9px]">
                  <div className="relative rounded-[40px] bg-[#F5F5F7] overflow-hidden h-[568px] sm:h-[600px]">
                    <div className="relative z-30 h-[44px] px-6 flex items-center justify-between bg-[#F5F5F7]/95 text-[#0A0B0E]">
                      <span className="text-[12.5px] font-semibold tracking-[-0.02em]">9:41</span>
                      <div className="absolute left-1/2 -translate-x-1/2 top-[9px] w-[96px] h-[25px] rounded-full bg-[#0A0B0E]" />
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        <svg width="16" height="10" viewBox="0 0 16 10" fill="#0A0B0E">
                          <rect x="0" y="6" width="2.5" height="4" rx="0.8" />
                          <rect x="4" y="4" width="2.5" height="6" rx="0.8" />
                          <rect x="8" y="2" width="2.5" height="8" rx="0.8" />
                          <rect x="12" y="0" width="2.5" height="10" rx="0.8" />
                        </svg>
                        <svg width="20" height="10" viewBox="0 0 20 10" fill="none">
                          <rect
                            x="0.6"
                            y="0.6"
                            width="16.8"
                            height="8.8"
                            rx="2.4"
                            stroke="#0A0B0E"
                            strokeWidth="1.1"
                          />
                          <rect x="2.2" y="2.2" width="12.6" height="5.6" rx="1.2" fill="#0A0B0E" />
                          <path
                            d="M18.6 3.5V6.5"
                            stroke="#0A0B0E"
                            strokeWidth="1.2"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </div>

                    <div className="relative h-[calc(100%-44px)] overflow-hidden">
                      {/* ACT 1: Smart Account Wallet Stack */}
                      <div className="wallet-layer hidden lg:flex flex-col absolute inset-0 px-4 pt-2 pb-6 bg-[#F5F5F7]">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2.5">
                            <TollboxMark variant="cobalt" size={34} />
                            <div>
                              <p className="text-[10.5px] text-[#71717A] leading-none">Protocol 30</p>
                              <p className="text-[13.5px] font-semibold text-[#0A0B0E] leading-tight mt-0.5">
                                Smart Account
                              </p>
                            </div>
                          </div>
                          <span className="w-8 h-8 rounded-full bg-white border border-[#E5E5E7] inline-flex items-center justify-center text-[#0A0B0E]">
                            <Bell className="w-3.5 h-3.5" strokeWidth={2} />
                          </span>
                        </div>

                        <p className="text-[11px] font-medium text-[#71717A]">Native XLM balance</p>
                        <p className="font-mono-num text-[38px] font-bold tracking-[-0.03em] text-[#0A0B0E] leading-none mt-1">
                          0.0000
                          <span className="text-[16px] font-semibold text-[#71717A] ml-1.5">
                            XLM
                          </span>
                        </p>

                        <div className="mt-5 relative flex-1">
                          <div className="rounded-t-[18px] px-4 pt-4 pb-10 bg-gradient-to-br from-[#FFFFFF] via-[#EAECEF] to-[#D4D8DF] border border-white flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="w-7 h-7 rounded-[7px] bg-[#0B5290] text-white text-[10px] font-bold inline-flex items-center justify-center">
                                P2
                              </span>
                              <div>
                                <p className="text-[12px] font-semibold text-[#0A0B0E] leading-none">
                                  Passkey / Ed25519
                                </p>
                                <p className="text-[10px] text-[#64748B] font-mono-code mt-0.5">
                                  C...PAYM
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-[#475569]">Active</span>
                          </div>

                          <div className="pass-usdc -mt-6 rounded-t-[18px] px-4 pt-4 pb-11 bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] text-white shadow-[0_-6px_18px_rgba(15,23,42,0.18)] flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="w-7 h-7 rounded-[7px] bg-[#EC4899] text-white text-[11px] font-bold inline-flex items-center justify-center">
                                $
                              </span>
                              <div>
                                <p className="text-[12px] font-semibold leading-none">Circle USDC</p>
                                <p className="text-[10px] text-white/80 font-mono-num mt-0.5">
                                  0.0200 ready
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] font-mono-num font-semibold text-white/90">
                              Testnet
                            </span>
                          </div>

                          <div className="pass-mldsa -mt-6 rounded-[20px] p-4 bg-gradient-to-br from-[#1A1C23] via-[#0B0C10] to-[#181B24] text-white shadow-[0_-8px_24px_rgba(0,0,0,0.28)] border border-white/10">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-[7px] bg-[#F4CE49] text-[#0A0B0E] text-[11px] font-bold inline-flex items-center justify-center">
                                  Q
                                </span>
                                <div>
                                  <p className="text-[12px] font-semibold leading-none">ML-DSA-65</p>
                                  <p className="text-[10px] text-[#A1A1AA] font-mono-code mt-0.5">
                                    CAP-87 PQ
                                  </p>
                                </div>
                              </div>
                              <span className="text-[10.5px] font-mono-code text-[#6EE7B7]">
                                2-pass sim
                              </span>
                            </div>

                            <div className="pass-mldsa-stats grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-white/10 text-left">
                              <div>
                                <p className="text-[9.5px] text-white/55">Gas Fee</p>
                                <p className="text-[13px] font-bold font-mono-num mt-0.5">0.005</p>
                              </div>
                              <div>
                                <p className="text-[9.5px] text-white/55">Tenant Cap</p>
                                <p className="text-[13px] font-bold font-mono-code mt-0.5">CAP-84</p>
                              </div>
                              <div>
                                <p className="text-[9.5px] text-white/55">Allowance</p>
                                <p className="text-[13px] font-bold font-mono-num text-[#4ADE80] mt-0.5">
                                  0
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* ACT 2 & ACT 3: Overview Push -> Climax Receipt */}
                      <div className="overview-layer lg:absolute lg:inset-0 bg-[#F5F5F7] px-3.5 pt-1 overflow-hidden h-full">
                        <div className="overview-scroll space-y-3.5 pb-6 will-change-transform">
                          <div className="rounded-[22px] bg-white border border-[#E5E5E7] p-4">
                            <div className="flex items-center justify-between mb-3">
                              <span className="w-7 h-7 rounded-full bg-[#F5F5F7] inline-flex items-center justify-center text-[#0A0B0E]">
                                <ChevronLeft className="w-4 h-4" />
                              </span>
                              <span className="text-[13px] font-semibold text-[#0A0B0E]">
                                Overview
                              </span>
                              <span className="w-7 h-7 rounded-full bg-[#F5F5F7] inline-flex items-center justify-center text-[#0A0B0E]">
                                <MoreHorizontal className="w-4 h-4" />
                              </span>
                            </div>

                            <p className="text-[10.5px] text-[#71717A]">Reflector CEX · XLM / USD</p>
                            <div className="flex items-end justify-between gap-2 mt-1">
                              <p className="font-mono-num text-[30px] font-bold tracking-[-0.03em] text-[#0A0B0E] leading-none">
                                <span ref={counterElRef}>${quote.xlm}</span>
                              </p>
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E8F8EE] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                                <TrendingUp className="w-3 h-3" />
                                200 bps
                              </span>
                            </div>
                            <p className="text-[10px] font-mono-code text-[#71717A] mt-1">
                              EURC ${quote.eurc} · Age {quote.age} / 900s
                            </p>

                            <div className="mt-4 h-[108px] flex items-end justify-between gap-2 px-0.5">
                              {BARS.map((h, i) => (
                                <div
                                  key={`${DAYS[i]}-${i}`}
                                  className="flex-1 h-full flex flex-col items-center justify-end gap-1.5"
                                >
                                  <div
                                    className={`chart-bar w-full rounded-[6px] ${
                                      i === BARS.length - 1 ? "bg-[#0A0B0E]" : "bg-[#E2E4E8]"
                                    }`}
                                    style={{ height: `${h}%` }}
                                  />
                                  <span className="text-[9.5px] font-semibold text-[#71717A]">
                                    {DAYS[i]}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <p className="text-[9.5px] text-[#A1A1AA] text-center mt-2">
                              Live oracle quote · Illustrative bars
                            </p>
                          </div>

                          <div className="rounded-[22px] bg-white border border-[#E5E5E7] p-3">
                            <div
                              className="rounded-[18px] p-4 text-white"
                              style={{
                                background:
                                  "radial-gradient(120% 90% at 80% 10%, rgba(11,82,144,0.42), transparent 55%), linear-gradient(155deg, #1A1E2A 0%, #10131C 60%, #0A0C10 100%)",
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <TollboxMark variant="cobalt" size={26} />
                                  <div>
                                    <p className="text-[11.5px] font-semibold leading-none">
                                      Tollbox Receipt
                                    </p>
                                    <p className="text-[9.5px] text-white/60 font-mono-code mt-0.5">
                                      Ledger #6,512,035
                                    </p>
                                  </div>
                                </div>
                                <span className="text-[10px] font-semibold text-[#4ADE80]">
                                  Cleared
                                </span>
                              </div>

                              <p className="font-mono-num text-[34px] font-bold tracking-[-0.03em] mt-5 leading-none">
                                0.005 <span className="text-[14px] text-[#F4CE49]">USDC</span>
                              </p>
                              <p className="text-[10.5px] text-white/65 mt-1">
                                Atomic gas fee · Allowance left 0
                              </p>

                              <div className="grid grid-cols-2 gap-2 mt-4">
                                <div className="rounded-[12px] bg-white/[0.07] border border-white/10 p-3">
                                  <p className="text-[9.5px] text-white/60">User XLM</p>
                                  <p className="font-mono-num text-[16px] font-bold mt-1">0.0000</p>
                                </div>
                                <div className="rounded-[12px] bg-white/[0.07] border border-white/10 p-3">
                                  <p className="text-[9.5px] text-white/60">RAM Saved</p>
                                  <p className="font-mono-num text-[16px] font-bold text-[#4ADE80] mt-1">
                                    -94.1%
                                  </p>
                                </div>
                              </div>
                            </div>

                            <Link
                              href="/app"
                              className="relative overflow-hidden mt-3 w-full h-[46px] rounded-[11px] bg-[#0A0B0E] border-[1.5px] border-[#0A0B0E] px-4 text-[13px] font-semibold flex items-center justify-between"
                            >
                              <span
                                aria-hidden="true"
                                className="receipt-sweep-fill absolute inset-0 bg-[#F4CE49]"
                              />
                              <span className="relative z-10 w-4" aria-hidden="true" />
                              <span className="receipt-sweep-ink relative z-10">
                                Open Tollbox App
                              </span>
                              <ChevronRight className="receipt-sweep-ink relative z-10 w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-[112px] h-[4px] rounded-full bg-[#0A0B0E]/80 z-30" />
                  </div>
                </div>
              </div>

              <div className="lg:hidden mt-5 flex justify-center">
                <Link
                  href="/app?tab=proof-lab"
                  className="inline-flex items-center gap-1.5 rounded-[11px] bg-white/14 border border-white/30 px-4 py-2.5 text-[12.5px] font-semibold text-white"
                >
                  Try OZ #1080 Proof Lab
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
