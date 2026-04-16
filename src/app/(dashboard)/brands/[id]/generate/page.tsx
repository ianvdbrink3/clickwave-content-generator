"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BrandProfile, ContentBriefing, ContentType, GeneratedContent } from "@/lib/types";

const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: "blog", label: "Blogartikel" },
  { value: "page", label: "Pagina" },
  { value: "product", label: "Product" },
  { value: "landing", label: "Landingspagina" },
  { value: "faq", label: "FAQ" },
];

export default function GeneratePage() {
  const { id } = useParams<{ id: string }>();
  const [brand, setBrand] = useState<BrandProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [content, setContent] = useState<GeneratedContent | null>(null);
  const [error, setError] = useState("");
  const [publishResult, setPublishResult] = useState<any>(null);
  const [showRawHtml, setShowRawHtml] = useState(false);

  // Briefing fields
  const [type, setType] = useState<ContentType>("blog");
  const [topic, setTopic] = useState("");
  const [title, setTitle] = useState("");
  const [keywords, setKeywords] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [targetLength, setTargetLength] = useState<ContentBriefing["targetLength"]>("middel");
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [internalLinks, setInternalLinks] = useState("");
  const [productPrice, setProductPrice] = useState("");

  useEffect(() => {
    fetch(`/api/brands/${id}`)
      .then((res) => res.json())
      .then((data) => { setBrand(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  async function handleGenerate() {
    setGenerating(true);
    setError("");
    setContent(null);
    setPublishResult(null);

    const briefing: ContentBriefing = {
      brandId: id,
      type,
      topic,
      targetLength,
      ...(title && { title }),
      ...(keywords && { keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean) }),
      ...(secondaryKeywords && { secondaryKeywords: secondaryKeywords.split(",").map((k) => k.trim()).filter(Boolean) }),
      ...(additionalInstructions && { additionalInstructions }),
      ...(internalLinks && { internalLinksToInclude: internalLinks.split("\n").map((l) => l.trim()).filter(Boolean) }),
      ...(productPrice && { productPrice }),
    };

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(briefing),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generatie mislukt");
      setContent(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handlePublish() {
    if (!content) return;
    setPublishing(true);
    setError("");
    try {
      const wpType = type === "product" ? "product" : type === "page" || type === "landing" || type === "faq" ? "page" : "post";
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId: id, content, type: wpType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Publicatie mislukt");
      setPublishResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPublishing(false);
    }
  }

  if (loading) return <p style={{ color: "var(--text-muted)" }}>Laden...</p>;
  if (!brand) return <p style={{ color: "var(--error)" }}>Brand niet gevonden</p>;

  const inp = {
    width: "100%",
    padding: "9px 12px",
    background: "var(--black-3)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    color: "var(--text)",
    fontSize: "13.5px",
    outline: "none",
    fontFamily: "inherit",
    transition: "border-color 0.2s",
    boxSizing: "border-box" as const,
  } as React.CSSProperties;

  const lbl = {
    display: "block",
    fontSize: "12px",
    fontWeight: 500,
    color: "var(--text-muted)",
    marginBottom: "5px",
  } as React.CSSProperties;

  return (
    <div>
      <div style={{ marginBottom: "28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: brand.style.primaryColor }} />
          <h1 style={{ fontSize: "22px", fontWeight: 600, color: "var(--text)", margin: 0, letterSpacing: "-0.02em" }}>
            {brand.name}
          </h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginLeft: "18px" }}>
          <p style={{ color: "var(--text-muted)", fontSize: "13.5px", margin: 0 }}>Content genereren</p>
          <Link href={`/brands/${id}/history`} style={{ fontSize: "12px", color: "var(--gold)", textDecoration: "none", opacity: 0.8 }}>
            Geschiedenis →
          </Link>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", alignItems: "start" }}>

        {/* Briefing */}
        <div style={{
          background: "linear-gradient(160deg, var(--black-2) 0%, var(--black-1) 100%)",
          border: "1px solid var(--border)",
          borderRadius: "12px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}>
          <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", margin: 0 }}>Briefing</h2>

          {/* Content type */}
          <div>
            <label style={lbl}>Type</label>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {CONTENT_TYPES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setType(t.value)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "7px",
                    fontSize: "12.5px",
                    fontWeight: 500,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    transition: "all 0.15s",
                    background: type === t.value ? "var(--gold)" : "var(--black-3)",
                    color: type === t.value ? "var(--black)" : "var(--text-muted)",
                    border: `1px solid ${type === t.value ? "var(--gold)" : "var(--border)"}`,
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={lbl}>Onderwerp *</label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={4}
              placeholder="Beschrijf zo gedetailleerd mogelijk wat je wilt..."
              style={{ ...inp, resize: "vertical" }}
            />
          </div>

          <div>
            <label style={lbl}>
              {type === "product" ? "Productnaam" : type === "landing" ? "Gewenste headline" : "Gewenste titel"}
              <span style={{ color: "var(--text-dim)", fontWeight: 400 }}> (optioneel)</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Laat leeg voor automatisch"
              style={inp}
            />
          </div>

          <div>
            <label style={lbl}>Focus keywords <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>(komma-gescheiden)</span></label>
            <input type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="keyword 1, keyword 2" style={inp} />
          </div>

          {type !== "product" && type !== "faq" && (
            <div>
              <label style={lbl}>Secundaire keywords</label>
              <input type="text" value={secondaryKeywords} onChange={(e) => setSecondaryKeywords(e.target.value)} placeholder="secondary 1, secondary 2" style={inp} />
            </div>
          )}

          {type === "product" && (
            <div>
              <label style={lbl}>Prijs <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>(optioneel)</span></label>
              <input type="text" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} placeholder="€ 149,00" style={inp} />
            </div>
          )}

          {type !== "product" && (
            <div>
              <label style={lbl}>Lengte</label>
              <select
                value={targetLength}
                onChange={(e) => setTargetLength(e.target.value as ContentBriefing["targetLength"])}
                style={{ ...inp, cursor: "pointer" }}
              >
                <option value="kort">Kort (~500 woorden)</option>
                <option value="middel">Middel (~1000 woorden)</option>
                <option value="lang">Lang (~1500 woorden)</option>
                <option value="uitgebreid">Uitgebreid (~2500 woorden)</option>
              </select>
            </div>
          )}

          <div>
            <label style={lbl}>Extra instructies</label>
            <textarea
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              rows={2}
              placeholder="Speciale wensen, invalshoek, etc."
              style={{ ...inp, resize: "vertical" }}
            />
          </div>

          {type !== "product" && type !== "faq" && (
            <div>
              <label style={lbl}>Interne links <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>(één per regel)</span></label>
              <textarea
                value={internalLinks}
                onChange={(e) => setInternalLinks(e.target.value)}
                rows={2}
                placeholder={`${brand.websiteUrl}/diensten/`}
                style={{ ...inp, resize: "vertical" }}
              />
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={generating || !topic.trim()}
            style={{
              padding: "11px 24px",
              background: generating || !topic.trim() ? "var(--black-3)" : "var(--gold)",
              border: "none",
              borderRadius: "9px",
              color: generating || !topic.trim() ? "var(--text-dim)" : "var(--black)",
              fontSize: "14px",
              fontWeight: 600,
              cursor: generating || !topic.trim() ? "not-allowed" : "pointer",
              fontFamily: "inherit",
              transition: "all 0.15s",
            }}
          >
            {generating ? "Genereren..." : "Genereer content →"}
          </button>
        </div>

        {/* Preview */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {error && (
            <div style={{
              padding: "12px 16px",
              background: "rgba(248,113,113,0.08)",
              border: "1px solid rgba(248,113,113,0.2)",
              borderRadius: "8px",
              color: "var(--error)",
              fontSize: "13.5px",
            }}>
              {error}
            </div>
          )}

          {generating && (
            <div style={{
              background: "linear-gradient(160deg, var(--black-2) 0%, var(--black-1) 100%)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "48px 24px",
              textAlign: "center",
            }}>
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                border: "2px solid var(--gold)",
                borderTopColor: "transparent",
                margin: "0 auto 16px",
                animation: "spin 0.8s linear infinite",
              }} />
              <p style={{ color: "var(--text-muted)", fontSize: "14px", margin: 0 }}>Content wordt gegenereerd...</p>
              <p style={{ color: "var(--text-dim)", fontSize: "12px", margin: "4px 0 0" }}>Dit duurt 20–60 seconden</p>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}

          {content && !generating && (
            <div style={{
              background: "linear-gradient(160deg, var(--black-2) 0%, var(--black-1) 100%)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}>
              <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", margin: 0 }}>Preview</h2>

              <div>
                <label style={lbl}>Titel</label>
                <input type="text" value={content.title} onChange={(e) => setContent({ ...content, title: e.target.value })} style={inp} />
              </div>
              <div>
                <label style={lbl}>Slug</label>
                <input type="text" value={content.slug} onChange={(e) => setContent({ ...content, slug: e.target.value })} style={inp} />
              </div>

              {content.shortDescription && (
                <div>
                  <label style={lbl}>Korte beschrijving <span style={{ color: `${content.shortDescription.length > 150 ? "var(--error)" : "var(--text-dim)"}`, fontWeight: 400 }}>{content.shortDescription.length}/150</span></label>
                  <textarea value={content.shortDescription} onChange={(e) => setContent({ ...content, shortDescription: e.target.value })} rows={2} style={{ ...inp, resize: "none" }} />
                </div>
              )}

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px" }}>
                  <label style={{ ...lbl, marginBottom: 0 }}>Meta description</label>
                  <span style={{
                    fontSize: "11px",
                    fontWeight: 500,
                    color: content.metaDescription.length >= 140 && content.metaDescription.length <= 155
                      ? "var(--success)"
                      : "var(--warning)",
                  }}>
                    {content.metaDescription.length}/155
                  </span>
                </div>
                <textarea value={content.metaDescription} onChange={(e) => setContent({ ...content, metaDescription: e.target.value })} rows={2} style={{ ...inp, resize: "none" }} />
              </div>

              <div>
                <label style={lbl}>Excerpt</label>
                <textarea value={content.excerpt} onChange={(e) => setContent({ ...content, excerpt: e.target.value })} rows={2} style={{ ...inp, resize: "none" }} />
              </div>

              {/* Stats */}
              <div style={{ display: "flex", gap: "16px", padding: "8px 12px", background: "var(--black-3)", borderRadius: "7px" }}>
                {[
                  { label: "Woorden", value: content.wordCount },
                  { label: "Leestijd", value: `${content.estimatedReadingTime} min` },
                  { label: "Tags", value: content.suggestedTags?.slice(0, 2).join(", ") || "–" },
                ].map((s) => (
                  <div key={s.label}>
                    <div style={{ fontSize: "10px", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
                    <div style={{ fontSize: "13px", color: "var(--text)", fontWeight: 500 }}>{s.value}</div>
                  </div>
                ))}
              </div>

              {/* Content */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px" }}>
                  <label style={{ ...lbl, marginBottom: 0 }}>Content</label>
                  <button
                    onClick={() => setShowRawHtml(!showRawHtml)}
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
                    {showRawHtml ? "Preview" : "HTML"}
                  </button>
                </div>
                {showRawHtml ? (
                  <textarea
                    value={content.content}
                    onChange={(e) => setContent({ ...content, content: e.target.value })}
                    rows={14}
                    style={{ ...inp, resize: "vertical", fontFamily: "monospace", fontSize: "12px" }}
                  />
                ) : (
                  <div
                    style={{
                      padding: "16px",
                      background: "var(--black-3)",
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      maxHeight: "320px",
                      overflowY: "auto",
                      fontSize: "13px",
                      lineHeight: "1.7",
                      color: "var(--text-muted)",
                    }}
                    dangerouslySetInnerHTML={{ __html: content.content.replace(/<!--[^>]*-->/g, "") }}
                  />
                )}
              </div>

              {/* Actions */}
              <div style={{ display: "flex", gap: "8px", paddingTop: "4px" }}>
                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  style={{
                    padding: "9px 16px",
                    background: "var(--black-3)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    color: "var(--text-muted)",
                    fontSize: "13px",
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  Opnieuw
                </button>
                <button
                  onClick={handlePublish}
                  disabled={publishing}
                  style={{
                    flex: 1,
                    padding: "9px 16px",
                    background: publishing ? "var(--black-3)" : "var(--success)",
                    border: "none",
                    borderRadius: "8px",
                    color: publishing ? "var(--text-dim)" : "white",
                    fontSize: "13.5px",
                    fontWeight: 600,
                    cursor: publishing ? "not-allowed" : "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  {publishing ? "Publiceren..." : `Publiceer als ${brand.wp.defaultPostStatus} →`}
                </button>
              </div>

              {publishResult?.success && (
                <div style={{ padding: "12px 16px", background: "rgba(62,207,142,0.08)", border: "1px solid rgba(62,207,142,0.2)", borderRadius: "8px" }}>
                  <p style={{ color: "var(--success)", fontSize: "13.5px", fontWeight: 500, margin: "0 0 4px" }}>Gepubliceerd!</p>
                  <a href={publishResult.editUrl} target="_blank" rel="noopener" style={{ color: "var(--success)", fontSize: "13px", opacity: 0.8 }}>
                    Bekijk in WordPress →
                  </a>
                </div>
              )}
            </div>
          )}

          {!content && !generating && !error && (
            <div style={{
              background: "linear-gradient(160deg, var(--black-2) 0%, var(--black-1) 100%)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "48px 24px",
              textAlign: "center",
            }}>
              <div style={{ fontSize: "28px", marginBottom: "12px", opacity: 0.3 }}>◎</div>
              <p style={{ color: "var(--text-dim)", fontSize: "13.5px" }}>
                Vul links een briefing in en klik op &quot;Genereer content&quot;
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
