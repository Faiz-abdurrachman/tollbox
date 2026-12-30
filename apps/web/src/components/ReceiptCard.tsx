"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { STACK_BENCHMARK, formatUnits } from "@/lib/constants";
import type { ProvisionedAccount } from "@/lib/tollbox-client";
import type { LiveProgressState } from "./LiveProgressPanel";
import { ObsidianGlassCard } from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";
import { TollboxMark } from "./TollboxMark";

export interface LiveReceipt {
  status: "CLEARED" | "REJECTED";
  hash: string;
  explorerUrl: string;
  ledger: number;
  scheme: "Ed25519" | "ML-DSA-65" | "Passkey" | "Wallet";
  accountId: string;
  userXlmBalance: string;
  usdcChargedUnits: string;
  usdcAfterUnits: string;
  residualAllowanceOz875: string;
  feeChargedXlm: string;
  cpuInsns: number | null;
  txBytes: number;
  nonceUsed: string;
  oracleTimestamp: number;
  stampCount?: string;
  mldsaContext?: string;
}

interface ReceiptCardProps {
  receipt: LiveReceipt | null;
  busyProgress?: LiveProgressState | null;
  provisionedAccount: ProvisionedAccount | null;
  xlmUsd: number | null;
  eurcUsd: number | null;
  activeQuoteUnits: string;
  onOpenProofLab?: () => void;
}

function Row({
  label,
  value,
  highlight,
  code = false,
}: {
  label: string;
  value: string;
  highlight?: "mint" | "gold";
  code?: boolean;
}) {
  const color =
    highlight === "mint"
      ? "text-[#4ADE80]"
      : highlight === "gold"
        ? "text-[#F4CE49]"
        : "text-[#F4F4F5]";
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5 border-b border-white/[0.08] last:border-b-0">
      <dt className="text-[13px] text-[#A1A1AA]">{label}</dt>
      <dd
        className={`${code ? "font-mono-code text-[12.5px]" : "font-mono-num text-[13px]"} font-semibold text-right ${color}`}
      >
        {value}
      </dd>
    </div>
  );
}

export function ReceiptCard({
  receipt,
  busyProgress = null,
  provisionedAccount,
  xlmUsd,
  eurcUsd,
  activeQuoteUnits,
  onOpenProofLab,
}: ReceiptCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  const activeStep =
    busyProgress && busyProgress.steps[busyProgress.activeIndex]
      ? busyProgress.steps[busyProgress.activeIndex]
      : null;

  return (
    <ObsidianGlassCard className="p-6 sm:p-7" aria-label="Live toll ticket receipt">
      {/* Toll ticket header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <TollboxMark variant={receipt ? "emerald" : "cobalt"} size={32} />
          <div className="min-w-0">
            <p className="font-mono-code text-[11px] text-[#A1A1AA]">
              Tollbox ticket · Protocol 30
            </p>
            <h2 className="display-tight text-[22px] sm:text-[23px] font-bold text-white mt-0.5 leading-tight">
              {busyProgress
                ? activeStep?.label ?? busyProgress.title
                : receipt
                  ? "Payment cleared"
                  : provisionedAccount
                    ? "Ready to pay"
                    : "Live fee preview"}
            </h2>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[11.5px] font-semibold shrink-0 ${
            busyProgress
              ? "jelly-badge-sky-dark"
              : receipt
                ? "jelly-badge-mint-dark"
                : "jelly-badge-sky-dark"
          }`}
        >
          {busyProgress ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.2} />
          ) : receipt ? (
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
          ) : (
            <Clock3 className="w-3.5 h-3.5" strokeWidth={2.1} />
          )}
          {busyProgress
            ? `${Math.min(busyProgress.activeIndex + 1, busyProgress.steps.length)}/${busyProgress.steps.length}`
            : receipt
              ? "Cleared"
              : provisionedAccount
                ? "Step 2"
                : "Ready"}
        </span>
      </div>

      {/* Perforated ticket divider that pulses while a live RPC call is running */}
      <div className="relative my-5 flex items-center" aria-hidden="true">
        <span className="absolute -left-[35px] sm:-left-[39px] w-5 h-5 rounded-full bg-[#F5F5F7]" />
        {busyProgress ? (
          <div className="relative w-full h-[2px] rounded-full bg-white/15 overflow-hidden">
            <span className="progress-shimmer absolute inset-y-0 left-0 w-[42%] rounded-full bg-gradient-to-r from-transparent via-[#F4CE49] to-transparent" />
          </div>
        ) : (
          <div className="w-full border-t border-dashed border-white/20" />
        )}
        <span className="absolute -right-[35px] sm:-right-[39px] w-5 h-5 rounded-full bg-[#F5F5F7]" />
      </div>

      {receipt ? (
        <motion.div
          key={receipt.hash}
          initial={{ opacity: 0.25, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="space-y-4"
        >
          <div className="rounded-[14px] bg-white/[0.06] border border-white/[0.11] px-4 py-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[12px] text-[#A1A1AA]">User XLM</p>
              <p className="font-mono-num text-[26px] font-bold tracking-[-0.025em] text-[#4ADE80]">
                {receipt.userXlmBalance}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[12px] text-[#A1A1AA]">Fee paid</p>
              <p className="font-mono-num text-[20px] font-semibold text-white">
                {formatUnits(receipt.usdcChargedUnits)} USDC
              </p>
            </div>
          </div>

          <dl>
            <Row label="USDC balance left" value={`${formatUnits(receipt.usdcAfterUnits)} USDC`} />
            <Row label="Leftover allowance" value={receipt.residualAllowanceOz875} highlight="mint" />
            <Row label="Account signer" value={receipt.scheme} highlight="gold" />
          </dl>

          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            aria-expanded={detailsOpen}
            className="w-full flex items-center justify-between text-[12.5px] font-medium text-[#A1A1AA] hover:text-white transition-colors pt-1 cursor-pointer"
          >
            <span>Technical receipt</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${detailsOpen ? "rotate-180" : ""}`}
            />
          </button>

          <AnimatePresence initial={false}>
            {detailsOpen ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={JELLY_GENTLE}
                className="overflow-hidden"
              >
                <dl className="pt-1">
                  <Row label="Relayer envelope fee" value={`${receipt.feeChargedXlm} XLM`} code />
                  <Row
                    label="CPU / size"
                    value={`${receipt.cpuInsns ? receipt.cpuInsns.toLocaleString("en-US") : "n/a"} / ${receipt.txBytes.toLocaleString("en-US")} B`}
                    code
                  />
                  {receipt.mldsaContext ? (
                    <Row label="FIPS 204 ctx" value={receipt.mldsaContext} code />
                  ) : null}
                  <Row
                    label="Nonce / ledger"
                    value={`#${receipt.nonceUsed} / ${receipt.ledger.toLocaleString("en-US")}`}
                    code
                  />
                </dl>
                <p className="font-mono-code text-[11px] text-[#A1A1AA] break-key mt-2">
                  {receipt.accountId}
                </p>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="space-y-2.5 pt-1">
            <a
              href={receipt.explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full min-h-[46px] rounded-[11px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0B0E] text-[13.5px] font-semibold transition-colors"
            >
              View on Stellar Expert
              <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
            </a>

            {onOpenProofLab ? (
              <button
                type="button"
                onClick={onOpenProofLab}
                className="inline-flex items-center justify-center gap-1.5 w-full min-h-[40px] rounded-[10px] bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-[12.5px] font-semibold text-white/90 transition-colors cursor-pointer"
              >
                <span>Next: test live exploits in Proof Lab</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F4CE49]" strokeWidth={2.2} />
              </button>
            ) : null}
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="preview"
          initial={{ opacity: 0.25 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="space-y-4"
        >
          <div className="rounded-[14px] bg-white/[0.06] border border-white/[0.11] px-4 py-4">
            <p className="text-[12px] text-[#A1A1AA]">Atomic fee floor</p>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="font-mono-num text-[32px] font-bold tracking-[-0.03em] text-white">
                {formatUnits(activeQuoteUnits)}{" "}
                <span className="text-[15px] font-semibold text-[#F4CE49]">USDC</span>
              </p>
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#4ADE80]">
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
                0.00 XLM
              </span>
            </div>
          </div>

          <dl>
            <Row
              label="Reflector XLM / USD"
              value={xlmUsd !== null ? `$${xlmUsd.toFixed(4)}` : "Loading"}
            />
            <Row
              label="Reflector EURC / USD"
              value={eurcUsd !== null ? `$${eurcUsd.toFixed(4)}` : "Loading"}
            />
            <Row
              label="Stack RAM saved"
              value={`-${STACK_BENCHMARK.ramSavedPct} (1.0 MiB)`}
              highlight="gold"
            />
          </dl>

          {provisionedAccount ? (
            <div className="rounded-[12px] bg-[#0B5290]/40 border border-[#60A5FA]/30 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-white">
                  {provisionedAccount.scheme === "mldsa65"
                    ? "Quantum-Safe"
                    : provisionedAccount.scheme === "passkey"
                      ? "Passkey (P-256)"
                      : "Quick Demo"}{" "}
                  account ready
                </p>
                <p className="font-mono-code text-[11px] text-[#BFDBFE] truncate mt-0.5">
                  {provisionedAccount.accountId}
                </p>
              </div>
              <span className="font-mono-num text-[13px] font-semibold text-[#4ADE80] shrink-0">
                {formatUnits(provisionedAccount.usdcUnits)} USDC
              </span>
            </div>
          ) : null}
        </motion.div>
      )}
    </ObsidianGlassCard>
  );
}
