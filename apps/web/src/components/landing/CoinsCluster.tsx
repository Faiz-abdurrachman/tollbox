"use client";

/**
 * Tightly clustered 3D studio-rendered metallic coins on the right blueprint flank.
 * Outer .handoff-right-N wrappers isolate Trigger 1 from inner .pin-right-N elements
 * owned by Trigger 2, guaranteeing zero scroll seam snap.
 */
export function CoinsCluster() {
  return (
    <div
      aria-hidden="true"
      className="hidden lg:block pointer-events-none select-none absolute right-0 top-1/2 -translate-y-1/2 w-[310px] xl:w-[360px] h-[560px] z-20"
    >
      <div className="handoff-right-1 will-change-transform absolute -right-[26px] xl:-right-[18px] top-[52px] w-[196px] xl:w-[222px]">
        <img
          src="/landing/coin-gold-bars.png"
          alt=""
          width={512}
          height={512}
          className="pin-right-1 will-change-transform w-full h-auto"
          style={{
            filter: "drop-shadow(-10px 22px 28px rgba(2,14,32,0.58))",
            transform: "rotate(10deg)",
          }}
        />
      </div>

      <div className="handoff-right-2 will-change-transform absolute right-[66px] xl:right-[86px] top-[128px] w-[204px] xl:w-[228px]">
        <img
          src="/landing/coin-copper.png"
          alt=""
          width={512}
          height={512}
          className="pin-right-2 will-change-transform w-full h-auto"
          style={{
            filter: "drop-shadow(-12px 26px 32px rgba(2,14,32,0.65))",
            transform: "rotate(-6deg)",
          }}
        />
      </div>

      <div className="handoff-right-3 will-change-transform absolute right-[88px] xl:right-[112px] top-[266px] w-[196px] xl:w-[220px]">
        <img
          src="/landing/coin-silver.png"
          alt=""
          width={512}
          height={512}
          className="pin-right-3 will-change-transform w-full h-auto"
          style={{
            filter: "drop-shadow(-10px 24px 28px rgba(2,14,32,0.6))",
            transform: "rotate(-10deg)",
          }}
        />
      </div>

      <div className="handoff-right-4 will-change-transform absolute -right-[24px] xl:-right-[12px] top-[318px] w-[202px] xl:w-[226px]">
        <img
          src="/landing/coin-gold-diamond.png"
          alt=""
          width={512}
          height={512}
          className="pin-right-4 will-change-transform w-full h-auto"
          style={{
            filter: "drop-shadow(-10px 26px 30px rgba(2,14,32,0.62))",
            transform: "rotate(12deg)",
          }}
        />
      </div>
    </div>
  );
}
