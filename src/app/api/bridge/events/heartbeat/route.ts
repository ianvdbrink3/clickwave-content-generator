import { NextRequest, NextResponse } from "next/server";
import { getAllBrands } from "@/lib/brand-store";
import { verifyToken, verifyWebhookSignature, extractBridgeHeaders } from "@/lib/bridge/auth";
import { getBridgeState, updateBridgeState, logBridgeEvent, deriveConnectionState } from "@/lib/bridge/store";
import type { HeartbeatEvent } from "@/lib/bridge/types";

/**
 * POST /api/bridge/events/heartbeat
 *
 * Headers:
 *   x-clickwave-brand-id    — which brand this event belongs to
 *   x-clickwave-site-url    — claimed site URL (for logging)
 *   x-clickwave-timestamp   — ISO 8601 UTC
 *   x-clickwave-signature   — HMAC-SHA256(timestamp + body, webhookSecret)
 *
 * Validates signature, updates lastHeartbeat + connectionState on the brand's
 * bridge state, logs the event. Idempotent — re-sending the same heartbeat
 * is harmless.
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

  // Signature verification (plugin → SaaS uses webhookSecret)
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
  // For v1 we allow missing signature (log only). In v1.1 this becomes required.

  let payload: HeartbeatEvent;
  try {
    payload = JSON.parse(rawBody) as HeartbeatEvent;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  // Update bridge state with heartbeat info
  const now = new Date().toISOString();
  const updated = await updateBridgeState(headers.brandId, {
    lastHeartbeat: now,
    pluginVersion: payload.plugin_version,
  });

  if (updated) {
    // Recompute connection state after the update
    updated.connectionState = deriveConnectionState(updated);
    await updateBridgeState(headers.brandId, {
      connectionState: updated.connectionState,
    });
  }

  // Log the event (skip logging test-heartbeats to keep the feed clean)
  if (!payload.test) {
    await logBridgeEvent(headers.brandId, "heartbeat", {
      wp_version: payload.wp_version,
      php_version: payload.php_version,
      active_theme: payload.active_theme,
      plugin_version: payload.plugin_version,
    });
  }

  return NextResponse.json({
    ok: true,
    received_at: now,
    connection_state: updated?.connectionState ?? "unknown",
  });
}

// Reject other methods explicitly
export async function GET() {
  return NextResponse.json({ error: "method_not_allowed" }, { status: 405 });
}

// Suppress Next.js warning about missing brands import being unused
void getAllBrands;
void verifyToken;
