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
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { CANONICAL_RECEIPTS } from "@/lib/constants";
import { JellyButton, LiquidCard } from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";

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

const ATTACKS = [
  {
    id: "oz1080" as const,
    tag: "OpenZeppelin #1080",
    featured: true,
    title: "Cross-account replay",
    payload: "V1 preimage 9 with swapped payer address",
    guard: "Payer bound before invoking target",
    button: "Run OZ #1080 replay",
    busy: "Replaying on Testnet...",
    busyDetail: "Submitting swapped payer to live Testnet RPC",
    detail:
      "Targets OZ #1080 on legacy V1 preimage 9 with shared-signer G... Lazy approval. Unpatched oz1080-repro drains victim B; Tollbox rejects. Smart accounts built with stellar-accounts are unaffected.",
    icon: ShieldAlert,
  },
  {
    id: "nonce" as const,
    tag: "Replay guard",
    featured: false,
    title: "Spent nonce reuse",
    payload: "relay_with_fee(..., nonce = 0)",
    guard: "Monotonic Persistent NextNonce check",
    button: "Reuse spent nonce",
    busy: "Checking nonce...",
    busyDetail: "Simulating spent nonce = 0 against paymaster",
    detail:
      "Calls relay_with_fee with nonce 0 against a live account whose monotonic Persistent NextNonce has already advanced on-chain.",
    icon: RotateCcw,
  },
  {
    id: "oracle" as const,
    tag: "Reflector SEP-40",
    featured: false,
    title: "Stale price feed",
    payload: "quote_fee(..., max_oracle_age_secs = 1)",
    guard: "Fail-closed timestamp guard (max 900s)",
    button: "Test stale oracle",
    busy: "Probing oracle...",
    busyDetail: "Testing 1s freshness limit against Reflector CEX",
    detail:
      "Callers may tighten oracle freshness below 900s, never loosen it. When the latest Reflector tick is older than the bound, pricing reverts.",
    icon: ClockAlert,
  },
] as const;

export function ProofLab({ activeAccountId }: ProofLabProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, AttackResult>>({});
  const [openDetail, setOpenDetail] = useState<Record<string, boolean>>({});
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function runAttack(attack: "oz1080" | "nonce" | "oracle") {
    setBusy(attack);
    setErrMsg(null);
    try {
      const res = await fetch("/api/attack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attack, accountId: activeAccountId ?? undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrMsg(json.error || "Check failed. Try again.");
        return;
      }
      setResults((prev) => ({ ...prev, [attack]: json as AttackResult }));
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Network error. Check connection.");
    } finally {
      setBusy(null);
    }
  }

  const ozBaseline = CANONICAL_RECEIPTS.find((r) => r.id === "oz1080-repro");

  return (
    <section aria-label="Live Testnet Proof Lab" className="space-y-6 sm:space-y-8 pt-2 sm:pt-4">
      <div className="max-w-2xl">
        <h1 className="display-tight text-[32px] sm:text-[48px] font-bold leading-[1.06] text-[#0A0B0E]">
          Try to break Tollbox.
        </h1>
        <p className="text-[14.5px] sm:text-[17px] text-[#52525B] mt-2 leading-[1.5]">
          <span className="sm:hidden">Live Stellar Testnet exploit checks.</span>
          <span className="hidden sm:inline">
            Fire three real adversarial payloads directly against our live Stellar Testnet contracts.
          </span>
        </p>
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

      <div className="grid gap-5 md:grid-cols-3">
        {ATTACKS.map((item) => {
          const Icon = item.icon;
          const res = results[item.id];
          const isRunning = busy === item.id;
          const expanded = Boolean(openDetail[item.id]);
          return (
            <LiquidCard
              key={item.id}
              className={`overflow-hidden h-full ${
                item.featured ? "!border-[#0B5290]/40" : ""
              }`}
              innerClassName="p-5 sm:p-6 flex flex-col"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`w-10 h-10 rounded-[11px] inline-flex items-center justify-center shrink-0 ${
                    item.featured
                      ? "bg-[#0B5290] text-[#F4CE49]"
                      : "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]"
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.9} />
                </span>
                <span className="font-mono-code text-[11px] font-medium text-[#71717A]">
                  {item.tag}
                </span>
              </div>

              <h2 className="display-tight text-[20px] sm:text-[21px] font-bold text-[#0A0B0E] mt-4 sm:mt-5">
                {item.title}
              </h2>

              <div className="mt-3.5 sm:mt-4 rounded-[12px] bg-[#F5F5F7] border border-[#E5E5E7] p-3.5 text-[12px] space-y-2.5 flex-1">
                <div>
                  <p className="text-[11px] font-semibold text-[#71717A]">Payload</p>
                  <p className="font-mono-code text-[11.5px] text-[#0A0B0E] mt-1 leading-relaxed">
                    {item.payload}
                  </p>
                </div>
                <div className="border-t border-[#E5E5E7] pt-2.5">
                  <p className="text-[11px] font-semibold text-[#71717A]">Tollbox guard</p>
                  <p className="font-medium text-[#0B5290] mt-1 flex items-center gap-1.5">
                    <ArrowRight className="w-3 h-3 shrink-0" strokeWidth={2.5} />
                    <span>{item.guard}</span>
                  </p>
                </div>
              </div>

              <JellyButton
                variant="danger"
                onClick={() => runAttack(item.id)}
                disabled={busy !== null}
                className="mt-4 sm:mt-5 w-full"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={2.3} />
                    <span>{item.busy}</span>
                  </>
                ) : (
                  item.button
                )}
              </JellyButton>

              <AnimatePresence initial={false}>
                {isRunning ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    role="status"
                    aria-live="polite"
                    className="overflow-hidden"
                  >
                    <div className="mt-3.5 rounded-[11px] bg-[#F5F5F7] border border-[#0B5290]/20 p-3 space-y-2">
                      <p className="text-[11.5px] font-medium text-[#0A0B0E]">
                        {item.busyDetail}
                      </p>
                      <div className="relative h-[3px] w-full rounded-full bg-[#E2E2E8] overflow-hidden">
                        <span className="progress-shimmer absolute inset-y-0 left-0 w-[40%] rounded-full bg-[#0B5290]" />
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <AnimatePresence>
                {res ? (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14, ease: "easeOut" }}
                    className="mt-4 rounded-[12px] bg-[#E8F8EE] border border-[#BBF7D0] p-3.5 text-[12px] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-bold text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                        {res.tollboxBlocked ? "Blocked on-chain" : "Unexpected pass"}
                      </span>
                      {res.checkedLedger ? (
                        <span className="font-mono-code text-[11px] text-[#166534]">
                          #{res.checkedLedger.toLocaleString("en-US")}
                        </span>
                      ) : null}
                    </div>
                    {res.baselineDetail ? (
                      <p className="font-semibold text-[#B91C1C]">{res.baselineDetail}</p>
                    ) : null}
                    <p className="font-mono-code text-[11px] text-[#14532D] break-key">
                      {res.tollboxError.slice(0, 110)}
                    </p>
                    {item.id === "oz1080" && ozBaseline ? (
                      <a
                        href={ozBaseline.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B5290] hover:underline underline-offset-4 pt-0.5"
                      >
                        Inspect baseline drain tx
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                      </a>
                    ) : null}
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setOpenDetail((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                aria-expanded={expanded}
                className="mt-4 flex items-center justify-between text-[12.5px] font-medium text-[#71717A] hover:text-[#0A0B0E] transition-colors cursor-pointer"
              >
                <span>Technical note</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </button>

              <AnimatePresence initial={false}>
                {expanded ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={JELLY_GENTLE}
                    className="overflow-hidden"
                  >
                    <p className="pt-2.5 text-[12.5px] text-[#52525B] leading-relaxed">
                      {item.detail}
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </LiquidCard>
          );
        })}
      </div>
    </section>
  );
}
