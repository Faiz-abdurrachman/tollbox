import { ArrowUpRight } from "lucide-react";
import { EXPLORER_BASE } from "@/lib/constants";

const COST_BARS = [
  { label: "soroban-gaskit flat", value: "$0.00090", pct: 18, tone: "bg-[#DC2626]", sub: "-69.5% vs Ed25519" },
  { label: "Ed25519 first tx", value: "$0.00295", pct: 59, tone: "bg-[#0A0A0A]", sub: "0.02697 XLM" },
  { label: "Passkey first tx", value: "$0.00300", pct: 60, tone: "bg-[#0B5290]", sub: "0.02743 XLM" },
  { label: "ML-DSA-65 first tx", value: "$0.00304", pct: 60.8, tone: "bg-[#525252]", sub: "0.02774 XLM" },
  { label: "Tollbox floor", value: "$0.00500", pct: 100, tone: "bg-[#15803D]", sub: "Covers rent" },
] as const;

export function ProblemDataStrip() {
  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2">
        <p className="text-[13px] font-semibold text-[#0A0A0A]">
          Measured evidence behind the problem
        </p>
        <p className="text-[12px] text-[#737373]">
          Every figure links to live Testnet or primary GitHub sources
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* 1. First-tx fee gap bar chart */}
        <article className="rounded-[18px] bg-white border border-[#E5E5E5] p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-mono-num text-[34px] sm:text-[38px] font-bold tracking-[-0.045em] leading-none text-[#B91C1C]">
                -69.5%
              </p>
              <a
                href="https://github.com/yigitturaan/soroban-gaskit"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4 whitespace-nowrap"
              >
                soroban-gaskit
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </a>
            </div>
            <p className="text-[14px] text-[#525252] mt-2 leading-snug">
              Flat <span className="font-mono-num font-semibold text-[#0A0A0A]">$0.0009</span> fee under-recovers real Testnet first-tx Persistent rent across all three signers.
            </p>
          </div>

          <div className="space-y-2.5" role="img" aria-label="First-transaction fee comparison chart">
            {COST_BARS.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-[12px]">
                  <span className="font-medium text-[#0A0A0A]">{row.label}</span>
                  <span className="font-mono-num text-[#525252]">
                    <strong className="text-[#0A0A0A]">{row.value}</strong>
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F1F1F1] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.tone}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11.5px] text-[#737373]">
            Horizon Testnet, Dec 30 · XLM/USD $0.1095 (Reflector CEX).{" "}
            <a
              href={`${EXPLORER_BASE}/tx/80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[#0A0A0A] whitespace-nowrap"
            >
              Ed25519 tx
            </a>{" "}
            ·{" "}
            <a
              href={`${EXPLORER_BASE}/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[#0A0A0A] whitespace-nowrap"
            >
              Passkey tx
            </a>{" "}
            ·{" "}
            <a
              href={`${EXPLORER_BASE}/tx/f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[#0A0A0A] whitespace-nowrap"
            >
              ML-DSA-65 tx
            </a>
          </p>
        </article>

        {/* 2. Right column: 3 crisp primary-source data cards stacked cleanly */}
        <div className="grid gap-4">
          {/* Reserve wall */}
          <article className="rounded-[18px] bg-white border border-[#E5E5E5] p-5 sm:p-6 flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono-num text-[28px] font-bold tracking-[-0.04em] leading-none text-[#0A0A0A]">
                1.5 XLM <span className="text-[#737373] font-medium text-[18px]">→</span>{" "}
                <span className="text-[#15803D]">0.00</span>
              </p>
              <a
                href={`${EXPLORER_BASE}/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Explorer
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </a>
            </div>
            <p className="text-[13.5px] text-[#525252] leading-snug">
              Classic <span className="font-mono-num">G...</span> accounts lock 1.0 XLM base + 0.5 XLM USDC trustline. Tollbox <span className="font-mono-num">C...</span> accounts hold 0.0000000 XLM.
            </p>
          </article>

          {/* #2091 20-dot ML-DSA context audit */}
          <article className="rounded-[18px] bg-white border border-[#E5E5E5] p-5 sm:p-6 flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono-num text-[28px] font-bold tracking-[-0.04em] leading-none text-[#0A0A0A]">
                13 / 20 <span className="text-[15px] font-semibold text-[#B91C1C]">(65%)</span>
              </p>
              <a
                href="https://github.com/orgs/stellar/discussions/2091"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Protocol #2091
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </a>
            </div>
            <div
              className="grid grid-cols-10 sm:flex items-center gap-1.5 w-fit"
              aria-label="13 of 20 mainnet ML-DSA Wasms pass empty context"
            >
              {Array.from({ length: 20 }, (_, i) => (
                <span
                  key={i}
                  className={`w-3.5 h-3.5 rounded-[4px] ${
                    i < 13 ? "bg-[#DC2626]" : "bg-[#0B5290]"
                  }`}
                />
              ))}
            </div>
            <p className="text-[13px] text-[#525252] leading-snug">
              Mainnet ML-DSA Wasms (42+ instances) pass an empty FIPS 204 context. Tollbox enforces <span className="font-mono-num text-[#0A0A0A]">stellar-soroban-auth/v1</span>.
            </p>
          </article>

          {/* kalepail 74/75 stack + live OZ#1080 */}
          <article className="rounded-[18px] bg-white border border-[#E5E5E5] p-5 sm:p-6 flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono-num text-[28px] font-bold tracking-[-0.04em] leading-none text-[#0A0A0A]">
                74 / 75 <span className="text-[15px] font-semibold text-[#0B5290]">(98.7%)</span>
              </p>
              <a
                href="https://github.com/kalepail/contract-lang-compare"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Stack survey
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </a>
            </div>
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-[#F1F1F1] overflow-hidden">
                <div className="h-full bg-[#0A0A0A] rounded-full" style={{ width: "100%" }} />
              </div>
              <div className="h-2 w-full rounded-full bg-[#F1F1F1] overflow-hidden">
                <div className="h-full bg-[#15803D] rounded-full" style={{ width: "5.9%" }} />
              </div>
              <div className="flex justify-between text-[11px] font-mono-num text-[#737373]">
                <span>Default: 1,114 KiB min RAM</span>
                <span className="text-[#15803D] font-semibold">Tollbox: 64 KiB (-94.1%)</span>
              </div>
            </div>
            <p className="text-[12.5px] text-[#525252] leading-snug pt-0.5">
              Plus{" "}
              <a
                href="https://github.com/OpenZeppelin/stellar-contracts/issues/1080"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#B91C1C] hover:underline underline-offset-2"
              >
                OZ #1080
              </a>{" "}
              is still open since Dec 28 (
              <a
                href="https://github.com/OpenZeppelin/stellar-contracts/pull/1081"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-[#0A0A0A]"
              >
                PR #1081 unmerged
              </a>
              ).
            </p>
          </article>
        </div>
      </div>
    </div>
  );
}
