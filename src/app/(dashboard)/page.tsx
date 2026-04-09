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

  const filtered = brands.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.websiteUrl.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ animation: "fadeUp 0.4s ease both" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "40px" }}>
        <div>
          <div style={{ fontSize: "11px", color: "var(--gold)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "8px" }}>
            Clickwave — Content Generator
          </div>
          <h1 style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: "32px",
            fontWeight: 400,
            color: "var(--text)",
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
          }}>
            {loading ? "Laden..." : `${brands.length} klant${brands.length !== 1 ? "en" : ""}`}
          </h1>
        </div>
        <Link href="/brands/new" style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 20px",
          background: "linear-gradient(135deg, var(--gold-dim), var(--gold))",
          color: "var(--black)",
          borderRadius: "var(--radius)",
          fontSize: "13px",
          fontWeight: 600,
          textDecoration: "none",
          letterSpacing: "0.01em",
          boxShadow: "0 4px 16px rgba(201,168,76,0.2)",
          transition: "all 0.2s",
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = "translateY(-1px)";
          e.currentTarget.style.boxShadow = "0 8px 24px rgba(201,168,76,0.3)";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "0 4px 16px rgba(201,168,76,0.2)";
        }}
        >
          + Nieuwe klant
        </Link>
      </div>

      {/* Gold divider */}
      <div style={{ height: "1px", background: "linear-gradient(90deg, var(--gold-line), transparent)", marginBottom: "32px" }} />

      {/* Search */}
      <div style={{ marginBottom: "32px" }}>
        <input
          type="text"
          placeholder="Zoek klant..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: "280px",
            padding: "9px 14px",
            background: "var(--black-2)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            color: "var(--text)",
            fontSize: "13.5px",
            outline: "none",
            fontFamily: "inherit",
            transition: "border-color 0.2s",
          }}
          onFocus={e => e.target.style.borderColor = "rgba(201,168,76,0.4)"}
          onBlur={e => e.target.style.borderColor = "var(--border)"}
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
          {[1,2,3].map(i => (
            <div key={i} style={{
              height: "180px",
              background: "linear-gradient(135deg, var(--black-2), var(--black-3))",
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--border-sub)",
              opacity: 0.4,
            }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "80px 40px",
          background: "var(--black-2)",
          borderRadius: "var(--radius-xl)",
          border: "1px solid var(--border)",
        }}>
          <div style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: "48px",
            color: "var(--gold-dim)",
            marginBottom: "16px",
            opacity: 0.4,
          }}>◈</div>
          <p style={{ color: "var(--text-muted)", marginBottom: "20px", fontSize: "14px" }}>
            {search ? "Geen klanten gevonden" : "Voeg je eerste klant toe"}
          </p>
          {!search && (
            <Link href="/brands/new" style={{ color: "var(--gold)", fontSize: "13.5px", textDecoration: "none" }}>
              Begin hier →
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "16px" }}>
          {filtered.map((brand, i) => (
            <div key={brand.id} style={{ animation: `fadeUp 0.4s ease ${i * 0.05}s both` }}>
              <BrandCard brand={brand} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
