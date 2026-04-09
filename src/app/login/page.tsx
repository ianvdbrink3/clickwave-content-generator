"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) { setError("Onjuist wachtwoord"); setLoading(false); return; }
      router.push("/");
      router.refresh();
    } catch {
      setError("Er ging iets mis");
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--black)",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Radial gold glow behind card */}
      <div style={{
        position: "absolute",
        width: "600px", height: "600px",
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 65%)",
        top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        pointerEvents: "none",
      }} />

      {/* Horizontal gold line top */}
      <div style={{
        position: "absolute", top: 0, left: "15%", right: "15%", height: "1px",
        background: "linear-gradient(90deg, transparent, var(--gold-line), transparent)",
      }} />

      <div style={{
        width: "100%", maxWidth: "380px",
        padding: "48px 40px",
        background: "linear-gradient(160deg, var(--black-2) 0%, var(--black-1) 100%)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-xl)",
        boxShadow: "0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(201,168,76,0.04) inset",
        animation: "fadeUp 0.5s ease both",
        position: "relative",
      }}>
        {/* Inner top shimmer line */}
        <div style={{
          position: "absolute", top: 0, left: "20%", right: "20%", height: "1px",
          background: "linear-gradient(90deg, transparent, rgba(201,168,76,0.4), transparent)",
          borderRadius: "1px",
        }} />

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div style={{
            width: "48px", height: "48px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, var(--gold-muted), var(--gold-dim))",
            border: "1px solid var(--gold-line)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px",
            boxShadow: "0 8px 24px rgba(201,168,76,0.15)",
          }}>
            <span style={{ fontSize: "16px", fontWeight: 700, color: "var(--gold-bright)", letterSpacing: "0.02em" }}>CW</span>
          </div>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "22px", color: "var(--text)", letterSpacing: "-0.02em", lineHeight: 1.2 }}>
            Clickwave
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Content Generator
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ position: "relative" }}>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Wachtwoord"
              autoFocus
              style={{
                width: "100%",
                padding: "12px 16px",
                background: "var(--black-3)",
                border: `1px solid ${error ? "var(--error)" : "rgba(201,168,76,0.15)"}`,
                borderRadius: "var(--radius)",
                color: "var(--text)",
                fontSize: "14px",
                outline: "none",
                fontFamily: "inherit",
                transition: "border-color 0.2s, box-shadow 0.2s",
              }}
              onFocus={e => {
                if (!error) {
                  e.target.style.borderColor = "rgba(201,168,76,0.5)";
                  e.target.style.boxShadow = "0 0 0 3px rgba(201,168,76,0.06)";
                }
              }}
              onBlur={e => {
                if (!error) {
                  e.target.style.borderColor = "rgba(201,168,76,0.15)";
                  e.target.style.boxShadow = "none";
                }
              }}
            />
          </div>

          {error && (
            <p style={{ fontSize: "12.5px", color: "var(--error)", display: "flex", alignItems: "center", gap: "6px" }}>
              <span>⚠</span> {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            style={{
              padding: "12px 16px",
              background: loading || !password
                ? "var(--black-3)"
                : "linear-gradient(135deg, var(--gold-dim) 0%, var(--gold) 50%, var(--gold-dim) 100%)",
              backgroundSize: "200% auto",
              border: `1px solid ${loading || !password ? "var(--border-sub)" : "rgba(201,168,76,0.3)"}`,
              borderRadius: "var(--radius)",
              color: loading || !password ? "var(--text-dim)" : "var(--black)",
              fontSize: "13.5px",
              fontWeight: 600,
              cursor: loading || !password ? "not-allowed" : "pointer",
              fontFamily: "inherit",
              letterSpacing: "0.02em",
              transition: "all 0.2s",
              animation: loading || !password ? "none" : "shimmer 2s linear infinite",
            }}
            onMouseEnter={e => {
              if (!loading && password) (e.currentTarget.style.transform = "translateY(-1px)");
            }}
            onMouseLeave={e => {
              (e.currentTarget.style.transform = "translateY(0)");
            }}
          >
            {loading ? "Bezig..." : "Inloggen"}
          </button>
        </form>
      </div>

      {/* Bottom line */}
      <div style={{
        position: "absolute", bottom: 0, left: "15%", right: "15%", height: "1px",
        background: "linear-gradient(90deg, transparent, var(--gold-line), transparent)",
      }} />
    </div>
  );
}
