import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CONTRACTS, EXPLORER_BASE } from "@/lib/constants";
import { TollboxMark } from "./TollboxMark";

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className="dark-surface w-full bg-[#0A0C10] text-white border-t border-white/10">
      <div
        className={`mx-auto w-full px-5 sm:px-8 ${
          compact ? "max-w-[1080px] py-10" : "max-w-[1140px] pt-16 pb-10"
        }`}
      >
        <div
          className={`grid gap-10 ${
            compact
              ? "sm:grid-cols-[1.5fr_1fr_1fr]"
              : "grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]"
          }`}
        >
          {/* Brand column */}
          <div className="col-span-2 lg:col-span-1 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <TollboxMark variant="paper" size={32} />
              <span className="display-tight text-[18px] font-bold text-white">
                Tollbox
              </span>
            </Link>
            <p className="text-[13.5px] leading-[1.6] text-[#A1A1AA] max-w-[270px]">
              Neutral USDC fee paymaster for Stellar Protocol 30. Built for zero-XLM smart accounts and replay-safe relayers.
            </p>
            <p className="font-mono-code text-[11.5px] text-[#71717A]">
              {CONTRACTS.tollboxPaymaster.slice(0, 10)}...
              {CONTRACTS.tollboxPaymaster.slice(-8)}
            </p>
          </div>

          {/* Product */}
          <div className="space-y-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#737373]">
              Product
            </h3>
            <ul className="space-y-2.5 text-[13.5px] text-[#D4D4D8]">
              <li>
                <Link href="/app" className="hover:text-white transition-colors">
                  Counter
                </Link>
              </li>
              <li>
                <Link href="/app?tab=proof-lab" className="hover:text-white transition-colors">
                  Proof Lab
                </Link>
              </li>
              <li>
                <Link href="/app?tab=audit" className="hover:text-white transition-colors">
                  Audit &amp; Compare
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-white transition-colors">
                  How it works
                </Link>
              </li>
            </ul>
          </div>

          {/* Verify */}
          <div className="space-y-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#737373]">
              Verify
            </h3>
            <ul className="space-y-2.5 text-[13.5px] text-[#D4D4D8]">
              <li>
                <a
                  href="https://github.com/Faiz-abdurrachman/tollbox"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition-colors"
                >
                  GitHub Repo
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                </a>
              </li>
              <li>
                <a
                  href={`${EXPLORER_BASE}/contract/${CONTRACTS.tollboxPaymaster}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition-colors"
                >
                  Paymaster
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                </a>
              </li>
              <li>
                <a
                  href={`${EXPLORER_BASE}/tx/f07713c101a4cc4bc7013be05d0705157ffe8cb576949768c81c93965855fde8`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition-colors"
                >
                  Account v2 Wasm
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Faiz-abdurrachman/tollbox/blob/main/BENCHMARKS.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition-colors"
                >
                  BENCHMARKS.md
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                </a>
              </li>
            </ul>
          </div>

          {/* Primary Sources (full footer on landing) */}
          {!compact ? (
            <div className="space-y-3">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#737373]">
                Sources
              </h3>
              <ul className="space-y-2.5 text-[13.5px] text-[#D4D4D8]">
                <li>
                  <a
                    href="https://github.com/OpenZeppelin/stellar-contracts/issues/1080"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    OpenZeppelin #1080
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/orgs/stellar/discussions/2091"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Protocol #2091
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/kalepail/contract-lang-compare"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Stack Survey
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/yigitturaan/soroban-gaskit"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    soroban-gaskit
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" />
                  </a>
                </li>
              </ul>
            </div>
          ) : null}
        </div>

        {/* Bottom metadata bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#737373]">
          <span>© 2026 Tollbox · MIT / Apache-2.0 · Stellar Testnet (Protocol 30)</span>
          <span>Tokenless · Zero BN254 · Unaudited prototype</span>
        </div>
      </div>
    </footer>
  );
}
