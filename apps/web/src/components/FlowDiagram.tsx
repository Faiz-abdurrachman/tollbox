"use client";

import { ArrowRight, CheckCircle2, Shield, Wallet } from "lucide-react";

const STEPS = [
  { label: "Sign locally", sub: "0.00 XLM account", icon: Wallet },
  { label: "Price live", sub: "Reflector USDC rate", icon: Shield },
  { label: "Settle in 1 tx", sub: "Zero allowance left", icon: CheckCircle2 },
] as const;

export function FlowDiagram() {
  return (
    <div
      aria-label="Three-step fee flow"
      className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] gap-2.5 sm:gap-3 items-center pt-2"
    >
      {STEPS.map((item, idx) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="contents">
            <div className="liquid-subcard px-4 py-3 flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] inline-flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" strokeWidth={1.85} />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-[#0F172A] leading-tight">
                  {item.label}
                </p>
                <p className="text-[12px] text-[#64748B] truncate">{item.sub}</p>
              </div>
            </div>
            {idx < STEPS.length - 1 ? (
              <ArrowRight
                aria-hidden="true"
                className="hidden sm:block w-4 h-4 text-[#94A3B8] shrink-0"
                strokeWidth={1.75}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
