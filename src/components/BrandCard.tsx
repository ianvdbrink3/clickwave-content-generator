import Link from "next/link";
import { BrandProfile } from "@/lib/types";

export default function BrandCard({ brand }: { brand: BrandProfile }) {
  const hasWp = brand.wp.username && brand.wp.applicationPassword;

  return (
    <div style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "12px",
      padding: "20px",
      transition: "border-color 0.15s",
    }}
    onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border)")}
    onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border-subtle)")}
    >
      {/* Top row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "3px",
          }}>
            {/* Color dot */}
            <span style={{
              width: "10px",
              height: "10px",
              borderRadius: "50%",
              background: brand.style.primaryColor,
              flexShrink: 0,
            }} />
            <h3 style={{
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--text)",
              margin: 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}>
              {brand.name}
            </h3>
          </div>
          <a
            href={brand.websiteUrl}
            target="_blank"
            rel="noopener"
            style={{ fontSize: "12px", color: "var(--text-dim)", textDecoration: "none" }}
          >
            {brand.websiteUrl.replace(/^https?:\/\//, "")}
          </a>
        </div>
        <span style={{
          fontSize: "10px",
          fontWeight: 500,
          padding: "3px 8px",
          borderRadius: "20px",
          background: hasWp ? "rgba(62, 207, 142, 0.1)" : "rgba(251, 191, 36, 0.1)",
          color: hasWp ? "var(--success)" : "var(--warning)",
          flexShrink: 0,
          marginLeft: "8px",
        }}>
          {hasWp ? "WP ✓" : "WP —"}
        </span>
      </div>

      {/* Meta */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
        <span style={{ fontSize: "11px", color: "var(--text-dim)" }}>
          {brand.tone.formality}
        </span>
        <span style={{ fontSize: "11px", color: "var(--text-dim)" }}>·</span>
        <span style={{ fontSize: "11px", color: "var(--text-dim)" }}>
          {brand.referenceContent.length} referentie{brand.referenceContent.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: "8px" }}>
        <Link href={`/brands/${brand.id}/generate`} style={{
          flex: 1,
          textAlign: "center",
          padding: "7px 12px",
          background: "var(--accent)",
          color: "white",
          borderRadius: "7px",
          fontSize: "12.5px",
          fontWeight: 500,
          textDecoration: "none",
        }}>
          Genereer
        </Link>
        <Link href={`/brands/${brand.id}`} style={{
          padding: "7px 14px",
          background: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          color: "var(--text-muted)",
          borderRadius: "7px",
          fontSize: "12.5px",
          textDecoration: "none",
        }}>
          Bewerk
        </Link>
      </div>
    </div>
  );
}
