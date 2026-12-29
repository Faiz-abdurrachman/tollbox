import { NextResponse } from "next/server";
import {
  Address,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";
import {
  CONTRACTS,
  NETWORK_PASSPHRASE,
  PROTOCOL_PARAMS,
} from "@/lib/constants";
import {
  checkOrigin,
  checkRateLimit,
  extractAuthSignaturePayload,
  getRpc,
  isValidAddress,
  simulateRead,
} from "@/lib/stellar-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!checkOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  if (!checkRateLimit(request, 20)) {
    return NextResponse.json({ error: "Rate limit reached." }, { status: 429 });
  }

  let body: { accountId?: string; note?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const accountId = body.accountId || "";
  if (!isValidAddress(accountId, "C") && !isValidAddress(accountId, "G")) {
    return NextResponse.json({ error: "Valid C... or G... account required." }, { status: 400 });
  }
  const safeNote = (body.note || "tollbox").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 9) || "tollbox";

  try {
    const server = getRpc();
    const [latest, nextNonce, quote, bal] = await Promise.all([
      server.getLatestLedger(),
      simulateRead<bigint>(CONTRACTS.tollboxPaymaster, "next_nonce", [
        new Address(accountId).toScVal(),
      ]),
      simulateRead<{
        raw_fee_units: bigint;
        buffered_fee_units: bigint;
        final_fee_units: bigint;
        xlm_price_usd: bigint;
        token_price_usd: bigint;
        oracle_timestamp: bigint;
        min_floor_applied: boolean;
      }>(CONTRACTS.tollboxPaymaster, "quote_fee", [
        new Address(CONTRACTS.circleUsdcSac).toScVal(),
        nativeToScVal(BigInt(PROTOCOL_PARAMS.defaultXlmStroops), { type: "i128" }),
        nativeToScVal(BigInt(PROTOCOL_PARAMS.maxOracleAgeSecs), { type: "u64" }),
      ]),
      simulateRead<bigint>(CONTRACTS.circleUsdcSac, "balance", [
        new Address(accountId).toScVal(),
      ]),
    ]);

    if (bal < quote.final_fee_units) {
      return NextResponse.json(
        { error: `Insufficient USDC balance (need ${quote.final_fee_units.toString()} units).` },
        { status: 400 },
      );
    }

    const expirationLedger = latest.sequence + 100;
    const maxFeeUnits = quote.final_fee_units * 2n; // generous 2x cap for FX swing; transfer charges exact quote!
    const stampArgs = xdr.ScVal.scvVec([
      new Address(accountId).toScVal(),
      xdr.ScVal.scvSymbol(safeNote),
    ]);

    const op = new Contract(CONTRACTS.tollboxPaymaster).call(
      "relay_with_fee",
      new Address(accountId).toScVal(),
      new Address(CONTRACTS.circleUsdcSac).toScVal(),
      new Address(CONTRACTS.relayerPublic).toScVal(),
      nativeToScVal(BigInt(PROTOCOL_PARAMS.defaultXlmStroops), { type: "i128" }),
      nativeToScVal(maxFeeUnits, { type: "i128" }),
      nativeToScVal(expirationLedger, { type: "u32" }),
      nativeToScVal(nextNonce, { type: "u64" }),
      new Address(CONTRACTS.demoTarget).toScVal(),
      xdr.ScVal.scvBytes(Buffer.from(CONTRACTS.demoTargetWasmHash, "hex")),
      xdr.ScVal.scvSymbol("stamp"),
      stampArgs,
      nativeToScVal(BigInt(PROTOCOL_PARAMS.maxOracleAgeSecs), { type: "u64" }),
    );

    const acct = await server.getAccount(CONTRACTS.relayerPublic);
    const tx = new TransactionBuilder(acct, {
      fee: String(PROTOCOL_PARAMS.maxRelayerFeeStroops),
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(op)
      .setTimeout(60)
      .build();

    const sim = await server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      return NextResponse.json({ error: sim.error }, { status: 400 });
    }

    const rawAuths = sim.result?.auth || [];
    const authPayloads = [];
    for (const raw of rawAuths) {
      const entry =
        typeof raw === "string" ? xdr.SorobanAuthorizationEntry.fromXDR(raw, "base64") : raw;
      const parsed = extractAuthSignaturePayload(entry, expirationLedger);
      if (parsed && parsed.address === accountId) {
        authPayloads.push({
          ...parsed,
          entryBase64: entry.toXDR("base64"),
        });
      }
    }

    return NextResponse.json({
      accountId,
      note: safeNote,
      expirationLedger,
      nonce: nextNonce.toString(),
      xlmStroops: String(PROTOCOL_PARAMS.defaultXlmStroops),
      maxFeeUnits: maxFeeUnits.toString(),
      quote: {
        rawFeeUnits: quote.raw_fee_units.toString(),
        bufferedFeeUnits: quote.buffered_fee_units.toString(),
        finalFeeUnits: quote.final_fee_units.toString(),
        xlmUsd: Number(quote.xlm_price_usd) / 1e14,
        usdcUsd: Number(quote.token_price_usd) / 1e14,
        oracleTimestamp: Number(quote.oracle_timestamp),
        minFloorApplied: quote.min_floor_applied,
      },
      authPayloads,
      txXdr: tx.toXDR(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to prepare transaction";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
