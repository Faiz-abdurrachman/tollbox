"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, ChevronDown, Clock3, ShieldCheck } from "lucide-react";
import { STACK_BENCHMARK, formatUnits } from "@/lib/constants";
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
  provisionedAccount: {
    accountId: string;
    scheme: "ed25519" | "mldsa65" | "passkey";
    deployExplorerUrl?: string;
    dripExplorerUrl?: string;
    usdcUnits: string;
  } | null;
  xlmUsd: number | null;
  eurcUsd: number | null;
  activeQuoteUnits: string;
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: "mint" | "gold" }) {
  const color =
    highlight === "mint" ? "text-[#4ADE80]" : highlight === "gold" ? "text-[#F4CE49]" : "text-[#F5F5F5]";
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5 border-b border-white/[0.08] last:border-b-0">
      <dt className="text-[13px] text-[#A3A3A3]">{label}</dt>
      <dd className={`font-mono-num text-[13px] font-semibold text-right ${color}`}>{value}</dd>
    </div>
  );
}

export function ReceiptCard({
  receipt,
  provisionedAccount,
  xlmUsd,
  eurcUsd,
  activeQuoteUnits,
}: ReceiptCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <ObsidianGlassCard className="p-5 sm:p-6" aria-label="Live toll ticket receipt">
      {/* Physical Toll-Ticket Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TollboxMark variant={receipt ? "emerald" : "cobalt"} size={30} />
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#A3A3A3]">
              Tollbox ticket · Protocol 30
            </p>
            <h2 className="text-[24px] font-bold tracking-[-0.035em] text-white mt-0.5 leading-tight">
              {receipt ? "Payment cleared" : "Live fee preview"}
            </h2>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[11.5px] font-semibold shrink-0 ${
            receipt ? "jelly-badge-mint-dark" : "jelly-badge-sky-dark"
          }`}
        >
          {receipt ? (
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
          ) : (
            <Clock3 className="w-3.5 h-3.5" strokeWidth={2.1} />
          )}
          {receipt ? "Cleared" : "Ready"}
        </span>
      </div>

      {/* Signature Perforated Ticket Cut Divider */}
      <div className="relative my-5 flex items-center" aria-hidden="true">
        <span className="absolute -left-[31px] sm:-left-[35px] w-5 h-5 rounded-full bg-[#F3F3F3]" />
        <div className="w-full border-t border-dashed border-white/20" />
        <span className="absolute -right-[31px] sm:-right-[35px] w-5 h-5 rounded-full bg-[#F3F3F3]" />
      </div>

      <AnimatePresence mode="wait">
        {receipt ? (
          <motion.div
            key={receipt.hash}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="space-y-4"
          >
            <div className="rounded-[12px] bg-white/[0.06] border border-white/[0.12] px-4 py-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[12px] text-[#A3A3A3]">User XLM</p>
                <p className="font-mono-num text-[26px] font-bold tracking-[-0.03em] text-[#4ADE80]">
                  {receipt.userXlmBalance}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[12px] text-[#A3A3A3]">Fee paid</p>
                <p className="font-mono-num text-[20px] font-semibold text-white">
                  {formatUnits(receipt.usdcChargedUnits)} USDC
                </p>
              </div>
            </div>

            <dl>
              <Row label="USDC balance left" value={`${formatUnits(receipt.usdcAfterUnits)} USDC`} />
              <Row label="Residual allowance" value={receipt.residualAllowanceOz875} highlight="mint" />
              <Row label="Account signer" value={receipt.scheme} highlight="gold" />
            </dl>

            <button
              type="button"
              onClick={() => setDetailsOpen((v) => !v)}
              aria-expanded={detailsOpen}
              className="w-full flex items-center justify-between text-[12.5px] font-medium text-[#A3A3A3] hover:text-white transition-colors pt-1 cursor-pointer"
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
                    <Row label="Relayer envelope fee" value={`${receipt.feeChargedXlm} XLM`} />
                    <Row
                      label="CPU / size"
                      value={`${receipt.cpuInsns ? receipt.cpuInsns.toLocaleString("en-US") : "n/a"} / ${receipt.txBytes.toLocaleString("en-US")} B`}
                    />
                    {receipt.mldsaContext ? (
                      <Row label="FIPS 204 ctx" value={receipt.mldsaContext} />
                    ) : null}
                    <Row
                      label="Nonce / ledger"
                      value={`#${receipt.nonceUsed} / ${receipt.ledger.toLocaleString("en-US")}`}
                    />
                  </dl>
                  <p className="font-mono-num text-[11px] text-[#A3A3A3] break-key mt-2">
                    {receipt.accountId}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <a
              href={receipt.explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full min-h-[46px] rounded-[10px] bg-[#F4CE49] hover:bg-[#ECC436] border-[1.5px] border-[#0A0A0A] text-[#0A0A0A] text-[13px] font-semibold transition-colors"
            >
              View on Stellar Expert
              <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
            </a>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="space-y-4"
          >
            <div className="rounded-[12px] bg-white/[0.06] border border-white/[0.12] px-4 py-4">
              <p className="text-[12px] text-[#A3A3A3]">Atomic fee floor</p>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <p className="font-mono-num text-[32px] font-bold tracking-[-0.04em] text-white">
                  {formatUnits(activeQuoteUnits)}{" "}
                  <span className="text-[15px] font-semibold text-[#F4CE49]">USDC</span>
                </p>
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4ADE80]">
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
                  0.00 XLM
                </span>
              </div>
            </div>

            <dl>
              <Row label="Reflector XLM / USD" value={xlmUsd !== null ? `$${xlmUsd.toFixed(4)}` : "Loading"} />
              <Row label="Reflector EURC / USD" value={eurcUsd !== null ? `$${eurcUsd.toFixed(4)}` : "Loading"} />
              <Row
                label="Stack RAM saved"
                value={`-${STACK_BENCHMARK.ramSavedPct} (1.0 MiB)`}
                highlight="gold"
              />
            </dl>

            {provisionedAccount ? (
              <div className="rounded-[12px] bg-[#0B5290]/35 border border-[#60A5FA]/30 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-white">
                    {provisionedAccount.scheme === "mldsa65"
                      ? "ML-DSA-65"
                      : provisionedAccount.scheme === "passkey"
                        ? "Passkey (P-256)"
                        : "Ed25519"}{" "}
                    account funded
                  </p>
                  <p className="font-mono-num text-[11px] text-[#BFDBFE] truncate">
                    {provisionedAccount.accountId}
                  </p>
                </div>
                <span className="font-mono-num text-[13px] font-semibold text-[#4ADE80] shrink-0">
                  {formatUnits(provisionedAccount.usdcUnits)} USDC
                </span>
              </div>
            ) : (
              <p className="text-[12px] text-[#737373] pt-0.5">
                Live quote pulled from Reflector CEX. Create a demo account on the left to execute on Testnet.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </ObsidianGlassCard>
  );
}
