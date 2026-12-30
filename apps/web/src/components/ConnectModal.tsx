"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { TollboxMark } from "./TollboxMark";

export type ConnectChoice = "ed25519" | "passkey" | "mldsa65" | "wallet";

interface ConnectModalProps {
  open: boolean;
  onClose: () => void;
  onSelect?: (choice: ConnectChoice) => void;
}

const OPTIONS: ReadonlyArray<{
  id: ConnectChoice;
  title: string;
  subtitle: string;
  tag?: string;
  href: string;
  icon: typeof KeyRound;
  iconCls: string;
}> = [
  {
    id: "ed25519",
    title: "Instant demo account",
    subtitle: "0.00 XLM smart account · drips 0.02 real Circle USDC",
    tag: "Fastest",
    href: "/app?signer=ed25519",
    icon: KeyRound,
    iconCls: "bg-[#0A0B0E] text-[#F4CE49]",
  },
  {
    id: "passkey",
    title: "Continue with Passkey",
    subtitle: "Face ID, Touch ID, or device enclave · secp256r1",
    href: "/app?signer=passkey",
    icon: Fingerprint,
    iconCls: "bg-[#EFF6FF] text-[#0B5290] border border-[#BFDBFE]",
  },
  {
    id: "mldsa65",
    title: "Post-quantum ML-DSA-65",
    subtitle: "FIPS 204 CAP-87 keypair · 2-pass simulation",
    href: "/app?signer=mldsa65",
    icon: ShieldCheck,
    iconCls: "bg-[#F5F5F7] text-[#0A0B0E] border border-[#E5E5E7]",
  },
  {
    id: "wallet",
    title: "Varial browser wallet",
    subtitle: "Existing Stellar extension · classic G... (1.5 XLM)",
    href: "/app?mode=wallet",
    icon: Wallet,
    iconCls: "bg-[#F5F5F7] text-[#0A0B0E] border border-[#E5E5E7]",
  },
];

export function ConnectModal({ open, onClose, onSelect }: ConnectModalProps) {
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  function handleChoose(opt: (typeof OPTIONS)[number]) {
    onClose();
    if (onSelect) {
      onSelect(opt.id);
    } else {
      router.push(opt.href);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={onClose}
            className="modal-backdrop absolute inset-0"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:max-w-[440px] rounded-t-[24px] sm:rounded-[22px] bg-white border border-[#E5E5E7] shadow-[0_32px_70px_-18px_rgba(10,12,16,0.34)] overflow-hidden"
          >
            <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4 border-b border-[#F0F0F2]">
              <div className="flex items-center gap-3">
                <TollboxMark variant="obsidian" size={34} />
                <div>
                  <h2
                    id="connect-modal-title"
                    className="display-tight text-[19px] font-bold text-[#0A0B0E] leading-tight"
                  >
                    Connect to Tollbox
                  </h2>
                  <p className="text-[13px] text-[#71717A] mt-0.5">
                    Pick a signer for Stellar Testnet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close connect dialog"
                className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8EC] text-[#52525B] hover:text-[#0A0B0E] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={2.2} />
              </button>
            </div>

            <div className="p-3 sm:p-4 space-y-1.5">
              {OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChoose(opt)}
                    className="group w-full text-left rounded-[14px] px-3.5 py-3.5 hover:bg-[#F5F5F7] flex items-center gap-3.5 transition-colors cursor-pointer"
                  >
                    <span
                      className={`w-10 h-10 rounded-[11px] inline-flex items-center justify-center shrink-0 ${opt.iconCls}`}
                    >
                      <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold text-[#0A0B0E]">
                          {opt.title}
                        </span>
                        {opt.tag ? (
                          <span className="rounded-full bg-[#E8F8EE] text-[#15803D] px-2 py-0.5 text-[10.5px] font-semibold">
                            {opt.tag}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[12px] text-[#71717A] mt-0.5 leading-snug">
                        {opt.subtitle}
                      </p>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#0A0B0E] group-hover:translate-x-0.5 transition-all shrink-0"
                      strokeWidth={2}
                    />
                  </button>
                );
              })}
            </div>

            <div className="px-6 py-4 bg-[#F9F9FB] border-t border-[#EFEFF2] flex items-center gap-2.5 text-[11.5px] text-[#71717A]">
              <Lock className="w-3.5 h-3.5 text-[#0B5290] shrink-0" strokeWidth={2} />
              <span>
                Self-custodial keys only. Private keys stay on your device — no custodial OAuth.
              </span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
