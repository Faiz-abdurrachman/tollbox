"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ExternalLink, Ticket } from "lucide-react";
import { JELLY_POP, JELLY_SPRING, JELLY_TAB_SLIDE, jellyPillMotion } from "./jelly";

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
  statusDotColor = "#0D9488",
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
  const [scrolled, setScrolled] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
        <div
          className={`pointer-events-auto relative mx-auto w-full rounded-full transition-[max-width,box-shadow,background-color] duration-300 ease-out ${
            scrolled ? "max-w-[880px] floating-dock-scrolled" : "max-w-[1080px] floating-dock"
          }`}
        >
          <div className="relative z-10 h-[56px] sm:h-[60px] px-2.5 sm:px-4 flex items-center justify-between gap-2 min-w-0">
            <button
              type="button"
              onClick={() => (onBrandClick ? onBrandClick() : onTabChange("counter"))}
              className="flex items-center gap-2.5 pl-0.5 shrink-0 cursor-pointer"
            >
              <motion.span
                whileHover={jellyPillMotion.whileHover}
                whileTap={jellyPillMotion.whileTap}
                transition={JELLY_SPRING}
                className="jelly-btn-primary w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              >
                <Ticket className="relative z-10 w-4 h-4 text-white" strokeWidth={2} />
              </motion.span>
              <span className="text-[16px] sm:text-[17px] font-bold tracking-[-0.03em] text-[#0F172A]">
                Tollbox
              </span>
            </button>

            <nav
              className="hidden md:flex items-center liquid-well p-1 rounded-full gap-0.5"
              aria-label="Primary views"
            >
              {tabs.map((item) => {
                const active = activeTab === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scaleX: 1.05, scaleY: 0.92 }}
                    transition={JELLY_SPRING}
                    onClick={() => onTabChange(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`relative px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active ? "text-[#0F172A]" : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="dockViewBubble"
                        transition={JELLY_TAB_SLIDE}
                        className="liquid-tab-bubble absolute inset-0 rounded-full"
                      />
                    ) : null}
                    <span className="relative z-10">{item.label}</span>
                  </motion.button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <div ref={popoverRef} className="relative">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={JELLY_SPRING}
                  onClick={() => statusPopoverContent && setPopoverOpen((v) => !v)}
                  aria-expanded={popoverOpen}
                  aria-label="Network status"
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full jelly-btn-glass text-[12px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: statusDotColor }}
                  />
                  <span className="text-[#0F172A]">{statusLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#64748B] transition-transform duration-200 ${
                      popoverOpen ? "rotate-180" : ""
                    }`}
                  />
                </motion.button>

                <AnimatePresence>
                  {popoverOpen && statusPopoverContent ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.94, y: -4 }}
                      transition={JELLY_POP}
                      className="liquid-glass !absolute top-full right-0 mt-3 w-[290px] sm:w-[320px] max-w-[calc(100vw-2rem)] p-4 !rounded-[24px] z-50"
                    >
                      <div className="relative z-10">{statusPopoverContent}</div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <a
                href="https://github.com/Faiz-abdurrachman/tollbox"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 jelly-btn-dark min-h-[38px] px-4 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
              >
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  Code
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Thumb Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 md:hidden floating-thumb-dock rounded-full p-1.5 max-w-[calc(100vw-1.5rem)]"
      >
        <div className="flex items-center gap-1">
          {tabs.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-[38px] px-4 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active ? "text-[#0F172A]" : "text-[#475569]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="mobileThumbBubble"
                    transition={JELLY_TAB_SLIDE}
                    className="liquid-tab-bubble absolute inset-0 rounded-full"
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
