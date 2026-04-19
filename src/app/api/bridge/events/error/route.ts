import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature, extractBridgeHeaders } from "@/lib/bridge/auth";
import { getBridgeState, logBridgeEvent } from "@/lib/bridge/store";
import type { ErrorEvent } from "@/lib/bridge/types";

/**
 * POST /api/bridge/events/error
 *
 * Called by the plugin when it catches a retryable or unretryable failure.
 * We log it in the bridge event log so the agency-dashboard can surface
 * recent errors per brand.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const headers = extractBridgeHeaders(request.headers);

  if (!headers.brandId) {
    return NextResponse.json({ error: "missing_brand_id" }, { status: 400 });
  }

  const state = await getBridgeState(headers.brandId);
  if (!state) {
    return NextResponse.json({ error: "brand_not_configured" }, { status: 404 });
  }

  if (headers.timestamp && headers.signature) {
    const sigResult = verifyWebhookSignature(
      rawBody,
      headers.timestamp,
      headers.signature,
      state.webhookSecret
    );
    if (!sigResult.ok) {
      return NextResponse.json(
        { error: "signature_invalid", reason: sigResult.reason },
        { status: 401 }
      );
    }
  }

  let payload: ErrorEvent;
  try {
    payload = JSON.parse(rawBody) as ErrorEvent;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  await logBridgeEvent(headers.brandId, "error", {
    operation: payload.operation,
    message: payload.message,
    severity: payload.severity,
    context: payload.context,
    plugin_version: payload.plugin_version,
  });

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ error: "method_not_allowed" }, { status: 405 });
}
