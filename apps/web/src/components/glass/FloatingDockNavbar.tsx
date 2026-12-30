"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  ExternalLink,
  Fingerprint,
  KeyRound,
  Wallet,
} from "lucide-react";
import { TollboxMark, type TollboxMarkVariant } from "../TollboxMark";

export type AppView = "counter" | "proof-lab" | "audit";
export type QuickConnectChoice = "demo" | "passkey" | "wallet";

export interface DockTab {
  id: AppView;
  label: string;
}

const TAB_MARK_VARIANT: Record<AppView, TollboxMarkVariant> = {
  counter: "obsidian",
  "proof-lab": "crimson",
  audit: "cobalt",
};

export function FloatingDynamicDock({
  tabs,
  activeTab,
  onTabChange,
  onBrandClick,
  statusLabel,
  statusDotColor = "#15803D",
  statusPopoverContent,
  connectedLabel,
  onQuickConnect,
}: {
  tabs: ReadonlyArray<DockTab>;
  activeTab: AppView;
  onTabChange: (tab: AppView) => void;
  onBrandClick?: () => void;
  statusLabel: string;
  statusDotColor?: string;
  statusPopoverContent?: React.ReactNode;
  connectedLabel?: string | null;
  onQuickConnect?: (choice: QuickConnectChoice) => void;
}) {
  const [statusOpen, setStatusOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const statusRef = useRef<HTMLDivElement | null>(null);
  const connectRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!statusOpen && !connectOpen) return;
    const onDown = (e: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusOpen(false);
      }
      if (connectRef.current && !connectRef.current.contains(e.target as Node)) {
        setConnectOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setStatusOpen(false);
        setConnectOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [statusOpen, connectOpen]);

  function handlePick(choice: QuickConnectChoice) {
    setConnectOpen(false);
    onQuickConnect?.(choice);
  }

  return (
    <>
      <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
        <div className="pointer-events-auto relative mx-auto w-full max-w-[1080px] rounded-[14px] floating-dock">
          <div className="h-[54px] sm:h-[58px] px-2.5 sm:px-4 flex items-center justify-between gap-2 min-w-0">
            <button
              type="button"
              onClick={() => (onBrandClick ? onBrandClick() : onTabChange("counter"))}
              className="flex items-center gap-2 pl-0.5 shrink-0 cursor-pointer"
            >
              <TollboxMark variant={TAB_MARK_VARIANT[activeTab]} size={30} />
              <span className="text-[15.5px] sm:text-[16px] font-bold tracking-[-0.03em] text-[#0A0A0A]">
                Tollbox
              </span>
            </button>

            <nav
              className="hidden md:flex items-center liquid-well p-1 rounded-[10px] gap-0.5"
              aria-label="Primary views"
            >
              {tabs.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`relative px-4 py-1.5 rounded-[7px] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active ? "text-[#0A0A0A]" : "text-[#525252] hover:text-[#0A0A0A]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="dockViewBubble"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                        className="liquid-tab-bubble absolute inset-0 rounded-[7px]"
                      />
                    ) : null}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Network status pill */}
              <div ref={statusRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setConnectOpen(false);
                    if (statusPopoverContent) setStatusOpen((v) => !v);
                  }}
                  aria-expanded={statusOpen}
                  aria-label="Network status"
                  className="inline-flex items-center gap-1.5 h-[36px] px-2.5 sm:px-3 rounded-[9px] bg-[#F5F5F5] hover:bg-[#EAEAEA] border border-[#E5E5E5] text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: statusDotColor }}
                  />
                  <span className="text-[#0A0A0A] hidden sm:inline">{statusLabel}</span>
                  <span className="text-[#0A0A0A] sm:hidden">P30</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#737373] transition-transform duration-150 ${
                      statusOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {statusOpen && statusPopoverContent ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: -4 }}
                      transition={{ duration: 0.14, ease: "easeOut" }}
                      className="liquid-glass !absolute top-full right-0 mt-2.5 w-[280px] sm:w-[300px] max-w-[calc(100vw-2rem)] p-4 z-50"
                    >
                      {statusPopoverContent}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Universal Connect / Signer Dropdown */}
              {onQuickConnect ? (
                <div ref={connectRef} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusOpen(false);
                      setConnectOpen((v) => !v);
                    }}
                    aria-expanded={connectOpen}
                    className={`inline-flex items-center gap-1.5 h-[36px] px-3 rounded-[9px] text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      connectedLabel
                        ? "bg-[#E8F8EE] hover:bg-[#DCFCE7] border border-[#BBF7D0] text-[#166534]"
                        : "bg-[#0A0A0A] hover:bg-[#1E1E1E] text-white"
                    }`}
                  >
                    {connectedLabel ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-[#15803D] shrink-0" />
                        <span className="font-mono-num">{connectedLabel}</span>
                      </>
                    ) : (
                      <>
                        <Wallet className="w-3.5 h-3.5 text-[#F4CE49] shrink-0" strokeWidth={2.2} />
                        <span>Connect</span>
                      </>
                    )}
                  </button>

                  <AnimatePresence>
                    {connectOpen ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -4 }}
                        transition={{ duration: 0.14, ease: "easeOut" }}
                        className="absolute top-full right-0 mt-2.5 w-[268px] max-w-[calc(100vw-2rem)] rounded-[14px] bg-white border border-[#E5E5E5] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.2)] p-2 z-50"
                      >
                        <button
                          type="button"
                          onClick={() => handlePick("demo")}
                          className="w-full text-left rounded-[10px] px-3 py-2.5 hover:bg-[#F5F5F5] flex items-center gap-3 cursor-pointer transition-colors"
                        >
                          <span className="w-8 h-8 rounded-[8px] bg-[#0A0A0A] text-[#F4CE49] inline-flex items-center justify-center shrink-0">
                            <KeyRound className="w-4 h-4" strokeWidth={2} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#0A0A0A]">Demo account</p>
                            <p className="text-[11.5px] text-[#737373]">0 XLM · Ed25519 / ML-DSA</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePick("passkey")}
                          className="w-full text-left rounded-[10px] px-3 py-2.5 hover:bg-[#F5F5F5] flex items-center gap-3 cursor-pointer transition-colors"
                        >
                          <span className="w-8 h-8 rounded-[8px] bg-[#EFF6FF] text-[#0B5290] border border-[#BFDBFE] inline-flex items-center justify-center shrink-0">
                            <Fingerprint className="w-4 h-4" strokeWidth={2} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#0A0A0A]">Passkey</p>
                            <p className="text-[11.5px] text-[#737373]">Face ID / Touch ID · P-256</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePick("wallet")}
                          className="w-full text-left rounded-[10px] px-3 py-2.5 hover:bg-[#F5F5F5] flex items-center gap-3 cursor-pointer transition-colors"
                        >
                          <span className="w-8 h-8 rounded-[8px] bg-[#F5F5F5] text-[#0A0A0A] border border-[#E5E5E5] inline-flex items-center justify-center shrink-0">
                            <Wallet className="w-4 h-4" strokeWidth={2} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#0A0A0A]">Varial wallet</p>
                            <p className="text-[11.5px] text-[#737373]">Stellar extension · G...</p>
                          </div>
                        </button>
                        <p className="px-3 pt-2 pb-1 mt-1 border-t border-[#F0F0F0] text-[11px] text-[#737373]">
                          No Google OAuth · self-custodial only.
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              ) : null}

              <a
                href="https://github.com/Faiz-abdurrachman/tollbox"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden lg:inline-flex items-center gap-1.5 h-[36px] px-3 rounded-[9px] bg-[#E5E5E5] hover:bg-[#D8D8D8] text-[#0A0A0A] text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Code
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Flat Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-40 md:hidden floating-thumb-dock rounded-[14px] p-1 max-w-[calc(100vw-1.5rem)]"
      >
        <div className="flex items-center gap-0.5">
          {tabs.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-[38px] px-4 py-1.5 rounded-[10px] text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active ? "text-[#0A0A0A]" : "text-[#525252]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="mobileThumbBubble"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    className="liquid-tab-bubble absolute inset-0 rounded-[10px] !bg-[#F2F2F2]"
                  />
                ) : null}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
