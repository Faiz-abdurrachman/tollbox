"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Keypair } from "@stellar/stellar-sdk";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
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
import {
  createPasskeySigner,
  isPasskeySupported,
  signWithPasskey,
} from "@/lib/webauthn";
import { FlowDiagram } from "./FlowDiagram";
import { IntegrateBand } from "./IntegrateBand";
import { ProofLab } from "./ProofLab";
import { LiveReceipt, ReceiptCard } from "./ReceiptCard";
import { SiteFooter } from "./SiteFooter";
import { type AppView, FloatingDynamicDock } from "./glass/FloatingDockNavbar";
import {
  JellyButton,
  LiquidBackdrop,
  LiquidCard,
  LiquidTabBar,
} from "./glass/LiquidPrimitives";
import { JELLY_GENTLE } from "./glass/jelly";

type Mode = "cold" | "wallet";
type Scheme = "ed25519" | "mldsa65" | "passkey";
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
  credentialId?: Uint8Array;
}

const VIEW_TABS = [
  { id: "counter" as const, label: "Counter" },
  { id: "proof-lab" as const, label: "Proof Lab" },
  { id: "audit" as const, label: "Audit" },
];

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
  const router = useRouter();
  const [view, setView] = useState<AppView>("counter");
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [mode, setMode] = useState<Mode>("cold");
  const [scheme, setScheme] = useState<Scheme>("ed25519");
  const [assetTab, setAssetTab] = useState<AssetTab>("USDC");
  const [note, setNote] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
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
      // keep existing status readout if RPC briefly stalls
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "proof-lab" || tab === "audit" || tab === "counter") {
      setView(tab);
    }
    const modeParam = params.get("mode");
    if (modeParam === "wallet" || modeParam === "cold") {
      setMode(modeParam);
    }
    const signerParam = params.get("signer");
    if (signerParam === "ed25519" || signerParam === "mldsa65" || signerParam === "passkey") {
      setMode("cold");
      setScheme(signerParam);
    }
  }, [refreshStatus]);

  function handleViewChange(next: AppView) {
    setView(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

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

  function handleQuickConnect(choice: "demo" | "passkey" | "wallet") {
    setView("counter");
    setErrorMsg(null);
    if (choice === "wallet") {
      setMode("wallet");
    } else if (choice === "passkey") {
      setMode("cold");
      if (scheme !== "passkey") {
        wipeKey();
        setScheme("passkey");
      }
    } else {
      setMode("cold");
      if (scheme === "passkey") {
        wipeKey();
        setScheme("ed25519");
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function provisionAccount() {
    const myReq = ++reqIdRef.current;
    setErrorMsg(null);
    setReceipt(null);
    setBusyStep("Creating key...");

    try {
      let signer: EphemeralSigner;
      if (scheme === "mldsa65") {
        const kp = ml_dsa65.keygen();
        signer = {
          scheme: "mldsa65",
          publicKeyHex: bytesToHex(kp.publicKey),
          pqSecret: kp.secretKey,
        };
      } else if (scheme === "passkey") {
        if (!isPasskeySupported()) {
          throw new Error(
            "Passkeys are unavailable on this browser. Try Ed25519 or ML-DSA-65.",
          );
        }
        setBusyStep("Waiting for passkey...");
        const cred = await createPasskeySigner();
        if (myReq !== reqIdRef.current) return;
        signer = {
          scheme: "passkey",
          publicKeyHex: cred.publicKeyHex,
          credentialId: cred.credentialId,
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

      setBusyStep("Deploying account...");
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
        throw new Error(deployJson.error || "Deploy failed. Try again.");
      }

      setBusyStep("Adding 0.02 USDC...");
      const dripRes = await fetch("/api/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: "drip", accountId: deployJson.accountId }),
      });
      const dripJson = await dripRes.json();
      if (myReq !== reqIdRef.current) return;
      if (!dripRes.ok) {
        throw new Error(dripJson.error || "USDC drip failed. Try again.");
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
        setErrorMsg(err instanceof Error ? err.message : "Setup failed. Try again.");
      }
    } finally {
      if (myReq === reqIdRef.current) setBusyStep(null);
    }
  }

  async function payFeeCold() {
    const signer = signerRef.current;
    if (!provisioned || !signer) {
      setErrorMsg("Create a demo account first.");
      return;
    }
    const myReq = ++reqIdRef.current;
    setErrorMsg(null);
    setBusyStep("Simulating fee...");

    try {
      const prepRes = await fetch("/api/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: provisioned.accountId, note: note || "stamp1" }),
      });
      const prep = await prepRes.json();
      if (myReq !== reqIdRef.current) return;
      if (!prepRes.ok) {
        throw new Error(prep.error || "Prepare failed. Try again.");
      }
      if (!Array.isArray(prep.authPayloads) || prep.authPayloads.length === 0) {
        throw new Error("Simulation returned zero auth payloads.");
      }

      setBusyStep(
        signer.scheme === "passkey" ? "Confirm passkey..." : "Signing locally...",
      );
      const ctxBytes = new TextEncoder().encode(MLDSA_CONTEXT);
      const signedAuths: Array<
        | {
            entryBase64: string;
            expirationLedger: number;
            scheme: "mldsa65" | "ed25519";
            signatureHex: string;
          }
        | {
            entryBase64: string;
            expirationLedger: number;
            scheme: "passkey";
            authenticatorDataHex: string;
            clientDataJsonHex: string;
            signatureHex: string;
          }
      > = [];

      for (const item of prep.authPayloads as Array<{
        entryBase64: string;
        payloadHex: string;
      }>) {
        const payloadBytes = hexToBytes(item.payloadHex);
        if (signer.scheme === "mldsa65" && signer.pqSecret) {
          const sig = ml_dsa65.sign(payloadBytes, signer.pqSecret, { context: ctxBytes });
          signedAuths.push({
            entryBase64: item.entryBase64,
            expirationLedger: prep.expirationLedger,
            scheme: "mldsa65",
            signatureHex: bytesToHex(sig),
          });
        } else if (signer.scheme === "passkey") {
          if (!signer.credentialId) {
            throw new Error("Passkey credential missing. Create a new passkey account.");
          }
          const assertion = await signWithPasskey(signer.credentialId, payloadBytes);
          if (myReq !== reqIdRef.current) return;
          signedAuths.push({
            entryBase64: item.entryBase64,
            expirationLedger: prep.expirationLedger,
            scheme: "passkey",
            authenticatorDataHex: assertion.authenticatorDataHex,
            clientDataJsonHex: assertion.clientDataJsonHex,
            signatureHex: assertion.signatureHex,
          });
        } else {
          if (!signer.edKp) throw new Error("Ed25519 signer missing.");
          const sig = signer.edKp.sign(Buffer.from(payloadBytes));
          signedAuths.push({
            entryBase64: item.entryBase64,
            expirationLedger: prep.expirationLedger,
            scheme: "ed25519",
            signatureHex: bytesToHex(new Uint8Array(sig)),
          });
        }
      }

      setBusyStep("Settling on Testnet...");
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
        throw new Error(relayJson.error || "Relay failed. Try again.");
      }

      setProvisioned((prev) =>
        prev ? { ...prev, usdcUnits: relayJson.usdcAfterUnits } : prev,
      );
      setReceipt({
        status: "CLEARED",
        hash: relayJson.hash,
        explorerUrl: relayJson.explorerUrl,
        ledger: relayJson.ledger,
        scheme:
          signer.scheme === "mldsa65"
            ? "ML-DSA-65"
            : signer.scheme === "passkey"
              ? "Passkey"
              : "Ed25519",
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
        setErrorMsg(err instanceof Error ? err.message : "Payment failed. Try again.");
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
        throw new Error("Varial extension not found. Use Demo mode to try without a wallet.");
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
    setBusyStep("Preparing wallet prompt...");
    try {
      const varial = await import("@stellar/varial-sdk");
      const prepRes = await fetch("/api/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: walletAddr, note: note || "stamp1" }),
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
          throw new Error(res.error?.message || "Signing cancelled.");
        }
        signedAuths.push({
          entryBase64: item.entryBase64,
          expirationLedger: prep.expirationLedger,
          scheme: "wallet" as const,
          signedAuthEntryBase64: res.signedAuthEntry,
        });
      }

      setBusyStep("Settling on Testnet...");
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
        <span className="font-semibold text-[#0F172A]">Stellar Testnet</span>
        <span className="jelly-badge-mint px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
          Protocol {status?.protocolVersion ?? 30}
        </span>
      </div>
      <div className="space-y-1.5 text-[#475569]">
        <div className="flex justify-between gap-2">
          <span>Ledger</span>
          <span className="font-mono-num font-semibold text-[#0F172A]">
            {status ? status.ledger.toLocaleString("en-US") : "Loading"}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Oracle age</span>
          <span className="font-mono-num font-semibold text-[#0F172A]">
            {status?.oracle.ageSecs ?? "-"}s / {PROTOCOL_PARAMS.maxOracleAgeSecs}s
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Demo pool</span>
          <span className="font-mono-num font-semibold text-[#0B746A]">
            {status ? `${formatUnits(status.treasury.circleUsdcUnits)} USDC` : "Loading"}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Paymaster</span>
          <span className="font-mono-num text-[#0F172A]">
            {CONTRACTS.tollboxPaymaster.slice(0, 6)}...{CONTRACTS.tollboxPaymaster.slice(-4)}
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
          tabs={VIEW_TABS}
          activeTab={view}
          onTabChange={handleViewChange}
          onBrandClick={() => router.push("/")}
          statusLabel={status ? `Live · P${status.protocolVersion}` : "Testnet"}
          statusDotColor={status?.treasury.lowBalance ? "#D97706" : "#0D9488"}
          statusPopoverContent={statusPopover}
          connectedLabel={
            provisioned
              ? `${provisioned.accountId.slice(0, 4)}...${provisioned.accountId.slice(-4)}`
              : walletAddr
                ? `${walletAddr.slice(0, 4)}...${walletAddr.slice(-4)}`
                : null
          }
          onQuickConnect={handleQuickConnect}
        />

        <div className="h-[78px] sm:h-[88px] shrink-0" aria-hidden="true" />

        <main className="max-w-[1080px] mx-auto px-4 sm:px-6 flex-1 w-full pb-28 md:pb-12">
          <AnimatePresence mode="wait">
            {view === "counter" ? (
              <motion.section
                key="counter"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="space-y-7 pt-2 sm:pt-4"
              >
                <div className="max-w-2xl">
                  <h1 className="text-[36px] sm:text-[50px] font-bold tracking-[-0.048em] leading-[1.03] text-[#0A0A0A]">
                    Pay Stellar fees in USDC.
                  </h1>
                  <p className="text-[15.5px] sm:text-[17px] text-[#525252] mt-2 font-medium">
                    Real Testnet. Zero XLM.
                  </p>
                </div>

                {status?.treasury.lowBalance ? (
                  <div className="rounded-[12px] px-4 py-3 text-[13px] flex items-center gap-2 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]">
                    <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>
                      Demo USDC pool is low ({formatUnits(status.treasury.circleUsdcUnits)} left).
                      Past proofs live in Audit.
                    </span>
                  </div>
                ) : null}

                {/* Primary 2-card workspace */}
                <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr] items-start">
                  <LiquidCard className="p-5 sm:p-6" innerClassName="space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <LiquidTabBar
                        tabs={[
                          { id: "cold", label: "Demo account" },
                          { id: "wallet", label: "Connect wallet" },
                        ]}
                        activeId={mode}
                        onChange={(next) => {
                          setMode(next);
                          setErrorMsg(null);
                        }}
                        layoutId="entryModeBubble"
                      />
                      <span className="font-mono-num text-[12px] font-semibold text-[#525252]">
                        0.00 XLM
                      </span>
                    </div>

                    {mode === "cold" ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <span className="text-[12px] font-semibold text-[#525252]">
                            Account signer
                          </span>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => handleSchemeChange("ed25519")}
                              className={`text-left rounded-[11px] px-2.5 sm:px-3.5 py-2.5 sm:py-3 border transition-colors cursor-pointer min-w-0 ${
                                scheme === "ed25519"
                                  ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0A0A]"
                                  : "bg-[#F7F7F7] border-[#E5E5E5] hover:border-[#D4D4D4] text-[#0A0A0A]"
                              }`}
                            >
                              <p className="text-[12.5px] sm:text-[13.5px] font-bold tracking-[-0.015em] whitespace-nowrap">
                                Ed25519
                              </p>
                              <p className="text-[10.5px] sm:text-[11.5px] text-[#525252] mt-0.5 whitespace-nowrap">
                                Standard
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSchemeChange("mldsa65")}
                              className={`text-left rounded-[11px] px-2.5 sm:px-3.5 py-2.5 sm:py-3 border transition-colors cursor-pointer min-w-0 ${
                                scheme === "mldsa65"
                                  ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0A0A]"
                                  : "bg-[#F7F7F7] border-[#E5E5E5] hover:border-[#D4D4D4] text-[#0A0A0A]"
                              }`}
                            >
                              <p className="text-[12.5px] sm:text-[13.5px] font-bold tracking-[-0.015em] whitespace-nowrap">
                                ML-DSA-65
                              </p>
                              <p className="text-[10.5px] sm:text-[11.5px] text-[#525252] mt-0.5 whitespace-nowrap">
                                CAP-87 PQ
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSchemeChange("passkey")}
                              className={`text-left rounded-[11px] px-2.5 sm:px-3.5 py-2.5 sm:py-3 border transition-colors cursor-pointer min-w-0 ${
                                scheme === "passkey"
                                  ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0A0A]"
                                  : "bg-[#F7F7F7] border-[#E5E5E5] hover:border-[#D4D4D4] text-[#0A0A0A]"
                              }`}
                            >
                              <p className="text-[12.5px] sm:text-[13.5px] font-bold tracking-[-0.015em] whitespace-nowrap">
                                Passkey
                              </p>
                              <p className="text-[10.5px] sm:text-[11.5px] text-[#525252] mt-0.5 whitespace-nowrap">
                                P-256 device
                              </p>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="text-[12px] font-semibold text-[#525252]">
                            Fee asset
                          </span>
                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setAssetTab("USDC")}
                              className={`text-left rounded-[11px] px-3.5 py-3 border transition-colors cursor-pointer ${
                                assetTab === "USDC"
                                  ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0A0A]"
                                  : "bg-[#F7F7F7] border-[#E5E5E5] hover:border-[#D4D4D4] text-[#0A0A0A]"
                              }`}
                            >
                              <p className="text-[13.5px] font-bold tracking-[-0.015em]">USDC</p>
                              <p className="text-[11.5px] text-[#525252] mt-0.5">
                                Real Circle Testnet
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => setAssetTab("EURC")}
                              className={`text-left rounded-[11px] px-3.5 py-3 border transition-colors cursor-pointer ${
                                assetTab === "EURC"
                                  ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0A0A]"
                                  : "bg-[#F7F7F7] border-[#E5E5E5] hover:border-[#D4D4D4] text-[#0A0A0A]"
                              }`}
                            >
                              <p className="text-[13.5px] font-bold tracking-[-0.015em]">EURC</p>
                              <p className="text-[11.5px] text-[#525252] mt-0.5">
                                Live oracle quote
                              </p>
                            </button>
                          </div>
                        </div>

                        {assetTab === "EURC" ? (
                          <p className="text-[12.5px] font-mono-num text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-[10px] px-3.5 py-2">
                            Live quote ~
                            {status?.quote.eurcEstimatedRawUnits
                              ? formatUnits(status.quote.eurcEstimatedRawUnits)
                              : "-"}{" "}
                            EURC. Demo settles in Circle USDC.
                          </p>
                        ) : null}

                        <input
                          id="stamp-note"
                          aria-label="Optional note"
                          type="text"
                          maxLength={9}
                          value={note}
                          onChange={(e) => setNote(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                          placeholder="Optional on-chain memo (max 9 chars)"
                          className="liquid-subcard w-full min-h-[44px] px-4 rounded-[10px] text-[14px] text-[#0A0A0A] placeholder:text-[#737373] outline-none"
                        />

                        <div className="flex items-center gap-2 text-[11.5px] font-semibold">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 border ${
                              !provisioned
                                ? "bg-[#EFF6FF] border-[#0B5290] text-[#0B5290]"
                                : "bg-[#E8F8EE] border-[#BBF7D0] text-[#15803D]"
                            }`}
                          >
                            <span>1</span>
                            <span>{scheme === "passkey" ? "Passkey + 0.02 USDC" : "Key + 0.02 USDC"}</span>
                          </span>
                          <span className="text-[#A3A3A3]" aria-hidden="true">→</span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 border ${
                              provisioned
                                ? "bg-[#EFF6FF] border-[#0B5290] text-[#0B5290]"
                                : "bg-[#F7F7F7] border-[#E5E5E5] text-[#737373]"
                            }`}
                          >
                            <span>2</span>
                            <span>Sign + Pay</span>
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            {!provisioned ? (
                              <JellyButton
                                variant="primary"
                                onClick={provisionAccount}
                                disabled={busyStep !== null}
                                className="w-full py-3"
                              >
                                {busyStep ? busyStep : "Create free demo account"}
                                {busyStep ? null : (
                                  <span className="w-6 h-6 rounded-[6px] bg-[#F4CE49] text-[#0A0A0A] inline-flex items-center justify-center ml-0.5">
                                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                                  </span>
                                )}
                              </JellyButton>
                            ) : (
                              <>
                                <JellyButton
                                  variant="dark"
                                  onClick={payFeeCold}
                                  disabled={busyStep !== null}
                                  className="flex-1 py-3"
                                >
                                  {busyStep
                                    ? busyStep
                                    : `Pay ${formatUnits(status?.quote.finalFeeUnits ?? String(PROTOCOL_PARAMS.minFeeUsdcUnits))} USDC`}
                                  {busyStep ? null : (
                                    <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                                  )}
                                </JellyButton>
                                <JellyButton
                                  variant="glass"
                                  onClick={wipeKey}
                                  disabled={busyStep !== null}
                                  aria-label="Wipe browser key"
                                >
                                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                                </JellyButton>
                              </>
                            )}
                          </div>
                          <p className="text-[11.5px] text-[#737373] text-center">
                            No login. Local keys.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="liquid-subcard p-4 flex items-center gap-3">
                          <Wallet className="w-4 h-4 text-[#0B5290] shrink-0" strokeWidth={1.85} />
                          <p className="text-[13.5px] font-medium text-[#525252]">
                            Varial · 1.5 XLM G...
                          </p>
                        </div>
                        {!walletAddr ? (
                          <JellyButton
                            variant="primary"
                            onClick={connectVarialWallet}
                            className="w-full py-3"
                          >
                            Connect Varial wallet
                            <ArrowRight className="w-4 h-4" strokeWidth={2} />
                          </JellyButton>
                        ) : (
                          <div className="flex gap-2.5">
                            <JellyButton
                              variant="dark"
                              onClick={payFeeWithWallet}
                              disabled={busyStep !== null}
                              className="flex-1 py-3"
                            >
                              {busyStep ? busyStep : "Sign and pay in USDC"}
                            </JellyButton>
                            <JellyButton variant="glass" onClick={() => setWalletAddr(null)}>
                              Disconnect
                            </JellyButton>
                          </div>
                        )}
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
                          className="rounded-[10px] px-4 py-3 text-[13px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] break-key"
                        >
                          {errorMsg}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    {/* Progressive-disclosure drawer for technical & budget telemetry */}
                    <div className="border-t border-[#E5E5E5] pt-3">
                      <button
                        type="button"
                        onClick={() => setDetailsOpen((v) => !v)}
                        aria-expanded={detailsOpen}
                        className="w-full flex items-center justify-between text-[13px] font-medium text-[#525252] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[#15803D]" strokeWidth={1.85} />
                          Session &amp; budget details
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            detailsOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {detailsOpen ? (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={JELLY_GENTLE}
                            className="overflow-hidden"
                          >
                            <div className="pt-3.5 space-y-2.5 text-[12.5px] text-[#525252]">
                              <div className="flex justify-between gap-2">
                                <span>Signer mode</span>
                                <span className="font-mono-num font-semibold text-[#0A0A0A]">
                                  {scheme === "mldsa65"
                                    ? "ML-DSA-65 (CAP-87)"
                                    : scheme === "passkey"
                                      ? "Passkey (P-256)"
                                      : "Ed25519"}
                                </span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span>Tenant #1 daily cap</span>
                                <span className="font-mono-num font-semibold text-[#0A0A0A]">
                                  {status
                                    ? `${formatUnits(status.tenant.daySpentUnits)} / ${formatUnits(status.tenant.dailyCapUnits)} USDC`
                                    : "-"}
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#E5E5E5] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#0B5290]"
                                  style={{ width: `${tenantSpentPct}%` }}
                                />
                              </div>
                              <p className="text-[12px] text-[#737373]">
                                Browser or device-bound keys only. Drips 0.02 Circle USDC and
                                recycles 0.005 USDC back to the Testnet treasury.
                              </p>
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  </LiquidCard>

                  <ReceiptCard
                    receipt={receipt}
                    provisionedAccount={provisioned}
                    xlmUsd={status?.oracle.xlm?.usd ?? null}
                    eurcUsd={status?.oracle.eurc?.usd ?? null}
                    activeQuoteUnits={
                      status?.quote.finalFeeUnits ?? String(PROTOCOL_PARAMS.minFeeUsdcUnits)
                    }
                  />
                </div>

                <FlowDiagram />
              </motion.section>
            ) : view === "proof-lab" ? (
              <motion.div
                key="proof-lab"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
              >
                <ProofLab activeAccountId={provisioned?.accountId ?? walletAddr} />
              </motion.div>
            ) : (
              <motion.div
                key="audit"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
              >
                <IntegrateBand />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <div className="bg-[#0A0A0A] pb-20 md:pb-0">
          <SiteFooter compact />
        </div>
      </div>
    </MotionConfig>
  );
}
