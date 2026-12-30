"use client";

import { ArrowRight, CheckCircle2, Shield, Wallet } from "lucide-react";

const STEPS = [
  { num: "01", label: "Sign locally", sub: "0.00 XLM account", icon: Wallet },
  { num: "02", label: "Price live", sub: "Reflector USDC rate", icon: Shield },
  { num: "03", label: "Settle in 1 tx", sub: "Zero allowance left", icon: CheckCircle2 },
] as const;

export function FlowDiagram() {
  return (
    <div
      aria-label="Three-step fee flow"
      className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] gap-2.5 sm:gap-3 items-center pt-1"
    >
      {STEPS.map((item, idx) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="contents">
            <div className="rounded-[14px] bg-white border border-[#E5E5E5] px-4 py-3.5 flex items-center gap-3 min-w-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <span className="w-9 h-9 rounded-[9px] bg-[#F3F3F3] border border-[#E5E5E5] text-[#0B5290] inline-flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" strokeWidth={1.9} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold tracking-[-0.015em] text-[#0A0A0A] leading-tight">
                  {item.label}
                </p>
                <p className="text-[12px] text-[#737373] truncate">{item.sub}</p>
              </div>
              <span className="text-[11px] font-mono-num font-semibold text-[#A3A3A3]">
                {item.num}
              </span>
            </div>
            {idx < STEPS.length - 1 ? (
              <ArrowRight
                aria-hidden="true"
                className="hidden sm:block w-4 h-4 text-[#A3A3A3] shrink-0"
                strokeWidth={1.85}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
