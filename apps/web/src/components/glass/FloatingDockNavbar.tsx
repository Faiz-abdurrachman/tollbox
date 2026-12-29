"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { ChevronDown, ExternalLink, Ticket } from "lucide-react";
import { JELLY_POP, JELLY_SPRING, NAV_LENS_SPRING, jellyPillMotion } from "./jelly";

export interface DockLink {
  id: string;
  label: string;
}

export function FloatingDynamicDock({
  links,
  statusLabel,
  statusDotColor = "#0D9488",
  statusPopoverContent,
}: {
  links: ReadonlyArray<DockLink>;
  statusLabel: string;
  statusDotColor?: string;
  statusPopoverContent?: React.ReactNode;
}) {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const [scrolled, setScrolled] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>(links[0]?.id ?? "counter");
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const elements = links
      .map((l) => document.getElementById(l.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-22% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [links]);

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

  const highlightedId = hoveredId ?? activeSection;

  return (
    <>
      <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
        <div
          className={`pointer-events-auto relative mx-auto w-full rounded-full transition-[max-width,box-shadow,background-color] duration-300 ease-out ${
            scrolled ? "max-w-[940px] floating-dock-scrolled" : "max-w-[1160px] floating-dock"
          }`}
        >
          {/* Hairline scroll reading filament */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
          >
            <motion.div
              style={{ scaleX: smoothProgress, transformOrigin: "0% 50%" }}
              className="absolute bottom-0 left-5 right-5 h-[2px] rounded-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#0D9488] opacity-75"
            />
          </div>

          <div className="relative z-10 h-[56px] sm:h-[60px] px-2.5 sm:px-4 flex items-center justify-between gap-2 min-w-0">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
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
              <span className="text-[16px] sm:text-[17.5px] font-bold tracking-[-0.03em] text-[#0F172A]">
                Tollbox
              </span>
            </button>

            <nav
              className="hidden md:flex items-center gap-0.5 text-[13px] font-medium text-[#475569]"
              aria-label="Primary Navigation"
              onMouseLeave={() => setHoveredId(null)}
            >
              {links.map((item) => {
                const active = highlightedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHoveredId(item.id)}
                    onFocus={() => setHoveredId(item.id)}
                    onClick={() =>
                      document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth" })
                    }
                    className={`relative px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                      active ? "text-[#0F172A] font-semibold" : "hover:text-[#0F172A]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="dockNavLens"
                        transition={NAV_LENS_SPRING}
                        className="absolute inset-0 rounded-full bg-[#EFF6FF]/95 border border-[#DBEAFE] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]"
                      />
                    ) : null}
                    <span className="relative z-10">{item.label}</span>
                  </button>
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
                  aria-label="Live Testnet telemetry"
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full jelly-btn-glass text-[12px] font-mono-num whitespace-nowrap cursor-pointer"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: statusDotColor }}
                  />
                  <span className="font-semibold text-[#0F172A]">{statusLabel}</span>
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
                      className="liquid-glass !absolute top-full right-0 mt-3 w-[300px] sm:w-[330px] max-w-[calc(100vw-2rem)] p-4 !rounded-[24px] z-50"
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
                  GitHub
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Thumb Dock */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 md:hidden floating-thumb-dock rounded-full p-1.5 max-w-[calc(100vw-1.5rem)]"
      >
        <div className="flex items-center gap-1">
          {links.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth" })
                }
                className={`relative min-h-[38px] px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active ? "text-[#0F172A]" : "text-[#475569]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="mobileThumbLens"
                    transition={NAV_LENS_SPRING}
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
