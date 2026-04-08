"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BrandCard from "@/components/BrandCard";
import { BrandProfile } from "@/lib/types";

export default function Dashboard() {
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/brands")
      .then(res => res.json())
      .then(data => { setBrands(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = brands.filter(
    b => b.name.toLowerCase().includes(search.toLowerCase()) ||
         b.websiteUrl.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "32px" }}>
        <div>
          <h1 style={{ fontSize: "22px", fontWeight: 600, color: "var(--text)", margin: 0, letterSpacing: "-0.02em" }}>
            Dashboard
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "13.5px", marginTop: "4px" }}>
            {loading ? "Laden..." : `${brands.length} klant${brands.length !== 1 ? "en" : ""}`}
          </p>
        </div>
        <Link href="/brands/new" style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          padding: "8px 16px",
          background: "var(--accent)",
          color: "white",
          borderRadius: "8px",
          fontSize: "13.5px",
          fontWeight: 500,
          textDecoration: "none",
          transition: "opacity 0.15s",
        }}>
          + Nieuwe klant
        </Link>
      </div>

      {/* Search */}
      <div style={{ marginBottom: "24px" }}>
        <input
          type="text"
          placeholder="Zoek klant..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: "280px",
            padding: "9px 14px",
            background: "var(--bg-input)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
            color: "var(--text)",
            fontSize: "13.5px",
            outline: "none",
            fontFamily: "inherit",
          }}
        />
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
          {[1,2,3].map(i => (
            <div key={i} style={{ height: "160px", background: "var(--bg-card)", borderRadius: "12px", border: "1px solid var(--border-subtle)", opacity: 0.5 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "64px 32px",
          background: "var(--bg-card)",
          borderRadius: "16px",
          border: "1px solid var(--border-subtle)",
        }}>
          <div style={{ fontSize: "32px", marginBottom: "12px" }}>◈</div>
          <p style={{ color: "var(--text-muted)", marginBottom: "16px", fontSize: "14px" }}>
            {search ? "Geen klanten gevonden" : "Nog geen klanten toegevoegd"}
          </p>
          {!search && (
            <Link href="/brands/new" style={{ color: "var(--accent)", fontSize: "13.5px", textDecoration: "none" }}>
              Voeg je eerste klant toe →
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
          {filtered.map(brand => <BrandCard key={brand.id} brand={brand} />)}
        </div>
      )}
    </div>
  );
}
