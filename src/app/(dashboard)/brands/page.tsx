"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandProfile } from "@/lib/types";

export default function BrandsPage() {
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/brands")
      .then(res => res.json())
      .then(data => { setBrands(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Laden...</p>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "28px" }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: "28px", fontWeight: 400, color: "var(--text)", margin: 0, letterSpacing: "-0.02em" }}>Klanten</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "13.5px", marginTop: "4px" }}>{brands.length} brand profile{brands.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/brands/new" style={{
          padding: "8px 16px", background: "var(--gold)", color: "var(--black)",
          borderRadius: "8px", fontSize: "13.5px", fontWeight: 500, textDecoration: "none",
        }}>
          + Nieuwe klant
        </Link>
      </div>

      {brands.length === 0 ? (
        <div style={{ textAlign: "center", padding: "64px", background: "var(--black-2)", borderRadius: "12px", border: "1px solid var(--border)" }}>
          <p style={{ color: "var(--text-muted)", marginBottom: "12px" }}>Nog geen klanten</p>
          <Link href="/brands/new" style={{ color: "var(--gold)", fontSize: "13.5px", textDecoration: "none" }}>Voeg je eerste klant toe →</Link>
        </div>
      ) : (
        <div style={{ background: "var(--black-2)", borderRadius: "12px", border: "1px solid var(--border)", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["Naam", "Website", "WordPress", "Referenties", "Bijgewerkt", ""].map((h, i) => (
                  <th key={i} style={{
                    textAlign: i === 5 ? "right" : "left",
                    padding: "11px 16px",
                    color: "var(--text-dim)",
                    fontWeight: 500,
                    fontSize: "11.5px",
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {brands.map((brand, idx) => (
                <tr key={brand.id} style={{
                  borderBottom: idx < brands.length - 1 ? "1px solid var(--border)" : "none",
                  transition: "background 0.1s",
                }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--black-3)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: brand.style.primaryColor, flexShrink: 0 }} />
                      <span style={{ fontWeight: 500, color: "var(--text)" }}>{brand.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", color: "var(--text-muted)" }}>
                    {brand.websiteUrl.replace(/^https?:\/\//, "")}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{
                      fontSize: "11px", fontWeight: 500, padding: "2px 8px", borderRadius: "20px",
                      background: brand.wp.username ? "rgba(62,207,142,0.1)" : "rgba(251,191,36,0.1)",
                      color: brand.wp.username ? "var(--success)" : "var(--warning)",
                    }}>
                      {brand.wp.username ? "Verbonden" : "Niet ingesteld"}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", color: "var(--text-muted)" }}>{brand.referenceContent.length}</td>
                  <td style={{ padding: "12px 16px", color: "var(--text-dim)", fontSize: "12px" }}>
                    {new Date(brand.updatedAt).toLocaleDateString("nl-NL")}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <Link href={`/brands/${brand.id}/generate`} style={{ color: "var(--gold)", fontSize: "12.5px", textDecoration: "none", marginRight: "16px" }}>
                      Genereer
                    </Link>
                    <Link href={`/brands/${brand.id}`} style={{ color: "var(--text-muted)", fontSize: "12.5px", textDecoration: "none" }}>
                      Bewerk
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
