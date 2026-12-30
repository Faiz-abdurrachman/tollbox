"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { AlertTriangle, Check } from "lucide-react";
import {
  CONTRACTS,
  MLDSA_CONTEXT,
  NETWORK_PASSPHRASE,
  PROTOCOL_PARAMS,
  formatUnits,
} from "@/lib/constants";
import {
  type AppMode,
  type EphemeralSigner,
  type FeeAsset,
  type ProvisionedAccount,
  type SignerScheme,
  type StatusPayload,
  generateLocalSigner,
  signLocalAuthPayloads,
} from "@/lib/tollbox-client";
import { ConnectModal, type ConnectChoice } from "./ConnectModal";
import { CounterPanel } from "./CounterPanel";
import { IntegrateBand } from "./IntegrateBand";
import type { LiveProgressState } from "./LiveProgressPanel";
import { ProofLab } from "./ProofLab";
import { type LiveReceipt, ReceiptCard } from "./ReceiptCard";
import { SiteFooter } from "./SiteFooter";
import { type AppView, FloatingDynamicDock } from "./glass/FloatingDockNavbar";
import { LiquidBackdrop } from "./glass/LiquidPrimitives";

const VIEW_TABS = [
  { id: "counter" as const, label: "Counter" },
  { id: "proof-lab" as const, label: "Proof Lab" },
  { id: "audit" as const, label: "Audit" },
];

export function TollboothApp() {
  const router = useRouter();
  const [view, setView] = useState<AppView>("counter");
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [mode, setMode] = useState<AppMode>("cold");
  const [scheme, setScheme] = useState<SignerScheme>("ed25519");
  const [assetTab, setAssetTab] = useState<FeeAsset>("USDC");
  const [note, setNote] = useState("");
  const [connectOpen, setConnectOpen] = useState(false);
  const [busyStep, setBusyStep] = useState<string | null>(null);
  const [liveProgress, setLiveProgress] = useState<LiveProgressState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const signerRef = useRef<EphemeralSigner | null>(null);
  const reqIdRef = useRef(0);

  const [provisioned, setProvisioned] = useState<ProvisionedAccount | null>(null);
  const [walletAddr, setWalletAddr] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<LiveReceipt | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as StatusPayload;
      setStatus(data);
    } catch {
      // Retain last verified status snapshot on transient RPC errors.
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
    reqIdRef.current += 1;
    if (signerRef.current?.pqSecret) {
      signerRef.current.pqSecret.fill(0);
    }
    signerRef.current = null;
    setProvisioned(null);
    setReceipt(null);
    setBusyStep(null);
    setLiveProgress(null);
    setErrorMsg(null);
  }

  function handleSchemeChange(next: SignerScheme) {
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
      const signer = await generateLocalSigner(scheme);
      if (myReq !== reqIdRef.current) return;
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
      setErrorMsg("Create a free demo account first.");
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
      const signedAuths = await signLocalAuthPayloads(
        signer,
        prep.authPayloads,
        prep.expirationLedger,
        () => myReq !== reqIdRef.current,
      );
      if (myReq !== reqIdRef.current) return;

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
    const myReq = ++reqIdRef.current;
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
      if (myReq !== reqIdRef.current) return;
      if (!conn.isConnected) {
        throw new Error("Varial extension not found. Switch to Free demo to try without a wallet.");
      }
      setLiveProgress({ title: "Connecting Varial wallet", steps, activeIndex: 1 });
      const access = await varial.requestAccess();
      if (myReq !== reqIdRef.current) return;
      if (access.error) {
        throw new Error(access.error.message || "Wallet access denied.");
      }
      setWalletAddr(access.address);
    } catch (err) {
      if (myReq === reqIdRef.current) {
        setErrorMsg(err instanceof Error ? err.message : "Wallet connection failed.");
      }
    } finally {
      if (myReq === reqIdRef.current) {
        setBusyStep(null);
        setLiveProgress(null);
      }
    }
  }

  async function payFeeWithWallet() {
    if (!walletAddr) return;
    const myReq = ++reqIdRef.current;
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
      if (myReq !== reqIdRef.current) return;
      if (!prepRes.ok) throw new Error(prep.error || "Prepare failed.");

      setBusyStep("Approve in Varial (2/3)...");
      setLiveProgress({ title: "Settling via Varial wallet", steps, activeIndex: 1 });
      const signedAuths = [];
      for (const item of prep.authPayloads as Array<{ entryBase64: string }>) {
        const res = await varial.signAuthEntry(item.entryBase64, {
          networkPassphrase: NETWORK_PASSPHRASE,
          address: walletAddr,
        });
        if (myReq !== reqIdRef.current) return;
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
      if (myReq !== reqIdRef.current) return;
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
      if (myReq === reqIdRef.current) {
        setErrorMsg(err instanceof Error ? err.message : "Wallet relay failed.");
      }
    } finally {
      if (myReq === reqIdRef.current) {
        setBusyStep(null);
        setLiveProgress(null);
      }
    }
  }

  const hasAccount = mode === "cold" ? Boolean(provisioned) : Boolean(walletAddr);
  const journeySteps = [
    {
      num: "1",
      shortTitle: mode === "cold" ? "Create" : "Connect",
      title: mode === "cold" ? "Create 0-XLM account" : "Connect Varial",
      sub: mode === "cold" ? "Free 0.02 USDC drip" : "Classic G... extension",
      done: hasAccount,
      active: !hasAccount,
    },
    {
      num: "2",
      shortTitle: "Pay USDC",
      title: "Pay 0.005 USDC",
      sub: "Zero XLM spent",
      done: Boolean(receipt),
      active: hasAccount && !receipt,
    },
    {
      num: "3",
      shortTitle: "Verified",
      title: "Verified on-chain",
      sub: receipt ? `Ledger #${receipt.ledger.toLocaleString("en-US")}` : "Stellar Expert receipt",
      done: Boolean(receipt),
      active: false,
    },
  ] as const;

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
          {view === "counter" ? (
            <motion.section
              key="counter"
              initial={{ opacity: 0.25, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="space-y-6 sm:space-y-7 pt-2 sm:pt-4"
            >
              <div className="max-w-2xl">
                <h1 className="display-tight text-[32px] sm:text-[46px] font-bold leading-[1.06] text-[#0A0B0E]">
                  Pay Stellar fees in USDC.
                </h1>
                <p className="text-[14.5px] sm:text-[16px] text-[#52525B] mt-1.5 leading-[1.45]">
                  Two taps on live Stellar Testnet · 0.00 XLM needed.
                </p>
              </div>

              {/* Live 3-step beginner progress rail (unboxed hairlines) */}
              <ol
                aria-label="Checkout progress"
                className="grid grid-cols-3 gap-3 sm:gap-6 py-3.5 border-y border-[#E2E2E6]"
              >
                {journeySteps.map((step) => (
                  <li key={step.num} className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full text-[11.5px] sm:text-[12px] font-bold inline-flex items-center justify-center shrink-0 transition-colors ${
                        step.done
                          ? "bg-[#15803D] text-white"
                          : step.active
                            ? "bg-[#0B5290] text-white"
                            : "bg-[#E8E8EC] text-[#71717A]"
                      }`}
                    >
                      {step.done ? <Check className="w-3.5 h-3.5" strokeWidth={2.8} /> : step.num}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-[12px] sm:text-[13.5px] font-semibold truncate leading-tight ${
                          step.done
                            ? "text-[#15803D]"
                            : step.active
                              ? "text-[#0A0B0E]"
                              : "text-[#71717A]"
                        }`}
                      >
                        <span className="sm:hidden">{step.shortTitle}</span>
                        <span className="hidden sm:inline">{step.title}</span>
                      </p>
                      <p className="text-[11px] text-[#71717A] truncate hidden sm:block mt-0.5">
                        {step.sub}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {status?.treasury.lowBalance ? (
                <div className="rounded-[12px] px-4 py-3 text-[13px] flex items-center gap-2 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]">
                  <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={2} />
                  <span>
                    Demo USDC pool is low ({formatUnits(status.treasury.circleUsdcUnits)} left).
                    Past proofs live in Audit.
                  </span>
                </div>
              ) : null}

              <div className="grid gap-6 lg:grid-cols-[1.06fr_0.94fr] items-start">
                <CounterPanel
                  mode={mode}
                  scheme={scheme}
                  assetTab={assetTab}
                  note={note}
                  status={status}
                  provisioned={provisioned}
                  walletAddr={walletAddr}
                  receipt={receipt}
                  busyStep={busyStep}
                  liveProgress={liveProgress}
                  errorMsg={errorMsg}
                  onModeChange={(next) => {
                    setMode(next);
                    setErrorMsg(null);
                  }}
                  onSchemeChange={handleSchemeChange}
                  onAssetChange={setAssetTab}
                  onNoteChange={setNote}
                  onProvision={provisionAccount}
                  onPayCold={payFeeCold}
                  onWipeKey={wipeKey}
                  onConnectWallet={connectVarialWallet}
                  onPayWallet={payFeeWithWallet}
                  onDisconnectWallet={() => setWalletAddr(null)}
                />

                <ReceiptCard
                  receipt={receipt}
                  busyProgress={liveProgress}
                  provisionedAccount={provisioned}
                  xlmUsd={status?.oracle.xlm?.usd ?? null}
                  eurcUsd={status?.oracle.eurc?.usd ?? null}
                  activeQuoteUnits={
                    status?.quote.finalFeeUnits ?? String(PROTOCOL_PARAMS.minFeeUsdcUnits)
                  }
                  onOpenProofLab={() => handleViewChange("proof-lab")}
                />
              </div>
            </motion.section>
          ) : view === "proof-lab" ? (
            <motion.div
              key="proof-lab"
              initial={{ opacity: 0.25, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <ProofLab activeAccountId={provisioned?.accountId ?? walletAddr} />
            </motion.div>
          ) : (
            <motion.div
              key="audit"
              initial={{ opacity: 0.25, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <IntegrateBand />
            </motion.div>
          )}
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
