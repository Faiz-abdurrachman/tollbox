"use client";

/**
 * Tactile 3D fanned protocol card deck anchored along the left blueprint edge.
 * Each card uses an outer .handoff-left-N wrapper (Trigger 1) and an inner .pin-left-N
 * transform layer (Trigger 2) so two ScrollTriggers never contend over the same element.
 */
export function ProtocolCardsCluster() {
  return (
    <div
      aria-hidden="true"
      className="hidden lg:block pointer-events-none select-none absolute left-0 top-1/2 -translate-y-1/2 w-[320px] xl:w-[376px] h-[568px] z-20"
    >
      {/* Card 1 (top, rear): Deep starry indigo protocol card — clean right-safe typography */}
      <div className="handoff-left-1 will-change-transform absolute left-[2px] xl:left-[12px] top-[24px] w-[268px] xl:w-[292px] h-[166px] xl:h-[180px]">
        <div
          className="pin-left-1 will-change-transform w-full h-full rounded-[18px] pl-11 pr-5 py-5 flex flex-col justify-between text-white overflow-hidden"
          style={{
            transform: "rotate(-10deg) perspective(900px) rotateY(14deg) rotateX(4deg)",
            background:
              "radial-gradient(120% 100% at 88% 18%, rgba(167,139,250,0.58), transparent 52%), radial-gradient(80% 90% at 15% 85%, rgba(56,189,248,0.28), transparent 60%), linear-gradient(145deg, #1E1B4B 0%, #0F172A 55%, #312E81 100%)",
            boxShadow:
              "0 4px 0 0 rgba(15,23,42,0.9), 0 26px 46px -14px rgba(2,12,28,0.68), inset 0 1px 1px rgba(255,255,255,0.42)",
            border: "1px solid rgba(255,255,255,0.24)",
          }}
        >
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "radial-gradient(circle at 26% 28%, #FFFFFF 1px, transparent 1.4px), radial-gradient(circle at 64% 18%, #E0E7FF 1.2px, transparent 1.6px), radial-gradient(circle at 82% 48%, #FFFFFF 1px, transparent 1.4px), radial-gradient(circle at 46% 64%, #C4B5FD 1px, transparent 1.5px), radial-gradient(circle at 75% 78%, #FFFFFF 1.1px, transparent 1.4px)",
            }}
          />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase text-white/80">
              Protocol 30
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]" />
          </div>
          <div className="relative flex items-end justify-between gap-2">
            <span className="text-[26px] font-bold tracking-[-0.025em] leading-none">
              Ed25519
            </span>
            <span className="font-mono-code text-[10.5px] text-white/75">CAP-71</span>
          </div>
        </div>
      </div>

      {/* Card 2 (upper-mid): Matte obsidian with bold electric magenta-pink stripes */}
      <div className="handoff-left-2 will-change-transform absolute -left-[12px] xl:-left-[4px] top-[148px] w-[280px] xl:w-[306px] h-[174px] xl:h-[188px]">
        <div
          className="pin-left-2 will-change-transform w-full h-full rounded-[18px] pl-12 pr-5 py-5 flex flex-col justify-between text-white overflow-hidden"
          style={{
            transform: "rotate(-6deg) perspective(900px) rotateY(12deg) rotateX(2deg)",
            background: "linear-gradient(150deg, #16181D 0%, #090A0D 68%, #1C1917 100%)",
            boxShadow:
              "0 5px 0 0 rgba(5,6,8,0.95), 0 30px 54px -12px rgba(2,10,24,0.78), inset 0 1px 1px rgba(255,255,255,0.22)",
            border: "1px solid rgba(255,255,255,0.16)",
          }}
        >
          <div className="absolute -top-1 inset-x-0 space-y-[7px] opacity-95">
            <div className="h-[13px] w-[86%] rounded-r-full bg-gradient-to-r from-[#FF4DA6] via-[#F472B6] to-[#FF2E93]" />
            <div className="h-[13px] w-[62%] rounded-r-full bg-gradient-to-r from-[#EC4899] via-[#F472B6] to-[#FB7185]" />
            <div className="h-[11px] w-[74%] rounded-r-full bg-gradient-to-r from-[#DB2777] via-[#F472B6] to-[#FF4DA6]/90" />
          </div>
          <div className="h-8" />
          <div className="relative flex items-end justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] font-bold tracking-[-0.025em] leading-none">
                ML-DSA
              </span>
              <span className="font-mono-code text-[11px] font-semibold tracking-[0.04em] text-[#F9A8D4] -translate-y-2">
                65PQ
              </span>
            </div>
            <span className="font-mono-code text-[10.5px] text-white/65">CAP-87</span>
          </div>
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(125deg, rgba(255,255,255,0.12) 0%, transparent 38%, transparent 72%, rgba(255,255,255,0.06) 100%)",
            }}
          />
        </div>
      </div>

      {/* Card 3 (lower-mid): Brushed pearl architectural pass with yellow striped awning */}
      <div className="handoff-left-3 will-change-transform absolute -left-[8px] xl:left-[2px] top-[278px] w-[262px] xl:w-[286px] h-[166px] xl:h-[178px]">
        <div
          className="pin-left-3 will-change-transform w-full h-full rounded-[18px] pl-11 pr-5 py-5 flex flex-col justify-between text-[#0F172A] overflow-hidden"
          style={{
            transform: "rotate(-12deg) perspective(900px) rotateY(15deg) rotateX(4deg)",
            background: "linear-gradient(145deg, #FFFFFF 0%, #E2E8F0 46%, #CBD5E1 100%)",
            boxShadow:
              "0 5px 0 0 rgba(148,163,184,0.92), 0 28px 50px -12px rgba(2,14,32,0.68), inset 0 2px 2px rgba(255,255,255,0.95)",
            border: "1px solid rgba(255,255,255,0.88)",
          }}
        >
          <div
            className="absolute top-0 inset-x-0 h-[54px] opacity-95"
            style={{
              backgroundImage:
                "repeating-linear-gradient(108deg, #FACC15 0px, #FACC15 22px, #FEF9C3 22px, #FEF9C3 40px)",
              maskImage: "linear-gradient(to bottom, black 62%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, black 62%, transparent 100%)",
            }}
          />
          <div className="relative flex justify-end">
            <span className="rounded-md bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold tracking-[0.06em] uppercase text-[#FACC15]">
              Muxed
            </span>
          </div>
          <div className="relative flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#475569]">
                Tenant Budget
              </p>
              <p className="text-[22px] font-bold tracking-[-0.025em] leading-tight text-[#0F172A]">
                CAP-84 W...
              </p>
            </div>
            <span className="w-7 h-5 rounded-md bg-gradient-to-br from-[#FDE047] to-[#CA8A04] border border-[#A16207]/40 shadow-inner" />
          </div>
        </div>
      </div>

      {/* Card 4 (bottom, front hero): Saturated matte-gloss gold embossed card */}
      <div className="handoff-left-4 will-change-transform absolute left-[4px] xl:left-[14px] top-[376px] w-[264px] xl:w-[288px] h-[172px] xl:h-[184px]">
        <div
          className="pin-left-4 will-change-transform w-full h-full rounded-[20px] pl-11 pr-5 py-5 flex flex-col justify-between text-white overflow-hidden"
          style={{
            transform: "rotate(-18deg) perspective(900px) rotateY(12deg) rotateX(6deg)",
            background:
              "radial-gradient(110% 90% at 22% 18%, #FEF08A 0%, #FACC15 44%, #EAB308 82%, #CA8A04 100%)",
            boxShadow:
              "0 6px 0 0 rgba(161,98,7,0.92), 0 34px 58px -12px rgba(2,12,28,0.75), inset 0 2px 2px rgba(255,255,255,0.68)",
            border: "1px solid rgba(254,240,138,0.85)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#713F12]/85">
              Replay Guard
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-white shadow-sm" />
          </div>
          <div>
            <p
              className="text-[30px] xl:text-[34px] font-bold tracking-[-0.025em] leading-[1.02] text-white"
              style={{ textShadow: "0 2px 10px rgba(133,77,14,0.28)" }}
            >
              OZ #1080
            </p>
            <p className="text-[12.5px] font-semibold text-white/95 mt-1">
              Blocked On-Chain
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
