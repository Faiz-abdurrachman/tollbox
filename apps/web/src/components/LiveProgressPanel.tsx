"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Loader2 } from "lucide-react";

export interface ProgressStep {
  id: string;
  label: string;
  detail: string;
}

export interface LiveProgressState {
  title: string;
  steps: ReadonlyArray<ProgressStep>;
  activeIndex: number;
}

export function LiveProgressPanel({
  progress,
  tone = "light",
}: {
  progress: LiveProgressState | null;
  tone?: "light" | "dark";
}) {
  const isDark = tone === "dark";

  return (
    <AnimatePresence initial={false}>
      {progress ? (
        <motion.div
          key={progress.title}
          initial={{ opacity: 0, y: 6, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -4, height: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          role="status"
          aria-live="polite"
          className="overflow-hidden"
        >
          <div
            className={`rounded-[14px] p-4 space-y-3 ${
              isDark
                ? "bg-[#12151C] border border-white/14 text-white"
                : "bg-[#F5F5F7] border border-[#0B5290]/25 text-[#0A0B0E]"
            }`}
          >
            {/* Header row + step ratio */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Loader2
                  className={`w-4 h-4 animate-spin shrink-0 ${
                    isDark ? "text-[#F4CE49]" : "text-[#0B5290]"
                  }`}
                  strokeWidth={2.3}
                />
                <span className="text-[13px] font-semibold truncate">
                  {progress.title}
                </span>
              </div>
              <span
                className={`font-mono-code text-[11px] font-semibold shrink-0 px-2 py-0.5 rounded-full ${
                  isDark
                    ? "bg-white/10 text-[#F4CE49]"
                    : "bg-[#EFF6FF] text-[#0B5290]"
                }`}
              >
                {Math.min(progress.activeIndex + 1, progress.steps.length)}/{progress.steps.length}
              </span>
            </div>

            {/* Crisp animated progress bar */}
            <div
              className={`relative h-[4px] w-full rounded-full overflow-hidden ${
                isDark ? "bg-white/10" : "bg-[#E2E2E8]"
              }`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  isDark ? "bg-[#F4CE49]" : "bg-[#0B5290]"
                }`}
                style={{
                  width: `${Math.max(
                    16,
                    Math.round(((progress.activeIndex + 0.55) / progress.steps.length) * 100),
                  )}%`,
                }}
              />
              <span
                aria-hidden="true"
                className={`progress-shimmer absolute inset-y-0 left-0 w-[38%] rounded-full ${
                  isDark
                    ? "bg-gradient-to-r from-transparent via-white/55 to-transparent"
                    : "bg-gradient-to-r from-transparent via-white/75 to-transparent"
                }`}
              />
            </div>

            {/* Step-by-step live telemetry */}
            <ol className="space-y-2">
              {progress.steps.map((step, idx) => {
                const done = idx < progress.activeIndex;
                const active = idx === progress.activeIndex;
                return (
                  <li key={step.id} className="flex items-start gap-2.5 text-[12.5px]">
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? "bg-[#15803D] text-white"
                          : active
                            ? isDark
                              ? "bg-[#F4CE49] text-[#0A0B0E]"
                              : "bg-[#0B5290] text-white"
                            : isDark
                              ? "bg-white/10 text-white/40"
                              : "bg-[#E2E2E8] text-[#71717A]"
                      }`}
                    >
                      {done ? (
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      ) : active ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                      ) : (
                        <span className="w-1 h-1 rounded-full bg-current" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 flex items-baseline justify-between gap-2">
                      <span
                        className={`font-medium leading-snug ${
                          done
                            ? isDark
                              ? "text-white/55 line-through decoration-white/30"
                              : "text-[#71717A]"
                            : active
                              ? isDark
                                ? "text-white font-semibold"
                                : "text-[#0A0B0E] font-semibold"
                              : isDark
                                ? "text-white/40"
                                : "text-[#A1A1AA]"
                        }`}
                      >
                        {step.label}
                      </span>
                      {active ? (
                        <span
                          className={`font-mono-code text-[10.5px] shrink-0 hidden sm:inline ${
                            isDark ? "text-[#93C5FD]" : "text-[#0B5290]"
                          }`}
                        >
                          {step.detail}
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
