"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Fingerprint, KeyRound, Wallet } from "lucide-react";

export function HeroConnectMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-[9px] bg-[#0A0A0A] hover:bg-[#1E1E1E] text-white text-[12.5px] font-semibold cursor-pointer transition-colors"
      >
        <Wallet className="w-3.5 h-3.5 text-[#F4CE49]" strokeWidth={2.2} />
        <span>Connect</span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute top-full right-0 mt-2.5 w-[264px] max-w-[calc(100vw-2rem)] rounded-[14px] bg-white border border-[#E5E5E5] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.2)] p-2 z-50"
          >
            <Link
              href="/app?signer=ed25519"
              onClick={() => setOpen(false)}
              className="w-full rounded-[10px] px-3 py-2.5 hover:bg-[#F5F5F5] flex items-center gap-3 transition-colors"
            >
              <span className="w-8 h-8 rounded-[8px] bg-[#0A0A0A] text-[#F4CE49] inline-flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0A0A0A]">Demo account</p>
                <p className="text-[11.5px] text-[#737373]">0 XLM · Ed25519 / ML-DSA</p>
              </div>
            </Link>
            <Link
              href="/app?signer=passkey"
              onClick={() => setOpen(false)}
              className="w-full rounded-[10px] px-3 py-2.5 hover:bg-[#F5F5F5] flex items-center gap-3 transition-colors"
            >
              <span className="w-8 h-8 rounded-[8px] bg-[#EFF6FF] text-[#0B5290] border border-[#BFDBFE] inline-flex items-center justify-center shrink-0">
                <Fingerprint className="w-4 h-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0A0A0A]">Passkey</p>
                <p className="text-[11.5px] text-[#737373]">Face ID / Touch ID · P-256</p>
              </div>
            </Link>
            <Link
              href="/app?mode=wallet"
              onClick={() => setOpen(false)}
              className="w-full rounded-[10px] px-3 py-2.5 hover:bg-[#F5F5F5] flex items-center gap-3 transition-colors"
            >
              <span className="w-8 h-8 rounded-[8px] bg-[#F5F5F5] text-[#0A0A0A] border border-[#E5E5E5] inline-flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0A0A0A]">Varial wallet</p>
                <p className="text-[11.5px] text-[#737373]">Stellar extension · G...</p>
              </div>
            </Link>
            <p className="px-3 pt-2 pb-1 mt-1 border-t border-[#F0F0F0] text-[11px] text-[#737373]">
              No Google OAuth · self-custodial only.
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
