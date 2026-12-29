"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig, AnimatePresence, motion } from "motion/react";
import { Keypair } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import {
  AlertTriangle,
  ArrowRight,
  Cpu,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  CONTRACTS,
  MLDSA_CONTEXT,
  NETWORK_PASSPHRASE,
  PROTOCOL_PARAMS,
  formatUnits,
} from "@/lib/constants";
import { FlowDiagram } from "./FlowDiagram";
import { IntegrateBand } from "./IntegrateBand";
import { ProofLab } from "./ProofLab";
import { LiveReceipt, ReceiptCard } from "./ReceiptCard";
import { FloatingDynamicDock } from "./glass/FloatingDockNavbar";
import {
  JellyButton,
  LiquidBackdrop,
  LiquidCard,
  LiquidOptionTile,
  LiquidTabBar,
} from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";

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

const NAV_LINKS = [
  { id: "counter", label: "Counter" },
  { id: "proof-lab", label: "Proof Lab" },
  { id: "integrate", label: "Proofs" },
] as const;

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
      // keep existing status readout if Testnet RPC briefly stalls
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
    if (next === scheme || busyStep !== null) return;
    wipeKey();
    setScheme(next);
  }

  async function provisionAccount() {
    const myReq = ++reqIdRef.current;
    setErrorMsg(null);
    setReceipt(null);
    setBusyStep("Generating key locally...");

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
          ? "Deploying ML-DSA-65 account..."
          : "Deploying Ed25519 account...",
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

      setBusyStep("Dripping 0.02 Circle USDC...");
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
    setBusyStep("Pass 1/2: Simulating fee...");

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
          ? "Signing with ML-DSA-65..."
          : "Signing with Ed25519...",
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

      setBusyStep("Pass 2/2: Relaying on Testnet...");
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
          "Varial / Freighter extension not detected in this browser. Switch to Zero-Wallet Demo to test immediately.",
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
    setBusyStep("Preparing auth entry...");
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

      setBusyStep("Relaying signed entry...");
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

  const statusPopover = (
    <div className="space-y-3 text-[12.5px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[#0F172A]">Stellar Testnet status</span>
        <span className="jelly-badge-mint px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
          Protocol {status?.protocolVersion ?? 30}
        </span>
      </div>
      <div className="space-y-1.5 text-[#475569]">
        <div className="flex justify-between gap-2">
          <span>Latest ledger</span>
          <span className="font-mono-num font-semibold text-[#0F172A]">
            {status ? status.ledger.toLocaleString("en-US") : "Loading"}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Reflector XLM / USD</span>
          <span className="font-mono-num font-semibold text-[#0F172A]">
            {status?.oracle.xlm ? `$${status.oracle.xlm.usd.toFixed(5)}` : "Loading"}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Oracle age / cap</span>
          <span className="font-mono-num font-semibold text-[#0F172A]">
            {status?.oracle.ageSecs ?? "-"}s / {PROTOCOL_PARAMS.maxOracleAgeSecs}s
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Relayer Circle USDC</span>
          <span className="font-mono-num font-semibold text-[#0F172A]">
            {status ? `${formatUnits(status.treasury.circleUsdcUnits)} USDC` : "Loading"}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Demo drips left</span>
          <span className="font-mono-num font-semibold text-[#0B746A]">
            {status?.treasury.sessionsRemaining ?? "-"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen relative overflow-x-clip flex flex-col">
        <LiquidBackdrop />

        <FloatingDynamicDock
          links={NAV_LINKS}
          statusLabel={
            status ? `P${status.protocolVersion} | #${status.ledger.toLocaleString("en-US")}` : "Testnet P30"
          }
          statusDotColor={status?.treasury.lowBalance ? "#D97706" : "#0D9488"}
          statusPopoverContent={statusPopover}
        />

        {/* Explicit clearance below detached floating dock */}
        <div className="h-[74px] sm:h-[82px] shrink-0" aria-hidden="true" />

        <main id="top" className="max-w-[1160px] mx-auto px-4 sm:px-6 flex-1 w-full pb-24 md:pb-12">
          {/* Hero + Primary Interactive Counter */}
          <section id="counter" className="pt-2 sm:pt-4 pb-8 scroll-mt-24">
            <div className="max-w-3xl mb-6">
              <span className="jelly-badge-accent inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
                Stellar Protocol 30 fee paymaster
              </span>
              <h1 className="text-[34px] sm:text-[46px] font-semibold tracking-[-0.04em] leading-[1.06] text-[#0F172A] mt-3">
                Pay Stellar fees in USDC with zero XLM.
              </h1>
              <p className="text-[15px] sm:text-[16.5px] text-[#475569] mt-2.5 leading-relaxed max-w-2xl">
                Tollbox routes smart-account fees through live Reflector CEX pricing, meters CAP-84
                tenant budgets, and blocks OZ #1080 cross-account replays on-chain.
              </p>

              {/* Max 3 quiet hairline-divided KPIs */}
              <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2.5 text-[13px]">
                <div className="flex flex-col">
                  <span className="text-[#64748B] font-medium">User gas needed</span>
                  <span className="font-mono-num text-[17px] font-semibold text-[#0F172A]">
                    0.0000000 XLM
                  </span>
                </div>
                <div className="hidden sm:block h-8 w-px bg-[#CBD5E1]/80" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="text-[#64748B] font-medium">Wasm RAM saved</span>
                  <span className="font-mono-num text-[17px] font-semibold text-[#0F172A]">
                    1.00 MiB / call
                  </span>
                </div>
                <div className="hidden sm:block h-8 w-px bg-[#CBD5E1]/80" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="text-[#64748B] font-medium">Residual allowance</span>
                  <span className="font-mono-num text-[17px] font-semibold text-[#0B746A]">
                    0 (OZ #875 safe)
                  </span>
                </div>
              </div>
            </div>

            {status?.treasury.lowBalance ? (
              <div className="mb-6 rounded-[20px] px-4 py-3.5 text-[13.5px] flex items-center gap-2.5 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]">
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>
                  Live relayer Circle Testnet USDC pool is low (
                  {formatUnits(status.treasury.circleUsdcUnits)} USDC left). Verified Explorer
                  receipts stay available below.
                </span>
              </div>
            ) : null}

            <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr] items-start">
              {/* Left: Luminous Optical Porcelain Interactive Counter */}
              <LiquidCard className="p-5 sm:p-6" innerClassName="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <LiquidTabBar
                    tabs={[
                      { id: "cold", label: "Zero-Wallet Demo" },
                      { id: "wallet", label: "Varial Wallet" },
                    ]}
                    activeId={mode}
                    onChange={(next) => {
                      setMode(next);
                      setErrorMsg(null);
                    }}
                    layoutId="entryModeBubble"
                    fullWidth
                    className="w-full sm:w-auto sm:inline-flex"
                  />
                  <span className="hidden sm:inline-flex items-center gap-1 text-[12px] font-medium text-[#64748B]">
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Keys stay in browser
                  </span>
                </div>

                {mode === "cold" ? (
                  <div className="space-y-5">
                    {/* Signer selector */}
                    <div>
                      <p className="text-[12.5px] font-semibold text-[#334155] mb-2">
                        Smart-account signer
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <LiquidOptionTile
                          active={scheme === "ed25519"}
                          onClick={() => handleSchemeChange("ed25519")}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13.5px] font-semibold text-[#0F172A]">
                              Ed25519
                            </span>
                            <KeyRound className="w-4 h-4 text-[#2563EB]" strokeWidth={1.75} />
                          </div>
                          <p className="font-mono-num text-[12px] text-[#64748B] mt-0.5">
                            Fast standard, ~2.6 KB tx
                          </p>
                        </LiquidOptionTile>

                        <LiquidOptionTile
                          active={scheme === "mldsa65"}
                          onClick={() => handleSchemeChange("mldsa65")}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13.5px] font-semibold text-[#0F172A]">
                              ML-DSA-65
                            </span>
                            <Cpu className="w-4 h-4 text-[#0D9488]" strokeWidth={1.75} />
                          </div>
                          <p className="font-mono-num text-[12px] text-[#64748B] mt-0.5">
                            CAP-87 PQ, ~5.8 KB tx
                          </p>
                        </LiquidOptionTile>
                      </div>
                    </div>

                    {/* Fee token selector */}
                    <div>
                      <p className="text-[12.5px] font-semibold text-[#334155] mb-2">
                        Reflector CEX quote asset
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <LiquidOptionTile
                          active={assetTab === "USDC"}
                          onClick={() => setAssetTab("USDC")}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13.5px] font-semibold text-[#0F172A]">
                              Circle USDC
                            </span>
                            <span className="jelly-badge-mint px-2 py-0.5 rounded-full text-[11px] font-semibold">
                              Live
                            </span>
                          </div>
                          <p className="font-mono-num text-[12px] text-[#64748B] mt-0.5">
                            Floor {formatUnits(status?.quote.finalFeeUnits ?? String(PROTOCOL_PARAMS.minFeeUsdcUnits))} USDC
                          </p>
                        </LiquidOptionTile>

                        <LiquidOptionTile
                          active={assetTab === "EURC"}
                          onClick={() => setAssetTab("EURC")}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13.5px] font-semibold text-[#0F172A]">
                              EURC
                            </span>
                            <span className="jelly-badge-amber px-2 py-0.5 rounded-full text-[11px] font-semibold">
                              Quote
                            </span>
                          </div>
                          <p className="font-mono-num text-[12px] text-[#64748B] mt-0.5">
                            {status?.quote.eurcEstimatedRawUnits
                              ? `~${formatUnits(status.quote.eurcEstimatedRawUnits)} raw`
                              : "Fetching quote"}
                          </p>
                        </LiquidOptionTile>
                      </div>
                      <p className="text-[12px] font-mono-num text-[#64748B] mt-2">
                        {assetTab === "USDC"
                          ? `Raw ${formatUnits(status?.quote.rawFeeUnits ?? "2191")} USDC plus 2% FX buffer, floored at 0.005 USDC.`
                          : "Live Reflector EURC rate shown. EURC transfers are verified in Rust tests; live Testnet demo settles in Circle USDC."}
                      </p>
                    </div>

                    {/* Note input */}
                    <div>
                      <label
                        htmlFor="stamp-note"
                        className="block text-[12.5px] font-semibold text-[#334155] mb-1.5"
                      >
                        On-chain stamp note (max 9 chars)
                      </label>
                      <input
                        id="stamp-note"
                        type="text"
                        maxLength={9}
                        value={note}
                        onChange={(e) => setNote(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                        placeholder="stamp1"
                        className="liquid-subcard w-full min-h-[44px] px-4 rounded-2xl text-[14px] font-mono-num text-[#0F172A] outline-none"
                      />
                    </div>

                    {/* Smart Phase CTA */}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {!provisioned ? (
                        <JellyButton
                          variant="primary"
                          onClick={provisionAccount}
                          disabled={busyStep !== null}
                          className="w-full sm:w-auto"
                        >
                          {busyStep ? busyStep : "Create 0.00 XLM account"}
                          {busyStep ? null : <ArrowRight className="w-4 h-4" strokeWidth={2} />}
                        </JellyButton>
                      ) : (
                        <>
                          <JellyButton
                            variant="primary"
                            onClick={payFeeCold}
                            disabled={busyStep !== null}
                            className="flex-1 sm:flex-initial"
                          >
                            {busyStep ? busyStep : "Pay fee in USDC (0 XLM)"}
                            {busyStep ? null : <ArrowRight className="w-4 h-4" strokeWidth={2} />}
                          </JellyButton>
                          <JellyButton
                            variant="glass"
                            onClick={wipeKey}
                            disabled={busyStep !== null}
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                            Wipe key
                          </JellyButton>
                        </>
                      )}
                    </div>

                    <p className="text-[12px] text-[#64748B] leading-relaxed">
                      Testnet only. Each session drips 0.02 real Circle USDC and recycles the 0.005
                      USDC fee back to the relayer treasury.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="liquid-subcard p-4 flex items-start gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] inline-flex items-center justify-center shrink-0">
                        <Wallet className="w-4 h-4" strokeWidth={1.75} />
                      </span>
                      <p className="text-[13.5px] text-[#475569] leading-relaxed">
                        Connect Varial (formerly Freighter) to sign a relay_with_fee entry directly.
                        Classic G... accounts require Stellar&apos;s 1.5 XLM reserve and Testnet
                        USDC.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {!walletAddr ? (
                        <JellyButton variant="primary" onClick={connectVarialWallet}>
                          Connect Varial wallet
                          <ArrowRight className="w-4 h-4" strokeWidth={2} />
                        </JellyButton>
                      ) : (
                        <>
                          <JellyButton
                            variant="primary"
                            onClick={payFeeWithWallet}
                            disabled={busyStep !== null}
                          >
                            {busyStep ? busyStep : "Sign and pay fee in USDC"}
                          </JellyButton>
                          <JellyButton variant="glass" onClick={() => setWalletAddr(null)}>
                            Disconnect
                          </JellyButton>
                        </>
                      )}
                    </div>
                    {walletAddr ? (
                      <p className="font-mono-num text-[12px] break-key text-[#475569]">
                        Connected: {walletAddr}
                      </p>
                    ) : null}
                  </div>
                )}

                <AnimatePresence>
                  {errorMsg ? (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={JELLY_GENTLE}
                      role="alert"
                      className="rounded-2xl px-4 py-3 text-[13px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] break-key"
                    >
                      {errorMsg}
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Live CAP-84 tenant budget bar */}
                <div className="liquid-subcard p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                      <ShieldCheck className="w-4 h-4 text-[#0D9488]" strokeWidth={1.75} />
                      Tenant #1 daily budget (CAP-84 W...)
                    </span>
                    <span className="font-mono-num font-semibold text-[#334155]">
                      {status
                        ? `${formatUnits(status.tenant.daySpentUnits)} / ${formatUnits(status.tenant.dailyCapUnits)} USDC`
                        : "Loading"}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#DCE7F5] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#0D9488]"
                      initial={false}
                      animate={{ width: `${tenantSpentPct}%` }}
                      transition={JELLY_GENTLE}
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[12px] font-mono-num text-[#64748B]">
                    <span>
                      Treasury: {status ? formatUnits(status.treasury.circleUsdcUnits) : "-"} USDC (
                      {status?.treasury.sessionsRemaining ?? "-"} drips)
                    </span>
                    <span>
                      Oracle age: {status?.oracle.ageSecs ?? "-"}s /{" "}
                      {PROTOCOL_PARAMS.maxOracleAgeSecs}s
                    </span>
                  </div>
                </div>
              </LiquidCard>

              {/* Right: Signature Dark Obsidian Focal Plate */}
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

          <FlowDiagram />
          <ProofLab activeAccountId={provisioned?.accountId ?? walletAddr} />
          <IntegrateBand />
        </main>

        <footer className="max-w-[1160px] mx-auto w-full px-4 sm:px-6 pb-28 md:pb-10 pt-6 border-t border-[#CBD5E1]/70">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[#64748B]">
            <p>
              Tollbox. MIT / Apache-2.0 open source on Stellar Testnet Protocol 30 for Stellar
              Hacks: Full Orbit.
            </p>
            <p className="font-mono-num break-key">
              Paymaster {CONTRACTS.tollboxPaymaster.slice(0, 10)}...
              {CONTRACTS.tollboxPaymaster.slice(-6)}
            </p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
