/**
 * Clickwave Bridge — shared types tussen SaaS en plugin.
 *
 * Wijzigingen hier zijn breaking changes voor het protocol. Bump de
 * BRIDGE_PROTOCOL_VERSION constant bij iedere wijziging en documenteer
 * in de plugin-changelog.
 */

export const BRIDGE_PROTOCOL_VERSION = "1.0.0" as const;

// ─── Event envelope (alle plugin → SaaS events) ────────────────────────────

export interface BridgeEventEnvelope {
  event: string;
  site_url: string;
  timestamp: string; // ISO 8601
  plugin_version: string;
}

// ─── Specifieke event payloads ─────────────────────────────────────────────

export interface PluginActivatedEvent extends BridgeEventEnvelope {
  event: "plugin-activated";
  wp_version: string;
  php_version: string;
}

export interface HeartbeatEvent extends BridgeEventEnvelope {
  event: "heartbeat";
  wp_version: string;
  php_version: string;
  active_theme?: string;
  memory_usage?: string;
  test?: boolean; // true als handmatig getriggerd via admin UI
}

export interface ErrorEvent extends BridgeEventEnvelope {
  event: "error";
  operation: string;
  message: string;
  context?: Record<string, unknown>;
  severity: "warn" | "error";
}

// Preview voor Week 4: content-changed event
export interface ContentChangedEvent extends BridgeEventEnvelope {
  event: "content-changed";
  post: {
    id: number;
    type: string;
    title: string;
    modified: string;
    modified_by?: string;
    source: "manual" | "clickwave";
  };
}

export type BridgeEvent =
  | PluginActivatedEvent
  | HeartbeatEvent
  | ErrorEvent
  | ContentChangedEvent;

// ─── Connection state (afgeleid, voor dashboard) ───────────────────────────

export type BridgeConnectionState =
  | "not_configured"
  | "healthy"
  | "stale"
  | "disconnected"
  | "error";

// ─── Brand.bridge (uitbreiding op bestaande BrandProfile) ──────────────────

export interface BridgeState {
  enabled: boolean;
  /** bcrypt-hash van de token; zelf nooit terugsturen aan clients */
  tokenHash: string;
  /** plain webhook secret (voor HMAC signing van plugin → saas) */
  webhookSecret: string;
  /** Laatste heartbeat ontvangen, ISO 8601 UTC */
  lastHeartbeat?: string;
  /** Plugin-versie gerapporteerd bij laatste activation/heartbeat */
  pluginVersion?: string;
  /** Eerste plugin-activated event */
  pluginInstalledAt?: string;
  /** Laatste profile-export call */
  lastExportAt?: string;
  /** Huidige afgeleide status voor dashboard */
  connectionState: BridgeConnectionState;
}

// ─── Headers die SaaS van plugin ontvangt ──────────────────────────────────

export const BRIDGE_HEADERS = {
  SITE_URL: "x-clickwave-site-url",
  BRAND_ID: "x-clickwave-brand-id",
  TIMESTAMP: "x-clickwave-timestamp",
  SIGNATURE: "x-clickwave-signature",
} as const;
