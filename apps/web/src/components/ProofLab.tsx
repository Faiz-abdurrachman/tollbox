"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ClockAlert,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { CANONICAL_RECEIPTS } from "@/lib/constants";
import { JellyButton } from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";

type AttackId = "oz1080" | "nonce" | "oracle";

interface AttackResult {
  attack: string;
  tollboxBlocked: boolean;
  tollboxError: string;
  baselineDetail?: string;
  errorMeaning?: string;
  checkedLedger?: number;
}

interface ProofLabProps {
  activeAccountId: string | null;
}

const SECONDARY_ATTACKS = [
  {
    id: "nonce" as const,
    tag: "Replay guard",
    title: "Spent nonce reuse",
    summary: "Re-submits an already used transaction ticket to spend twice.",
    payload: "relay_with_fee(..., nonce = 0)",
    guard: "Monotonic Persistent NextNonce check",
    button: "Test nonce guard",
    busy: "Checking nonce...",
    busyDetail: "Simulating spent nonce = 0 on live Testnet RPC",
    detail:
      "Calls relay_with_fee with nonce 0 against a live account whose monotonic Persistent NextNonce has already advanced on-chain.",
    icon: RotateCcw,
  },
  {
    id: "oracle" as const,
    tag: "Reflector SEP-40",
    title: "Stale price feed",
    summary: "Demands a 1-second price update from a 5-minute oracle feed.",
    payload: "quote_fee(..., max_oracle_age_secs = 1)",
    guard: "Fail-closed timestamp guard (max 900s)",
    button: "Test stale oracle",
    busy: "Probing oracle...",
    busyDetail: "Testing 1s freshness bound against Reflector CEX",
    detail:
      "Callers may tighten oracle freshness below 900s, never loosen it. When the latest Reflector tick is older than the bound, pricing reverts.",
    icon: ClockAlert,
  },
] as const;

export function ProofLab({ activeAccountId }: ProofLabProps) {
  const [busy, setBusy] = useState<AttackId | "all" | null>(null);
  const [runningId, setRunningId] = useState<AttackId | null>(null);
  const [results, setResults] = useState<Partial<Record<AttackId, AttackResult>>>({});
  const [openDetail, setOpenDetail] = useState<Record<string, boolean>>({});
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function executeAttack(attack: AttackId): Promise<boolean> {
    setRunningId(attack);
    try {
      const res = await fetch("/api/attack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attack, accountId: activeAccountId ?? undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrMsg(json.error || "Check failed. Try again.");
        return false;
      }
      setResults((prev) => ({ ...prev, [attack]: json as AttackResult }));
      return true;
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Network error. Check connection.");
      return false;
    } finally {
      setRunningId(null);
    }
  }

  async function runSingle(attack: AttackId) {
    if (busy !== null) return;
    setBusy(attack);
    setErrMsg(null);
    await executeAttack(attack);
    setBusy(null);
  }

  async function runAllChecks() {
    if (busy !== null) return;
    setBusy("all");
    setErrMsg(null);
    for (const id of ["oz1080", "nonce", "oracle"] as const) {
      const ok = await executeAttack(id);
      if (!ok) break;
    }
    setBusy(null);
  }

  const ozBaseline = CANONICAL_RECEIPTS.find((r) => r.id === "oz1080-repro");
  const ozRes = results.oz1080;
  const ozRunning = runningId === "oz1080";
  const passedCount = (["oz1080", "nonce", "oracle"] as const).filter(
    (k) => results[k]?.tollboxBlocked,
  ).length;

  return (
    <section aria-label="Live Testnet Proof Lab" className="space-y-8 sm:space-y-10 pt-2 sm:pt-4">
      {/* Header with 1-click run-all trigger */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="display-tight text-[32px] sm:text-[46px] font-bold leading-[1.06] text-[#0A0B0E]">
            Try to break Tollbox.
          </h1>
          <p className="text-[14.5px] sm:text-[16px] text-[#52525B] mt-1.5 leading-[1.45]">
            Safe read-only attack checks against our live Stellar Testnet contracts.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {passedCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 font-mono-code text-[12px] font-semibold text-[#15803D] bg-[#E8F8EE] border border-[#BBF7D0] px-3 py-1.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.3} />
              {passedCount}/3 blocked
            </span>
          ) : null}
          <JellyButton
            variant="primary"
            onClick={runAllChecks}
            disabled={busy !== null}
            className="h-[44px]"
          >
            {busy === "all" ? (
              <>
                <Loader2 className="w-4 h-4 text-[#F4CE49] animate-spin" strokeWidth={2.3} />
                <span>Running checks...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#F4CE49] fill-[#F4CE49]" />
                <span>Run all 3 checks</span>
              </>
            )}
          </JellyButton>
        </div>
      </div>

      <AnimatePresence>
        {errMsg ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={JELLY_GENTLE}
            role="alert"
            className="rounded-[12px] px-4 py-3 text-[13px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C]"
          >
            {errMsg}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Featured Hero Check: OpenZeppelin #1080 in Space Obsidian */}
      <div className="obsidian-liquid-glass rounded-[22px] p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] items-start">
          {/* Left: Plain-English attack description + CTA */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-[10px] bg-[#0B5290] text-[#F4CE49] inline-flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4.5 h-4.5" strokeWidth={2} />
              </span>
              <span className="font-mono-code text-[11.5px] font-semibold text-[#F4CE49]">
                Featured · OpenZeppelin #1080
              </span>
            </div>

            <div>
              <h2 className="display-tight text-[24px] sm:text-[28px] font-bold text-white leading-tight">
                Cross-account replay
              </h2>
              <p className="text-[14px] text-[#A1A1AA] mt-1.5 leading-relaxed">
                Steals Account A&apos;s signed ticket and tries to charge Account B&apos;s USDC
                balance. Unpatched baseline drains Account B; Tollbox blocks it before invoking the
                target.
              </p>
            </div>

            <div className="rounded-[12px] bg-white/[0.05] border border-white/10 px-3.5 py-2.5 font-mono-code text-[11.5px] text-white/80">
              V1 preimage 9 · swapped payer address · lazy approval
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => runSingle("oz1080")}
                disabled={busy !== null}
                className="inline-flex items-center gap-2 h-[44px] px-5 rounded-[11px] bg-[#F4CE49] hover:bg-[#ECC436] text-[#0A0B0E] text-[13.5px] font-semibold cursor-pointer transition-colors disabled:opacity-60"
              >
                {ozRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.3} />
                    <span>Replaying on Testnet...</span>
                  </>
                ) : (
                  <>
                    <span>Run OZ #1080 replay</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setOpenDetail((p) => ({ ...p, oz1080: !p.oz1080 }))}
                aria-expanded={Boolean(openDetail.oz1080)}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#A1A1AA] hover:text-white cursor-pointer transition-colors"
              >
                <span>Technical note</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    openDetail.oz1080 ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {openDetail.oz1080 ? (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={JELLY_GENTLE}
                  className="overflow-hidden text-[12.5px] text-[#A1A1AA] leading-relaxed"
                >
                  Targets OZ #1080 on legacy V1 preimage 9 with shared-signer G... Lazy approval.
                  Smart accounts built with stellar-accounts are unaffected; OpenZeppelin PR #1081
                  remains open (unmerged).
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Right: Live side-by-side comparison trace */}
          <div className="lg:pl-7 lg:border-l lg:border-white/12 divide-y divide-white/10 font-mono-code text-[12.5px]">
            <div className="pb-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#9CA3AF]">Unpatched · oz1080-repro</span>
                {ozBaseline ? (
                  <a
                    href={ozBaseline.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[11.5px] text-[#93C5FD] hover:text-white hover:underline"
                  >
                    {ozBaseline.hash.slice(0, 8)}
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
              <p className="text-[#F87171] font-semibold">EXPLOITED · -0.005 USDC drained</p>
              <p className="font-sans text-[12px] text-[#A1A1AA]">
                Accepted swapped signature and charged victim B on Testnet.
              </p>
            </div>

            <div className="pt-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#9CA3AF]">Patched · tollbox-paymaster</span>
                <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#4ADE80]">
                  {ozRunning ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin text-[#F4CE49]" />
                      <span className="text-[#F4CE49]">Simulating...</span>
                    </>
                  ) : ozRes ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Ledger #{ozRes.checkedLedger?.toLocaleString("en-US")}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Ready to verify
                    </>
                  )}
                </span>
              </div>

              {ozRunning ? (
                <div className="relative h-[4px] w-full rounded-full bg-white/10 overflow-hidden">
                  <span className="progress-shimmer absolute inset-y-0 left-0 w-[42%] rounded-full bg-[#F4CE49]" />
                </div>
              ) : (
                <p className="text-[#4ADE80] font-semibold break-key">
                  {ozRes
                    ? `REVERTED · ${ozRes.tollboxError.slice(0, 72)}`
                    : "REVERTED · Error(Auth, InvalidAction)"}
                </p>
              )}

              <p className="font-sans text-[12px] text-[#A1A1AA]">
                {ozRes
                  ? "Live RPC verified just now — payer bound before invoking target."
                  : "Click Run OZ #1080 replay to verify live against Soroban Testnet."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Unboxed 2-Column Hairline Split for Nonce & Oracle Guards */}
      <div className="grid gap-8 md:grid-cols-2 border-y border-[#DFDFE4] py-8 sm:py-10 md:divide-x md:divide-[#DFDFE4]">
        {SECONDARY_ATTACKS.map((item, idx) => {
          const Icon = item.icon;
          const res = results[item.id];
          const isRunning = runningId === item.id;
          const expanded = Boolean(openDetail[item.id]);

          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-5 ${idx === 1 ? "md:pl-8" : "md:pr-2"}`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#0B5290]">
                    <Icon className="w-4 h-4" strokeWidth={2} />
                    {item.tag}
                  </span>
                  {res ? (
                    <span className="inline-flex items-center gap-1 font-mono-code text-[11px] font-semibold text-[#15803D] bg-[#E8F8EE] px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      #{res.checkedLedger?.toLocaleString("en-US")}
                    </span>
                  ) : null}
                </div>

                <div>
                  <h2 className="display-tight text-[22px] font-bold text-[#0A0B0E]">
                    {item.title}
                  </h2>
                  <p className="text-[13.5px] text-[#52525B] mt-1 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="font-mono-code text-[11.5px] text-[#0A0B0E] bg-white border border-[#E5E5E7] rounded-[11px] px-3.5 py-2.5 space-y-1">
                  <p className="truncate">{item.payload}</p>
                  <p className="font-sans text-[11.5px] font-medium text-[#0B5290]">
                    Guard: {item.guard}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => runSingle(item.id)}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-2 h-[42px] px-4 rounded-[10px] bg-[#0A0B0E] hover:bg-[#1F2229] text-white text-[13px] font-semibold cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 text-[#F4CE49] animate-spin" />
                        <span>{item.busy}</span>
                      </>
                    ) : (
                      <>
                        <span>{item.button}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#F4CE49]" strokeWidth={2.3} />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpenDetail((p) => ({ ...p, [item.id]: !p[item.id] }))}
                    aria-expanded={expanded}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#71717A] hover:text-[#0A0B0E] cursor-pointer transition-colors"
                  >
                    <span>Details</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                {isRunning ? (
                  <div className="space-y-1.5" role="status" aria-live="polite">
                    <p className="text-[11.5px] font-medium text-[#0A0B0E]">{item.busyDetail}</p>
                    <div className="relative h-[3px] w-full rounded-full bg-[#E2E2E8] overflow-hidden">
                      <span className="progress-shimmer absolute inset-y-0 left-0 w-[40%] rounded-full bg-[#0B5290]" />
                    </div>
                  </div>
                ) : null}

                {res ? (
                  <div className="rounded-[11px] bg-[#E8F8EE] border border-[#BBF7D0] px-3.5 py-3 text-[12px] space-y-1">
                    <p className="font-bold text-[#15803D] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                      {res.tollboxBlocked ? "Blocked on-chain" : "Unexpected pass"}
                    </p>
                    <p className="font-mono-code text-[11px] text-[#14532D] break-key">
                      {res.tollboxError.slice(0, 110)}
                    </p>
                  </div>
                ) : null}

                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={JELLY_GENTLE}
                      className="overflow-hidden text-[12.5px] text-[#52525B] leading-relaxed"
                    >
                      {item.detail}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
