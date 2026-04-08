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
      if (!res.ok) {
        setError("Onjuist wachtwoord");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Er ging iets mis");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
      {/* Subtle grid background */}
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(var(--border-subtle) 1px, transparent 1px), linear-gradient(90deg, var(--border-subtle) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
        opacity: 0.4,
      }} />

      {/* Glow */}
      <div className="fixed top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none" style={{
        background: "radial-gradient(circle, rgba(92,110,248,0.08) 0%, transparent 70%)",
      }} />

      <div className="relative w-full max-w-sm px-6">
        {/* Logo */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{
              background: "linear-gradient(135deg, var(--accent), #8b5cf6)",
              color: "white",
            }}>
              CW
            </div>
            <span className="font-semibold text-lg tracking-tight" style={{ color: "var(--text)" }}>
              Content Generator
            </span>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
            Welkom terug. Voer je wachtwoord in.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Wachtwoord"
              autoFocus
              style={{
                width: "100%",
                padding: "12px 16px",
                background: "var(--bg-input)",
                border: `1px solid ${error ? "var(--error)" : "var(--border)"}`,
                borderRadius: "var(--radius)",
                color: "var(--text)",
                fontSize: "0.9rem",
                outline: "none",
                transition: "border-color 0.15s",
              }}
              onFocus={(e) => { if (!error) e.target.style.borderColor = "var(--accent)"; }}
              onBlur={(e) => { if (!error) e.target.style.borderColor = "var(--border)"; }}
            />
          </div>

          {error && (
            <p className="text-sm flex items-center gap-1.5" style={{ color: "var(--error)" }}>
              <span>⚠</span> {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            style={{
              width: "100%",
              padding: "12px 16px",
              background: loading || !password ? "var(--bg-elevated)" : "linear-gradient(135deg, var(--accent), #7c6ef8)",
              border: "1px solid transparent",
              borderRadius: "var(--radius)",
              color: loading || !password ? "var(--text-dim)" : "white",
              fontSize: "0.9rem",
              fontWeight: 500,
              cursor: loading || !password ? "not-allowed" : "pointer",
              transition: "all 0.15s",
              fontFamily: "inherit",
            }}
          >
            {loading ? "Bezig..." : "Inloggen →"}
          </button>
        </form>
      </div>
    </div>
  );
}
