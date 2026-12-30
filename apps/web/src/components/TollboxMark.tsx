"use client";

import { useId } from "react";

export type TollboxMarkVariant =
  | "obsidian"
  | "cobalt"
  | "crimson"
  | "emerald"
  | "paper";

const PALETTE: Record<
  TollboxMarkVariant,
  { bg: string; fg: string; stub: string; tFill: string; border?: string }
> = {
  obsidian: { bg: "#0A0A0A", fg: "#FFFFFF", stub: "#F4CE49", tFill: "#0A0A0A" },
  cobalt: { bg: "#0B5290", fg: "#FFFFFF", stub: "#F4CE49", tFill: "#0B5290" },
  crimson: { bg: "#B91C1C", fg: "#FFFFFF", stub: "#FDE68A", tFill: "#B91C1C" },
  emerald: { bg: "#15803D", fg: "#FFFFFF", stub: "#F4CE49", tFill: "#15803D" },
  paper: {
    bg: "#FFFFFF",
    fg: "#0A0A0A",
    stub: "#F4CE49",
    tFill: "#FFFFFF",
    border: "#E5E5E5",
  },
};

export function TollboxMark({
  variant = "obsidian",
  size = 32,
  className = "",
}: {
  variant?: TollboxMarkVariant;
  size?: number;
  className?: string;
}) {
  const reactId = useId();
  const cleanId = reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const maskId = `tb-mask-${cleanId}`;
  const clipId = `tb-clip-${cleanId}`;
  const p = PALETTE[variant];
  const inset = p.border ? 1 : 0;
  const span = 64 - inset * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="8" y="15" width="48" height="34" rx="6.5" />
        </clipPath>
        <mask id={maskId}>
          <rect width="64" height="64" fill="#FFFFFF" />
          <circle cx="8" cy="32" r="4.6" fill="#000000" />
          <circle cx="56" cy="32" r="4.6" fill="#000000" />
          <rect x="22" y="14" width="2.8" height="36" fill="#000000" />
        </mask>
      </defs>
      <rect
        x={inset}
        y={inset}
        width={span}
        height={span}
        rx="16"
        style={{ fill: p.bg, transition: "fill 180ms ease" }}
        stroke={p.border}
        strokeWidth={p.border ? 2 : 0}
      />
      <g mask={`url(#${maskId})`}>
        <g clipPath={`url(#${clipId})`}>
          <rect x="8" y="15" width="48" height="34" fill={p.fg} />
          <rect
            x="8"
            y="15"
            width="14.5"
            height="34"
            style={{ fill: p.stub, transition: "fill 180ms ease" }}
          />
        </g>
      </g>
      <rect
        x="30.8"
        y="24"
        width="18"
        height="4.8"
        rx="1.8"
        style={{ fill: p.tFill, transition: "fill 180ms ease" }}
      />
      <rect
        x="37.3"
        y="27.2"
        width="5"
        height="13.4"
        rx="1.8"
        style={{ fill: p.tFill, transition: "fill 180ms ease" }}
      />
    </svg>
  );
}
