"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ExternalLink } from "lucide-react";

export type AppView = "counter" | "proof-lab" | "audit";

export interface DockTab {
  id: AppView;
  label: string;
}

export function FloatingDynamicDock({
  tabs,
  activeTab,
  onTabChange,
  onBrandClick,
  statusLabel,
  statusDotColor = "#15803D",
  statusPopoverContent,
}: {
  tabs: ReadonlyArray<DockTab>;
  activeTab: AppView;
  onTabChange: (tab: AppView) => void;
  onBrandClick?: () => void;
  statusLabel: string;
  statusDotColor?: string;
  statusPopoverContent?: React.ReactNode;
}) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!popoverOpen) return;
    const onDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopoverOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [popoverOpen]);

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
              <span className="w-8 h-8 rounded-[8px] bg-[#0A0A0A] inline-flex items-center justify-center shrink-0">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="#FFFFFF" strokeWidth="2.2" />
                  <line x1="9" y1="6.5" x2="9" y2="17.5" stroke="#F4CE49" strokeWidth="2.2" strokeDasharray="2.6 2" />
                </svg>
              </span>
              <span className="text-[16px] font-bold tracking-[-0.03em] text-[#0A0A0A]">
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

            <div className="flex items-center gap-2 shrink-0">
              <div ref={popoverRef} className="relative">
                <button
                  type="button"
                  onClick={() => statusPopoverContent && setPopoverOpen((v) => !v)}
                  aria-expanded={popoverOpen}
                  aria-label="Network status"
                  className="inline-flex items-center gap-1.5 h-[36px] px-3 rounded-[9px] bg-[#F5F5F5] hover:bg-[#EAEAEA] border border-[#E5E5E5] text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: statusDotColor }}
                  />
                  <span className="text-[#0A0A0A]">{statusLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#737373] transition-transform duration-150 ${
                      popoverOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {popoverOpen && statusPopoverContent ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: -4 }}
                      transition={{ duration: 0.14, ease: "easeOut" }}
                      className="liquid-glass !absolute top-full right-0 mt-2.5 w-[290px] sm:w-[320px] max-w-[calc(100vw-2rem)] p-4 z-50"
                    >
                      {statusPopoverContent}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <a
                href="https://github.com/Faiz-abdurrachman/tollbox"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 h-[36px] px-3.5 rounded-[9px] bg-[#E5E5E5] hover:bg-[#D8D8D8] text-[#0A0A0A] text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors"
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
