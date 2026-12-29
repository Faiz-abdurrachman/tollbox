import {
  CANONICAL_RECEIPTS,
  COMPETITIVE_MATRIX,
  CONTRACTS,
  EXPLORER_BASE,
  STACK_BENCHMARK,
} from "@/lib/constants";

const SDK_SNIPPET = `// 1. Quote live fee from Reflector SEP-40 inside tollbox-paymaster
const quote = await paymaster.quote_fee({
  fee_token: "${CONTRACTS.circleUsdcSac}",
  xlm_stroops: 20_000n,
  user_max_oracle_age_secs: 900n,
});

// 2. User signs relay_with_fee with user FIRST + xlm_stroops bound
// Direct token.transfer leaves zero lingering allowance (no OZ#875).
await paymaster.relay_with_fee({
  user, fee_token, fee_recipient: relayer,
  xlm_stroops: 20_000n, max_fee_amount: quote.final_fee_units * 2n,
  expiration_ledger, nonce, target_contract, target_wasm_hash,
  target_fn: "stamp", target_args, max_oracle_age_secs: 900n,
});`;

export function IntegrateBand() {
  return (
    <section
      id="integrate"
      className="py-12 border-t border-[var(--border-hairline)] space-y-12 min-w-0 overflow-x-hidden"
    >
      {/* Verified Canonical Receipts */}
      <div className="min-w-0">
        <h2 className="font-display text-3xl font-medium tracking-tight">
          Verified Testnet Proofs
        </h2>
        <p className="text-sm text-[var(--ink-muted)] mt-2 max-w-2xl">
          Confirmed live on Stellar Testnet Protocol 30 (Bell) using genuine Circle Testnet USDC (
          <span className="font-mono-tabular break-key">{CONTRACTS.circleUsdcSac}</span>).
        </p>

        <div className="mt-6 max-w-full overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[var(--border-strong)] text-xs uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                <th className="py-2.5 pr-4 font-medium">Proof</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 pr-4 font-medium">Ledger / Fee</th>
                <th className="py-2.5 pr-4 font-medium">Measured Detail</th>
                <th className="py-2.5 font-medium">Explorer</th>
              </tr>
            </thead>
            <tbody>
              {CANONICAL_RECEIPTS.map((item) => (
                <tr key={item.id} className="border-b border-[var(--border-hairline)] align-top">
                  <td className="py-3 pr-4 font-medium">{item.label}</td>
                  <td className="py-3 pr-4">
                    <span
                      className="font-mono-tabular text-xs font-semibold"
                      style={{
                        color:
                          item.status === "CLEARED"
                            ? "var(--status-cleared)"
                            : "var(--status-rejected)",
                      }}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono-tabular text-xs whitespace-nowrap">
                    {item.ledger.toLocaleString("en-US")} · {item.feeChargedXlm} XLM
                  </td>
                  <td className="py-3 pr-4 text-xs text-[var(--ink-muted)] max-w-xs">
                    {item.detail}
                  </td>
                  <td className="py-3 font-mono-tabular text-xs whitespace-nowrap">
                    <a
                      href={item.explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4 text-[var(--accent-brass)]"
                    >
                      {item.hash.slice(0, 10)}...
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Integration + Real vs Mocked */}
      <div className="grid gap-10 lg:grid-cols-2 min-w-0">
        <div className="min-w-0">
          <h3 className="font-display text-2xl font-medium">Drop-In Call Pattern</h3>
          <p className="text-sm text-[var(--ink-muted)] mt-1.5">
            Works with any Soroban Wasm target. Self-host MIT-licensed with 0% protocol fee, or run
            a managed relayer covering first-tx Persistent rent.
          </p>
          <pre className="mt-4 p-4 text-xs leading-relaxed max-w-full overflow-x-auto bg-[var(--bg-paper)] border border-[var(--border-hairline)] font-mono-tabular">
            <code>{SDK_SNIPPET}</code>
          </pre>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono-tabular">
            <a
              href={`${EXPLORER_BASE}/contract/${CONTRACTS.tollboxPaymaster}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 text-[var(--accent-brass)]"
            >
              Paymaster Contract
            </a>
            <a
              href={`${EXPLORER_BASE}/contract/${CONTRACTS.oz1080Repro}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 text-[var(--accent-brass)]"
            >
              OZ#1080 Baseline (Testnet only)
            </a>
            <a
              href={`${EXPLORER_BASE}/contract/${CONTRACTS.demoTarget}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 text-[var(--accent-brass)]"
            >
              Demo Target
            </a>
          </div>
        </div>

        <div className="min-w-0">
          <h3 className="font-display text-2xl font-medium">What&apos;s Real vs Mocked</h3>
          <ul className="mt-4 divide-y divide-[var(--border-hairline)] text-sm">
            <li className="py-2.5">
              <span className="font-semibold text-[var(--status-cleared)]">Real: </span>
              All 4 contracts deployed on Stellar Testnet Protocol 30 with genuine Circle Testnet
              USDC SAC and live Reflector SEP-40 CEX feeds.
            </li>
            <li className="py-2.5">
              <span className="font-semibold text-[var(--status-cleared)]">Real: </span>
              Both Ed25519 and FIPS 204 ML-DSA-65 (<span className="font-mono-tabular">CAP-87</span>
              ) smart accounts hold <span className="font-mono-tabular">0.0000000 XLM</span> and
              sign locally in your browser via 2-pass simulation.
            </li>
            <li className="py-2.5">
              <span className="font-semibold text-[var(--status-cleared)]">Real: </span>
              Measured <span className="font-mono-tabular">-zstack-size=16384</span> cuts min Wasm
              linear memory from{" "}
              <span className="font-mono-tabular">
                {STACK_BENCHMARK.defaultMemPages} pages (1,088 KiB)
              </span>{" "}
              to{" "}
              <span className="font-mono-tabular">
                {STACK_BENCHMARK.tollboxMemPages} page (64 KiB)
              </span>{" "}
              and shrinks Wasm by{" "}
              <span className="font-mono-tabular">
                {STACK_BENCHMARK.wasmSavedBytes.toLocaleString("en-US")} B
              </span>
              .
            </li>
            <li className="py-2.5">
              <span className="font-semibold text-[var(--status-warn)]">Testnet-only: </span>
              Single server-side Testnet relayer pays XLM envelope fees (allowlisted strictly to{" "}
              <span className="font-mono-tabular">tollbox-paymaster</span>, capped at 0.5 XLM max bid/tx; actual ~0.028 XLM).
              Classic <span className="font-mono-tabular">G...</span> accounts still carry a 1.5 XLM
              reserve.
            </li>
            <li className="py-2.5">
              <span className="font-semibold text-[var(--status-warn)]">Quote-only: </span>
              EURC shows live Reflector CEX pricing; unit tests cover EURC transfers, while the live
              Testnet demo settles in Circle USDC.
            </li>
          </ul>
        </div>
      </div>

      {/* Honest Prior-Art Matrix */}
      <div className="min-w-0">
        <h3 className="font-display text-2xl font-medium">Prior Art &amp; Honest Comparison</h3>
        <p className="text-sm text-[var(--ink-muted)] mt-1.5 max-w-2xl">
          Tollbox is not the first Stellar gas-abstraction repo. Here is how it stands next to live
          prior art we checked on December 30, 2026.
        </p>
        <div className="mt-4 max-w-full overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[var(--border-strong)] text-xs uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                <th className="py-2 pr-4 font-medium">Project</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Already Covers</th>
                <th className="py-2 font-medium">Tollbox Delta</th>
              </tr>
            </thead>
            <tbody>
              {COMPETITIVE_MATRIX.map((row) => (
                <tr key={row.name} className="border-b border-[var(--border-hairline)] align-top">
                  <td className="py-3 pr-4 font-mono-tabular text-xs font-medium">{row.name}</td>
                  <td className="py-3 pr-4 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                    {row.status}
                  </td>
                  <td className="py-3 pr-4 text-xs text-[var(--ink-muted)]">{row.has}</td>
                  <td className="py-3 text-xs">{row.delta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
