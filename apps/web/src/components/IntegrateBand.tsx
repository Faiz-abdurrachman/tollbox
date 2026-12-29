"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import {
  CANONICAL_RECEIPTS,
  COMPETITIVE_MATRIX,
  CONTRACTS,
  EXPLORER_BASE,
  STACK_BENCHMARK,
} from "@/lib/constants";
import { LiquidCard } from "./glass/LiquidPrimitives";

const SDK_SNIPPET = `// 1. Quote live fee from Reflector SEP-40 inside tollbox-paymaster
const quote = await paymaster.quote_fee({
  fee_token: "${CONTRACTS.circleUsdcSac}",
  xlm_stroops: 20_000n,
  user_max_oracle_age_secs: 900n,
});

// 2. User signs relay_with_fee with user FIRST and xlm_stroops bound
// Direct token.transfer leaves zero lingering allowance (no OZ#875).
await paymaster.relay_with_fee({
  user, fee_token, fee_recipient: relayer,
  xlm_stroops: 20_000n, max_fee_amount: quote.final_fee_units * 2n,
  expiration_ledger, nonce, target_contract, target_wasm_hash,
  target_fn: "stamp", target_args, max_oracle_age_secs: 900n,
});`;

export function IntegrateBand() {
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
    <section id="integrate" className="py-12 space-y-8 min-w-0 scroll-mt-24">
      {/* Verified Canonical Receipts */}
      <LiquidCard className="p-5 sm:p-7 min-w-0">
        <div className="max-w-2xl">
          <p className="text-[12px] font-semibold text-[#2563EB] uppercase tracking-wide">
            On-chain evidence
          </p>
          <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-[#0F172A] mt-1">
            Verified Testnet proofs
          </h2>
          <p className="text-[14px] text-[#475569] mt-1.5 leading-relaxed">
            Confirmed on Stellar Testnet Protocol 30 using genuine Circle Testnet USDC{" "}
            <span className="font-mono-num text-[12.5px] text-[#0F172A] break-key">
              ({CONTRACTS.circleUsdcSac})
            </span>
            .
          </p>
        </div>

        <div className="mt-5 max-w-full overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#CBD5E1]/70 text-[12px] text-[#64748B]">
                <th className="py-2.5 pr-4 font-semibold">Proof</th>
                <th className="py-2.5 pr-4 font-semibold">Status</th>
                <th className="py-2.5 pr-4 font-semibold">Ledger and fee</th>
                <th className="py-2.5 pr-4 font-semibold">Measured detail</th>
                <th className="py-2.5 font-semibold">Explorer</th>
              </tr>
            </thead>
            <tbody>
              {CANONICAL_RECEIPTS.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[#E2E8F0]/80 last:border-b-0 align-top"
                >
                  <td className="py-3.5 pr-4 font-semibold text-[#0F172A]">{item.label}</td>
                  <td className="py-3.5 pr-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                        item.status === "CLEARED" ? "jelly-badge-mint" : "jelly-badge-rose"
                      }`}
                    >
                      {item.status === "CLEARED" ? "Cleared" : "Exploited"}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 font-mono-num text-[12.5px] text-[#334155] whitespace-nowrap">
                    {item.ledger.toLocaleString("en-US")} / {item.feeChargedXlm} XLM
                  </td>
                  <td className="py-3.5 pr-4 text-[12.5px] text-[#475569] max-w-xs leading-relaxed">
                    {item.detail}
                  </td>
                  <td className="py-3.5 font-mono-num text-[12.5px] whitespace-nowrap">
                    <a
                      href={item.explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline underline-offset-4"
                    >
                      {item.hash.slice(0, 10)}...
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LiquidCard>

      {/* Integration + Real vs Mocked */}
      <div className="grid gap-6 lg:grid-cols-2 min-w-0">
        <LiquidCard className="p-5 sm:p-7 min-w-0 flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.03em] text-[#0F172A]">
                Drop-in call pattern
              </h3>
              <p className="text-[13.5px] text-[#475569] mt-1">
                Works with any Soroban Wasm target. Self-host MIT licensed with zero protocol fee.
              </p>
            </div>
            <button
              type="button"
              onClick={copySnippet}
              className="jelly-btn-glass inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full text-[12px] font-semibold shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0D9488]" strokeWidth={2} />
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

          <pre className="mt-4 p-4 rounded-[20px] text-[12px] leading-relaxed max-w-full overflow-x-auto bg-[#F1F5F9]/90 border border-[#CBD5E1]/70 text-[#0F172A]">
            <code>{SDK_SNIPPET}</code>
          </pre>

          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={`${EXPLORER_BASE}/contract/${CONTRACTS.tollboxPaymaster}`}
              target="_blank"
              rel="noopener noreferrer"
              className="jelly-btn-glass inline-flex items-center gap-1 min-h-[36px] px-3 rounded-full text-[12px] font-semibold text-[#1D4ED8]"
            >
              Paymaster contract
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </a>
            <a
              href={`${EXPLORER_BASE}/contract/${CONTRACTS.oz1080Repro}`}
              target="_blank"
              rel="noopener noreferrer"
              className="jelly-btn-glass inline-flex items-center gap-1 min-h-[36px] px-3 rounded-full text-[12px] font-semibold text-[#B45309]"
            >
              OZ #1080 baseline
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </a>
            <a
              href={`${EXPLORER_BASE}/contract/${CONTRACTS.demoTarget}`}
              target="_blank"
              rel="noopener noreferrer"
              className="jelly-btn-glass inline-flex items-center gap-1 min-h-[36px] px-3 rounded-full text-[12px] font-semibold text-[#0F172A]"
            >
              Demo target
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </a>
          </div>
        </LiquidCard>

        <LiquidCard className="p-5 sm:p-7 min-w-0">
          <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.03em] text-[#0F172A]">
            What is real vs mocked
          </h3>
          <ul className="mt-4 space-y-3 text-[13.5px] text-[#475569] leading-relaxed">
            <li className="liquid-subcard px-4 py-3 flex items-start gap-3">
              <span className="jelly-badge-mint px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 mt-0.5">
                Real
              </span>
              <span>
                All 4 contracts deployed on Stellar Testnet Protocol 30 with genuine Circle Testnet
                USDC SAC and live Reflector SEP-40 CEX feeds.
              </span>
            </li>
            <li className="liquid-subcard px-4 py-3 flex items-start gap-3">
              <span className="jelly-badge-mint px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 mt-0.5">
                Real
              </span>
              <span>
                Ed25519 and FIPS 204 ML-DSA-65 (CAP-87) smart accounts hold 0.0000000 XLM and sign
                locally in your browser via 2-pass simulation.
              </span>
            </li>
            <li className="liquid-subcard px-4 py-3 flex items-start gap-3">
              <span className="jelly-badge-mint px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 mt-0.5">
                Real
              </span>
              <span>
                Measured 16 KiB stack cuts min Wasm linear memory from{" "}
                {STACK_BENCHMARK.defaultMemPages} pages (1,088 KiB) to{" "}
                {STACK_BENCHMARK.tollboxMemPages} page (64 KiB) and trims{" "}
                {STACK_BENCHMARK.wasmSavedBytes.toLocaleString("en-US")} B.
              </span>
            </li>
            <li className="liquid-subcard px-4 py-3 flex items-start gap-3">
              <span className="jelly-badge-amber px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 mt-0.5">
                Scoped
              </span>
              <span>
                One server-side Testnet relayer pays XLM envelope fees (allowlisted strictly to
                tollbox-paymaster, 0.5 XLM max bid cap, ~0.028 XLM actual). Classic G... accounts
                still need a 1.5 XLM reserve.
              </span>
            </li>
            <li className="liquid-subcard px-4 py-3 flex items-start gap-3">
              <span className="jelly-badge-amber px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 mt-0.5">
                Quote
              </span>
              <span>
                EURC shows live Reflector CEX pricing. Unit tests cover EURC transfers, while the
                live Testnet demo settles in Circle USDC.
              </span>
            </li>
          </ul>
        </LiquidCard>
      </div>

      {/* Honest Prior-Art Matrix */}
      <LiquidCard className="p-5 sm:p-7 min-w-0">
        <div className="max-w-2xl">
          <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.03em] text-[#0F172A]">
            Prior art and honest comparison
          </h3>
          <p className="text-[13.5px] text-[#475569] mt-1">
            Tollbox is not the first Stellar gas-abstraction repo. Checked live on December 30,
            2026.
          </p>
        </div>

        <div className="mt-5 max-w-full overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#CBD5E1]/70 text-[12px] text-[#64748B]">
                <th className="py-2.5 pr-4 font-semibold">Project</th>
                <th className="py-2.5 pr-4 font-semibold">Status</th>
                <th className="py-2.5 pr-4 font-semibold">Already covers</th>
                <th className="py-2.5 font-semibold">Tollbox delta</th>
              </tr>
            </thead>
            <tbody>
              {COMPETITIVE_MATRIX.map((row) => (
                <tr
                  key={row.name}
                  className="border-b border-[#E2E8F0]/80 last:border-b-0 align-top"
                >
                  <td className="py-3.5 pr-4 font-mono-num text-[12.5px] font-semibold text-[#0F172A]">
                    {row.name}
                  </td>
                  <td className="py-3.5 pr-4 text-[12.5px] text-[#64748B] whitespace-nowrap">
                    {row.status}
                  </td>
                  <td className="py-3.5 pr-4 text-[12.5px] text-[#475569] leading-relaxed">
                    {row.has}
                  </td>
                  <td className="py-3.5 text-[12.5px] text-[#0F172A] leading-relaxed">
                    {row.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LiquidCard>
    </section>
  );
}
