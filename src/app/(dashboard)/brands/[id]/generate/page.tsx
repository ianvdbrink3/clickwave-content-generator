"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BrandProfile,
  ContentBriefing,
  ContentType,
  ContentValidationResult,
  GeneratedContent,
  StyleProfile,
} from "@/lib/types";
import ContentPreview from "@/components/ContentPreview";

const CONTENT_TYPES: { value: ContentType; label: string; desc: string }[] = [
  { value: "blog", label: "Blog", desc: "Blogartikel" },
  { value: "service_page", label: "Dienst", desc: "Servicepagina" },
  { value: "location_page", label: "Locatie", desc: "Locatiepagina" },
  { value: "landing", label: "Landing", desc: "Landingspagina" },
  { value: "informational", label: "Info", desc: "Informatiepagina" },
  { value: "faq", label: "FAQ", desc: "FAQ pagina" },
  { value: "product", label: "Product", desc: "Productpagina" },
];

// ─── WP post-type mapping per ContentType ──────────────────────────────────
// QW-1 fix: service_page / location_page / landing / faq / informational
// were incorrectly mapped to "post", which published them as blog posts.
// They should be "page" in WordPress. Only `blog` is a WP post.
const WP_PAGE_TYPES: ContentType[] = [
  "service_page",
  "location_page",
  "landing",
  "faq",
  "informational",
  "page", // legacy alias — still handled defensively
];
const WP_POST_TYPES: ContentType[] = ["blog"];

function resolveWpType(type: ContentType): "post" | "page" | "product" {
  if (type === "product") return "product";
  if (WP_PAGE_TYPES.includes(type)) return "page";
  if (WP_POST_TYPES.includes(type)) return "post";
  // Safe fallback: unknown types go to `page` (pages are safer than posts —
  // they don't appear in the blog feed by default).
  return "page";
}

type PreviewTab = "preview" | "meta" | "html";

export default function GeneratePage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const [brand, setBrand] = useState<BrandProfile | null>(null);
  const [styleProfiles, setStyleProfiles] = useState<StyleProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [content, setContent] = useState<GeneratedContent | null>(null);
  const [validation, setValidation] = useState<ContentValidationResult | null>(null);
  const [attempts, setAttempts] = useState<number>(1);
  const [error, setError] = useState("");
  const [publishResult, setPublishResult] = useState<{ success: boolean; editUrl?: string } | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTab>("preview");
  const [usedProfileId, setUsedProfileId] = useState<string | null>(null);
  const [showValidation, setShowValidation] = useState(false);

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
    Promise.all([
      fetch(`/api/brands/${id}`).then((r) => r.json()),
      fetch(`/api/style-profiles?brandId=${id}`).then((r) => r.json()),
    ]).then(([b, p]) => {
      setBrand(b);
      const profiles = Array.isArray(p) ? p : [];
      setStyleProfiles(profiles);

      // QW-2: Auto-select the most recent style profile if the user didn't
      // explicitly pass one via URL. This makes the profile-driven path the
      // default and reduces fallback to generic generation.
      const paramId = searchParams.get("styleProfileId");
      if (paramId && profiles.some((sp: StyleProfile) => sp.id === paramId)) {
        setSelectedProfileId(paramId);
      } else if (profiles.length > 0) {
        // profiles come back sorted most-recent-first
        setSelectedProfileId(profiles[0].id);
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id, searchParams]);

  async function handleGenerate() {
    setGenerating(true);
    setError("");
    setContent(null);
    setValidation(null);
    setPublishResult(null);
    setPreviewTab("preview");
    setUsedProfileId(null);
    setShowValidation(false);
    setAttempts(1);

    const briefing: ContentBriefing & { styleProfileId?: string } = {
      brandId: id, type, topic, targetLength,
      ...(title && { title }),
      ...(keywords && { keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean) }),
      ...(secondaryKeywords && { secondaryKeywords: secondaryKeywords.split(",").map((k) => k.trim()).filter(Boolean) }),
      ...(additionalInstructions && { additionalInstructions }),
      ...(internalLinks && { internalLinksToInclude: internalLinks.split("\n").map((l) => l.trim()).filter(Boolean) }),
      ...(productPrice && { productPrice }),
      ...(selectedProfileId && { styleProfileId: selectedProfileId }),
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
      setUsedProfileId(data._usedStyleProfile ?? null);
      setAttempts(data._attempts ?? 1);
      if (data._validation) {
        setValidation(data._validation);
        if (!data._validation.passed) setShowValidation(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Onbekende fout");
    } finally {
      setGenerating(false);
    }
  }

  async function handlePublish() {
    if (!content) return;
    setPublishing(true); setError("");
    try {
      const wpType = resolveWpType(type);
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId: id, content, type: wpType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Publicatie mislukt");
      setPublishResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Onbekende fout");
    } finally {
      setPublishing(false);
    }
  }

  if (loading) return <p style={{ color: "var(--text-muted)" }}>Laden...</p>;
  if (!brand) return <p style={{ color: "var(--error)" }}>Brand niet gevonden</p>;

  const inp: React.CSSProperties = {
    width: "100%", padding: "9px 12px", background: "var(--black-3)",
    border: "1px solid var(--border)", borderRadius: "8px", color: "var(--text)",
    fontSize: "13.5px", outline: "none", fontFamily: "inherit",
    transition: "border-color 0.2s", boxSizing: "border-box",
  };
  const lbl: React.CSSProperties = {
    display: "block", fontSize: "12px", fontWeight: 500,
    color: "var(--text-muted)", marginBottom: "5px",
  };

  const primaryColor = brand.style.primaryColor;
  const activeProfile = styleProfiles.find((p) => p.id === usedProfileId);
  const visual = activeProfile?.data?.visual_style_profile;
  const accentColor = visual?.colors?.accent || primaryColor;

  const validationErrors = validation?.issues.filter((i) => i.severity === "error") ?? [];
  const validationWarnings = validation?.issues.filter((i) => i.severity === "warning") ?? [];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: primaryColor, flexShrink: 0 }} />
          <div>
            <h1 style={{ fontSize: "20px", fontWeight: 600, color: "var(--text)", margin: 0, letterSpacing: "-0.02em" }}>{brand.name}</h1>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>Content genereren</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <Link href={`/brands/${id}/style-profiles`} style={{ fontSize: "12px", color: "var(--text-dim)", textDecoration: "none" }}>
            ◈ Stijlprofielen {styleProfiles.length > 0 && <span style={{ color: "var(--gold)" }}>({styleProfiles.length})</span>}
          </Link>
          <Link href={`/brands/${id}/history`} style={{ fontSize: "12px", color: "var(--gold)", textDecoration: "none", opacity: 0.7 }}>Geschiedenis →</Link>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "20px", alignItems: "start" }}>

        {/* Briefing sidebar */}
        <div style={{
          background: "var(--black-1)", border: "1px solid var(--border)",
          borderRadius: "12px", padding: "20px",
          display: "flex", flexDirection: "column", gap: "14px",
          position: "sticky", top: "24px",
        }}>
          <h2 style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-muted)", margin: 0, textTransform: "uppercase", letterSpacing: "0.08em" }}>Briefing</h2>

          {styleProfiles.length > 0 && (
            <div style={{
              padding: "10px 12px",
              background: selectedProfileId ? "rgba(212,180,101,0.07)" : "var(--black-3)",
              border: `1px solid ${selectedProfileId ? "rgba(212,180,101,0.25)" : "var(--border)"}`,
              borderRadius: "8px",
            }}>
              <label style={{ ...lbl, marginBottom: "6px", color: selectedProfileId ? "var(--gold)" : "var(--text-muted)" }}>
                ◈ Stijlprofiel {selectedProfileId ? "actief" : "(optioneel)"}
              </label>
              <select
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                style={{ ...inp, background: "transparent", cursor: "pointer", padding: "7px 10px" }}
              >
                <option value="">Geen — gebruik merkprofiel</option>
                {styleProfiles.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              {selectedProfileId && (
                <p style={{ margin: "6px 0 0", fontSize: "11.5px", color: "var(--text-dim)" }}>
                  Preview past zich aan op de stijl van de website
                </p>
              )}
            </div>
          )}

          {styleProfiles.length === 0 && (
            <div style={{
              padding: "10px 12px", background: "rgba(245,158,11,0.08)",
              border: "1px solid rgba(245,158,11,0.25)", borderRadius: "8px",
            }}>
              <p style={{ margin: 0, fontSize: "11.5px", color: "#f59e0b" }}>
                Geen stijlprofiel beschikbaar. Wacht tot automatische detectie klaar is,
                of <Link href={`/brands/${id}/style-profiles`} style={{ color: "#f59e0b" }}>maak er handmatig een aan</Link>.
              </p>
            </div>
          )}

          <div>
            <label style={lbl}>Type pagina</label>
            <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
              {CONTENT_TYPES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setType(t.value)}
                  title={t.desc}
                  style={{
                    padding: "5px 10px", borderRadius: "6px", fontSize: "12px", fontWeight: 500,
                    cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
                    background: type === t.value ? "var(--gold)" : "var(--black-3)",
                    color: type === t.value ? "var(--black)" : "var(--text-muted)",
                    border: `1px solid ${type === t.value ? "var(--gold)" : "var(--border)"}`,
                  }}
                >{t.label}</button>
              ))}
            </div>
            <p style={{ margin: "5px 0 0", fontSize: "11px", color: "var(--text-dim)" }}>
              {CONTENT_TYPES.find((t) => t.value === type)?.desc}
            </p>
          </div>

          <div>
            <label style={lbl}>Onderwerp *</label>
            <textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={3}
              placeholder="Beschrijf zo gedetailleerd mogelijk..." style={{ ...inp, resize: "vertical" }} />
          </div>

          <div>
            <label style={lbl}>
              {type === "product" ? "Productnaam" : type === "landing" ? "Headline" : "Titel"}
              <span style={{ color: "var(--text-dim)", fontWeight: 400 }}> (optioneel)</span>
            </label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Automatisch genereren" style={inp} />
          </div>

          <div>
            <label style={lbl}>Focus keywords</label>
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
              <label style={lbl}>Prijs</label>
              <input type="text" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} placeholder="€ 149,00" style={inp} />
            </div>
          )}

          {type !== "product" && (
            <div>
              <label style={lbl}>Lengte</label>
              <select value={targetLength} onChange={(e) => setTargetLength(e.target.value as ContentBriefing["targetLength"])} style={{ ...inp, cursor: "pointer" }}>
                <option value="kort">Kort (~500 woorden)</option>
                <option value="middel">Middel (~1000 woorden)</option>
                <option value="lang">Lang (~1500 woorden)</option>
                <option value="uitgebreid">Uitgebreid (~2500 woorden)</option>
              </select>
            </div>
          )}

          <div>
            <label style={lbl}>Extra instructies</label>
            <textarea value={additionalInstructions} onChange={(e) => setAdditionalInstructions(e.target.value)} rows={2}
              placeholder="Speciale wensen, invalshoek..." style={{ ...inp, resize: "vertical" }} />
          </div>

          {type !== "product" && type !== "faq" && (
            <div>
              <label style={lbl}>Interne links <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>(één per regel)</span></label>
              <textarea value={internalLinks} onChange={(e) => setInternalLinks(e.target.value)} rows={2}
                placeholder={`${brand.websiteUrl}/diensten/`} style={{ ...inp, resize: "vertical" }} />
            </div>
          )}

          <button onClick={handleGenerate} disabled={generating || !topic.trim()} style={{
            padding: "11px 0", width: "100%",
            background: generating || !topic.trim() ? "var(--black-3)" : selectedProfileId ? accentColor : "var(--gold)",
            border: "none", borderRadius: "9px",
            color: generating || !topic.trim() ? "var(--text-dim)" : "#fff",
            fontSize: "13.5px", fontWeight: 700,
            cursor: generating || !topic.trim() ? "not-allowed" : "pointer",
            fontFamily: "inherit", transition: "all 0.15s",
          }}>
            {generating ? "Genereren..." : selectedProfileId ? "Genereer met stijlprofiel →" : "Genereer content →"}
          </button>
        </div>

        {/* Preview area */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {error && (
            <div style={{ padding: "12px 16px", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "10px", color: "var(--error)", fontSize: "13.5px" }}>
              {error}
            </div>
          )}

          {/* Validation panel */}
          {validation && content && (
            <div style={{
              padding: "12px 16px",
              background: validation.passed ? "rgba(62,207,142,0.05)" : "rgba(248,113,113,0.05)",
              border: `1px solid ${validation.passed ? "rgba(62,207,142,0.2)" : "rgba(248,113,113,0.2)"}`,
              borderRadius: "10px",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: validation.passed ? "var(--success)" : "var(--error)" }}>
                    {validation.passed ? "✓ Validatie geslaagd" : `✗ ${validationErrors.length} fout${validationErrors.length !== 1 ? "en" : ""}`}
                  </span>
                  {validationWarnings.length > 0 && (
                    <span style={{ fontSize: "12px", color: "#f59e0b" }}>
                      · {validationWarnings.length} waarschuwing{validationWarnings.length !== 1 ? "en" : ""}
                    </span>
                  )}
                  {attempts > 1 && (
                    <span style={{ fontSize: "11.5px", color: "var(--text-dim)", padding: "2px 7px", background: "var(--black-3)", borderRadius: "4px" }}>
                      {attempts}× gegenereerd
                    </span>
                  )}
                </div>
                {validation.issues.length > 0 && (
                  <button
                    onClick={() => setShowValidation((v) => !v)}
                    style={{ background: "none", border: "none", color: "var(--text-dim)", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}
                  >
                    {showValidation ? "Verberg" : "Toon details"}
                  </button>
                )}
              </div>
              {showValidation && validation.issues.length > 0 && (
                <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "5px" }}>
                  {validation.issues.map((issue, i) => (
                    <div key={i} style={{
                      padding: "6px 10px",
                      background: issue.severity === "error" ? "rgba(248,113,113,0.08)" : "rgba(245,158,11,0.08)",
                      borderRadius: "6px",
                      display: "flex", gap: "8px", alignItems: "flex-start",
                    }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: issue.severity === "error" ? "var(--error)" : "#f59e0b", whiteSpace: "nowrap", marginTop: "1px" }}>
                        {issue.severity === "error" ? "FOUT" : "WARN"}
                      </span>
                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        <strong style={{ color: "var(--text)" }}>{issue.rule}</strong> — {issue.detail}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {generating && (
            <div style={{ background: "var(--black-1)", border: "1px solid var(--border)", borderRadius: "12px", padding: "80px 24px", textAlign: "center" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "50%", border: "2px solid var(--gold)", borderTopColor: "transparent", margin: "0 auto 20px", animation: "spin 0.8s linear infinite" }} />
              <p style={{ color: "var(--text-muted)", fontSize: "14px", margin: "0 0 6px" }}>
                {selectedProfileId ? "Content genereren op basis van stijlprofiel..." : "Content wordt gegenereerd..."}
              </p>
              <p style={{ color: "var(--text-dim)", fontSize: "12.5px", margin: 0 }}>
                Dit duurt 20–60 seconden{selectedProfileId ? " (incl. validatie + retries)" : ""}
              </p>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}

          {!content && !generating && !error && (
            <div style={{ background: "var(--black-1)", border: "1px dashed var(--border)", borderRadius: "12px", padding: "80px 24px", textAlign: "center" }}>
              <div style={{ fontSize: "32px", marginBottom: "14px", opacity: 0.2 }}>◎</div>
              <p style={{ color: "var(--text-dim)", fontSize: "13.5px" }}>Vul de briefing in en klik op &quot;Genereer content&quot;</p>
              {styleProfiles.length === 0 && (
                <p style={{ color: "var(--text-dim)", fontSize: "12px", marginTop: "8px", opacity: 0.6 }}>
                  <Link href={`/brands/${id}/style-profiles`} style={{ color: "var(--gold)", textDecoration: "none" }}>Maak een stijlprofiel aan</Link>
                  {" "}voor content die perfect past bij de bestaande website
                </p>
              )}
            </div>
          )}

          {content && !generating && (
            <>
              {/* Tab bar */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                background: "var(--black-1)", borderRadius: "12px 12px 0 0",
                padding: "0 16px",
                border: "1px solid var(--border)",
                borderBottomWidth: 0,
              }}>
                <div style={{ display: "flex", alignItems: "center" }}>
                  {(["preview", "meta", "html"] as PreviewTab[]).map((tab) => (
                    <button key={tab} onClick={() => setPreviewTab(tab)} style={{
                      padding: "12px 16px", background: "none", border: "none",
                      borderBottom: `2px solid ${previewTab === tab ? "var(--gold)" : "transparent"}`,
                      color: previewTab === tab ? "var(--text)" : "var(--text-dim)",
                      fontSize: "12.5px", fontWeight: previewTab === tab ? 600 : 400,
                      cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
                    }}>
                      {tab === "preview" ? "Preview" : tab === "meta" ? "SEO & Meta" : "HTML"}
                    </button>
                  ))}
                  {activeProfile && (
                    <span style={{
                      marginLeft: "8px", padding: "2px 8px",
                      background: "rgba(212,180,101,0.1)", border: "1px solid rgba(212,180,101,0.2)",
                      borderRadius: "4px", fontSize: "11px", color: "var(--gold)", fontWeight: 600,
                    }}>◈ {activeProfile.name}</span>
                  )}
                </div>
                <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                  <span style={{ fontSize: "11.5px", color: "var(--text-dim)" }}>
                    {content.wordCount} woorden · {content.estimatedReadingTime} min
                  </span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button onClick={handleGenerate} disabled={generating} style={{
                      padding: "6px 12px", background: "var(--black-3)", border: "1px solid var(--border)",
                      borderRadius: "7px", color: "var(--text-muted)", fontSize: "12px", cursor: "pointer", fontFamily: "inherit",
                    }}>↺ Opnieuw</button>
                    <button onClick={handlePublish} disabled={publishing} style={{
                      padding: "6px 16px",
                      background: publishing ? "var(--black-3)" : "var(--success)",
                      border: "none", borderRadius: "7px",
                      color: publishing ? "var(--text-dim)" : "#0a1a10",
                      fontSize: "12px", fontWeight: 700,
                      cursor: publishing ? "not-allowed" : "pointer", fontFamily: "inherit",
                    }}>
                      {publishing ? "Publiceren..." : `Publiceer → ${brand.wp.defaultPostStatus}`}
                    </button>
                  </div>
                </div>
              </div>

              {/* Tab content */}
              <div style={{
                background: "var(--black-1)",
                border: "1px solid var(--border)", borderTop: "none",
                borderRadius: "0 0 12px 12px", overflow: "hidden",
              }}>

                {previewTab === "preview" && (
                  /* QW-3: Preview via iframe-isolated ContentPreview component */
                  <ContentPreview
                    content={content}
                    brand={brand}
                    activeProfile={activeProfile}
                    height={900}
                  />
                )}

                {previewTab === "meta" && (
                  <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ background: "#fff", border: "1px solid #e0e0e0", borderRadius: "10px", padding: "16px 20px", fontFamily: "Arial, sans-serif" }}>
                      <p style={{ fontSize: "11px", color: "#555", margin: "0 0 4px" }}>Zoekmachinepreview</p>
                      <p style={{ fontSize: "14px", color: "#1a0dab", margin: "0 0 2px", fontWeight: 400 }}>
                        {content.title.slice(0, 60)}{content.title.length > 60 ? "..." : ""}
                      </p>
                      <p style={{ fontSize: "12px", color: "#006621", margin: "0 0 4px" }}>
                        {brand.websiteUrl.replace(/\/$/, "")}/{content.slug}
                      </p>
                      <p style={{ fontSize: "13px", color: "#545454", margin: 0, lineHeight: 1.5 }}>{content.metaDescription}</p>
                    </div>

                    <div>
                      <label style={lbl}>Paginatitel</label>
                      <input type="text" value={content.title} onChange={(e) => setContent({ ...content, title: e.target.value })} style={inp} />
                    </div>

                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                        <label style={{ ...lbl, marginBottom: 0 }}>Meta description</label>
                        <span style={{ fontSize: "11px", fontWeight: 600, color: content.metaDescription.length >= 140 && content.metaDescription.length <= 155 ? "#22c55e" : "#f59e0b" }}>
                          {content.metaDescription.length} / 155
                        </span>
                      </div>
                      <textarea value={content.metaDescription} rows={3} onChange={(e) => setContent({ ...content, metaDescription: e.target.value })} style={{ ...inp, resize: "none" }} />
                    </div>

                    <div>
                      <label style={lbl}>URL slug</label>
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <span style={{ padding: "9px 10px", background: "var(--black-4)", border: "1px solid var(--border)", borderRight: "none", borderRadius: "8px 0 0 8px", fontSize: "12px", color: "var(--text-dim)", whiteSpace: "nowrap", maxWidth: "180px", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {brand.websiteUrl.replace(/\/$/, "")}/
                        </span>
                        <input type="text" value={content.slug} onChange={(e) => setContent({ ...content, slug: e.target.value })} style={{ ...inp, borderRadius: "0 8px 8px 0", borderLeft: "none" }} />
                      </div>
                    </div>

                    <div>
                      <label style={lbl}>Excerpt</label>
                      <textarea value={content.excerpt} rows={2} onChange={(e) => setContent({ ...content, excerpt: e.target.value })} style={{ ...inp, resize: "none" }} />
                    </div>

                    {content.shortDescription && (
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                          <label style={{ ...lbl, marginBottom: 0 }}>Korte beschrijving (WooCommerce)</label>
                          <span style={{ fontSize: "11px", color: content.shortDescription.length > 150 ? "#f87171" : "var(--text-dim)" }}>{content.shortDescription.length}/150</span>
                        </div>
                        <textarea value={content.shortDescription} rows={2} onChange={(e) => setContent({ ...content, shortDescription: e.target.value })} style={{ ...inp, resize: "none" }} />
                      </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                      <div>
                        <label style={lbl}>Categorieën</label>
                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                          {content.suggestedCategories?.map((c) => (
                            <span key={c} style={{ padding: "3px 9px", background: "var(--black-3)", borderRadius: "5px", fontSize: "12px", color: "var(--text-muted)" }}>{c}</span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label style={lbl}>Tags</label>
                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                          {content.suggestedTags?.map((t) => (
                            <span key={t} style={{ padding: "3px 9px", background: "var(--black-3)", borderRadius: "5px", fontSize: "12px", color: "var(--text-muted)" }}>{t}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {visual && (
                      <div style={{ padding: "12px 16px", background: "var(--black-3)", border: "1px solid var(--border)", borderRadius: "8px" }}>
                        <p style={{ margin: "0 0 8px", fontSize: "11px", fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Visueel profiel actief</p>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                          {([
                            { label: "Achtergrond", value: visual.colors.page_background },
                            { label: "Primaire knop", value: visual.colors.primary_button_bg },
                            { label: "Accent", value: visual.colors.accent },
                          ] as { label: string; value: string }[]).map(({ label, value }) => value && (
                            <div key={label} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                              <div style={{ width: "14px", height: "14px", borderRadius: "3px", background: value, border: "1px solid rgba(255,255,255,0.1)" }} />
                              <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{label}</span>
                            </div>
                          ))}
                          <span style={{ fontSize: "11.5px", color: "var(--text-dim)", marginLeft: "auto" }}>{visual.visual_identity}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {previewTab === "html" && (
                  <textarea
                    value={content.content}
                    onChange={(e) => setContent({ ...content, content: e.target.value })}
                    style={{
                      width: "100%", minHeight: "600px", padding: "20px",
                      background: "#0d1117", border: "none", borderRadius: "0 0 12px 12px",
                      color: "#e6edf3", fontSize: "12.5px",
                      fontFamily: "'SF Mono', 'Fira Code', monospace",
                      lineHeight: 1.7, resize: "vertical", outline: "none", boxSizing: "border-box",
                      display: "block",
                    }}
                  />
                )}
              </div>

              {publishResult?.success && (
                <div style={{ padding: "14px 20px", background: "rgba(62,207,142,0.08)", border: "1px solid rgba(62,207,142,0.25)", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--success)", fontSize: "14px", fontWeight: 600 }}>✓ Gepubliceerd in WordPress</span>
                  <a href={publishResult.editUrl} target="_blank" rel="noopener" style={{ color: "var(--success)", fontSize: "13px", opacity: 0.8, textDecoration: "none" }}>Bekijk in WP admin →</a>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
