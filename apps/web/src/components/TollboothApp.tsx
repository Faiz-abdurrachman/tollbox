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
  Fingerprint,
  KeyRound,
  Loader2,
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
import { ConnectModal, type ConnectChoice } from "./ConnectModal";
import { FlowDiagram } from "./FlowDiagram";
import { IntegrateBand } from "./IntegrateBand";
import { LiveProgressPanel, type LiveProgressState } from "./LiveProgressPanel";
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
  const [connectOpen, setConnectOpen] = useState(false);
  const [busyStep, setBusyStep] = useState<string | null>(null);
  const [liveProgress, setLiveProgress] = useState<LiveProgressState | null>(null);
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

  function handleConnectChoice(choice: ConnectChoice) {
    setView("counter");
    setErrorMsg(null);
    if (choice === "wallet") {
      setMode("wallet");
    } else {
      setMode("cold");
      if (scheme !== choice) {
        wipeKey();
        setScheme(choice);
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function provisionAccount() {
    const myReq = ++reqIdRef.current;
    setErrorMsg(null);
    setReceipt(null);

    const steps = [
      {
        id: "key",
        label:
          scheme === "passkey"
            ? "Confirming device Passkey"
            : scheme === "mldsa65"
              ? "Generating ML-DSA-65 keypair"
              : "Generating local Ed25519 key",
        detail: scheme === "passkey" ? "WebAuthn P-256" : "Browser memory only",
      },
      {
        id: "deploy",
        label: "Deploying 0.00 XLM smart account",
        detail: "Stellar Testnet · CAP-71",
      },
      {
        id: "drip",
        label: "Dripping 0.02 Circle USDC",
        detail: "Real Testnet SAC",
      },
    ] as const;

    setBusyStep(scheme === "passkey" ? "Confirm Passkey (1/3)..." : "Generating key (1/3)...");
    setLiveProgress({ title: "Creating zero-XLM account", steps, activeIndex: 0 });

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

      setBusyStep("Deploying account (2/3)...");
      setLiveProgress({ title: "Creating zero-XLM account", steps, activeIndex: 1 });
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

      setBusyStep("Dripping 0.02 USDC (3/3)...");
      setLiveProgress({ title: "Creating zero-XLM account", steps, activeIndex: 2 });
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
      if (myReq === reqIdRef.current) {
        setBusyStep(null);
        setLiveProgress(null);
      }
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

    const steps = [
      {
        id: "sim",
        label: "Quoting Reflector & simulating",
        detail: "2-pass Soroban preflight",
      },
      {
        id: "sign",
        label:
          signer.scheme === "passkey"
            ? "Confirming Face ID / Touch ID"
            : "Signing auth entry locally",
        detail: signer.scheme === "passkey" ? "WebAuthn P-256" : "Zero server custody",
      },
      {
        id: "relay",
        label: "Settling on Stellar Testnet",
        detail: "Atomic USDC fee + Nonce + 1",
      },
    ] as const;

    setBusyStep("Simulating fee (1/3)...");
    setLiveProgress({ title: "Settling zero-XLM payment", steps, activeIndex: 0 });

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
        signer.scheme === "passkey" ? "Confirm passkey (2/3)..." : "Signing locally (2/3)...",
      );
      setLiveProgress({ title: "Settling zero-XLM payment", steps, activeIndex: 1 });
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

      setBusyStep("Settling on Testnet (3/3)...");
      setLiveProgress({ title: "Settling zero-XLM payment", steps, activeIndex: 2 });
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
      if (myReq === reqIdRef.current) {
        setBusyStep(null);
        setLiveProgress(null);
      }
    }
  }

  async function connectVarialWallet() {
    setErrorMsg(null);
    const steps = [
      { id: "ext", label: "Checking Varial extension", detail: "Browser wallet" },
      { id: "perm", label: "Approve access in Varial", detail: "Public key only" },
    ] as const;
    setBusyStep("Connecting wallet...");
    setLiveProgress({ title: "Connecting Varial wallet", steps, activeIndex: 0 });
    try {
      const varial = await import("@stellar/varial-sdk");
      const conn = await varial.isConnected();
      if (!conn.isConnected) {
        throw new Error("Varial extension not found. Use Demo mode to try without a wallet.");
      }
      setLiveProgress({ title: "Connecting Varial wallet", steps, activeIndex: 1 });
      const access = await varial.requestAccess();
      if (access.error) {
        throw new Error(access.error.message || "Wallet access denied.");
      }
      setWalletAddr(access.address);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Wallet connection failed.");
    } finally {
      setBusyStep(null);
      setLiveProgress(null);
    }
  }

  async function payFeeWithWallet() {
    if (!walletAddr) return;
    setErrorMsg(null);
    const steps = [
      { id: "prep", label: "Preparing auth entry", detail: "Live Reflector quote" },
      { id: "sign", label: "Approve signature in Varial", detail: "Extension prompt" },
      { id: "relay", label: "Settling on Stellar Testnet", detail: "Atomic USDC fee" },
    ] as const;
    setBusyStep("Preparing prompt (1/3)...");
    setLiveProgress({ title: "Settling via Varial wallet", steps, activeIndex: 0 });
    try {
      const varial = await import("@stellar/varial-sdk");
      const prepRes = await fetch("/api/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: walletAddr, note: note || "stamp1" }),
      });
      const prep = await prepRes.json();
      if (!prepRes.ok) throw new Error(prep.error || "Prepare failed.");

      setBusyStep("Approve in Varial (2/3)...");
      setLiveProgress({ title: "Settling via Varial wallet", steps, activeIndex: 1 });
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

      setBusyStep("Settling on Testnet (3/3)...");
      setLiveProgress({ title: "Settling via Varial wallet", steps, activeIndex: 2 });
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
      setLiveProgress(null);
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
          statusDotColor={status?.treasury.lowBalance ? "#D97706" : "#15803D"}
          statusPopoverContent={statusPopover}
          connectedLabel={
            provisioned
              ? `${provisioned.accountId.slice(0, 4)}...${provisioned.accountId.slice(-4)}`
              : walletAddr
                ? `${walletAddr.slice(0, 4)}...${walletAddr.slice(-4)}`
                : null
          }
          onOpenConnect={() => setConnectOpen(true)}
        />

        <div className="h-[80px] sm:h-[90px] shrink-0" aria-hidden="true" />

        <main className="max-w-[1080px] mx-auto px-4 sm:px-6 flex-1 w-full pb-28 md:pb-14">
          <AnimatePresence mode="wait">
            {view === "counter" ? (
              <motion.section
                key="counter"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="space-y-8 pt-2 sm:pt-4"
              >
                <div className="max-w-2xl">
                  <h1 className="display-tight text-[32px] sm:text-[48px] font-bold leading-[1.06] text-[#0A0B0E]">
                    Pay Stellar fees in USDC.
                  </h1>
                  <p className="text-[14.5px] sm:text-[17px] text-[#52525B] mt-2 leading-[1.5]">
                    <span className="sm:hidden">Real Stellar Testnet · 0.00 XLM.</span>
                    <span className="hidden sm:inline">
                      Create a zero-XLM smart account in your browser and settle a live Testnet transaction in Circle USDC.
                    </span>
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

                {/* Primary 2-column Counter + Live Perforated Receipt */}
                <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr] items-start">
                  <LiquidCard className="p-5 sm:p-7" innerClassName="space-y-4 sm:space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <LiquidTabBar
                        tabs={[
                          { id: "cold", label: "Demo account" },
                          { id: "wallet", label: "Varial wallet" },
                        ]}
                        activeId={mode}
                        onChange={(next) => {
                          setMode(next);
                          setErrorMsg(null);
                        }}
                        layoutId="entryModeBubble"
                      />
                      <span className="font-mono-code text-[11.5px] sm:text-[12px] font-semibold text-[#15803D] bg-[#E8F8EE] px-2.5 py-1 rounded-full shrink-0">
                        {mode === "cold" ? "0.00 XLM" : "1.5 XLM G..."}
                      </span>
                    </div>

                    {mode === "cold" ? (
                      <div className="space-y-4 sm:space-y-5">
                        <div className="space-y-2">
                          <span className="text-[12px] sm:text-[12.5px] font-semibold text-[#52525B]">
                            Account signer
                          </span>
                          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                            {(
                              [
                                {
                                  id: "ed25519" as const,
                                  title: "Ed25519",
                                  sub: "Standard",
                                  icon: KeyRound,
                                },
                                {
                                  id: "passkey" as const,
                                  title: "Passkey",
                                  sub: "P-256 device",
                                  icon: Fingerprint,
                                },
                                {
                                  id: "mldsa65" as const,
                                  title: "ML-DSA-65",
                                  sub: "CAP-87 PQ",
                                  icon: ShieldCheck,
                                },
                              ] as const
                            ).map((item) => {
                              const Icon = item.icon;
                              const active = scheme === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleSchemeChange(item.id)}
                                  disabled={busyStep !== null}
                                  className={`text-left rounded-[12px] px-2.5 sm:px-3.5 py-2.5 sm:py-3 border transition-colors cursor-pointer disabled:opacity-60 min-w-0 ${
                                    active
                                      ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0B0E]"
                                      : "bg-[#F5F5F7] border-[#E5E5E7] hover:border-[#D2D2D7] text-[#0A0B0E]"
                                  }`}
                                >
                                  <Icon
                                    className={`w-4 h-4 mb-1.5 sm:mb-2 ${
                                      active ? "text-[#0B5290]" : "text-[#71717A]"
                                    }`}
                                    strokeWidth={2}
                                  />
                                  <p className="text-[12px] sm:text-[13.5px] font-bold whitespace-nowrap">
                                    {item.title}
                                  </p>
                                  <p className="text-[10.5px] sm:text-[11.5px] text-[#71717A] mt-0.5 whitespace-nowrap">
                                    {item.sub}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="text-[12px] sm:text-[12.5px] font-semibold text-[#52525B]">
                            Fee asset
                          </span>
                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setAssetTab("USDC")}
                              disabled={busyStep !== null}
                              className={`text-left rounded-[12px] px-3.5 sm:px-4 py-2.5 sm:py-3 border transition-colors cursor-pointer disabled:opacity-60 ${
                                assetTab === "USDC"
                                  ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0B0E]"
                                  : "bg-[#F5F5F7] border-[#E5E5E7] hover:border-[#D2D2D7] text-[#0A0B0E]"
                              }`}
                            >
                              <p className="text-[13px] sm:text-[13.5px] font-bold">USDC</p>
                              <p className="text-[11px] sm:text-[11.5px] text-[#71717A] mt-0.5">
                                Circle Testnet
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => setAssetTab("EURC")}
                              disabled={busyStep !== null}
                              className={`text-left rounded-[12px] px-3.5 sm:px-4 py-2.5 sm:py-3 border transition-colors cursor-pointer disabled:opacity-60 ${
                                assetTab === "EURC"
                                  ? "bg-[#EFF6FF] border-[#0B5290] text-[#0A0B0E]"
                                  : "bg-[#F5F5F7] border-[#E5E5E7] hover:border-[#D2D2D7] text-[#0A0B0E]"
                              }`}
                            >
                              <p className="text-[13px] sm:text-[13.5px] font-bold">EURC</p>
                              <p className="text-[11px] sm:text-[11.5px] text-[#71717A] mt-0.5">
                                Live quote
                              </p>
                            </button>
                          </div>
                        </div>

                        {assetTab === "EURC" ? (
                          <p className="text-[12px] sm:text-[12.5px] font-mono-code text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-[11px] px-3.5 py-2.5">
                            Live quote ~
                            {status?.quote.eurcEstimatedRawUnits
                              ? formatUnits(status.quote.eurcEstimatedRawUnits)
                              : "-"}{" "}
                            EURC · settles in USDC.
                          </p>
                        ) : null}

                        <input
                          id="stamp-note"
                          aria-label="Optional note"
                          type="text"
                          maxLength={9}
                          value={note}
                          onChange={(e) => setNote(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                          placeholder="Optional memo (max 9 chars)"
                          className="liquid-subcard w-full min-h-[44px] sm:min-h-[46px] px-4 rounded-[11px] text-[14px] text-[#0A0B0E] placeholder:text-[#71717A] outline-none"
                        />

                        {/* Clean minimal 2-step progress rail */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11.5px] sm:text-[12px] font-medium">
                            <span
                              className={
                                !provisioned
                                  ? "text-[#0B5290] font-semibold"
                                  : "text-[#15803D] font-semibold"
                              }
                            >
                              1. {scheme === "passkey" ? "Passkey + 0.02 USDC" : "Key + 0.02 USDC"}
                            </span>
                            <span
                              className={
                                provisioned ? "text-[#0B5290] font-semibold" : "text-[#71717A]"
                              }
                            >
                              2. Sign &amp; pay
                            </span>
                          </div>
                          <div className="h-[3px] w-full rounded-full bg-[#ECECEF] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                provisioned ? "w-full bg-[#15803D]" : "w-1/2 bg-[#0B5290]"
                              }`}
                            />
                          </div>
                        </div>

                        <div className="space-y-2.5 pt-0.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            {!provisioned ? (
                              <JellyButton
                                variant="primary"
                                onClick={provisionAccount}
                                disabled={busyStep !== null}
                                className="w-full py-3.5"
                              >
                                {busyStep ? (
                                  <>
                                    <Loader2
                                      className="w-4 h-4 text-[#F4CE49] animate-spin shrink-0"
                                      strokeWidth={2.3}
                                    />
                                    <span>{busyStep}</span>
                                  </>
                                ) : (
                                  <>
                                    <span>Create free demo account</span>
                                    <span className="w-6 h-6 rounded-[6px] bg-[#F4CE49] text-[#0A0B0E] inline-flex items-center justify-center ml-0.5">
                                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                                    </span>
                                  </>
                                )}
                              </JellyButton>
                            ) : (
                              <>
                                <JellyButton
                                  variant="dark"
                                  onClick={payFeeCold}
                                  disabled={busyStep !== null}
                                  className="flex-1 py-3.5"
                                >
                                  {busyStep ? (
                                    <>
                                      <Loader2
                                        className="w-4 h-4 animate-spin shrink-0"
                                        strokeWidth={2.3}
                                      />
                                      <span>{busyStep}</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>
                                        Pay{" "}
                                        {formatUnits(
                                          status?.quote.finalFeeUnits ??
                                            String(PROTOCOL_PARAMS.minFeeUsdcUnits),
                                        )}{" "}
                                        USDC
                                      </span>
                                      <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                                    </>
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

                          {/* Rich real-time multi-stage loading telemetry */}
                          <LiveProgressPanel progress={liveProgress} tone="light" />

                          {!liveProgress ? (
                            <p className="text-[11.5px] text-[#71717A] text-center">
                              Local keys · Zero server custody.
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="liquid-subcard p-3.5 sm:p-4 flex items-center gap-3">
                          <Wallet className="w-4 h-4 text-[#0B5290] shrink-0" strokeWidth={1.85} />
                          <p className="text-[13px] sm:text-[13.5px] text-[#52525B]">
                            <span className="sm:hidden">Varial extension · 1.5 XLM G...</span>
                            <span className="hidden sm:inline">
                              Connect an existing Stellar Varial extension account (classic G... accounts keep Stellar&apos;s 1.5 XLM reserve).
                            </span>
                          </p>
                        </div>
                        {!walletAddr ? (
                          <JellyButton
                            variant="primary"
                            onClick={connectVarialWallet}
                            disabled={busyStep !== null}
                            className="w-full py-3.5"
                          >
                            {busyStep ? (
                              <>
                                <Loader2
                                  className="w-4 h-4 text-[#F4CE49] animate-spin shrink-0"
                                  strokeWidth={2.3}
                                />
                                <span>{busyStep}</span>
                              </>
                            ) : (
                              <>
                                <span>Connect Varial wallet</span>
                                <ArrowRight className="w-4 h-4" strokeWidth={2} />
                              </>
                            )}
                          </JellyButton>
                        ) : (
                          <div className="flex gap-2.5">
                            <JellyButton
                              variant="dark"
                              onClick={payFeeWithWallet}
                              disabled={busyStep !== null}
                              className="flex-1 py-3.5"
                            >
                              {busyStep ? (
                                <>
                                  <Loader2
                                    className="w-4 h-4 animate-spin shrink-0"
                                    strokeWidth={2.3}
                                  />
                                  <span>{busyStep}</span>
                                </>
                              ) : (
                                "Sign and pay in USDC"
                              )}
                            </JellyButton>
                            <JellyButton variant="glass" onClick={() => setWalletAddr(null)}>
                              Disconnect
                            </JellyButton>
                          </div>
                        )}
                        <LiveProgressPanel progress={liveProgress} tone="light" />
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
                          className="rounded-[11px] px-4 py-3 text-[13px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] break-key"
                        >
                          {errorMsg}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    {/* Progressive-disclosure drawer for technical & budget telemetry */}
                    <div className="border-t border-[#ECECEF] pt-3.5">
                      <button
                        type="button"
                        onClick={() => setDetailsOpen((v) => !v)}
                        aria-expanded={detailsOpen}
                        className="w-full flex items-center justify-between text-[13px] font-medium text-[#52525B] hover:text-[#0A0B0E] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[#15803D]" strokeWidth={1.85} />
                          Session &amp; tenant budget details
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
                            <div className="pt-3.5 space-y-2.5 text-[12.5px] text-[#52525B]">
                              <div className="flex justify-between gap-2">
                                <span>Signer mode</span>
                                <span className="font-mono-code font-semibold text-[#0A0B0E]">
                                  {scheme === "mldsa65"
                                    ? "ML-DSA-65 (CAP-87)"
                                    : scheme === "passkey"
                                      ? "Passkey (P-256)"
                                      : "Ed25519"}
                                </span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span>Tenant #1 daily cap</span>
                                <span className="font-mono-code font-semibold text-[#0A0B0E]">
                                  {status
                                    ? `${formatUnits(status.tenant.daySpentUnits)} / ${formatUnits(status.tenant.dailyCapUnits)} USDC`
                                    : "-"}
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#ECECEF] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#0B5290]"
                                  style={{ width: `${tenantSpentPct}%` }}
                                />
                              </div>
                              <p className="text-[12px] text-[#71717A] leading-relaxed">
                                Browser or device-bound keys only. Drips 0.02 real Circle USDC and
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
                    busyProgress={liveProgress}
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

        <div className="bg-[#0A0C10] pb-20 md:pb-0">
          <SiteFooter compact />
        </div>

        <ConnectModal
          open={connectOpen}
          onClose={() => setConnectOpen(false)}
          onSelect={handleConnectChoice}
        />
      </div>
    </MotionConfig>
  );
}
