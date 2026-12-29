"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import {
  JELLY_GENTLE,
  JELLY_SPRING,
  JELLY_TAB_SLIDE,
  jellyButtonMotion,
  jellyTileMotion,
} from "./jelly";

export function LiquidBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      <div className="glacial-dot-grid absolute inset-0 opacity-65" />
      <div
        className="absolute -top-36 -left-36 w-[640px] h-[640px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, var(--orb-1) 0%, rgba(59, 130, 246, 0.05) 42%, transparent 70%)",
        }}
      />
      <div
        className="absolute top-6 -right-36 w-[600px] h-[600px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, var(--orb-2) 0%, rgba(34, 211, 238, 0.04) 44%, transparent 70%)",
        }}
      />
      <div
        className="absolute bottom-0 left-1/3 w-[680px] h-[520px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, var(--orb-3) 0%, var(--orb-3-secondary) 45%, transparent 72%)",
        }}
      />
    </div>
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
      whileHover={hoverLift ? { y: -2.5, scale: 1.004 } : undefined}
      transition={JELLY_GENTLE}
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
      transition={JELLY_GENTLE}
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
      whileHover={disabled ? undefined : jellyTileMotion.whileHover}
      whileTap={disabled ? undefined : jellyTileMotion.whileTap}
      transition={JELLY_SPRING}
      className={`text-left rounded-[18px] px-3.5 py-3 min-h-[44px] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
        active ? "liquid-subcard-active" : "liquid-subcard hover:border-[#bfdbfe]"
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
          : "jelly-btn-glass text-[#0F172A]";

  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileHover={disabled ? undefined : jellyButtonMotion.whileHover}
      whileTap={disabled ? undefined : jellyButtonMotion.whileTap}
      transition={JELLY_SPRING}
      className={`${variantCls} inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-[13.5px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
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
      className={`liquid-well ${fullWidth ? "grid" : "inline-flex"} items-center gap-1 p-1 rounded-full ${className}`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <motion.button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            whileTap={{ scaleX: 1.05, scaleY: 0.92 }}
            transition={JELLY_SPRING}
            className={`relative min-h-[38px] px-3.5 sm:px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              active ? "text-[#0F172A]" : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                transition={JELLY_TAB_SLIDE}
                className="liquid-tab-bubble absolute inset-0 rounded-full"
              />
            ) : null}
            <span className="relative z-10">{tab.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
