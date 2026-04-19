/**
 * Bridge auth helpers voor de SaaS-kant.
 *
 * - generateToken() — maak nieuw brand-token + webhook-secret
 * - hashToken() / verifyToken() — bcrypt-achtige flow (via built-in crypto)
 * - verifyWebhookSignature() — HMAC-verificatie van inkomende events
 *
 * Noot over hashing: we gebruiken scrypt (Node built-in) in plaats van
 * bcrypt om externe dependencies te vermijden. Veiligheidsniveau is
 * equivalent voor deze use-case.
 */

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { BRIDGE_HEADERS } from "./types";

/** Environment prefix in het token, zodat staging- en prod-tokens nooit verwisselen. */
function envPrefix(): string {
  const env = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "dev";
  if (env === "production") return "prod";
  if (env === "preview") return "preview";
  return env === "development" ? "dev" : env;
}

/**
 * Genereer een nieuw bridge-token + webhook secret voor een brand.
 * De ruwe token wordt éénmaal teruggegeven aan de UI — daarna is alleen
 * de hash bewaard.
 */
export function generateBridgeCredentials(): {
  token: string;
  tokenHash: string;
  webhookSecret: string;
} {
  const prefix = envPrefix();
  const random = randomBytes(30).toString("base64url").slice(0, 40);
  const token = `cwb_${prefix}_${random}`;
  const tokenHash = hashToken(token);

  // Webhook secret — 32 random bytes, base64url
  const webhookSecret = `cww_${randomBytes(32).toString("base64url").slice(0, 48)}`;

  return { token, tokenHash, webhookSecret };
}

/** scrypt-hash van token met random salt. Format: salt$hash (beide hex). */
export function hashToken(token: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(token, salt, 64);
  return `${salt.toString("hex")}$${hash.toString("hex")}`;
}

/** Timing-safe token verification tegen een opgeslagen hash. */
export function verifyToken(token: string, storedHash: string): boolean {
  try {
    const [saltHex, hashHex] = storedHash.split("$");
    if (!saltHex || !hashHex) return false;
    const salt = Buffer.from(saltHex, "hex");
    const expected = Buffer.from(hashHex, "hex");
    const derived = scryptSync(token, salt, 64);
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Verifieer de HMAC-signature op een inkomend event van de plugin.
 *
 * Headers die we verwachten:
 *   x-clickwave-timestamp — ISO 8601
 *   x-clickwave-signature — hex HMAC-SHA256 van (timestamp + body)
 *
 * De key is het webhook-secret dat we tijdens token-generatie hebben opgeslagen.
 */
export function verifyWebhookSignature(
  rawBody: string,
  timestamp: string,
  receivedSignature: string,
  webhookSecret: string
): { ok: true } | { ok: false; reason: string } {
  if (!timestamp || !receivedSignature) {
    return { ok: false, reason: "missing_signature_headers" };
  }

  const tsUnix = Date.parse(timestamp);
  if (!tsUnix) {
    return { ok: false, reason: "invalid_timestamp" };
  }
  const driftSeconds = Math.abs(Date.now() - tsUnix) / 1000;
  if (driftSeconds > 300) {
    return { ok: false, reason: "timestamp_outside_window" };
  }

  const expected = createHmac("sha256", webhookSecret)
    .update(timestamp + rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const receivedBuf = Buffer.from(receivedSignature, "hex");
  if (expectedBuf.length !== receivedBuf.length) {
    return { ok: false, reason: "signature_mismatch" };
  }
  if (!timingSafeEqual(expectedBuf, receivedBuf)) {
    return { ok: false, reason: "signature_mismatch" };
  }

  return { ok: true };
}

/**
 * Haal Bridge-headers uit een Next.js Request object. Next.js headers
 * zijn lowercase, de helper doet de lookup en trimt whitespace.
 */
export function extractBridgeHeaders(headers: Headers): {
  siteUrl: string | null;
  brandId: string | null;
  timestamp: string | null;
  signature: string | null;
} {
  return {
    siteUrl: headers.get(BRIDGE_HEADERS.SITE_URL)?.trim() ?? null,
    brandId: headers.get(BRIDGE_HEADERS.BRAND_ID)?.trim() ?? null,
    timestamp: headers.get(BRIDGE_HEADERS.TIMESTAMP)?.trim() ?? null,
    signature: headers.get(BRIDGE_HEADERS.SIGNATURE)?.trim() ?? null,
  };
}
