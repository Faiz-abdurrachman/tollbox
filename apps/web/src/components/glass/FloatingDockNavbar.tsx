"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ExternalLink, Wallet } from "lucide-react";
import { TollboxMark, type TollboxMarkVariant } from "../TollboxMark";

export type AppView = "counter" | "proof-lab" | "audit";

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
  onOpenConnect,
}: {
  tabs: ReadonlyArray<DockTab>;
  activeTab: AppView;
  onTabChange: (tab: AppView) => void;
  onBrandClick?: () => void;
  statusLabel: string;
  statusDotColor?: string;
  statusPopoverContent?: React.ReactNode;
  connectedLabel?: string | null;
  onOpenConnect?: () => void;
}) {
  const [statusOpen, setStatusOpen] = useState(false);
  const statusRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!statusOpen) return;
    const onDown = (e: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStatusOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [statusOpen]);

  return (
    <>
      <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
        <div className="pointer-events-auto relative mx-auto w-full max-w-[1080px] rounded-[16px] floating-dock">
          <div className="h-[56px] sm:h-[60px] px-3 sm:px-4 flex items-center justify-between gap-2 min-w-0">
            <button
              type="button"
              onClick={() => (onBrandClick ? onBrandClick() : onTabChange("counter"))}
              className="flex items-center gap-2.5 pl-0.5 shrink-0 cursor-pointer"
            >
              <TollboxMark variant={TAB_MARK_VARIANT[activeTab]} size={30} />
              <span className="display-tight text-[16px] font-bold text-[#0A0B0E]">
                Tollbox
              </span>
            </button>

            <nav
              className="hidden md:flex items-center liquid-well p-1 rounded-[11px] gap-0.5"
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
                    className={`relative px-4 py-1.5 rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active ? "text-[#0A0B0E]" : "text-[#52525B] hover:text-[#0A0B0E]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="dockViewBubble"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                        className="liquid-tab-bubble absolute inset-0 rounded-[8px]"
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
                    if (statusPopoverContent) setStatusOpen((v) => !v);
                  }}
                  aria-expanded={statusOpen}
                  aria-label="Network status"
                  className="inline-flex items-center gap-1.5 h-[36px] px-2.5 sm:px-3 rounded-[10px] bg-[#F5F5F7] hover:bg-[#EAEAEF] border border-[#E5E5E7] text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: statusDotColor }}
                  />
                  <span className="text-[#0A0B0E] hidden sm:inline">{statusLabel}</span>
                  <span className="text-[#0A0B0E] sm:hidden">P30</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#71717A] transition-transform duration-150 ${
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
                      className="absolute top-full right-0 mt-2.5 w-[280px] sm:w-[300px] max-w-[calc(100vw-2rem)] rounded-[16px] bg-white border border-[#E5E5E7] shadow-[0_20px_44px_-14px_rgba(10,12,16,0.2)] p-4 z-50"
                    >
                      {statusPopoverContent}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Universal Connect Modal Trigger */}
              {onOpenConnect ? (
                <button
                  type="button"
                  onClick={() => {
                    setStatusOpen(false);
                    onOpenConnect();
                  }}
                  className={`inline-flex items-center gap-1.5 h-[36px] px-3.5 rounded-[10px] text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    connectedLabel
                      ? "bg-[#E8F8EE] hover:bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D]"
                      : "bg-[#0A0B0E] hover:bg-[#1F2229] text-white"
                  }`}
                >
                  {connectedLabel ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-[#15803D] shrink-0" />
                      <span className="font-mono-code text-[12px]">{connectedLabel}</span>
                    </>
                  ) : (
                    <>
                      <Wallet className="w-3.5 h-3.5 text-[#F4CE49] shrink-0" strokeWidth={2.2} />
                      <span>Connect</span>
                    </>
                  )}
                </button>
              ) : null}

              <a
                href="https://github.com/Faiz-abdurrachman/tollbox"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden lg:inline-flex items-center gap-1.5 h-[36px] px-3 rounded-[10px] bg-[#ECECEF] hover:bg-[#E0E0E6] text-[#0A0B0E] text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Code
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Navigation Bar */}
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
                  active ? "text-[#0A0B0E]" : "text-[#52525B]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="mobileThumbBubble"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    className="liquid-tab-bubble absolute inset-0 rounded-[10px] !bg-[#F0F0F4]"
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
