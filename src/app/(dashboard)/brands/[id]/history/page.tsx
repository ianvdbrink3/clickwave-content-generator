"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SavedContent } from "@/lib/types";

const TYPE_LABELS: Record<string, string> = {
  blog: "Blog",
  page: "Pagina",
  product: "Product",
  landing: "Landing",
  faq: "FAQ",
};

export default function HistoryPage() {
  const { id } = useParams<{ id: string }>();
  const [items, setItems] = useState<SavedContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SavedContent | null>(null);
  const [showHtml, setShowHtml] = useState(false);

  useEffect(() => {
    fetch(`/api/history?brandId=${id}`)
      .then((r) => r.json())
      .then((data) => { setItems(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  async function handleDelete(item: SavedContent) {
    await fetch(`/api/history/${item.id}?brandId=${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    if (selected?.id === item.id) setSelected(null);
  }

  const lbl = { fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" as const, letterSpacing: "0.06em" };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "28px" }}>
        <div>
          <h1 style={{ fontSize: "22px", fontWeight: 600, color: "var(--text)", margin: "0 0 4px", letterSpacing: "-0.02em" }}>Geschiedenis</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "13.5px", margin: 0 }}>
            {loading ? "Laden..." : `${items.length} gegenereerde stuk${items.length !== 1 ? "ken" : ""}`}
          </p>
        </div>
        <Link href={`/brands/${id}/generate`} style={{
          padding: "9px 18px",
          background: "linear-gradient(135deg, var(--gold-dim), var(--gold))",
          color: "var(--black)",
          borderRadius: "var(--radius)",
          fontSize: "13px",
          fontWeight: 600,
          textDecoration: "none",
        }}>
          + Nieuwe content
        </Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: selected ? "340px 1fr" : "1fr", gap: "16px", alignItems: "start" }}>

        {/* List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {loading ? (
            [1, 2, 3].map((i) => (
              <div key={i} style={{ height: "76px", background: "var(--black-2)", borderRadius: "10px", opacity: 0.4 }} />
            ))
          ) : items.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 24px", color: "var(--text-dim)", fontSize: "13.5px" }}>
              Nog geen gegenereerde content
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelected(selected?.id === item.id ? null : item)}
                style={{
                  padding: "14px 16px",
                  background: selected?.id === item.id ? "var(--black-2)" : "var(--black-1)",
                  border: `1px solid ${selected?.id === item.id ? "rgba(201,168,76,0.3)" : "var(--border)"}`,
                  borderRadius: "10px",
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                      <span style={{
                        fontSize: "10px",
                        fontWeight: 600,
                        padding: "2px 6px",
                        borderRadius: "4px",
                        background: "var(--black-3)",
                        color: "var(--gold)",
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                      }}>
                        {TYPE_LABELS[item.briefing.type] ?? item.briefing.type}
                      </span>
                      {item.wpResult?.success && (
                        <span style={{ fontSize: "10px", color: "var(--success)", fontWeight: 500 }}>● Gepubliceerd</span>
                      )}
                    </div>
                    <p style={{ fontSize: "13.5px", fontWeight: 500, color: "var(--text)", margin: "0 0 2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.content.title}
                    </p>
                    <p style={{ fontSize: "12px", color: "var(--text-dim)", margin: 0 }}>
                      {new Date(item.createdAt).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(item); }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--text-dim)",
                      cursor: "pointer",
                      fontSize: "14px",
                      padding: "2px 6px",
                      flexShrink: 0,
                    }}
                    title="Verwijderen"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Detail */}
        {selected && (
          <div style={{
            background: "linear-gradient(160deg, var(--black-2) 0%, var(--black-1) 100%)",
            border: "1px solid var(--border)",
            borderRadius: "12px",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <h2 style={{ fontSize: "15px", fontWeight: 600, color: "var(--text)", margin: 0 }}>{selected.content.title}</h2>
              <button
                onClick={() => setShowHtml(!showHtml)}
                style={{
                  background: "none",
                  border: "1px solid var(--border)",
                  borderRadius: "5px",
                  padding: "3px 8px",
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                {showHtml ? "Preview" : "HTML"}
              </button>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              {[
                { label: "Slug", value: selected.content.slug },
                { label: "Woorden", value: selected.content.wordCount },
                { label: "Leestijd", value: `${selected.content.estimatedReadingTime} min` },
              ].map((s) => (
                <div key={s.label} style={{ padding: "6px 10px", background: "var(--black-3)", borderRadius: "6px" }}>
                  <div style={lbl}>{s.label}</div>
                  <div style={{ fontSize: "12.5px", color: "var(--text)", fontWeight: 500, marginTop: "2px" }}>{s.value}</div>
                </div>
              ))}
            </div>

            <div>
              <p style={{ ...lbl, marginBottom: "4px" }}>Meta description</p>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0, lineHeight: 1.6 }}>{selected.content.metaDescription}</p>
            </div>

            <div>
              <p style={{ ...lbl, marginBottom: "6px" }}>Content</p>
              {showHtml ? (
                <textarea
                  readOnly
                  value={selected.content.content}
                  rows={16}
                  style={{
                    width: "100%",
                    padding: "12px",
                    background: "var(--black-3)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    color: "var(--text-muted)",
                    fontSize: "12px",
                    fontFamily: "monospace",
                    resize: "vertical",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              ) : (
                <div
                  style={{
                    padding: "16px",
                    background: "var(--black-3)",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    maxHeight: "400px",
                    overflowY: "auto",
                    fontSize: "13px",
                    lineHeight: "1.7",
                    color: "var(--text-muted)",
                  }}
                  dangerouslySetInnerHTML={{ __html: selected.content.content.replace(/<!--[^>]*-->/g, "") }}
                />
              )}
            </div>

            {selected.wpResult?.success && (
              <div style={{ padding: "10px 14px", background: "rgba(62,207,142,0.08)", border: "1px solid rgba(62,207,142,0.2)", borderRadius: "8px" }}>
                <a href={selected.wpResult.editUrl} target="_blank" rel="noopener" style={{ color: "var(--success)", fontSize: "13px" }}>
                  Bekijk in WordPress →
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
