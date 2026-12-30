"use client";

import { CheckCircle2, Shield, Wallet } from "lucide-react";

const STEPS = [
  { label: "Sign on device", sub: "0.00 XLM smart account", icon: Wallet },
  { label: "Quote live", sub: "Reflector SEP-40 rate", icon: Shield },
  { label: "Settle in 1 tx", sub: "Zero allowance left", icon: CheckCircle2 },
] as const;

export function FlowDiagram() {
  return (
    <div
      aria-label="Three-step fee flow"
      className="rounded-[16px] bg-white border border-[#E5E5E7] px-5 sm:px-7 py-5 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 divide-y sm:divide-y-0 sm:divide-x divide-[#EFEFF2]"
    >
      {STEPS.map((item, idx) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={`flex items-center gap-3.5 min-w-0 ${
              idx > 0 ? "pt-4 sm:pt-0 sm:pl-6" : ""
            }`}
          >
            <span className="w-9 h-9 rounded-[10px] bg-[#F5F5F7] border border-[#E5E5E7] text-[#0B5290] inline-flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[#0A0B0E] leading-tight">
                {item.label}
              </p>
              <p className="text-[12px] text-[#71717A] truncate mt-0.5">{item.sub}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
