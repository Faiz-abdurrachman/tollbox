"use client";

/**
 * Tightly clustered photorealistic 3D studio-rendered coins on the right flank
 * (copper $ and 24k gold bullion via studio render + silver Euro and gold diamond
 * rendered natively in Blender 5.2.3 LTS with transparent RGBA alpha).
 */
export function CoinsCluster() {
  return (
    <div
      aria-hidden="true"
      className="hidden lg:block pointer-events-none select-none absolute right-0 top-1/2 -translate-y-1/2 w-[310px] xl:w-[360px] h-[560px] z-20"
    >
      {/* Top-right 24k gold bullion coin overlapping behind copper coin */}
      <img
        src="/landing/coin-gold-bars.png"
        alt=""
        width={512}
        height={512}
        className="coin-right-1 absolute -right-[26px] xl:-right-[18px] top-[52px] w-[196px] xl:w-[222px] h-auto"
        style={{
          filter: "drop-shadow(-10px 22px 28px rgba(2,14,32,0.58))",
          transform: "rotate(10deg)",
        }}
      />

      {/* Upper-mid brushed copper $ coin overlapping left/front */}
      <img
        src="/landing/coin-copper.png"
        alt=""
        width={512}
        height={512}
        className="coin-right-2 absolute right-[66px] xl:right-[86px] top-[128px] w-[204px] xl:w-[228px] h-auto"
        style={{
          filter: "drop-shadow(-12px 26px 32px rgba(2,14,32,0.65))",
          transform: "rotate(-6deg)",
        }}
      />

      {/* Lower-mid platinum silver Euro coin */}
      <img
        src="/landing/coin-silver.png"
        alt=""
        width={512}
        height={512}
        className="coin-right-3 absolute right-[88px] xl:right-[112px] top-[266px] w-[196px] xl:w-[220px] h-auto"
        style={{
          filter: "drop-shadow(-10px 24px 28px rgba(2,14,32,0.6))",
          transform: "rotate(-10deg)",
        }}
      />

      {/* Lower-right satin gold diamond coin */}
      <img
        src="/landing/coin-gold-diamond.png"
        alt=""
        width={512}
        height={512}
        className="coin-right-4 absolute -right-[24px] xl:-right-[12px] top-[318px] w-[202px] xl:w-[226px] h-auto"
        style={{
          filter: "drop-shadow(-10px 26px 30px rgba(2,14,32,0.62))",
          transform: "rotate(12deg)",
        }}
      />
    </div>
  );
}
