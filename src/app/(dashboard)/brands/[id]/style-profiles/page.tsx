"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BrandProfile, StyleProfile } from "@/lib/types";

type ConfidenceBadge = { label: string; color: string; bg: string };
const CONFIDENCE: Record<string, ConfidenceBadge> = {
  high:   { label: "Hoog",   color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  medium: { label: "Middel", color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  low:    { label: "Laag",   color: "#f87171", bg: "rgba(248,113,113,0.1)" },
};

function detectPageTypes(profile: StyleProfile): string[] {
  return Object.entries(profile.data.page_type_templates)
    .filter(([, t]) => t.exists)
    .map(([k]) =>
      k === "blog_post" ? "Blog" :
      k === "service_page" ? "Service" :
      k === "location_page" ? "Locatie" :
      k === "landing_page" ? "Landing" :
      k === "informational_page" ? "Informatie" : k
    );
}

export default function StyleProfilesPage() {
  const { id } = useParams<{ id: string }>();
  const [brand, setBrand] = useState<BrandProfile | null>(null);
  const [profiles, setProfiles] = useState<StyleProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form state
  const [profileName, setProfileName] = useState("");
  const [websiteContent, setWebsiteContent] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`/api/brands/${id}`).then((r) => r.json()),
      fetch(`/api/style-profiles?brandId=${id}`).then((r) => r.json()),
    ]).then(([b, p]) => {
      setBrand(b);
      setProfiles(Array.isArray(p) ? p : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  async function handleBuild() {
    if (!profileName.trim() || !websiteContent.trim()) return;
    setBuilding(true); setError(""); setSuccess("");
    try {
      const res = await fetch("/api/style-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId: id, name: profileName, websiteContent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analyse mislukt");
      setProfiles([data, ...profiles]);
      setShowForm(false);
      setProfileName("");
      setWebsiteContent("");
      setSuccess(`Profiel "${data.name}" aangemaakt`);
      setExpanded(data.id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBuilding(false);
    }
  }

  async function handleDelete(profileId: string, name: string) {
    if (!confirm(`Profiel "${name}" verwijderen?`)) return;
    await fetch(`/api/style-profiles/${profileId}?brandId=${id}`, { method: "DELETE" });
    setProfiles(profiles.filter((p) => p.id !== profileId));
    if (expanded === profileId) setExpanded(null);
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

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: primaryColor, flexShrink: 0 }} />
          <div>
            <h1 style={{ fontSize: "20px", fontWeight: 600, color: "var(--text)", margin: 0, letterSpacing: "-0.02em" }}>{brand.name}</h1>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>Stijlprofielen</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <Link href={`/brands/${id}/generate`} style={{ fontSize: "12px", color: "var(--gold)", textDecoration: "none", opacity: 0.7 }}>← Genereren</Link>
          <button
            onClick={() => { setShowForm(!showForm); setError(""); }}
            style={{
              padding: "8px 16px", background: showForm ? "var(--black-3)" : "var(--gold)",
              border: showForm ? "1px solid var(--border)" : "none",
              borderRadius: "8px", color: showForm ? "var(--text-muted)" : "var(--black)",
              fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
            }}
          >
            {showForm ? "Annuleer" : "+ Nieuw profiel"}
          </button>
        </div>
      </div>

      {/* What is this info box */}
      <div style={{
        background: "var(--black-1)", border: "1px solid var(--border)",
        borderRadius: "10px", padding: "14px 18px", marginBottom: "20px",
        display: "flex", gap: "12px", alignItems: "flex-start",
      }}>
        <span style={{ fontSize: "18px", flexShrink: 0, marginTop: "1px" }}>◈</span>
        <div>
          <p style={{ margin: "0 0 4px", fontSize: "13px", fontWeight: 600, color: "var(--text)" }}>Wat zijn stijlprofielen?</p>
          <p style={{ margin: 0, fontSize: "12.5px", color: "var(--text-muted)", lineHeight: 1.6 }}>
            Een stijlprofiel analyseert de bestaande structuur van de website — tone of voice, Gutenberg blokken, CTA-patronen, paginatypen — en slaat dit op. Bij het genereren van content zorgt het profiel dat nieuwe content <strong>niet te onderscheiden is</strong> van bestaande content op de site.
          </p>
        </div>
      </div>

      {/* Create form */}
      {showForm && (
        <div style={{
          background: "var(--black-1)", border: "1px solid var(--border)",
          borderRadius: "12px", padding: "22px", marginBottom: "20px",
          display: "flex", flexDirection: "column", gap: "14px",
        }}>
          <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", margin: 0 }}>Nieuw stijlprofiel aanmaken</h2>

          <div>
            <label style={lbl}>Profielnaam *</label>
            <input
              type="text" value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="bijv. Hoofdstijl, Blog stijl, Service pagina stijl"
              style={inp}
            />
          </div>

          <div>
            <label style={lbl}>
              Website content <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>(plak HTML van bestaande pagina&apos;s — hoe meer, hoe beter)</span>
            </label>
            <p style={{ margin: "0 0 8px", fontSize: "12px", color: "var(--text-dim)" }}>
              Tip: kopieer de HTML-broncode van 2–5 bestaande pagina&apos;s (blog, diensten, over ons). Gebruik Ctrl+U in de browser of de Gutenberg code-editor in WordPress.
            </p>
            <textarea
              value={websiteContent}
              onChange={(e) => setWebsiteContent(e.target.value)}
              rows={14}
              placeholder="Plak hier de HTML of Gutenberg block markup van bestaande pagina's..."
              style={{ ...inp, resize: "vertical", fontFamily: "'SF Mono', 'Fira Code', monospace", fontSize: "12px", lineHeight: 1.6 }}
            />
            <p style={{ margin: "6px 0 0", fontSize: "11.5px", color: "var(--text-dim)" }}>
              {websiteContent.length.toLocaleString("nl-NL")} tekens — max 40.000 worden geanalyseerd
            </p>
          </div>

          {error && (
            <div style={{ padding: "10px 14px", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "8px", color: "var(--error)", fontSize: "13px" }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={handleBuild}
              disabled={building || !profileName.trim() || !websiteContent.trim()}
              style={{
                padding: "10px 24px",
                background: building || !profileName.trim() || !websiteContent.trim() ? "var(--black-3)" : "var(--gold)",
                border: "none", borderRadius: "8px",
                color: building || !profileName.trim() || !websiteContent.trim() ? "var(--text-dim)" : "var(--black)",
                fontSize: "13.5px", fontWeight: 700,
                cursor: building || !profileName.trim() || !websiteContent.trim() ? "not-allowed" : "pointer",
                fontFamily: "inherit",
              }}
            >
              {building ? "Analyseren..." : "Analyseer & sla op →"}
            </button>
            <span style={{ fontSize: "12px", color: "var(--text-dim)", alignSelf: "center" }}>
              {building && "Dit duurt 20–40 seconden"}
            </span>
          </div>
        </div>
      )}

      {success && (
        <div style={{ padding: "12px 16px", background: "rgba(62,207,142,0.08)", border: "1px solid rgba(62,207,142,0.25)", borderRadius: "10px", color: "var(--success)", fontSize: "13.5px", marginBottom: "16px", fontWeight: 500 }}>
          ✓ {success}
        </div>
      )}

      {/* Profile list */}
      {profiles.length === 0 ? (
        <div style={{ background: "var(--black-1)", border: "1px dashed var(--border)", borderRadius: "12px", padding: "64px 24px", textAlign: "center" }}>
          <div style={{ fontSize: "28px", marginBottom: "12px", opacity: 0.15 }}>◈</div>
          <p style={{ color: "var(--text-dim)", fontSize: "13.5px" }}>Nog geen stijlprofielen aangemaakt</p>
          <p style={{ color: "var(--text-dim)", fontSize: "12.5px", opacity: 0.6 }}>Maak een profiel aan om content te genereren die naadloos past bij de bestaande website</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {profiles.map((profile) => {
            const conf = CONFIDENCE[profile.data.customer_profile_meta.analysis_confidence] ?? CONFIDENCE.medium;
            const pageTypes = detectPageTypes(profile);
            const isExpanded = expanded === profile.id;
            const blocks = profile.data.wordpress_implementation_rules.allowed_block_types.slice(0, 5);
            const forbidden = profile.data.forbidden_patterns.slice(0, 3);

            return (
              <div key={profile.id} style={{
                background: "var(--black-1)", border: "1px solid var(--border)",
                borderRadius: "12px", overflow: "hidden",
              }}>
                {/* Card header */}
                <div style={{
                  padding: "16px 20px",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  cursor: "pointer",
                }} onClick={() => setExpanded(isExpanded ? null : profile.id)}>
                  <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0 }}>
                    <div style={{
                      width: "36px", height: "36px", borderRadius: "8px",
                      background: "var(--black-3)", border: "1px solid var(--border)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "16px", flexShrink: 0,
                    }}>◈</div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: "0 0 3px", fontSize: "14px", fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {profile.name}
                      </p>
                      <p style={{ margin: 0, fontSize: "12px", color: "var(--text-dim)" }}>
                        {new Date(profile.createdAt).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" })}
                        {" · "}{profile.websiteAnalyzed}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0, marginLeft: "16px" }}>
                    <span style={{
                      padding: "3px 9px", borderRadius: "20px", fontSize: "11.5px", fontWeight: 600,
                      background: conf.bg, color: conf.color,
                    }}>{conf.label} vertrouwen</span>

                    {pageTypes.length > 0 && (
                      <div style={{ display: "flex", gap: "4px" }}>
                        {pageTypes.map((t) => (
                          <span key={t} style={{ padding: "2px 7px", background: "var(--black-3)", borderRadius: "4px", fontSize: "11px", color: "var(--text-muted)" }}>{t}</span>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(profile.id, profile.name); }}
                      style={{ background: "none", border: "none", color: "var(--text-dim)", cursor: "pointer", fontSize: "13px", padding: "4px 8px", borderRadius: "5px" }}
                    >✕</button>

                    <span style={{ color: "var(--text-dim)", fontSize: "14px", transform: isExpanded ? "rotate(180deg)" : "none", display: "block", transition: "transform 0.2s" }}>⌄</span>
                  </div>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div style={{ padding: "0 20px 20px", borderTop: "1px solid var(--border)" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginTop: "16px" }}>

                      {/* Tone */}
                      <div style={{ background: "var(--black-3)", borderRadius: "8px", padding: "12px 14px" }}>
                        <p style={{ margin: "0 0 8px", fontSize: "11px", fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Tone of Voice</p>
                        <p style={{ margin: "0 0 4px", fontSize: "12.5px", color: "var(--text)" }}>{profile.data.site_wide_style_rules.tone_of_voice.style || "—"}</p>
                        <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)" }}>Formaliteit: {profile.data.site_wide_style_rules.tone_of_voice.formality || "—"}</p>
                        <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)" }}>Zinslengte: {profile.data.site_wide_style_rules.tone_of_voice.sentence_length || "—"}</p>
                      </div>

                      {/* Blocks */}
                      <div style={{ background: "var(--black-3)", borderRadius: "8px", padding: "12px 14px" }}>
                        <p style={{ margin: "0 0 8px", fontSize: "11px", fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Toegestane blokken</p>
                        {blocks.length > 0 ? blocks.map((b) => (
                          <p key={b} style={{ margin: "0 0 3px", fontSize: "12px", color: "var(--text-muted)", fontFamily: "monospace" }}>{b}</p>
                        )) : <p style={{ margin: 0, fontSize: "12px", color: "var(--text-dim)" }}>Core blocks</p>}
                        {profile.data.wordpress_implementation_rules.allowed_block_types.length > 5 && (
                          <p style={{ margin: "4px 0 0", fontSize: "11px", color: "var(--text-dim)" }}>+{profile.data.wordpress_implementation_rules.allowed_block_types.length - 5} meer</p>
                        )}
                      </div>

                      {/* Forbidden */}
                      <div style={{ background: "var(--black-3)", borderRadius: "8px", padding: "12px 14px" }}>
                        <p style={{ margin: "0 0 8px", fontSize: "11px", fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Verboden patronen</p>
                        {forbidden.length > 0 ? forbidden.map((f, i) => (
                          <p key={i} style={{ margin: "0 0 3px", fontSize: "12px", color: "var(--text-muted)" }}>— {f}</p>
                        )) : <p style={{ margin: 0, fontSize: "12px", color: "var(--text-dim)" }}>Geen gespecificeerd</p>}
                      </div>
                    </div>

                    {/* Page type templates */}
                    <p style={{ margin: "16px 0 8px", fontSize: "11px", fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Paginatype templates</p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "8px" }}>
                      {Object.entries(profile.data.page_type_templates).map(([key, tmpl]) => (
                        <div key={key} style={{
                          background: tmpl.exists ? "rgba(212,180,101,0.07)" : "var(--black-3)",
                          border: `1px solid ${tmpl.exists ? "rgba(212,180,101,0.2)" : "var(--border)"}`,
                          borderRadius: "7px", padding: "10px 12px",
                        }}>
                          <p style={{ margin: "0 0 4px", fontSize: "11.5px", fontWeight: 600, color: tmpl.exists ? "var(--gold)" : "var(--text-dim)" }}>
                            {key === "blog_post" ? "Blog" : key === "service_page" ? "Service" : key === "location_page" ? "Locatie" : key === "landing_page" ? "Landing" : "Informatie"}
                          </p>
                          <p style={{ margin: 0, fontSize: "11px", color: "var(--text-dim)" }}>
                            {tmpl.exists ? `${tmpl.section_order.length} secties` : "Niet gevonden"}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Quality notes */}
                    {profile.data.profile_quality_notes.recommended_manual_review_points.length > 0 && (
                      <div style={{ marginTop: "12px", padding: "10px 14px", background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.15)", borderRadius: "8px" }}>
                        <p style={{ margin: "0 0 6px", fontSize: "11.5px", fontWeight: 600, color: "#f59e0b" }}>Aanbevolen handmatige review</p>
                        {profile.data.profile_quality_notes.recommended_manual_review_points.slice(0, 3).map((p, i) => (
                          <p key={i} style={{ margin: "0 0 3px", fontSize: "12px", color: "var(--text-muted)" }}>— {p}</p>
                        ))}
                      </div>
                    )}

                    <div style={{ marginTop: "14px", display: "flex", gap: "8px" }}>
                      <Link
                        href={`/brands/${id}/generate?styleProfileId=${profile.id}`}
                        style={{
                          display: "inline-block", padding: "8px 16px",
                          background: "var(--gold)", borderRadius: "7px",
                          color: "var(--black)", fontSize: "12.5px", fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        Gebruik dit profiel →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
