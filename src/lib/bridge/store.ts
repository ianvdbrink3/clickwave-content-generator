import { Redis } from "@upstash/redis";
import type { BridgeState } from "./types";

// Zelfde Redis-config als brand-store.ts
const redis = new Redis({
  url: (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)!,
  token: (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)!,
});

const PREFIX_STATE = "brand-bridge:";
const PREFIX_EVENTS = "brand-bridge-events:";
const EVENT_TTL_DAYS = 30;

export async function getBridgeState(brandId: string): Promise<BridgeState | null> {
  return redis.get<BridgeState>(`${PREFIX_STATE}${brandId}`);
}

export async function saveBridgeState(brandId: string, state: BridgeState): Promise<void> {
  await redis.set(`${PREFIX_STATE}${brandId}`, state);
}

/**
 * Partial update — leest huidige state, merget met updates, schrijft terug.
 * Niet atomic; bij race-conditions "wint" de laatste schrijver. Voor v1
 * acceptabel omdat events sequentieel binnenkomen van één site per brand.
 */
export async function updateBridgeState(
  brandId: string,
  updates: Partial<BridgeState>
): Promise<BridgeState | null> {
  const current = await getBridgeState(brandId);
  if (!current) return null;
  const next = { ...current, ...updates };
  await saveBridgeState(brandId, next);
  return next;
}

export async function deleteBridgeState(brandId: string): Promise<void> {
  await redis.del(`${PREFIX_STATE}${brandId}`);
}

// ─── Event log (append-only met TTL) ───────────────────────────────────────

export interface BridgeEventRecord {
  timestamp: string;
  event: string;
  payload: Record<string, unknown>;
}

/** Log een ontvangen event. Max 200 per brand gerold (FIFO). */
export async function logBridgeEvent(
  brandId: string,
  event: string,
  payload: Record<string, unknown>
): Promise<void> {
  const key = `${PREFIX_EVENTS}${brandId}`;
  const record: BridgeEventRecord = {
    timestamp: new Date().toISOString(),
    event,
    payload,
  };
  // lpush + ltrim = circular buffer van 200 items
  await redis.lpush(key, JSON.stringify(record));
  await redis.ltrim(key, 0, 199);
  // TTL opnieuw zetten zodat inactieve brands na 30 dagen opgeschoond worden
  await redis.expire(key, EVENT_TTL_DAYS * 24 * 60 * 60);
}

export async function getRecentEvents(
  brandId: string,
  limit = 50
): Promise<BridgeEventRecord[]> {
  const key = `${PREFIX_EVENTS}${brandId}`;
  const raw = await redis.lrange(key, 0, limit - 1);
  return raw
    .map((r) => {
      try {
        // Upstash Redis deserialiseert JSON al automatisch als het geschreven
        // is als object; voor strings blijft het string.
        return typeof r === "string" ? (JSON.parse(r) as BridgeEventRecord) : (r as BridgeEventRecord);
      } catch {
        return null;
      }
    })
    .filter(Boolean) as BridgeEventRecord[];
}

/**
 * Afgeleide connection-state vanuit lastHeartbeat.
 */
export function deriveConnectionState(state: BridgeState): BridgeState["connectionState"] {
  if (!state.enabled) return "not_configured";
  if (!state.lastHeartbeat) return "disconnected";
  const diffSec = (Date.now() - Date.parse(state.lastHeartbeat)) / 1000;
  if (diffSec > 24 * 3600) return "disconnected";
  if (diffSec > 8 * 3600) return "stale";
  return "healthy";
}
