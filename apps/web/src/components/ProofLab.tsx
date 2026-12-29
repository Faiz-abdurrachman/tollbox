"use client";

import { useState } from "react";
import { CANONICAL_RECEIPTS } from "@/lib/constants";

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
    <section id="proof-lab" className="py-12 border-t border-[var(--border-hairline)]">
      <div className="max-w-2xl mb-8">
        <h2 className="font-display text-3xl font-medium tracking-tight">
          Try to Break Tollbox
        </h2>
        <p className="text-[var(--ink-muted)] mt-2 leading-relaxed">
          Three live Testnet checks you can fire right now. Every rejection executes directly
          against the deployed Protocol 30 contract via{" "}
          <span className="font-mono-tabular text-[var(--ink-primary)]">simulateTransaction</span>.
        </p>
      </div>

      {errMsg ? (
        <div
          className="mb-6 p-3 border text-sm font-mono-tabular"
          style={{
            borderColor: "var(--status-rejected)",
            backgroundColor: "var(--status-rejected-bg)",
            color: "var(--status-rejected)",
          }}
        >
          {errMsg}
        </div>
      ) : null}

      <div className="grid gap-8 md:grid-cols-3">
        {/* Attack 1: OZ #1080 */}
        <article className="border-t-2 border-[var(--status-rejected)] pt-4 flex flex-col">
          <p className="font-mono-tabular text-xs uppercase tracking-[0.08em] text-[var(--status-rejected)]">
            Attack 01 · OZ #1080
          </p>
          <h3 className="font-display text-xl font-medium mt-1">
            Cross-Account V1 Replay
          </h3>
          <p className="text-sm text-[var(--ink-muted)] mt-2 leading-relaxed flex-1">
            Crafts a legacy <span className="font-mono-tabular">preimage 9</span> signature for{" "}
            <span className="font-mono-tabular">victimA</span> and swaps the account to{" "}
            <span className="font-mono-tabular">victimB</span>. Hits classic shared-signer{" "}
            <span className="font-mono-tabular">G...</span> accounts using{" "}
            <span className="font-mono-tabular">Lazy</span> approval;{" "}
            <span className="font-mono-tabular">stellar-accounts</span> is unaffected.
          </p>
          <button
            type="button"
            onClick={() => runAttack("oz1080")}
            disabled={busy !== null}
            className="btn-danger mt-4 w-full"
          >
            {busy === "oz1080" ? "Simulating replay..." : "Replay V1 Ticket"}
          </button>

          {results.oz1080 ? (
            <div className="mt-3 p-3 text-xs border border-[var(--border-hairline)] bg-[var(--bg-paper)] space-y-1.5">
              <p className="font-mono-tabular font-semibold text-[var(--status-rejected)]">
                Baseline oz1080-repro: ACCEPTED (drained 0.005 USDC)
              </p>
              <p className="font-mono-tabular font-semibold text-[var(--status-cleared)]">
                Tollbox: {results.oz1080.tollboxBlocked ? "REJECTED" : "UNEXPECTED"}
              </p>
              <p className="font-mono-tabular break-key text-[var(--ink-muted)]">
                {results.oz1080.tollboxError.slice(0, 140)}
              </p>
              {ozBaseline ? (
                <a
                  href={ozBaseline.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block underline underline-offset-4 text-[var(--accent-brass)] font-mono-tabular"
                >
                  View live drain tx
                </a>
              ) : null}
            </div>
          ) : ozBaseline ? (
            <a
              href={ozBaseline.explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 text-xs font-mono-tabular underline underline-offset-4 text-[var(--ink-muted)]"
            >
              Inspect baseline exploit tx (ledger {ozBaseline.ledger.toLocaleString("en-US")})
            </a>
          ) : null}
        </article>

        {/* Attack 2: Spent Nonce */}
        <article className="border-t-2 border-[var(--status-rejected)] pt-4 flex flex-col">
          <p className="font-mono-tabular text-xs uppercase tracking-[0.08em] text-[var(--status-rejected)]">
            Attack 02 · Replay Nonce
          </p>
          <h3 className="font-display text-xl font-medium mt-1">
            Reuse Spent Nonce 0
          </h3>
          <p className="text-sm text-[var(--ink-muted)] mt-2 leading-relaxed flex-1">
            Re-submits <span className="font-mono-tabular">nonce = 0</span> against a live smart
            account whose monotonic in-place{" "}
            <span className="font-mono-tabular">Persistent NextNonce</span> has already advanced.
          </p>
          <button
            type="button"
            onClick={() => runAttack("nonce")}
            disabled={busy !== null}
            className="btn-danger mt-4 w-full"
          >
            {busy === "nonce" ? "Checking nonce..." : "Test Spent Nonce"}
          </button>

          {results.nonce ? (
            <div className="mt-3 p-3 text-xs border border-[var(--border-hairline)] bg-[var(--bg-paper)] space-y-1.5">
              <p className="font-mono-tabular font-semibold text-[var(--status-cleared)]">
                Tollbox: {results.nonce.tollboxBlocked ? "REJECTED" : "UNEXPECTED"}
              </p>
              <p className="font-mono-tabular break-key text-[var(--ink-muted)]">
                {results.nonce.tollboxError.slice(0, 140)}
              </p>
              <p className="text-[var(--ink-muted)]">{results.nonce.errorMeaning}</p>
            </div>
          ) : null}
        </article>

        {/* Attack 3: Stale Oracle */}
        <article className="border-t-2 border-[var(--status-rejected)] pt-4 flex flex-col">
          <p className="font-mono-tabular text-xs uppercase tracking-[0.08em] text-[var(--status-rejected)]">
            Attack 03 · Oracle Guard
          </p>
          <h3 className="font-display text-xl font-medium mt-1">
            Reject Stale Price Feed
          </h3>
          <p className="text-sm text-[var(--ink-muted)] mt-2 leading-relaxed flex-1">
            Passes a tightened <span className="font-mono-tabular">max_oracle_age_secs = 1</span>{" "}
            to <span className="font-mono-tabular">quote_fee</span> against Reflector CEX (300s
            cadence). Callers may tighten freshness, never loosen the global 900s guard.
          </p>
          <button
            type="button"
            onClick={() => runAttack("oracle")}
            disabled={busy !== null}
            className="btn-danger mt-4 w-full"
          >
            {busy === "oracle" ? "Probing Reflector..." : "Test Stale Oracle"}
          </button>

          {results.oracle ? (
            <div className="mt-3 p-3 text-xs border border-[var(--border-hairline)] bg-[var(--bg-paper)] space-y-1.5">
              <p className="font-mono-tabular font-semibold text-[var(--status-cleared)]">
                Tollbox: {results.oracle.tollboxBlocked ? "REJECTED" : "UNEXPECTED"}
              </p>
              <p className="font-mono-tabular break-key text-[var(--ink-muted)]">
                {results.oracle.tollboxError.slice(0, 140)}
              </p>
              <p className="text-[var(--ink-muted)]">{results.oracle.errorMeaning}</p>
            </div>
          ) : null}
        </article>
      </div>
    </section>
  );
}
