"use client";

/**
 * Pure vector 3D-shaded coins & fanned protocol cards framing the pinned
 * blueprint scroll stage (zero external raster copyright risk, razor-sharp at 2x DPI).
 */
export function TokenCoin({
  symbol,
  sub,
  tone,
  className = "",
}: {
  symbol: string;
  sub: string;
  tone: "gold" | "silver" | "cobalt" | "copper";
  className?: string;
}) {
  const styles = {
    gold: {
      outer: "from-[#FDE68A] via-[#EAB308] to-[#A16207]",
      inner: "from-[#FACC15] via-[#EAB308] to-[#CA8A04]",
      ink: "text-[#713F12]",
      rim: "border-[#FEF08A]/80",
    },
    silver: {
      outer: "from-[#FFFFFF] via-[#E2E8F0] to-[#94A3B8]",
      inner: "from-[#F8FAFC] via-[#E2E8F0] to-[#CBD5E1]",
      ink: "text-[#334155]",
      rim: "border-white/90",
    },
    cobalt: {
      outer: "from-[#93C5FD] via-[#2563EB] to-[#1E3A8A]",
      inner: "from-[#3B82F6] via-[#2563EB] to-[#1D4ED8]",
      ink: "text-white",
      rim: "border-[#BFDBFE]/80",
    },
    copper: {
      outer: "from-[#FED7AA] via-[#EA580C] to-[#9A3412]",
      inner: "from-[#FB923C] via-[#EA580C] to-[#C2410C]",
      ink: "text-[#FFF7ED]",
      rim: "border-[#FFEDD5]/75",
    },
  }[tone];

  return (
    <div
      className={`select-none w-[86px] h-[86px] xl:w-[104px] xl:h-[104px] rounded-full bg-gradient-to-br ${styles.outer} p-[6px] border ${styles.rim} shadow-[0_18px_36px_-12px_rgba(3,16,38,0.55),inset_0_2px_2px_rgba(255,255,255,0.65)] ${className}`}
    >
      <div
        className={`w-full h-full rounded-full bg-gradient-to-br ${styles.inner} border border-black/10 flex flex-col items-center justify-center shadow-[inset_0_2px_6px_rgba(0,0,0,0.18)]`}
      >
        <span className={`font-bold text-[19px] xl:text-[22px] tracking-[-0.03em] leading-none ${styles.ink}`}>
          {symbol}
        </span>
        <span className={`text-[10px] font-semibold tracking-[0.06em] uppercase opacity-80 mt-0.5 ${styles.ink}`}>
          {sub}
        </span>
      </div>
    </div>
  );
}

export function FlankPassCard({
  label,
  title,
  accent,
  surface,
  className = "",
}: {
  label: string;
  title: string;
  accent: string;
  surface: "dark" | "cobalt" | "gold" | "frost";
  className?: string;
}) {
  const cls = {
    dark: "bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#020617] text-white border-white/20",
    cobalt: "bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#1E3A8A] text-white border-[#93C5FD]/40",
    gold: "bg-gradient-to-br from-[#FDE047] via-[#FACC15] to-[#EAB308] text-[#1C1917] border-[#FEF08A]/80",
    frost: "bg-gradient-to-br from-white/95 via-[#EFF6FF]/92 to-[#DBEAFE]/88 text-[#0F172A] border-white",
  }[surface];

  return (
    <div
      className={`select-none w-[196px] xl:w-[228px] h-[118px] xl:h-[132px] rounded-[20px] border p-4 flex flex-col justify-between shadow-[0_22px_40px_-14px_rgba(3,16,38,0.58),inset_0_1.5px_1px_rgba(255,255,255,0.35)] ${cls} ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-semibold tracking-[0.08em] uppercase opacity-75">
          {label}
        </span>
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accent }} />
      </div>
      <p className="text-[20px] xl:text-[22px] font-bold tracking-[-0.03em] leading-tight">
        {title}
      </p>
    </div>
  );
}
