"use client";

import { Wallet } from "lucide-react";

export function HeroConnectMenu({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="inline-flex items-center gap-1.5 h-[36px] px-3.5 rounded-[10px] bg-[#0A0B0E] hover:bg-[#1F2229] text-white text-[12.5px] font-semibold cursor-pointer transition-colors"
    >
      <Wallet className="w-3.5 h-3.5 text-[#F4CE49]" strokeWidth={2.2} />
      <span>Connect</span>
    </button>
  );
}
