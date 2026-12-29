"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, Clock3, ShieldCheck } from "lucide-react";
import { STACK_BENCHMARK, formatUnits } from "@/lib/constants";
import { ObsidianGlassCard } from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";

export interface LiveReceipt {
  status: "CLEARED" | "REJECTED";
  hash: string;
  explorerUrl: string;
  ledger: number;
  scheme: "Ed25519" | "ML-DSA-65" | "Wallet";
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
    scheme: "ed25519" | "mldsa65";
    deployExplorerUrl?: string;
    dripExplorerUrl?: string;
    usdcUnits: string;
  } | null;
  xlmUsd: number | null;
  usdcUsd: number | null;
  eurcUsd: number | null;
  activeQuoteUnits: string;
}

function Row({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: "mint" | "sky";
}) {
  const color =
    highlight === "mint"
      ? "text-[#6EE7B7]"
      : highlight === "sky"
        ? "text-[#7DD3FC]"
        : "text-[#F1F5F9]";
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 border-b border-white/[0.08] last:border-b-0">
      <dt className="text-[13px] text-[#94A3B8]">{label}</dt>
      <dd className={`font-mono-num text-[13px] font-semibold text-right ${color}`}>{value}</dd>
    </div>
  );
}

export function ReceiptCard({
  receipt,
  provisionedAccount,
  xlmUsd,
  usdcUsd,
  eurcUsd,
  activeQuoteUnits,
}: ReceiptCardProps) {
  return (
    <ObsidianGlassCard className="p-5 sm:p-7" aria-label="Live receipt ledger">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-medium text-[#7DD3FC]">Testnet Protocol 30</p>
          <h2 className="text-[22px] sm:text-[25px] font-semibold tracking-[-0.03em] text-white mt-0.5">
            {receipt ? "Transaction cleared" : "Live ticket preview"}
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold shrink-0 ${
            receipt ? "jelly-badge-mint-dark" : "jelly-badge-sky-dark"
          }`}
        >
          {receipt ? (
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
          ) : (
            <Clock3 className="w-3.5 h-3.5" strokeWidth={2} />
          )}
          {receipt ? "Cleared" : "Ready"}
        </span>
      </div>

      <div className="my-4 h-px bg-white/10" />

      <AnimatePresence mode="wait">
        {receipt ? (
          <motion.div
            key={receipt.hash}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={JELLY_GENTLE}
            className="space-y-4"
          >
            <div className="rounded-[20px] bg-white/[0.06] border border-white/[0.12] px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[12px] text-[#94A3B8]">User XLM balance</p>
                <p className="font-mono-num text-[24px] font-bold tracking-[-0.03em] text-[#6EE7B7]">
                  {receipt.userXlmBalance} XLM
                </p>
              </div>
              <div className="text-right">
                <p className="text-[12px] text-[#94A3B8]">USDC fee paid</p>
                <p className="font-mono-num text-[18px] font-semibold text-white">
                  {formatUnits(receipt.usdcChargedUnits)}
                </p>
              </div>
            </div>

            <dl>
              <Row
                label="USDC remaining"
                value={`${formatUnits(receipt.usdcAfterUnits)} USDC`}
              />
              <Row
                label="Residual allowance (OZ#875)"
                value={receipt.residualAllowanceOz875}
                highlight="mint"
              />
              <Row label="Relayer network fee" value={`${receipt.feeChargedXlm} XLM`} />
              <Row label="Signer scheme" value={receipt.scheme} highlight="sky" />
              {receipt.mldsaContext ? (
                <Row label="FIPS 204 context" value={receipt.mldsaContext} />
              ) : null}
              <Row
                label="CPU instructions"
                value={receipt.cpuInsns ? receipt.cpuInsns.toLocaleString("en-US") : "n/a"}
              />
              <Row
                label="Transaction size"
                value={`${receipt.txBytes.toLocaleString("en-US")} B`}
              />
              <Row
                label="Wasm stack"
                value={`16 KiB (${(STACK_BENCHMARK.ramSavedBytes / (1024 * 1024)).toFixed(2)} MiB saved)`}
              />
              <Row
                label="Nonce / Ledger"
                value={`#${receipt.nonceUsed} on ${receipt.ledger.toLocaleString("en-US")}`}
              />
            </dl>

            <div className="rounded-[18px] bg-white/[0.04] border border-white/[0.09] px-3.5 py-2.5">
              <p className="text-[11.5px] text-[#94A3B8]">Smart account</p>
              <p className="font-mono-num text-[12px] text-[#E2E8F0] break-key mt-0.5">
                {receipt.accountId}
              </p>
            </div>

            <a
              href={receipt.explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 w-full min-h-[44px] rounded-full bg-[#38BDF8]/18 hover:bg-[#38BDF8]/26 border border-[#7DD3FC]/35 text-[#E0F2FE] text-[13px] font-semibold transition-colors"
            >
              Verify on Stellar Expert ({receipt.hash.slice(0, 12)}...)
              <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
            </a>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={JELLY_GENTLE}
            className="space-y-4"
          >
            <div className="rounded-[20px] bg-white/[0.06] border border-white/[0.12] px-4 py-4">
              <p className="text-[12px] text-[#94A3B8]">Current fee quote (0.002 XLM)</p>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <p className="font-mono-num text-[28px] font-bold tracking-[-0.03em] text-white">
                  {formatUnits(activeQuoteUnits)}{" "}
                  <span className="text-[15px] font-semibold text-[#7DD3FC]">USDC</span>
                </p>
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6EE7B7]">
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
                  0.00 XLM user
                </span>
              </div>
            </div>

            <dl>
              <Row
                label="Reflector XLM / USD"
                value={xlmUsd !== null ? `$${xlmUsd.toFixed(5)}` : "Loading"}
              />
              <Row
                label="Reflector USDC / USD"
                value={usdcUsd !== null ? `$${usdcUsd.toFixed(4)}` : "Loading"}
              />
              <Row
                label="Reflector EURC / USD"
                value={eurcUsd !== null ? `$${eurcUsd.toFixed(4)}` : "Loading"}
              />
              <Row
                label="Wasm min memory"
                value={`64 KiB vs 1,088 KiB (${STACK_BENCHMARK.ramSavedPct} less)`}
                highlight="sky"
              />
            </dl>

            {provisionedAccount ? (
              <div className="rounded-[18px] bg-white/[0.06] border border-white/[0.12] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#BAE6FD]">
                    Active {provisionedAccount.scheme === "mldsa65" ? "ML-DSA-65" : "Ed25519"} account
                  </span>
                  <span className="font-mono-num text-[12px] font-semibold text-[#6EE7B7]">
                    {formatUnits(provisionedAccount.usdcUnits)} USDC
                  </span>
                </div>
                <p className="font-mono-num text-[11.5px] text-[#E2E8F0] break-key">
                  {provisionedAccount.accountId}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  {provisionedAccount.deployExplorerUrl ? (
                    <a
                      href={provisionedAccount.deployExplorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#7DD3FC] hover:underline underline-offset-4"
                    >
                      Deploy tx
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                    </a>
                  ) : null}
                  {provisionedAccount.dripExplorerUrl ? (
                    <a
                      href={provisionedAccount.dripExplorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6EE7B7] hover:underline underline-offset-4"
                    >
                      0.02 USDC drip tx
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                    </a>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[#94A3B8] leading-relaxed">
                Provision a zero-XLM contract account on the left, then submit one live USDC fee
                payment to print a verified Stellar Explorer receipt here.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </ObsidianGlassCard>
  );
}
