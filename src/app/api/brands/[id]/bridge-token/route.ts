import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { generateBridgeCredentials } from "@/lib/bridge/auth";
import { getBridgeState, saveBridgeState } from "@/lib/bridge/store";
import type { BridgeState } from "@/lib/bridge/types";

/**
 * POST /api/brands/[id]/bridge-token
 *
 * Generates (or regenerates) a bridge token + webhook secret for a brand.
 * The raw token is returned ONE TIME. The stored state keeps only the hash.
 *
 * Auth: this is an internal agency-only endpoint. For v1 we rely on the
 * fact that the dashboard is private — there's no public auth check yet.
 * Add a session check here once auth-middleware is in place.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const brand = await getBrand(id);
  if (!brand) {
    return NextResponse.json({ error: "brand_not_found" }, { status: 404 });
  }

  const { token, tokenHash, webhookSecret } = generateBridgeCredentials();

  const existing = await getBridgeState(id);
  const now = new Date().toISOString();

  const state: BridgeState = {
    enabled: true,
    tokenHash,
    webhookSecret,
    lastHeartbeat: existing?.lastHeartbeat,
    pluginVersion: existing?.pluginVersion,
    pluginInstalledAt: existing?.pluginInstalledAt,
    lastExportAt: existing?.lastExportAt,
    connectionState: existing?.connectionState ?? "disconnected",
  };

  await saveBridgeState(id, state);

  return NextResponse.json({
    ok: true,
    brand_id: id,
    token,               // raw — only shown this one time
    webhook_secret: webhookSecret,
    generated_at: now,
    warning: "Bewaar dit token veilig. Na sluiten van deze response is het niet meer opvraagbaar.",
  });
}

/**
 * GET /api/brands/[id]/bridge-token
 *
 * Returns the current bridge state (without raw token/secret). For the
 * agency-dashboard to show connection status.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const brand = await getBrand(id);
  if (!brand) {
    return NextResponse.json({ error: "brand_not_found" }, { status: 404 });
  }

  const state = await getBridgeState(id);
  if (!state) {
    return NextResponse.json({
      configured: false,
      brand_id: id,
    });
  }

  // Don't leak secrets
  return NextResponse.json({
    configured: true,
    brand_id: id,
    enabled: state.enabled,
    last_heartbeat: state.lastHeartbeat ?? null,
    plugin_version: state.pluginVersion ?? null,
    plugin_installed_at: state.pluginInstalledAt ?? null,
    last_export_at: state.lastExportAt ?? null,
    connection_state: state.connectionState,
  });
}

/**
 * DELETE /api/brands/[id]/bridge-token
 *
 * Disables the bridge for this brand. Old token stops working.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const existing = await getBridgeState(id);
  if (!existing) {
    return NextResponse.json({ ok: true, message: "already_disabled" });
  }

  await saveBridgeState(id, {
    ...existing,
    enabled: false,
    connectionState: "disconnected",
  });

  return NextResponse.json({ ok: true });
}
