"use client";

import { motion } from "motion/react";
import { ArrowUpRight, Lock, Unlock } from "lucide-react";
import { EXPLORER_BASE } from "@/lib/constants";

const COST_BARS = [
  { label: "soroban-gaskit", value: "$0.00090", scale: 0.18, tone: "bg-[#DC2626]" },
  { label: "Ed25519", value: "$0.00295", scale: 0.59, tone: "bg-[#0A0A0A]" },
  { label: "Passkey", value: "$0.00300", scale: 0.6, tone: "bg-[#0B5290]" },
  { label: "ML-DSA-65", value: "$0.00304", scale: 0.608, tone: "bg-[#525252]" },
  { label: "Tollbox floor", value: "$0.00500", scale: 1, tone: "bg-[#15803D]" },
] as const;

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export function ProblemDataStrip() {
  return (
    <div className="mt-5 grid gap-4 md:grid-cols-2">
      {/* 1. First-tx fee gap animated bar chart */}
      <motion.article
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45, ease: APPLE_EASE }}
        className="rounded-[18px] bg-white border border-[#E5E5E5] p-6 flex flex-col justify-between gap-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono-num text-[36px] sm:text-[42px] font-bold tracking-[-0.048em] leading-none text-[#B91C1C]">
              -69.5%
            </p>
            <p className="text-[13px] text-[#525252] mt-1.5">
              Flat $0.0009 vs live first-tx cost
            </p>
          </div>
          <a
            href="https://github.com/yigitturaan/soroban-gaskit"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4 whitespace-nowrap"
          >
            gaskit
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
          </a>
        </div>

        <div className="space-y-2.5" role="img" aria-label="First-transaction fee comparison chart">
          {COST_BARS.map((row, idx) => (
            <div key={row.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-[12px]">
                <span className="font-medium text-[#0A0A0A]">{row.label}</span>
                <span className="font-mono-num font-semibold text-[#0A0A0A]">{row.value}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#F1F1F1] overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: row.scale }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.55, delay: 0.06 * idx, ease: APPLE_EASE }}
                  style={{ transformOrigin: "left" }}
                  className={`h-full w-full rounded-full ${row.tone}`}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-[#737373]">
          <span className="font-mono-num">$0.1095/XLM</span>
          <span aria-hidden="true">·</span>
          <a
            href={`${EXPLORER_BASE}/tx/80378fdd93b9c337f184d09dfea6944fd17e8db8a90b33c207e25f45a6ff3b93`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#0A0A0A] underline underline-offset-2 whitespace-nowrap"
          >
            Ed25519
          </a>
          <a
            href={`${EXPLORER_BASE}/tx/b1e63215d4dc88515fba77531add8daadf835a2ebc5f90e9a8c59c9c1a155f76`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#0A0A0A] underline underline-offset-2 whitespace-nowrap"
          >
            Passkey
          </a>
          <a
            href={`${EXPLORER_BASE}/tx/f2ff8b7aecc2ad2e6c651253770eeee8b1fcc56d5fa89106e8c8ccb20bd3460c`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#0A0A0A] underline underline-offset-2 whitespace-nowrap"
          >
            ML-DSA-65
          </a>
        </div>
      </motion.article>

      {/* 2. Right column: 3 visual-first proof cards */}
      <div className="grid gap-4">
        {/* Reserve wall */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, delay: 0.05, ease: APPLE_EASE }}
          className="rounded-[18px] bg-white border border-[#E5E5E5] p-5 sm:p-6 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-num text-[28px] font-bold tracking-[-0.04em] leading-none text-[#0A0A0A]">
              1.5 <span className="text-[#737373] font-medium text-[18px]">→</span>{" "}
              <span className="text-[#15803D]">0.00 XLM</span>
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
          <div className="grid grid-cols-2 gap-2 text-[12px]">
            <span className="rounded-[9px] bg-[#F7F7F7] border border-[#EBEBEB] px-3 py-2 inline-flex items-center gap-1.5 text-[#525252]">
              <Lock className="w-3.5 h-3.5 text-[#737373] shrink-0" strokeWidth={2} />
              Classic <strong className="font-mono-num text-[#0A0A0A]">G...</strong>
            </span>
            <span className="rounded-[9px] bg-[#E8F8EE] border border-[#BBF7D0] px-3 py-2 inline-flex items-center gap-1.5 text-[#166534]">
              <Unlock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              Smart <strong className="font-mono-num">C...</strong>
            </span>
          </div>
        </motion.article>

        {/* #2091 20-dot animated ML-DSA context matrix */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, delay: 0.1, ease: APPLE_EASE }}
          className="rounded-[18px] bg-white border border-[#E5E5E5] p-5 sm:p-6 flex flex-col gap-3"
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono-num text-[28px] font-bold tracking-[-0.04em] leading-none text-[#0A0A0A]">
              13 / 20 <span className="text-[14px] font-semibold text-[#B91C1C]">65%</span>
            </p>
            <a
              href="https://github.com/orgs/stellar/discussions/2091"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4 whitespace-nowrap"
            >
              #2091
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </a>
          </div>
          <div
            className="grid grid-cols-10 sm:flex items-center gap-1.5 w-fit"
            aria-label="13 of 20 mainnet ML-DSA Wasms pass empty context"
          >
            {Array.from({ length: 20 }, (_, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.22, delay: i * 0.016, ease: APPLE_EASE }}
                className={`w-3.5 h-3.5 rounded-[4px] ${
                  i < 13 ? "bg-[#DC2626]" : "bg-[#0B5290]"
                }`}
              />
            ))}
          </div>
          <p className="text-[12.5px] text-[#525252]">Empty ML-DSA context on Mainnet</p>
        </motion.article>

        {/* kalepail 74/75 stack RAM + live OZ#1080 */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, delay: 0.15, ease: APPLE_EASE }}
          className="rounded-[18px] bg-white border border-[#E5E5E5] p-5 sm:p-6 flex flex-col gap-3"
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono-num text-[28px] font-bold tracking-[-0.04em] leading-none text-[#0A0A0A]">
              74 / 75 <span className="text-[14px] font-semibold text-[#0B5290]">98.7%</span>
            </p>
            <a
              href="https://github.com/kalepail/contract-lang-compare"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B5290] hover:underline underline-offset-4 whitespace-nowrap"
            >
              Survey
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </a>
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[#F1F1F1] overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, ease: APPLE_EASE }}
                style={{ transformOrigin: "left" }}
                className="h-full w-full bg-[#0A0A0A] rounded-full"
              />
            </div>
            <div className="h-2 w-full rounded-full bg-[#F1F1F1] overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 0.059 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: 0.12, ease: APPLE_EASE }}
                style={{ transformOrigin: "left" }}
                className="h-full w-full bg-[#15803D] rounded-full"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono-num">
            <span className="text-[#737373]">1,114 → 64 KiB (-94.1%)</span>
            <a
              href="https://github.com/OpenZeppelin/stellar-contracts/issues/1080"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#B91C1C] hover:underline underline-offset-2"
            >
              OZ #1080 open ↗
            </a>
          </div>
        </motion.article>
      </div>
    </div>
  );
}
