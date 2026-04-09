import Link from "next/link";
import { BrandProfile } from "@/lib/types";

export default function BrandCard({ brand }: { brand: BrandProfile }) {
  const hasWp = brand.wp.username && brand.wp.applicationPassword;

  return (
    <div
      style={{
        background: "linear-gradient(160deg, var(--black-2) 0%, var(--black-1) 100%)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        padding: "24px",
        transition: "all 0.2s",
        cursor: "default",
        position: "relative",
        overflow: "hidden",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = "rgba(201,168,76,0.25)";
        e.currentTarget.style.boxShadow = "0 12px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(201,168,76,0.06) inset";
        e.currentTarget.style.transform = "translateY(-2px)";
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = "var(--border)";
        e.currentTarget.style.boxShadow = "none";
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      {/* Top shimmer line */}
      <div style={{
        position: "absolute", top: 0, left: "10%", right: "10%", height: "1px",
        background: "linear-gradient(90deg, transparent, rgba(201,168,76,0.25), transparent)",
      }} />

      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span style={{
              width: "8px", height: "8px",
              borderRadius: "50%",
              background: brand.style.primaryColor,
              boxShadow: `0 0 6px ${brand.style.primaryColor}66`,
              flexShrink: 0,
            }} />
            <h3 style={{
              fontSize: "15px",
              fontWeight: 500,
              color: "var(--text)",
              letterSpacing: "-0.01em",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}>
              {brand.name}
            </h3>
          </div>
          <a href={brand.websiteUrl} target="_blank" rel="noopener" style={{
            fontSize: "11.5px",
            color: "var(--text-dim)",
            textDecoration: "none",
            paddingLeft: "16px",
          }}>
            {brand.websiteUrl.replace(/^https?:\/\//, "")}
          </a>
        </div>
        <span style={{
          fontSize: "10px",
          fontWeight: 500,
          padding: "3px 9px",
          borderRadius: "20px",
          background: hasWp ? "rgba(74, 222, 128, 0.08)" : "rgba(201,168,76,0.08)",
          border: `1px solid ${hasWp ? "rgba(74,222,128,0.2)" : "rgba(201,168,76,0.2)"}`,
          color: hasWp ? "var(--success)" : "var(--gold)",
          flexShrink: 0,
          marginLeft: "8px",
          letterSpacing: "0.04em",
        }}>
          {hasWp ? "WP ✓" : "WP —"}
        </span>
      </div>

      {/* Meta tags */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        {[brand.tone.formality, `${brand.referenceContent.length} ref`, brand.tone.perspective].map((tag, i) => (
          <span key={i} style={{
            fontSize: "10.5px",
            padding: "2px 8px",
            borderRadius: "4px",
            background: "var(--black-3)",
            color: "var(--text-dim)",
            border: "1px solid var(--border-sub)",
            letterSpacing: "0.02em",
          }}>
            {tag}
          </span>
        ))}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: "8px" }}>
        <Link href={`/brands/${brand.id}/generate`} style={{
          flex: 1,
          textAlign: "center",
          padding: "8px 12px",
          background: "linear-gradient(135deg, var(--gold-muted), var(--gold-dim))",
          border: "1px solid rgba(201,168,76,0.2)",
          color: "var(--gold-bright)",
          borderRadius: "var(--radius)",
          fontSize: "12.5px",
          fontWeight: 500,
          textDecoration: "none",
          letterSpacing: "0.01em",
          transition: "all 0.15s",
        }}>
          Genereer
        </Link>
        <Link href={`/brands/${brand.id}`} style={{
          padding: "8px 16px",
          background: "var(--black-3)",
          border: "1px solid var(--border-sub)",
          color: "var(--text-muted)",
          borderRadius: "var(--radius)",
          fontSize: "12.5px",
          textDecoration: "none",
          transition: "all 0.15s",
        }}>
          Bewerk
        </Link>
      </div>
    </div>
  );
}
