"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Fingerprint,
  KeyRound,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from "lucide-react";
import { PROTOCOL_PARAMS, formatUnits } from "@/lib/constants";
import type {
  AppMode,
  FeeAsset,
  ProvisionedAccount,
  SignerScheme,
  StatusPayload,
} from "@/lib/tollbox-client";
import { LiveProgressPanel, type LiveProgressState } from "./LiveProgressPanel";
import type { LiveReceipt } from "./ReceiptCard";
import { JellyButton, LiquidCard, LiquidTabBar } from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";

interface CounterPanelProps {
  mode: AppMode;
  scheme: SignerScheme;
  assetTab: FeeAsset;
  note: string;
  status: StatusPayload | null;
  provisioned: ProvisionedAccount | null;
  walletAddr: string | null;
  receipt: LiveReceipt | null;
  busyStep: string | null;
  liveProgress: LiveProgressState | null;
  errorMsg: string | null;
  onModeChange: (next: AppMode) => void;
  onSchemeChange: (next: SignerScheme) => void;
  onAssetChange: (next: FeeAsset) => void;
  onNoteChange: (next: string) => void;
  onProvision: () => void;
  onPayCold: () => void;
  onWipeKey: () => void;
  onConnectWallet: () => void;
  onPayWallet: () => void;
  onDisconnectWallet: () => void;
}

const SIGNER_OPTIONS = [
  {
    id: "ed25519" as const,
    title: "Quick Demo",
    shortTitle: "Quick",
    sub: "Ed25519",
    icon: KeyRound,
  },
  {
    id: "passkey" as const,
    title: "Passkey",
    shortTitle: "Passkey",
    sub: "Face ID",
    icon: Fingerprint,
  },
  {
    id: "mldsa65" as const,
    title: "Quantum-Safe",
    shortTitle: "Quantum",
    sub: "ML-DSA-65",
    icon: ShieldCheck,
  },
] as const;

export function CounterPanel({
  mode,
  scheme,
  assetTab,
  note,
  status,
  provisioned,
  walletAddr,
  receipt,
  busyStep,
  liveProgress,
  errorMsg,
  onModeChange,
  onSchemeChange,
  onAssetChange,
  onNoteChange,
  onProvision,
  onPayCold,
  onWipeKey,
  onConnectWallet,
  onPayWallet,
  onDisconnectWallet,
}: CounterPanelProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const feeQuoteUnits =
    status?.quote.finalFeeUnits ?? String(PROTOCOL_PARAMS.minFeeUsdcUnits);

  const tenantSpentPct = status
    ? Math.min(
        100,
        (Number(status.tenant.daySpentUnits) / Math.max(1, Number(status.tenant.dailyCapUnits))) *
          100,
      )
    : 0;

  async function copyAccount(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddr(true);
      window.setTimeout(() => setCopiedAddr(false), 1600);
    } catch {
      setCopiedAddr(false);
    }
  }

  return (
    <LiquidCard className="p-5 sm:p-7" innerClassName="space-y-5">
      {/* Mode selector + zero-XLM indicator */}
      <div className="flex items-center justify-between gap-3">
        <LiquidTabBar
          tabs={[
            { id: "cold", label: "Free demo" },
            { id: "wallet", label: "Varial wallet" },
          ]}
          activeId={mode}
          onChange={onModeChange}
          layoutId="entryModeBubble"
        />
        <span className="font-mono-code text-[11.5px] sm:text-[12px] font-semibold text-[#15803D] bg-[#E8F8EE] px-2.5 py-1 rounded-full shrink-0">
          {mode === "cold" ? "0.00 XLM" : "1.5 XLM G..."}
        </span>
      </div>

      {mode === "cold" ? (
        <div className="space-y-5">
          {/* Step 1: Choose key method */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-[#0A0B0E]">
                {provisioned ? "Active key" : "1. Pick how to sign"}
              </span>
              <span className="text-[11.5px] text-[#71717A]">
                {provisioned ? "Switch resets demo" : "Keys stay on your device"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {SIGNER_OPTIONS.map((item) => {
                const Icon = item.icon;
                const active = scheme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSchemeChange(item.id)}
                    disabled={busyStep !== null}
                    aria-pressed={active}
                    className={`text-left rounded-[12px] px-2.5 sm:px-3.5 py-2.5 sm:py-3 border transition-colors cursor-pointer disabled:opacity-60 min-w-0 ${
                      active
                        ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0B0E]"
                        : "bg-[#F5F5F7] border-[#E5E5E7] hover:border-[#D2D2D7] text-[#0A0B0E]"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mb-1.5 sm:mb-2 ${
                        active ? "text-[#0B5290]" : "text-[#71717A]"
                      }`}
                      strokeWidth={2}
                    />
                    <p className="text-[12.5px] sm:text-[13px] font-bold whitespace-nowrap">
                      <span className="sm:hidden">{item.shortTitle}</span>
                      <span className="hidden sm:inline">{item.title}</span>
                    </p>
                    <p className="text-[10.5px] sm:text-[11px] text-[#71717A] mt-0.5 whitespace-nowrap">
                      {item.sub}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ready banner once Step 1 finishes */}
          {provisioned ? (
            <div className="rounded-[12px] bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#15803D] text-white inline-flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-[#14532D] leading-tight">
                    Account ready · {formatUnits(provisioned.usdcUnits)} USDC
                  </p>
                  <p className="font-mono-code text-[11px] text-[#15803D] truncate mt-0.5">
                    {provisioned.accountId.slice(0, 8)}...{provisioned.accountId.slice(-6)} · 0.00 XLM
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyAccount(provisioned.accountId)}
                aria-label="Copy smart account address"
                className="inline-flex items-center gap-1 h-[32px] px-2.5 rounded-[8px] bg-white border border-[#BBF7D0] text-[11.5px] font-semibold text-[#14532D] hover:bg-[#DCFCE7] transition-colors cursor-pointer shrink-0"
              >
                {copiedAddr ? (
                  <>
                    <Check className="w-3 h-3" strokeWidth={2.5} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" strokeWidth={2} />
                    Copy
                  </>
                )}
              </button>
            </div>
          ) : null}

          {/* Primary single-focus action */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              {!provisioned ? (
                <JellyButton
                  variant="primary"
                  onClick={onProvision}
                  disabled={busyStep !== null}
                  className="w-full py-3.5 text-[14px]"
                >
                  {busyStep ? (
                    <>
                      <Loader2
                        className="w-4 h-4 text-[#F4CE49] animate-spin shrink-0"
                        strokeWidth={2.3}
                      />
                      <span>{busyStep}</span>
                    </>
                  ) : (
                    <>
                      <span>Create free 0-XLM account</span>
                      <span className="w-6 h-6 rounded-[6px] bg-[#F4CE49] text-[#0A0B0E] inline-flex items-center justify-center ml-0.5">
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </span>
                    </>
                  )}
                </JellyButton>
              ) : (
                <>
                  <JellyButton
                    variant="dark"
                    onClick={onPayCold}
                    disabled={busyStep !== null}
                    className="flex-1 py-3.5 text-[14px]"
                  >
                    {busyStep ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={2.3} />
                        <span>{busyStep}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {receipt
                            ? `Send again (${formatUnits(feeQuoteUnits)} USDC)`
                            : `Pay ${formatUnits(feeQuoteUnits)} USDC now`}
                        </span>
                        <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
                      </>
                    )}
                  </JellyButton>
                  <JellyButton
                    variant="glass"
                    onClick={onWipeKey}
                    disabled={busyStep !== null}
                    aria-label="Reset demo account and wipe local key"
                    title="Reset demo account"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                  </JellyButton>
                </>
              )}
            </div>

            <LiveProgressPanel progress={liveProgress} tone="light" />

            {!liveProgress ? (
              <p className="text-[12px] text-[#71717A] text-center">
                {!provisioned
                  ? "No wallet needed · drips 0.02 real Circle Testnet USDC."
                  : "Signs locally · deducts 0.005 USDC with zero leftover allowance."}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="liquid-subcard p-3.5 sm:p-4 flex items-center gap-3">
            <Wallet className="w-4 h-4 text-[#0B5290] shrink-0" strokeWidth={1.85} />
            <p className="text-[13px] text-[#52525B]">
              Use your Varial browser extension (classic G... account with 1.5 XLM reserve).
            </p>
          </div>
          {!walletAddr ? (
            <JellyButton
              variant="primary"
              onClick={onConnectWallet}
              disabled={busyStep !== null}
              className="w-full py-3.5 text-[14px]"
            >
              {busyStep ? (
                <>
                  <Loader2
                    className="w-4 h-4 text-[#F4CE49] animate-spin shrink-0"
                    strokeWidth={2.3}
                  />
                  <span>{busyStep}</span>
                </>
              ) : (
                <>
                  <span>Connect Varial wallet</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                </>
              )}
            </JellyButton>
          ) : (
            <div className="flex gap-2.5">
              <JellyButton
                variant="dark"
                onClick={onPayWallet}
                disabled={busyStep !== null}
                className="flex-1 py-3.5 text-[14px]"
              >
                {busyStep ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={2.3} />
                    <span>{busyStep}</span>
                  </>
                ) : (
                  `Pay ${formatUnits(feeQuoteUnits)} USDC`
                )}
              </JellyButton>
              <JellyButton variant="glass" onClick={onDisconnectWallet}>
                Disconnect
              </JellyButton>
            </div>
          )}
          <LiveProgressPanel progress={liveProgress} tone="light" />
        </div>
      )}

      <AnimatePresence>
        {errorMsg ? (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={JELLY_GENTLE}
            role="alert"
            className="rounded-[11px] px-4 py-3 text-[13px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] break-key"
          >
            {errorMsg}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Progressive disclosure: optional memo, EURC quote & tenant cap */}
      <div className="border-t border-[#ECECEF] pt-3.5">
        <button
          type="button"
          onClick={() => setOptionsOpen((v) => !v)}
          aria-expanded={optionsOpen}
          className="w-full flex items-center justify-between text-[13px] font-medium text-[#52525B] hover:text-[#0A0B0E] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0B5290]" strokeWidth={2} />
            Customize &amp; budget details
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              optionsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {optionsOpen ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={JELLY_GENTLE}
              className="overflow-hidden"
            >
              <div className="pt-4 space-y-4 text-[12.5px] text-[#52525B]">
                {/* Fee asset quote switcher */}
                <div className="space-y-1.5">
                  <span className="text-[12px] font-semibold text-[#52525B]">Fee asset</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onAssetChange("USDC")}
                      disabled={busyStep !== null}
                      className={`text-left rounded-[10px] px-3 py-2 border transition-colors cursor-pointer ${
                        assetTab === "USDC"
                          ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0B0E]"
                          : "bg-[#F5F5F7] border-[#E5E5E7] text-[#0A0B0E]"
                      }`}
                    >
                      <p className="text-[12.5px] font-bold">USDC</p>
                      <p className="text-[11px] text-[#71717A]">Circle Testnet</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAssetChange("EURC")}
                      disabled={busyStep !== null}
                      className={`text-left rounded-[10px] px-3 py-2 border transition-colors cursor-pointer ${
                        assetTab === "EURC"
                          ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0B0E]"
                          : "bg-[#F5F5F7] border-[#E5E5E7] text-[#0A0B0E]"
                      }`}
                    >
                      <p className="text-[12.5px] font-bold">EURC</p>
                      <p className="text-[11px] text-[#71717A]">Live quote</p>
                    </button>
                  </div>
                  {assetTab === "EURC" ? (
                    <p className="font-mono-code text-[11.5px] text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-[9px] px-3 py-2 mt-1.5">
                      Live quote ~
                      {status?.quote.eurcEstimatedRawUnits
                        ? formatUnits(status.quote.eurcEstimatedRawUnits)
                        : "-"}{" "}
                      EURC · live demo settles in USDC.
                    </p>
                  ) : null}
                </div>

                {/* Optional on-chain memo */}
                <div className="space-y-1.5">
                  <label htmlFor="stamp-note" className="text-[12px] font-semibold text-[#52525B]">
                    On-chain memo (optional, max 9 chars)
                  </label>
                  <input
                    id="stamp-note"
                    type="text"
                    maxLength={9}
                    value={note}
                    onChange={(e) => onNoteChange(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                    placeholder="stamp1"
                    className="liquid-subcard w-full min-h-[40px] px-3.5 rounded-[10px] text-[13px] text-[#0A0B0E] placeholder:text-[#A1A1AA] outline-none"
                  />
                </div>

                {/* Tenant daily cap telemetry */}
                <div className="space-y-1.5 pt-1 border-t border-[#F0F0F2]">
                  <div className="flex justify-between gap-2">
                    <span>Tenant #1 daily cap (CAP-84)</span>
                    <span className="font-mono-code font-semibold text-[#0A0B0E]">
                      {status
                        ? `${formatUnits(status.tenant.daySpentUnits)} / ${formatUnits(status.tenant.dailyCapUnits)} USDC`
                        : "-"}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#ECECEF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0B5290]"
                      style={{ width: `${tenantSpentPct}%` }}
                    />
                  </div>
                </div>

                {provisioned?.deployExplorerUrl ? (
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={provisioned.deployExplorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0B5290] hover:underline underline-offset-4"
                    >
                      Deploy tx
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    {provisioned.dripExplorerUrl ? (
                      <a
                        href={provisioned.dripExplorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B5290] hover:underline underline-offset-4"
                      >
                        USDC drip tx
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </LiquidCard>
  );
}
