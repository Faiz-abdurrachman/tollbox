import { NextResponse } from "next/server";
import { checkRateLimit, fetchLiveStatus } from "@/lib/stellar-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!checkRateLimit(request, 60)) {
    return NextResponse.json({ error: "Rate limit reached." }, { status: 429 });
  }
  try {
    const status = await fetchLiveStatus();
    return NextResponse.json(status, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to query Stellar Testnet RPC";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
