"use client";

import Image from "next/image";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Play, X } from "lucide-react";

export const DEMO_VIDEO_ID = "U6myf0jVenA";
export const DEMO_VIDEO_URL = `https://youtu.be/${DEMO_VIDEO_ID}`;
const DEMO_EMBED_URL = `https://www.youtube-nocookie.com/embed/${DEMO_VIDEO_ID}?autoplay=1&rel=0&modestbranding=1`;

export function DemoFilmBand({ onOpen }: { onOpen: () => void }) {
  return (
    <section
      id="demo"
      className="w-full bg-white border-t border-[#E5E5E7] scroll-mt-14"
    >
      <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <h2 className="display-tight text-[32px] sm:text-[48px] font-extrabold leading-[1.05] text-[#0A0B0E]">
              Watch the live run.{" "}
              <span className="text-[#71717A]">1:57.</span>
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] text-[#52525B] mt-2">
              Real ML-DSA-65 zero-XLM settlement and OZ #1080 replay blocking on Stellar Testnet.
            </p>
          </div>
          <a
            href={DEMO_VIDEO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B5290] hover:underline underline-offset-4 shrink-0"
          >
            Open on YouTube
            <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
          </a>
        </div>

        <button
          type="button"
          onClick={onOpen}
          aria-label="Play 1 minute 57 second Tollbox demo video"
          className="group relative block w-full aspect-video rounded-[20px] sm:rounded-[24px] overflow-hidden bg-[#F5F5F7] border border-[#E2E2E6] shadow-[0_24px_60px_-24px_rgba(10,11,14,0.18)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5290] focus-visible:ring-offset-2"
        >
          <Image
            src="/landing/demo-poster.png"
            alt="Tollbox demo preview: You hold USDC. Not XLM."
            fill
            priority
            sizes="(max-width: 1140px) 100vw, 1076px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.015]"
          />

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#0A0B0E]/0 group-hover:bg-[#0A0B0E]/5 transition-colors duration-300"
          />

          <span className="absolute bottom-3.5 left-3.5 sm:bottom-5 sm:left-5 h-[40px] sm:h-[46px] px-4 sm:px-5 rounded-full bg-[#0A0B0E]/92 group-hover:bg-[#0B5290] text-white shadow-[0_14px_32px_-10px_rgba(10,11,14,0.45)] inline-flex items-center gap-2 text-[13px] sm:text-[14px] font-semibold transition-all duration-200 group-hover:scale-[1.03]">
            <Play
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current"
              strokeWidth={1.8}
            />
            <span>Play demo</span>
          </span>

          <span className="absolute bottom-3.5 right-3.5 sm:bottom-5 sm:right-5 px-3 py-1.5 rounded-[10px] bg-[#0A0B0E]/86 text-white font-mono-code text-[12px] font-semibold tracking-tight">
            1:57
          </span>
        </button>
      </div>
    </section>
  );
}

export function DemoFilmModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Tollbox demo video"
          className="fixed inset-0 z-50 bg-[#0A0B0E]/82 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-[980px] rounded-[20px] bg-[#0A0B0E] border border-white/12 overflow-hidden shadow-[0_32px_90px_-16px_rgba(0,0,0,0.75)]"
          >
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/10">
              <div className="min-w-0 flex items-center gap-2.5">
                <span className="text-[13.5px] font-semibold text-white truncate">
                  Tollbox · Protocol 30 Demo
                </span>
                <span className="font-mono-code text-[11.5px] text-white/55 shrink-0">
                  1:57
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={DEMO_VIDEO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] text-[12.5px] font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                >
                  YouTube
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close video modal"
                  className="w-8 h-8 rounded-[8px] text-white/75 hover:text-white hover:bg-white/10 inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={2.2} />
                </button>
              </div>
            </div>

            <div className="relative w-full aspect-video bg-black">
              <iframe
                src={DEMO_EMBED_URL}
                title="Tollbox — Zero-XLM USDC Fee Paymaster for Stellar (Protocol 30 Demo)"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
