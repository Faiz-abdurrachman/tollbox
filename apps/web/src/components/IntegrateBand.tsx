"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import {
  CANONICAL_RECEIPTS,
  COMPETITIVE_MATRIX,
  CONTRACTS,
  EXPLORER_BASE,
  STACK_BENCHMARK,
} from "@/lib/constants";
import { LiquidCard, LiquidTabBar } from "./glass/LiquidPrimitives";

type AuditTab = "proofs" | "compare" | "sdk" | "honesty";

const SDK_SNIPPET = `const quote = await paymaster.quote_fee({
  fee_token: "${CONTRACTS.circleUsdcSac}",
  xlm_stroops: 20_000n,
  user_max_oracle_age_secs: 900n,
});

await paymaster.relay_with_fee({
  user, fee_token, fee_recipient: relayer,
  xlm_stroops: 20_000n, max_fee_amount: quote.final_fee_units * 2n,
  expiration_ledger, nonce, target_contract, target_wasm_hash,
  target_fn: "stamp", target_args, max_oracle_age_secs: 900n,
});`;

const HONESTY_ROWS = [
  { tag: "Real", tone: "mint", text: "4 Protocol 30 contracts live on Testnet with real Circle USDC and Reflector CEX." },
  { tag: "Real", tone: "mint", text: "Ed25519, ML-DSA-65, and Passkey (P-256) accounts run at 0.0000000 XLM via 2-pass sim." },
  { tag: "Real", tone: "mint", text: `16 KiB stack saves ${STACK_BENCHMARK.ramSavedPct} min Wasm memory (${STACK_BENCHMARK.wasmSavedBytes.toLocaleString("en-US")} B smaller).` },
  { tag: "Scoped", tone: "amber", text: "Single Testnet relayer pays XLM envelopes (0.5 XLM cap). Classic G... still needs 1.5 XLM." },
  { tag: "Quote", tone: "amber", text: "EURC shows live quotes; Rust tests cover transfers while live demo settles in USDC." },
] as const;

export function IntegrateBand() {
  const [tab, setTab] = useState<AuditTab>("proofs");
  const [copied, setCopied] = useState(false);

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(SDK_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-label="Audit evidence and integration" className="space-y-7 pt-2 sm:pt-4 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-tight text-[32px] sm:text-[48px] font-bold leading-[1.06] text-[#0A0B0E]">
            Verify every claim.
          </h1>
          <p className="text-[14.5px] sm:text-[17px] text-[#52525B] mt-2">
            <span className="sm:hidden">Proofs, compare, SDK, honest scope.</span>
            <span className="hidden sm:inline">
              Explorer receipts, prior-art comparison, contract snippet, and honest scope disclosures.
            </span>
          </p>
        </div>

        <LiquidTabBar
          tabs={[
            { id: "proofs", label: "Proofs" },
            { id: "compare", label: "Compare" },
            { id: "sdk", label: "SDK" },
            { id: "honesty", label: "Real vs Mock" },
          ]}
          activeId={tab}
          onChange={setTab}
          layoutId="auditInnerTabBubble"
        />
      </div>

      <LiquidCard className="p-5 sm:p-7 min-w-0">
        <AnimatePresence mode="wait">
          {tab === "proofs" ? (
            <motion.div
              key="proofs"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              className="max-w-full overflow-x-auto"
            >
              <table className="w-full text-left text-[13px] border-collapse min-w-[620px]">
                <thead>
                  <tr className="border-b border-[#E5E5E7] text-[12px] text-[#71717A]">
                    <th className="py-3 pr-4 font-semibold">Proof</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 pr-4 font-semibold">Ledger</th>
                    <th className="py-3 pr-4 font-semibold">Fee</th>
                    <th className="py-3 font-semibold text-right">Explorer</th>
                  </tr>
                </thead>
                <tbody>
                  {CANONICAL_RECEIPTS.map((item) => (
                    <tr key={item.id} className="border-b border-[#F0F0F2] last:border-b-0">
                      <td className="py-4 pr-4 font-semibold text-[#0A0B0E]">{item.label}</td>
                      <td className="py-4 pr-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                            item.status === "CLEARED" ? "jelly-badge-mint" : "jelly-badge-rose"
                          }`}
                        >
                          {item.status === "CLEARED" ? "Cleared" : "Exploited"}
                        </span>
                      </td>
                      <td className="py-4 pr-4 font-mono-code text-[12.5px] text-[#52525B]">
                        {item.ledger.toLocaleString("en-US")}
                      </td>
                      <td className="py-4 pr-4 font-mono-code text-[12.5px] text-[#52525B] whitespace-nowrap">
                        {item.feeChargedXlm} XLM
                      </td>
                      <td className="py-4 text-right whitespace-nowrap">
                        <a
                          href={item.explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono-code text-[12.5px] font-semibold text-[#0B5290] hover:underline underline-offset-4"
                        >
                          {item.hash.slice(0, 10)}...
                          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          ) : tab === "compare" ? (
            <motion.div
              key="compare"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              className="max-w-full overflow-x-auto"
            >
              <table className="w-full text-left text-[13px] border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#E5E5E7] text-[12px] text-[#71717A]">
                    <th className="py-3 pr-4 font-semibold">Project</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 font-semibold">Tollbox delta</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPETITIVE_MATRIX.map((row) => (
                    <tr key={row.name} className="border-b border-[#F0F0F2] last:border-b-0 align-top">
                      <td className="py-4 pr-4 font-mono-code text-[12px] font-semibold text-[#0A0B0E]">
                        {row.name}
                      </td>
                      <td className="py-4 pr-4 text-[#71717A] whitespace-nowrap">{row.status}</td>
                      <td className="py-4 text-[#0A0B0E] leading-relaxed">{row.delta}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          ) : tab === "sdk" ? (
            <motion.div
              key="sdk"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13.5px] text-[#52525B]">
                  Self-host MIT / Apache-2.0 licensed with zero protocol fee.
                </p>
                <button
                  type="button"
                  onClick={copySnippet}
                  className="jelly-btn-glass inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-[9px] text-[12px] font-semibold shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#15803D]" strokeWidth={2} />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="p-5 rounded-[14px] text-[12.5px] leading-relaxed max-w-full overflow-x-auto bg-[#0A0C10] text-[#E4E4E7] border border-[#1E222D]">
                <code>{SDK_SNIPPET}</code>
              </pre>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`${EXPLORER_BASE}/contract/${CONTRACTS.tollboxPaymaster}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="jelly-btn-glass inline-flex items-center gap-1 min-h-[36px] px-3.5 rounded-[9px] text-[12px] font-semibold text-[#0B5290]"
                >
                  Paymaster
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </a>
                <a
                  href={`${EXPLORER_BASE}/contract/${CONTRACTS.oz1080Repro}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="jelly-btn-glass inline-flex items-center gap-1 min-h-[36px] px-3.5 rounded-[9px] text-[12px] font-semibold text-[#B45309]"
                >
                  OZ #1080 baseline
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </a>
                <a
                  href={`${EXPLORER_BASE}/contract/${CONTRACTS.demoTarget}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="jelly-btn-glass inline-flex items-center gap-1 min-h-[36px] px-3.5 rounded-[9px] text-[12px] font-semibold text-[#0A0B0E]"
                >
                  Demo target
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </a>
              </div>
            </motion.div>
          ) : (
            <motion.ul
              key="honesty"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              className="space-y-2.5 text-[13.5px] text-[#52525B]"
            >
              {HONESTY_ROWS.map((row) => (
                <li key={row.text} className="liquid-subcard px-4 py-3.5 flex items-start gap-3">
                  <span
                    className={`px-2 py-0.5 rounded-[6px] text-[11px] font-semibold shrink-0 mt-0.5 ${
                      row.tone === "mint" ? "jelly-badge-mint" : "jelly-badge-amber"
                    }`}
                  >
                    {row.tag}
                  </span>
                  <span>{row.text}</span>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </LiquidCard>
    </section>
  );
}
