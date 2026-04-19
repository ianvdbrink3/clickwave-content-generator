import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature, extractBridgeHeaders } from "@/lib/bridge/auth";
import { getBridgeState, updateBridgeState, logBridgeEvent, deriveConnectionState } from "@/lib/bridge/store";
import type { PluginActivatedEvent } from "@/lib/bridge/types";

/**
 * POST /api/bridge/events/plugin-activated
 *
 * Called by the plugin on activation (token entered + saved for the first time,
 * or after a re-activation). Sets pluginInstalledAt if not yet set, bumps
 * lastHeartbeat, records pluginVersion.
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

  let payload: PluginActivatedEvent;
  try {
    payload = JSON.parse(rawBody) as PluginActivatedEvent;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const updated = await updateBridgeState(headers.brandId, {
    enabled: true,
    lastHeartbeat: now,
    pluginVersion: payload.plugin_version,
    // Alleen zetten als nog niet eerder:
    pluginInstalledAt: state.pluginInstalledAt ?? now,
  });

  if (updated) {
    updated.connectionState = deriveConnectionState(updated);
    await updateBridgeState(headers.brandId, {
      connectionState: updated.connectionState,
    });
  }

  await logBridgeEvent(headers.brandId, "plugin-activated", {
    wp_version: payload.wp_version,
    php_version: payload.php_version,
    plugin_version: payload.plugin_version,
    site_url: payload.site_url,
  });

  return NextResponse.json({
    ok: true,
    message: "Plugin registered successfully",
    brand_id: headers.brandId,
    received_at: now,
  });
}

export async function GET() {
  return NextResponse.json({ error: "method_not_allowed" }, { status: 405 });
}
