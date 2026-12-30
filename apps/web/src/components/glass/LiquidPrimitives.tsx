"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "motion/react";

const CRISP_TAP = { scale: 0.985 };
const CRISP_SPRING = { type: "spring" as const, stiffness: 520, damping: 36, mass: 0.6 };

export function LiquidBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none select-none bg-[#F3F3F3]"
    />
  );
}

interface LiquidCardProps extends HTMLMotionProps<"div"> {
  hoverLift?: boolean;
  innerClassName?: string;
  children: React.ReactNode;
}

export function LiquidCard({
  hoverLift = false,
  className = "",
  innerClassName = "",
  children,
  ...rest
}: LiquidCardProps) {
  return (
    <motion.div
      whileHover={hoverLift ? { y: -2 } : undefined}
      transition={{ duration: 0.16, ease: "easeOut" }}
      className={`liquid-glass ${className}`}
      {...rest}
    >
      <div className={`relative z-10 h-full ${innerClassName}`}>{children}</div>
    </motion.div>
  );
}

export function ObsidianGlassCard({
  className = "",
  children,
  ...rest
}: HTMLMotionProps<"div"> & { children: React.ReactNode }) {
  return (
    <motion.div
      transition={{ duration: 0.16, ease: "easeOut" }}
      className={`obsidian-liquid-glass ${className}`}
      {...rest}
    >
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

export function LiquidOptionTile({
  active = false,
  className = "",
  disabled,
  children,
  ...rest
}: Omit<HTMLMotionProps<"button">, "children"> & {
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={disabled ? undefined : CRISP_TAP}
      transition={CRISP_SPRING}
      className={`text-left rounded-[10px] px-3.5 py-3 min-h-[44px] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
        active ? "liquid-subcard-active" : "liquid-subcard hover:border-[#0B5290]/40"
      } ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

type JellyVariant = "primary" | "dark" | "glass" | "danger";

interface JellyButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: JellyVariant;
  children: React.ReactNode;
}

export function JellyButton({
  variant = "primary",
  className = "",
  disabled,
  children,
  ...rest
}: JellyButtonProps) {
  const variantCls =
    variant === "primary"
      ? "jelly-btn-primary"
      : variant === "dark"
        ? "jelly-btn-dark"
        : variant === "danger"
          ? "jelly-btn-danger"
          : "jelly-btn-glass";

  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={disabled ? undefined : CRISP_TAP}
      transition={CRISP_SPRING}
      className={`${variantCls} inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[10px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...rest}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}

export function LiquidTabBar<T extends string>({
  tabs,
  activeId,
  onChange,
  layoutId,
  className = "",
  fullWidth = false,
}: {
  tabs: ReadonlyArray<{ id: T; label: string }>;
  activeId: T;
  onChange: (id: T) => void;
  layoutId: string;
  className?: string;
  fullWidth?: boolean;
}) {
  return (
    <div
      role="tablist"
      className={`liquid-well ${fullWidth ? "grid" : "inline-flex"} items-center gap-0.5 p-1 rounded-[10px] ${className}`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative min-h-[36px] px-3.5 py-1.5 rounded-[7px] text-[12.5px] sm:text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              active ? "text-[#0A0A0A]" : "text-[#525252] hover:text-[#0A0A0A]"
            }`}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 520, damping: 38 }}
                className="liquid-tab-bubble absolute inset-0 rounded-[7px]"
              />
            ) : null}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
