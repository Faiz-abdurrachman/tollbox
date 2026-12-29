import { STACK_BENCHMARK, formatUnits } from "@/lib/constants";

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

export function ReceiptCard({
  receipt,
  provisionedAccount,
  xlmUsd,
  usdcUsd,
  eurcUsd,
  activeQuoteUnits,
}: ReceiptCardProps) {
  return (
    <aside className="receipt-sheet p-5 sm:p-6" aria-label="Tollbox receipt ledger">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Thermal Receipt · Testnet P30
          </p>
          <h2 className="font-display text-2xl font-medium tracking-tight mt-0.5">
            {receipt ? "Transaction Cleared" : "Toll Ticket Preview"}
          </h2>
        </div>
        <span
          className="stamp-seal font-mono-tabular shrink-0"
          style={{
            color: receipt ? "var(--status-cleared)" : "var(--accent-brass)",
            backgroundColor: receipt ? "var(--status-cleared-bg)" : "var(--accent-brass-soft)",
          }}
        >
          {receipt ? "CLEARED" : "READY"}
        </span>
      </div>

      <div className="receipt-divider my-4" />

      {receipt ? (
        <dl className="space-y-2.5 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">User XLM Balance</dt>
            <dd className="font-mono-tabular font-semibold text-[var(--status-cleared)]">
              {receipt.userXlmBalance} XLM
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">USDC Fee Charged</dt>
            <dd className="font-mono-tabular font-medium">
              {formatUnits(receipt.usdcChargedUnits)} USDC
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">USDC Remaining</dt>
            <dd className="font-mono-tabular">{formatUnits(receipt.usdcAfterUnits)} USDC</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">Residual Allowance (OZ#875)</dt>
            <dd className="font-mono-tabular font-medium text-[var(--status-cleared)]">
              {receipt.residualAllowanceOz875}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">Relayer Network Fee</dt>
            <dd className="font-mono-tabular">{receipt.feeChargedXlm} XLM</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">Signer Scheme</dt>
            <dd className="font-mono-tabular">{receipt.scheme}</dd>
          </div>
          {receipt.mldsaContext ? (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">FIPS 204 Context</dt>
              <dd className="font-mono-tabular text-xs">{receipt.mldsaContext}</dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">CPU / Tx Size</dt>
            <dd className="font-mono-tabular text-xs">
              {receipt.cpuInsns ? receipt.cpuInsns.toLocaleString("en-US") : "—"} instr ·{" "}
              {receipt.txBytes.toLocaleString("en-US")} B
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">Wasm Stack</dt>
            <dd className="font-mono-tabular text-xs">
              16 KiB ({(STACK_BENCHMARK.ramSavedBytes / (1024 * 1024)).toFixed(2)} MiB RAM saved)
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ink-muted)]">Nonce / Ledger</dt>
            <dd className="font-mono-tabular text-xs">
              #{receipt.nonceUsed} · {receipt.ledger.toLocaleString("en-US")}
            </dd>
          </div>
          <div className="receipt-divider my-3" />
          <div>
            <dt className="text-xs text-[var(--ink-muted)] mb-1">Smart Account</dt>
            <dd className="font-mono-tabular text-[11px] break-key">{receipt.accountId}</dd>
          </div>
          <div className="pt-1">
            <a
              href={receipt.explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tabular text-xs underline underline-offset-4 text-[var(--accent-brass)] hover:opacity-80 break-key"
            >
              Verify on Stellar Expert ({receipt.hash.slice(0, 14)}...)
            </a>
          </div>
        </dl>
      ) : (
        <div className="space-y-4 text-sm">
          <p className="text-[var(--ink-muted)] leading-relaxed">
            No live transaction run yet in this browser tab. Provision a{" "}
            <span className="font-mono-tabular text-[var(--ink-primary)]">0.0000000 XLM</span>{" "}
            contract account on the left and pay the fee using real Circle Testnet USDC.
          </p>

          <dl className="space-y-2 pt-1">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Current Quote (0.002 XLM)</dt>
              <dd className="font-mono-tabular font-medium">
                {formatUnits(activeQuoteUnits)} USDC
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Reflector XLM / USD</dt>
              <dd className="font-mono-tabular">
                {xlmUsd !== null ? `$${xlmUsd.toFixed(5)}` : "loading..."}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Reflector USDC / EURC</dt>
              <dd className="font-mono-tabular text-xs">
                {usdcUsd !== null ? `$${usdcUsd.toFixed(4)}` : "—"} ·{" "}
                {eurcUsd !== null ? `$${eurcUsd.toFixed(4)}` : "—"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Wasm Min Memory</dt>
              <dd className="font-mono-tabular text-xs">
                64 KiB vs 1,088 KiB ({STACK_BENCHMARK.ramSavedPct} less)
              </dd>
            </div>
          </dl>

          {provisionedAccount ? (
            <>
              <div className="receipt-divider my-3" />
              <div className="space-y-1.5">
                <p className="text-xs text-[var(--ink-muted)]">
                  Active {provisionedAccount.scheme === "mldsa65" ? "ML-DSA-65" : "Ed25519"} Account
                </p>
                <p className="font-mono-tabular text-[11px] break-key">
                  {provisionedAccount.accountId}
                </p>
                <p className="font-mono-tabular text-xs">
                  Balance: {formatUnits(provisionedAccount.usdcUnits)} USDC · 0.0000000 XLM
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
                  {provisionedAccount.deployExplorerUrl ? (
                    <a
                      href={provisionedAccount.deployExplorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tabular text-xs underline underline-offset-4 text-[var(--accent-brass)]"
                    >
                      Deploy Tx
                    </a>
                  ) : null}
                  {provisionedAccount.dripExplorerUrl ? (
                    <a
                      href={provisionedAccount.dripExplorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tabular text-xs underline underline-offset-4 text-[var(--accent-brass)]"
                    >
                      0.02 USDC Drip Tx
                    </a>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}
    </aside>
  );
}
