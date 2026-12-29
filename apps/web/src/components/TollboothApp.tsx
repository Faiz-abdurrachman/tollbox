"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Keypair } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import {
  CONTRACTS,
  MLDSA_CONTEXT,
  NETWORK_PASSPHRASE,
  PROTOCOL_PARAMS,
  formatUnits,
} from "@/lib/constants";
import { IntegrateBand } from "./IntegrateBand";
import { ProofLab } from "./ProofLab";
import { LiveReceipt, ReceiptCard } from "./ReceiptCard";

type Mode = "cold" | "wallet";
type Scheme = "ed25519" | "mldsa65";
type AssetTab = "USDC" | "EURC";

interface StatusPayload {
  ledger: number;
  protocolVersion: number;
  oracle: {
    xlm: { usd: number; timestamp: number } | null;
    usdc: { usd: number; timestamp: number } | null;
    eurc: { usd: number; timestamp: number } | null;
    ageSecs: number | null;
    maxAgeSecs: number;
    fxBufferBps: number;
  };
  quote: {
    rawFeeUnits: string;
    bufferedFeeUnits: string;
    finalFeeUnits: string;
    minFloorApplied: boolean;
    eurcEstimatedRawUnits: number | null;
  };
  treasury: {
    circleUsdcUnits: string;
    sessionsRemaining: number;
    lowBalance: boolean;
  };
  tenant: {
    id: number;
    muxedDeposit: string;
    balanceUnits: string;
    daySpentUnits: string;
    dailyCapUnits: string;
  };
}

interface EphemeralSigner {
  scheme: Scheme;
  publicKeyHex: string;
  edKp?: Keypair;
  pqSecret?: Uint8Array;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function TollboothApp() {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [mode, setMode] = useState<Mode>("cold");
  const [scheme, setScheme] = useState<Scheme>("ed25519");
  const [assetTab, setAssetTab] = useState<AssetTab>("USDC");
  const [note, setNote] = useState("stamp1");
  const [busyStep, setBusyStep] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const signerRef = useRef<EphemeralSigner | null>(null);
  const reqIdRef = useRef(0);

  const [provisioned, setProvisioned] = useState<{
    accountId: string;
    scheme: Scheme;
    deployExplorerUrl?: string;
    dripExplorerUrl?: string;
    usdcUnits: string;
  } | null>(null);
  const [walletAddr, setWalletAddr] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<LiveReceipt | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as StatusPayload;
      setStatus(data);
    } catch {
      // keep existing status readout if RPC briefly hiccups
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  function wipeKey() {
    if (signerRef.current?.pqSecret) {
      signerRef.current.pqSecret.fill(0);
    }
    signerRef.current = null;
    setProvisioned(null);
    setReceipt(null);
    setErrorMsg(null);
  }

  function handleSchemeChange(next: Scheme) {
    if (next === scheme) return;
    wipeKey();
    setScheme(next);
  }

  async function provisionAccount() {
    const myReq = ++reqIdRef.current;
    setErrorMsg(null);
    setReceipt(null);
    setBusyStep("Generating key locally in browser...");

    try {
      let signer: EphemeralSigner;
      if (scheme === "mldsa65") {
        const kp = ml_dsa65.keygen();
        signer = {
          scheme: "mldsa65",
          publicKeyHex: bytesToHex(kp.publicKey),
          pqSecret: kp.secretKey,
        };
      } else {
        const kp = Keypair.random();
        signer = {
          scheme: "ed25519",
          publicKeyHex: bytesToHex(new Uint8Array(kp.rawPublicKey())),
          edKp: kp,
        };
      }
      signerRef.current = signer;

      setBusyStep(
        scheme === "mldsa65"
          ? "Step 1/2: Deploying 0.00 XLM ML-DSA-65 C... account..."
          : "Step 1/2: Deploying 0.00 XLM Ed25519 C... account...",
      );
      const deployRes = await fetch("/api/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "deploy",
          scheme,
          publicKeyHex: signer.publicKeyHex,
        }),
      });
      const deployJson = await deployRes.json();
      if (myReq !== reqIdRef.current) return;
      if (!deployRes.ok) {
        throw new Error(deployJson.error || "Deploy failed.");
      }

      setBusyStep("Step 2/2: Dripping 0.02 real Circle Testnet USDC...");
      const dripRes = await fetch("/api/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: "drip", accountId: deployJson.accountId }),
      });
      const dripJson = await dripRes.json();
      if (myReq !== reqIdRef.current) return;
      if (!dripRes.ok) {
        throw new Error(dripJson.error || "USDC drip failed.");
      }

      setProvisioned({
        accountId: deployJson.accountId,
        scheme,
        deployExplorerUrl: deployJson.deployExplorerUrl,
        dripExplorerUrl: dripJson.dripExplorerUrl,
        usdcUnits: dripJson.drippedUnits,
      });
      void refreshStatus();
    } catch (err) {
      if (myReq === reqIdRef.current) {
        setErrorMsg(err instanceof Error ? err.message : "Provisioning failed.");
      }
    } finally {
      if (myReq === reqIdRef.current) setBusyStep(null);
    }
  }

  async function payFeeCold() {
    const signer = signerRef.current;
    if (!provisioned || !signer) {
      setErrorMsg("Create a 0.00 XLM account first.");
      return;
    }
    const myReq = ++reqIdRef.current;
    setErrorMsg(null);
    setBusyStep("Pass 1/2: Simulating fee quote and auth tree...");

    try {
      const prepRes = await fetch("/api/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: provisioned.accountId, note }),
      });
      const prep = await prepRes.json();
      if (myReq !== reqIdRef.current) return;
      if (!prepRes.ok) {
        throw new Error(prep.error || "Prepare failed.");
      }
      if (!Array.isArray(prep.authPayloads) || prep.authPayloads.length === 0) {
        throw new Error("Simulation returned zero auth payloads to sign.");
      }

      setBusyStep(
        signer.scheme === "mldsa65"
          ? "Signing with ML-DSA-65 (context: stellar-soroban-auth/v1)..."
          : "Signing locally with Ed25519...",
      );
      const ctxBytes = new TextEncoder().encode(MLDSA_CONTEXT);
      const signedAuths = prep.authPayloads.map(
        (item: { entryBase64: string; payloadHex: string }) => {
          const payloadBytes = hexToBytes(item.payloadHex);
          if (signer.scheme === "mldsa65" && signer.pqSecret) {
            const sig = ml_dsa65.sign(payloadBytes, signer.pqSecret, { context: ctxBytes });
            return {
              entryBase64: item.entryBase64,
              expirationLedger: prep.expirationLedger,
              scheme: "mldsa65" as const,
              signatureHex: bytesToHex(sig),
            };
          }
          if (!signer.edKp) throw new Error("Ed25519 signer missing.");
          const sig = signer.edKp.sign(Buffer.from(payloadBytes));
          return {
            entryBase64: item.entryBase64,
            expirationLedger: prep.expirationLedger,
            scheme: "ed25519" as const,
            signatureHex: bytesToHex(new Uint8Array(sig)),
          };
        },
      );

      setBusyStep("Pass 2/2: Submitting via Testnet relayer...");
      const relayRes = await fetch("/api/relay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: provisioned.accountId,
          note: prep.note,
          expirationLedger: prep.expirationLedger,
          nonce: prep.nonce,
          maxFeeUnits: prep.maxFeeUnits,
          signedAuths,
        }),
      });
      const relayJson = await relayRes.json();
      if (myReq !== reqIdRef.current) return;
      if (!relayRes.ok) {
        throw new Error(relayJson.error || "Relay submission failed.");
      }

      setProvisioned((prev) =>
        prev ? { ...prev, usdcUnits: relayJson.usdcAfterUnits } : prev,
      );
      setReceipt({
        status: "CLEARED",
        hash: relayJson.hash,
        explorerUrl: relayJson.explorerUrl,
        ledger: relayJson.ledger,
        scheme: signer.scheme === "mldsa65" ? "ML-DSA-65" : "Ed25519",
        accountId: provisioned.accountId,
        userXlmBalance: relayJson.userXlmBalance,
        usdcChargedUnits: relayJson.usdcChargedUnits,
        usdcAfterUnits: relayJson.usdcAfterUnits,
        residualAllowanceOz875: relayJson.residualAllowanceOz875,
        feeChargedXlm: relayJson.feeChargedXlm,
        cpuInsns: relayJson.cpuInsns,
        txBytes: relayJson.txBytes,
        nonceUsed: relayJson.nonceUsed,
        oracleTimestamp: relayJson.oracleTimestamp,
        stampCount: relayJson.stampCount,
        mldsaContext: signer.scheme === "mldsa65" ? MLDSA_CONTEXT : undefined,
      });
      void refreshStatus();
    } catch (err) {
      if (myReq === reqIdRef.current) {
        setErrorMsg(err instanceof Error ? err.message : "Payment failed.");
      }
    } finally {
      if (myReq === reqIdRef.current) setBusyStep(null);
    }
  }

  async function connectVarialWallet() {
    setErrorMsg(null);
    try {
      const varial = await import("@stellar/varial-sdk");
      const conn = await varial.isConnected();
      if (!conn.isConnected) {
        throw new Error(
          "Varial / Freighter extension not detected in this browser. Use the zero-wallet Cold Demo tab instead.",
        );
      }
      const access = await varial.requestAccess();
      if (access.error) {
        throw new Error(access.error.message || "Wallet access denied.");
      }
      setWalletAddr(access.address);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Wallet connection failed.");
    }
  }

  async function payFeeWithWallet() {
    if (!walletAddr) return;
    setErrorMsg(null);
    setBusyStep("Preparing transaction for Varial / Freighter...");
    try {
      const varial = await import("@stellar/varial-sdk");
      const prepRes = await fetch("/api/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: walletAddr, note }),
      });
      const prep = await prepRes.json();
      if (!prepRes.ok) throw new Error(prep.error || "Prepare failed.");

      const signedAuths = [];
      for (const item of prep.authPayloads as Array<{ entryBase64: string }>) {
        const res = await varial.signAuthEntry(item.entryBase64, {
          networkPassphrase: NETWORK_PASSPHRASE,
          address: walletAddr,
        });
        if (res.error || !res.signedAuthEntry) {
          throw new Error(res.error?.message || "Auth signing cancelled.");
        }
        signedAuths.push({
          entryBase64: item.entryBase64,
          expirationLedger: prep.expirationLedger,
          scheme: "wallet" as const,
          signedAuthEntryBase64: res.signedAuthEntry,
        });
      }

      setBusyStep("Relaying signed auth entry...");
      const relayRes = await fetch("/api/relay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: walletAddr,
          note: prep.note,
          expirationLedger: prep.expirationLedger,
          nonce: prep.nonce,
          maxFeeUnits: prep.maxFeeUnits,
          signedAuths,
        }),
      });
      const relayJson = await relayRes.json();
      if (!relayRes.ok) throw new Error(relayJson.error || "Relay failed.");

      setReceipt({
        status: "CLEARED",
        hash: relayJson.hash,
        explorerUrl: relayJson.explorerUrl,
        ledger: relayJson.ledger,
        scheme: "Wallet",
        accountId: walletAddr,
        userXlmBalance: relayJson.userXlmBalance,
        usdcChargedUnits: relayJson.usdcChargedUnits,
        usdcAfterUnits: relayJson.usdcAfterUnits,
        residualAllowanceOz875: relayJson.residualAllowanceOz875,
        feeChargedXlm: relayJson.feeChargedXlm,
        cpuInsns: relayJson.cpuInsns,
        txBytes: relayJson.txBytes,
        nonceUsed: relayJson.nonceUsed,
        oracleTimestamp: relayJson.oracleTimestamp,
      });
      void refreshStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Wallet relay failed.");
    } finally {
      setBusyStep(null);
    }
  }

  const tenantSpentPct = status
    ? Math.min(
        100,
        (Number(status.tenant.daySpentUnits) / Math.max(1, Number(status.tenant.dailyCapUnits))) *
          100,
      )
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean single-row header */}
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-alabaster)]">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3 min-w-0">
            <a href="#top" className="font-display text-2xl font-semibold tracking-tight shrink-0">
              Tollbox
            </a>
            <span className="hidden sm:inline font-mono-tabular text-xs text-[var(--ink-muted)] truncate">
              {status
                ? `Testnet P${status.protocolVersion} · Ledger ${status.ledger.toLocaleString("en-US")}`
                : "Stellar Testnet · Protocol 30"}
            </span>
          </div>
          <nav className="flex items-center gap-5 text-sm shrink-0" aria-label="Primary navigation">
            <a href="#counter" className="hover:text-[var(--accent-brass)] transition-colors">
              Counter
            </a>
            <a href="#proof-lab" className="hover:text-[var(--accent-brass)] transition-colors">
              Proof Lab
            </a>
            <a href="#integrate" className="hover:text-[var(--accent-brass)] transition-colors">
              Integrate
            </a>
            <a
              href="https://github.com/Faiz-abdurrachman/tollbox"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline font-mono-tabular text-xs underline underline-offset-4 hover:text-[var(--accent-brass)]"
            >
              GitHub
            </a>
          </nav>
        </div>
      </header>

      <main id="top" className="max-w-6xl mx-auto px-5 flex-1 w-full">
        {/* Brief 5-second opener -> immediate interactive counter */}
        <section id="counter" className="pt-10 pb-12">
          <div className="max-w-3xl mb-8">
            <h1 className="font-display text-4xl sm:text-5xl font-medium leading-[1.08] tracking-tight">
              Pay Stellar fees in USDC from a zero-XLM account. Tenant budgets block relayer drain.
            </h1>
            <p className="text-[var(--ink-muted)] mt-4 text-base sm:text-lg leading-relaxed">
              Tollbox quotes live Reflector CEX prices, routes app sponsors through{" "}
              <span className="font-mono-tabular text-[var(--ink-primary)]">CAP-84 W...</span>{" "}
              budgets, and stops <span className="font-mono-tabular text-[var(--ink-primary)]">OZ #1080</span>{" "}
              cross-account fee replays on-chain.
            </p>
          </div>

          {status?.treasury.lowBalance ? (
            <div
              className="mb-6 p-3.5 text-sm border"
              style={{
                borderColor: "var(--status-warn)",
                backgroundColor: "var(--status-warn-bg)",
                color: "var(--status-warn)",
              }}
            >
              Live relayer Circle Testnet USDC pool is running low (
              {formatUnits(status.treasury.circleUsdcUnits)} USDC left). Verified historical Explorer
              receipts remain accessible below.
            </div>
          ) : null}

          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-start">
            {/* Left: Interactive Tollbooth Counter */}
            <div className="space-y-6">
              {/* Entry mode tabs */}
              <div
                className="flex border-b border-[var(--border-hairline)] gap-6"
                role="tablist"
                aria-label="Account mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "cold"}
                  onClick={() => {
                    setMode("cold");
                    setErrorMsg(null);
                  }}
                  className={`pb-3 text-sm font-medium border-b-2 -mb-px cursor-pointer ${
                    mode === "cold"
                      ? "border-[var(--ink-primary)] text-[var(--ink-primary)]"
                      : "border-transparent text-[var(--ink-muted)]"
                  }`}
                >
                  Zero-Wallet Demo (0.00 XLM)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "wallet"}
                  onClick={() => {
                    setMode("wallet");
                    setErrorMsg(null);
                  }}
                  className={`pb-3 text-sm font-medium border-b-2 -mb-px cursor-pointer ${
                    mode === "wallet"
                      ? "border-[var(--ink-primary)] text-[var(--ink-primary)]"
                      : "border-transparent text-[var(--ink-muted)]"
                  }`}
                >
                  Varial / Freighter Wallet
                </button>
              </div>

              {mode === "cold" ? (
                <div className="space-y-5">
                  {/* Signer selector */}
                  <div>
                    <p className="text-xs uppercase tracking-[0.08em] text-[var(--ink-muted)] mb-2">
                      1. Smart-Account Signer (<span className="font-mono-tabular">C...</span>)
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSchemeChange("ed25519")}
                        className={scheme === "ed25519" ? "btn-primary" : "btn-outline"}
                      >
                        Ed25519 (Fast · ~2.6 KB)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSchemeChange("mldsa65")}
                        className={scheme === "mldsa65" ? "btn-primary" : "btn-outline"}
                      >
                        ML-DSA-65 (CAP-87 PQ · ~5.8 KB)
                      </button>
                    </div>
                  </div>

                  {/* Fee asset tab (honest USDC live vs EURC quote) */}
                  <div>
                    <p className="text-xs uppercase tracking-[0.08em] text-[var(--ink-muted)] mb-2">
                      2. Reflector CEX Quote Asset
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAssetTab("USDC")}
                        className={assetTab === "USDC" ? "btn-brass" : "btn-outline"}
                      >
                        Circle Testnet USDC (Live)
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssetTab("EURC")}
                        className={assetTab === "EURC" ? "btn-brass" : "btn-outline"}
                      >
                        EURC (Quote Only)
                      </button>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] mt-2 font-mono-tabular">
                      {assetTab === "USDC"
                        ? `Quote: ${formatUnits(status?.quote.finalFeeUnits ?? String(PROTOCOL_PARAMS.minFeeUsdcUnits))} USDC floor (raw ${formatUnits(status?.quote.rawFeeUnits ?? "2191")} USDC + 2% buffer)`
                        : status?.quote.eurcEstimatedRawUnits
                          ? `EURC live quote: ${formatUnits(status.quote.eurcEstimatedRawUnits)} EURC raw (Testnet settlement runs in Circle USDC; EURC transfers covered in Rust unit tests).`
                          : "Fetching Reflector CEX EURC quote..."}
                    </p>
                  </div>

                  {/* Stamp note */}
                  <div className="max-w-xs">
                    <label
                      htmlFor="stamp-note"
                      className="block text-xs uppercase tracking-[0.08em] text-[var(--ink-muted)] mb-1.5"
                    >
                      3. On-Chain Stamp Note (max 9 chars)
                    </label>
                    <input
                      id="stamp-note"
                      type="text"
                      maxLength={9}
                      value={note}
                      onChange={(e) => setNote(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                      placeholder="stamp1"
                      className="w-full min-h-[44px] px-3 bg-[var(--bg-paper)] border border-[var(--border-hairline)] rounded-[4px] font-mono-tabular text-sm"
                    />
                  </div>

                  {/* Primary action buttons */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {!provisioned ? (
                      <button
                        type="button"
                        onClick={provisionAccount}
                        disabled={busyStep !== null}
                        className="btn-primary"
                      >
                        {busyStep ? busyStep : "Create 0.00 XLM Account"}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={payFeeCold}
                          disabled={busyStep !== null}
                          className="btn-primary"
                        >
                          {busyStep ? busyStep : "Pay Fee in USDC (0 XLM)"}
                        </button>
                        <button
                          type="button"
                          onClick={wipeKey}
                          disabled={busyStep !== null}
                          className="btn-outline"
                        >
                          Wipe Key
                        </button>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    Ephemeral keys are generated inside browser memory and never sent to the
                    server. Testnet only: each session drips 0.02 real Circle USDC and recycles
                    the 0.005 USDC fee back to the relayer treasury.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                    Connect Varial (formerly Freighter) to sign a{" "}
                    <span className="font-mono-tabular text-[var(--ink-primary)]">
                      relay_with_fee
                    </span>{" "}
                    auth entry directly. Classic <span className="font-mono-tabular">G...</span>{" "}
                    accounts require Stellar&apos;s 1.5 XLM base/trustline reserve and Testnet USDC.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {!walletAddr ? (
                      <button type="button" onClick={connectVarialWallet} className="btn-primary">
                        Connect Varial Wallet
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={payFeeWithWallet}
                          disabled={busyStep !== null}
                          className="btn-primary"
                        >
                          {busyStep ? busyStep : "Sign & Pay Fee in USDC"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setWalletAddr(null)}
                          className="btn-outline"
                        >
                          Disconnect
                        </button>
                      </>
                    )}
                  </div>
                  {walletAddr ? (
                    <p className="font-mono-tabular text-xs break-key text-[var(--ink-muted)]">
                      Connected: {walletAddr}
                    </p>
                  ) : null}
                </div>
              )}

              {errorMsg ? (
                <div
                  role="alert"
                  className="p-3.5 text-sm border font-mono-tabular break-key"
                  style={{
                    borderColor: "var(--status-rejected)",
                    backgroundColor: "var(--status-rejected-bg)",
                    color: "var(--status-rejected)",
                  }}
                >
                  {errorMsg}
                </div>
              ) : null}

              {/* Quiet Tenant #1 live budget strip */}
              <div className="pt-5 border-t border-[var(--border-hairline)] space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                    Tenant #1 Daily Budget (CAP-84 <span className="font-mono-tabular">W...</span>)
                  </span>
                  <span className="font-mono-tabular">
                    {status
                      ? `${formatUnits(status.tenant.daySpentUnits)} / ${formatUnits(status.tenant.dailyCapUnits)} USDC spent`
                      : "—"}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[var(--bg-inset)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-brass)] transition-all duration-300"
                    style={{ width: `${tenantSpentPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                  <span>
                    Treasury: {status ? formatUnits(status.treasury.circleUsdcUnits) : "—"} USDC (
                    {status?.treasury.sessionsRemaining ?? "—"} demo drips)
                  </span>
                  <span>
                    Oracle age: {status?.oracle.ageSecs ?? "—"}s / {PROTOCOL_PARAMS.maxOracleAgeSecs}s max
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Thermal Receipt Sheet */}
            <ReceiptCard
              receipt={receipt}
              provisionedAccount={provisioned}
              xlmUsd={status?.oracle.xlm?.usd ?? null}
              usdcUsd={status?.oracle.usdc?.usd ?? null}
              eurcUsd={status?.oracle.eurc?.usd ?? null}
              activeQuoteUnits={
                status?.quote.finalFeeUnits ?? String(PROTOCOL_PARAMS.minFeeUsdcUnits)
              }
            />
          </div>
        </section>

        <ProofLab activeAccountId={provisioned?.accountId ?? walletAddr} />
        <IntegrateBand />
      </main>

      <footer className="border-t border-[var(--border-hairline)] py-8 mt-8">
        <div className="max-w-6xl mx-auto px-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--ink-muted)]">
          <p>
            Tollbox — MIT / Apache-2.0 open source on Stellar Testnet Protocol 30. Built for
            Stellar Hacks: Full Orbit.
          </p>
          <p className="font-mono-tabular break-key">
            Paymaster: {CONTRACTS.tollboxPaymaster.slice(0, 10)}...{CONTRACTS.tollboxPaymaster.slice(-6)}
          </p>
        </div>
      </footer>
    </div>
  );
}
