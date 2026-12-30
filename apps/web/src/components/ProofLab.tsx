"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ClockAlert,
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
    tag: "Attack 01",
    title: "Cross-account replay",
    short: "Replays victim A's signature under victim B.",
    button: "Replay V1 ticket",
    busy: "Replaying...",
    detail:
      "Targets OZ #1080 on legacy V1 preimage 9 with shared-signer G... Lazy approval. Smart accounts built with stellar-accounts are unaffected.",
    icon: ShieldAlert,
  },
  {
    id: "nonce" as const,
    tag: "Attack 02",
    title: "Spent nonce reuse",
    short: "Submits nonce 0 again after execution.",
    button: "Reuse spent nonce",
    busy: "Checking...",
    detail:
      "Calls relay_with_fee with nonce 0 against a live account whose monotonic Persistent NextNonce has already advanced on-chain.",
    icon: RotateCcw,
  },
  {
    id: "oracle" as const,
    tag: "Attack 03",
    title: "Stale price feed",
    short: "Forces a 1s limit on a 300s oracle.",
    button: "Test stale price",
    busy: "Probing...",
    detail:
      "Calls quote_fee with max_oracle_age_secs = 1 against Reflector CEX. Callers may tighten freshness, never loosen the 900s global guard.",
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
    <section aria-label="Live Testnet Proof Lab" className="space-y-7 pt-2">
      <div className="max-w-xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#DC2626]">
          / Proof Lab
        </p>
        <h1 className="text-[34px] sm:text-[46px] font-bold tracking-[-0.048em] leading-[1.03] text-[#0A0A0A] mt-2">
          Try to break it.
        </h1>
        <p className="text-[15px] text-[#525252] mt-2">
          Three live attacks simulated on Stellar Testnet.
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

      <div className="grid gap-4 md:grid-cols-3">
        {ATTACKS.map((item) => {
          const Icon = item.icon;
          const res = results[item.id];
          const expanded = Boolean(openDetail[item.id]);
          return (
            <LiquidCard key={item.id} className="p-5 sm:p-6 h-full" innerClassName="flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="w-10 h-10 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] inline-flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" strokeWidth={1.85} />
                </span>
                <span className="font-mono-num text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#B91C1C]">
                  {item.tag}
                </span>
              </div>

              <h2 className="text-[19px] font-bold tracking-[-0.03em] text-[#0A0A0A] mt-4">
                {item.title}
              </h2>
              <p className="text-[14px] text-[#525252] mt-1.5 flex-1">{item.short}</p>

              <JellyButton
                variant="danger"
                onClick={() => runAttack(item.id)}
                disabled={busy !== null}
                className="mt-5 w-full"
              >
                {busy === item.id ? item.busy : item.button}
              </JellyButton>

              <AnimatePresence>
                {res ? (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={JELLY_GENTLE}
                    className="liquid-subcard mt-4 p-3.5 text-[12px] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0B746A]">
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                        {res.tollboxBlocked ? "Blocked on-chain" : "Unexpected pass"}
                      </span>
                      {res.checkedLedger ? (
                        <span className="font-mono-num text-[#64748B]">
                          #{res.checkedLedger.toLocaleString("en-US")}
                        </span>
                      ) : null}
                    </div>
                    {res.baselineDetail ? (
                      <p className="font-medium text-[#B91C1C]">{res.baselineDetail}</p>
                    ) : null}
                    <p className="font-mono-num text-[11.5px] text-[#475569] break-key">
                      {res.tollboxError.slice(0, 110)}
                    </p>
                    {item.id === "oz1080" && ozBaseline ? (
                      <a
                        href={ozBaseline.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline underline-offset-4 pt-0.5"
                      >
                        Baseline drain tx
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
                className="mt-4 flex items-center justify-between text-[12.5px] font-medium text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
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
                    <p className="pt-2.5 text-[12.5px] text-[#475569] leading-relaxed">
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
