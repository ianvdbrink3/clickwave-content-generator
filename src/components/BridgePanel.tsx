"use client";

import { useEffect, useState } from "react";

interface BridgePanelProps {
  brandId: string;
  brandName: string;
}

interface BridgeStatus {
  configured: boolean;
  enabled?: boolean;
  last_heartbeat?: string | null;
  plugin_version?: string | null;
  plugin_installed_at?: string | null;
  connection_state?: string;
}

interface GeneratedCredentials {
  token: string;
  webhook_secret: string;
  generated_at: string;
}

const S = {
  panel: {
    background: "var(--black-2)",
    border: "1px solid var(--border)",
    borderRadius: "12px",
    padding: "24px",
  } as React.CSSProperties,
  title: {
    fontFamily: "'DM Serif Display', serif",
    fontSize: "15px",
    fontWeight: 400,
    color: "var(--text)",
    letterSpacing: "-0.01em",
    marginBottom: "20px",
    paddingBottom: "12px",
    borderBottom: "1px solid rgba(201,168,76,0.1)",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  } as React.CSSProperties,
  btn: {
    padding: "8px 16px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
    border: "1px solid var(--border)",
    fontFamily: "inherit",
    transition: "all 0.15s",
  } as React.CSSProperties,
  label: {
    display: "block",
    fontSize: "12px",
    fontWeight: 500,
    color: "var(--text-muted)",
    marginBottom: "6px",
    letterSpacing: "0.01em",
  } as React.CSSProperties,
  code: {
    display: "block",
    padding: "10px 12px",
    background: "var(--black-3)",
    border: "1px solid var(--border)",
    borderRadius: "6px",
    fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
    fontSize: "12px",
    color: "var(--text)",
    wordBreak: "break-all" as const,
  } as React.CSSProperties,
  statusDot: {
    display: "inline-block",
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    marginRight: "8px",
  } as React.CSSProperties,
};

const STATE_COLORS: Record<string, string> = {
  not_configured: "#646970",
  healthy: "#3ecf8e",
  stale: "#dba617",
  disconnected: "#f87171",
  error: "#f87171",
};

const STATE_LABELS: Record<string, string> = {
  not_configured: "Niet geconfigureerd",
  healthy: "Verbonden",
  stale: "Geen recente heartbeat",
  disconnected: "Niet verbonden",
  error: "Verbindingsfout",
};

export default function BridgePanel({ brandId, brandName }: BridgePanelProps) {
  const [status, setStatus] = useState<BridgeStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [credentials, setCredentials] = useState<GeneratedCredentials | null>(null);
  const [error, setError] = useState("");

  async function loadStatus() {
    setLoading(true);
    try {
      const res = await fetch(`/api/brands/${brandId}/bridge-token`);
      const data = await res.json();
      setStatus(data);
    } catch (err: any) {
      setError(err.message ?? "Onbekende fout bij laden status");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, [brandId]);

  async function handleGenerate() {
    if (status?.configured && !confirm("Er bestaat al een token voor deze brand. Opnieuw genereren maakt het oude token ongeldig. Doorgaan?")) {
      return;
    }
    setGenerating(true);
    setError("");
    try {
      const res = await fetch(`/api/brands/${brandId}/bridge-token`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Genereren mislukt");
      setCredentials({
        token: data.token,
        webhook_secret: data.webhook_secret,
        generated_at: data.generated_at,
      });
      await loadStatus();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDisable() {
    if (!confirm("Bridge uitschakelen voor deze brand? Plugin op de klantsite verliest verbinding.")) {
      return;
    }
    try {
      await fetch(`/api/brands/${brandId}/bridge-token`, { method: "DELETE" });
      setCredentials(null);
      await loadStatus();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text).catch(() => {
      // noop — clipboard may not be available in some browsers
    });
  }

  const stateKey = status?.connection_state ?? (status?.configured ? "disconnected" : "not_configured");
  const stateColor = STATE_COLORS[stateKey] ?? STATE_COLORS.disconnected;
  const stateLabel = STATE_LABELS[stateKey] ?? stateKey;

  return (
    <div style={S.panel}>
      <div style={S.title}>
        <span style={{ fontSize: "15px" }}>⇌</span>
        Bridge Plugin
      </div>

      {error && (
        <div style={{
          padding: "12px 16px",
          background: "rgba(248,113,113,0.06)",
          border: "1px solid rgba(248,113,113,0.15)",
          borderRadius: "8px",
          color: "var(--error)",
          fontSize: "13.5px",
          marginBottom: "16px",
        }}>
          {error}
        </div>
      )}

      {/* Status row */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" }}>
        <span style={{ ...S.statusDot, background: stateColor }} />
        <span style={{ fontSize: "13px", color: "var(--text)" }}>{stateLabel}</span>
        {status?.plugin_version && (
          <span style={{ fontSize: "12px", color: "var(--text-dim)", marginLeft: "auto" }}>
            Plugin v{status.plugin_version}
          </span>
        )}
      </div>

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Laden…</p>
      ) : status?.configured ? (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
            {status.plugin_installed_at && (
              <div>
                <label style={S.label}>Plugin geïnstalleerd</label>
                <div style={{ fontSize: "13px", color: "var(--text)" }}>
                  {new Date(status.plugin_installed_at).toLocaleString("nl-NL")}
                </div>
              </div>
            )}
            {status.last_heartbeat && (
              <div>
                <label style={S.label}>Laatste heartbeat</label>
                <div style={{ fontSize: "13px", color: "var(--text)" }}>
                  {new Date(status.last_heartbeat).toLocaleString("nl-NL")}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              onClick={handleGenerate}
              disabled={generating}
              style={{ ...S.btn, background: "var(--black-3)", color: "var(--text-muted)" }}
            >
              {generating ? "Genereren…" : "Token opnieuw genereren"}
            </button>
            <button
              onClick={handleDisable}
              style={{
                ...S.btn,
                background: "rgba(248,113,113,0.06)",
                borderColor: "rgba(248, 113, 113, 0.2)",
                color: "var(--error)",
              }}
            >
              Bridge uitschakelen
            </button>
          </div>
        </>
      ) : (
        <>
          <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
            Voor {brandName} is nog geen bridge-token gegenereerd. Klik hieronder om een token aan te maken en installeer daarna de Clickwave Bridge plugin op de WordPress site.
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            style={{
              ...S.btn,
              background: generating ? "var(--black-3)" : "var(--gold)",
              borderColor: generating ? "var(--border)" : "var(--gold)",
              color: generating ? "var(--text-dim)" : "var(--black)",
            }}
          >
            {generating ? "Genereren…" : "Genereer bridge-token"}
          </button>
        </>
      )}

      {/* Show newly generated credentials once */}
      {credentials && (
        <div style={{
          marginTop: "20px",
          padding: "16px",
          background: "rgba(201,168,76,0.05)",
          border: "1px solid rgba(201,168,76,0.2)",
          borderRadius: "8px",
        }}>
          <p style={{
            fontSize: "12px",
            color: "var(--gold)",
            fontWeight: 500,
            marginBottom: "12px",
            marginTop: 0,
          }}>
            Bewaar deze gegevens nu — ze zijn na sluiten niet meer opvraagbaar.
          </p>

          <label style={S.label}>Brand ID</label>
          <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
            <code style={{ ...S.code, flex: 1 }}>{brandId}</code>
            <button style={S.btn} onClick={() => copy(brandId)}>Kopieer</button>
          </div>

          <label style={S.label}>Token</label>
          <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
            <code style={{ ...S.code, flex: 1 }}>{credentials.token}</code>
            <button style={S.btn} onClick={() => copy(credentials.token)}>Kopieer</button>
          </div>

          <label style={S.label}>Webhook secret</label>
          <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
            <code style={{ ...S.code, flex: 1 }}>{credentials.webhook_secret}</code>
            <button style={S.btn} onClick={() => copy(credentials.webhook_secret)}>Kopieer</button>
          </div>

          <p style={{ fontSize: "12px", color: "var(--text-dim)", marginTop: "12px", marginBottom: 0 }}>
            Plak deze drie waardes in de Clickwave Bridge plugin settings op <strong>{brandName}</strong>&apos;s WordPress site (Instellingen → Clickwave Bridge).
          </p>
        </div>
      )}
    </div>
  );
}
