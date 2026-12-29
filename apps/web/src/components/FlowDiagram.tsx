"use client";

import { ArrowDown, ArrowRight, CheckCircle2, Shield, Wallet } from "lucide-react";
import { LiquidCard } from "./glass/LiquidPrimitives";

const STEPS = [
  {
    step: "Step 01",
    title: "Zero-XLM smart account",
    body: "Browser generates an Ed25519 or ML-DSA-65 key locally, deploys a C... account at 0.0000000 XLM, and signs with the payer address bound first.",
    icon: Wallet,
    tone: "bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]",
  },
  {
    step: "Step 02",
    title: "Paymaster checks and prices",
    body: "Tollbox verifies Wasm hash, monotonic nonce, and cooldown, then prices gas live from Reflector SEP-40 CEX with a 200 bps FX buffer.",
    icon: Shield,
    tone: "bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]",
  },
  {
    step: "Step 03",
    title: "Atomic USDC settlement",
    body: "Direct Circle USDC transfer pays the relayer with zero lingering allowance, then the target contract call executes inside one ledger tx.",
    icon: CheckCircle2,
    tone: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
  },
] as const;

export function FlowDiagram() {
  return (
    <section aria-label="How atomic fee settlement works" className="py-10">
      <LiquidCard className="p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-[12px] font-semibold text-[#2563EB] tracking-wide uppercase">
              Atomic execution path
            </p>
            <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.03em] text-[#0F172A] mt-1">
              One signed call replaces XLM gas onboarding
            </h2>
          </div>
          <span className="jelly-badge-mint px-3 py-1 rounded-full text-[12px] font-semibold">
            Direct transfer, zero allowance
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] gap-3.5 items-stretch">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="contents">
                <div className="liquid-subcard p-4 sm:p-5 flex flex-col gap-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-10 h-10 rounded-2xl border inline-flex items-center justify-center shrink-0 ${item.tone}`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.75} />
                    </span>
                    <span className="font-mono-num text-[12px] font-semibold text-[#64748B]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">
                    {item.title}
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-[#475569]">{item.body}</p>
                </div>

                {idx < STEPS.length - 1 ? (
                  <div
                    aria-hidden="true"
                    className="flex items-center justify-center text-[#94A3B8] py-0.5 lg:py-0"
                  >
                    <ArrowRight className="hidden lg:block w-5 h-5" strokeWidth={1.75} />
                    <ArrowDown className="lg:hidden w-4 h-4" strokeWidth={1.75} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </LiquidCard>
    </section>
  );
}
