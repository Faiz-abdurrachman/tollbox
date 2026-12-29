"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, ClockAlert, RotateCcw, ShieldAlert } from "lucide-react";
import { CANONICAL_RECEIPTS } from "@/lib/constants";
import { JellyButton, LiquidCard } from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";

interface AttackResult {
  attack: string;
  tollboxBlocked: boolean;
  tollboxError: string;
  baselineAccepted?: boolean;
  baselineExplorerUrl?: string;
  baselineDetail?: string;
  errorMeaning?: string;
  note?: string;
  checkedLedger?: number;
}

interface ProofLabProps {
  activeAccountId: string | null;
}

export function ProofLab({ activeAccountId }: ProofLabProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, AttackResult>>({});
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
        setErrMsg(json.error || "Attack check failed.");
        return;
      }
      setResults((prev) => ({ ...prev, [attack]: json as AttackResult }));
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(null);
    }
  }

  const ozBaseline = CANONICAL_RECEIPTS.find((r) => r.id === "oz1080-repro");

  return (
    <section id="proof-lab" className="py-12 scroll-mt-24">
      <div className="max-w-2xl mb-7">
        <span className="jelly-badge-rose inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold">
          <ShieldAlert className="w-3.5 h-3.5" strokeWidth={2} />
          Live Testnet Proof Lab
        </span>
        <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] text-[#0F172A] mt-3">
          Try to break Tollbox
        </h2>
        <p className="text-[15px] text-[#475569] mt-2 leading-relaxed">
          Fire three real exploits against our deployed Protocol 30 contract. Each check runs
          directly on Soroban RPC simulation with zero mock flags.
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
            className="mb-6 rounded-[20px] px-4 py-3 text-[13px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C]"
          >
            {errMsg}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="grid gap-5 md:grid-cols-3">
        {/* Attack 01: OZ #1080 */}
        <LiquidCard className="p-5 sm:p-6 h-full" innerClassName="flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="w-10 h-10 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] inline-flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <span className="font-mono-num text-[12px] font-semibold text-[#B91C1C]">
              Attack 01
            </span>
          </div>
          <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#0F172A] mt-4">
            OZ #1080 V1 replay
          </h3>
          <p className="text-[13.5px] text-[#475569] mt-2 leading-relaxed flex-1">
            Signs a legacy preimage 9 ticket for victim A and swaps the account to victim B.
            Affects shared-signer classic G... accounts using Lazy approval; stellar-accounts is
            unaffected.
          </p>

          <JellyButton
            variant="danger"
            onClick={() => runAttack("oz1080")}
            disabled={busy !== null}
            className="mt-5 w-full"
          >
            {busy === "oz1080" ? "Simulating replay..." : "Replay V1 ticket"}
          </JellyButton>

          <AnimatePresence>
            {results.oz1080 ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={JELLY_GENTLE}
                className="liquid-subcard mt-4 p-3.5 text-[12px] space-y-2"
              >
                <p className="font-semibold text-[#B91C1C]">
                  {results.oz1080.baselineDetail ??
                    "Baseline oz1080-repro accepted the swapped ticket."}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B746A]">
                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                    Tollbox: {results.oz1080.tollboxBlocked ? "Rejected" : "Unexpected"}
                  </span>
                  {results.oz1080.checkedLedger ? (
                    <span className="font-mono-num text-[#64748B]">
                      Ledger {results.oz1080.checkedLedger.toLocaleString("en-US")}
                    </span>
                  ) : null}
                </div>
                <p className="font-mono-num text-[11.5px] text-[#475569] break-key">
                  {results.oz1080.tollboxError.slice(0, 140)}
                </p>
                {ozBaseline ? (
                  <a
                    href={ozBaseline.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline underline-offset-4"
                  >
                    Inspect baseline drain tx
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                  </a>
                ) : null}
              </motion.div>
            ) : ozBaseline ? (
              <a
                href={ozBaseline.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#475569] hover:text-[#1D4ED8] transition-colors"
              >
                Baseline exploit tx (ledger {ozBaseline.ledger.toLocaleString("en-US")})
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </a>
            ) : null}
          </AnimatePresence>
        </LiquidCard>

        {/* Attack 02: Spent Nonce */}
        <LiquidCard className="p-5 sm:p-6 h-full" innerClassName="flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="w-10 h-10 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] inline-flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <span className="font-mono-num text-[12px] font-semibold text-[#B91C1C]">
              Attack 02
            </span>
          </div>
          <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#0F172A] mt-4">
            Reuse spent nonce 0
          </h3>
          <p className="text-[13.5px] text-[#475569] mt-2 leading-relaxed flex-1">
            Submits nonce 0 again against a live smart account whose monotonic Persistent NextNonce
            has already advanced on-chain.
          </p>

          <JellyButton
            variant="danger"
            onClick={() => runAttack("nonce")}
            disabled={busy !== null}
            className="mt-5 w-full"
          >
            {busy === "nonce" ? "Checking nonce..." : "Test spent nonce"}
          </JellyButton>

          <AnimatePresence>
            {results.nonce ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={JELLY_GENTLE}
                className="liquid-subcard mt-4 p-3.5 text-[12px] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B746A]">
                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                    Tollbox: {results.nonce.tollboxBlocked ? "Rejected" : "Unexpected"}
                  </span>
                  {results.nonce.checkedLedger ? (
                    <span className="font-mono-num text-[#64748B]">
                      Ledger {results.nonce.checkedLedger.toLocaleString("en-US")}
                    </span>
                  ) : null}
                </div>
                <p className="font-mono-num text-[11.5px] text-[#475569] break-key">
                  {results.nonce.tollboxError.slice(0, 140)}
                </p>
                {results.nonce.errorMeaning ? (
                  <p className="text-[#475569] leading-relaxed">{results.nonce.errorMeaning}</p>
                ) : null}
              </motion.div>
            ) : (
              <span className="mt-3.5 text-[12px] text-[#64748B]">
                Canonical spent account CAOISX...
              </span>
            )}
          </AnimatePresence>
        </LiquidCard>

        {/* Attack 03: Stale Oracle */}
        <LiquidCard className="p-5 sm:p-6 h-full" innerClassName="flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="w-10 h-10 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] inline-flex items-center justify-center shrink-0">
              <ClockAlert className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <span className="font-mono-num text-[12px] font-semibold text-[#B91C1C]">
              Attack 03
            </span>
          </div>
          <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#0F172A] mt-4">
            Reject stale price feed
          </h3>
          <p className="text-[13.5px] text-[#475569] mt-2 leading-relaxed flex-1">
            Requests a tightened 1-second freshness bound against Reflector CEX (300s cadence).
            Callers may tighten age limits, never loosen the global 900s guard.
          </p>

          <JellyButton
            variant="danger"
            onClick={() => runAttack("oracle")}
            disabled={busy !== null}
            className="mt-5 w-full"
          >
            {busy === "oracle" ? "Probing Reflector..." : "Test stale oracle"}
          </JellyButton>

          <AnimatePresence>
            {results.oracle ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={JELLY_GENTLE}
                className="liquid-subcard mt-4 p-3.5 text-[12px] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B746A]">
                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                    Tollbox: {results.oracle.tollboxBlocked ? "Rejected" : "Unexpected"}
                  </span>
                  {results.oracle.checkedLedger ? (
                    <span className="font-mono-num text-[#64748B]">
                      Ledger {results.oracle.checkedLedger.toLocaleString("en-US")}
                    </span>
                  ) : null}
                </div>
                <p className="font-mono-num text-[11.5px] text-[#475569] break-key">
                  {results.oracle.tollboxError.slice(0, 140)}
                </p>
                {results.oracle.errorMeaning ? (
                  <p className="text-[#475569] leading-relaxed">{results.oracle.errorMeaning}</p>
                ) : null}
              </motion.div>
            ) : (
              <span className="mt-3.5 text-[12px] text-[#64748B]">
                Live Reflector CEX (300s cadence)
              </span>
            )}
          </AnimatePresence>
        </LiquidCard>
      </div>
    </section>
  );
}
