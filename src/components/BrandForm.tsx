"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { BrandProfile, CONTENT_MODES, ContentMode, createEmptyBrand, slugify } from "@/lib/types";

interface BrandFormProps {
  mode: "new" | "edit";
  initialBrand?: BrandProfile;
}

const S = {
  input: {
    width: "100%",
    padding: "9px 12px",
    background: "var(--black-3)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    color: "var(--text)",
    fontSize: "13.5px",
    outline: "none",
    fontFamily: "inherit",
    transition: "border-color 0.15s",
  } as React.CSSProperties,
  label: {
    display: "block",
    fontSize: "12px",
    fontWeight: 500,
    color: "var(--text-muted)",
    marginBottom: "6px",
    letterSpacing: "0.01em",
  } as React.CSSProperties,
  section: {
    background: "var(--black-2)",
    border: "1px solid var(--border)",
    borderRadius: "12px",
    padding: "24px",
  } as React.CSSProperties,
  sectionTitle: {
    fontFamily: "'DM Serif Display', serif",
    fontSize: "15px",
    fontWeight: 400,
    color: "var(--text)",
    letterSpacing: "-0.01em",
    marginBottom: "20px",
    paddingBottom: "12px",
    borderBottom: "1px solid rgba(201,168,76,0.1)",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  } as React.CSSProperties,
  hint: {
    fontSize: "11.5px",
    color: "var(--text-dim)",
    marginBottom: "6px",
  } as React.CSSProperties,
  btn: {
    padding: "8px 16px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
    border: "1px solid var(--border)",
    fontFamily: "inherit",
    transition: "all 0.15s",
  } as React.CSSProperties,
};

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div style={S.section}>
      <div style={S.sectionTitle}>
        <span style={{ fontSize: "15px" }}>{icon}</span>
        {title}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {children}
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={S.label}>{label}</label>
      {hint && <p style={S.hint}>{hint}</p>}
      {children}
    </div>
  );
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <button
        type="button"
        onClick={() => onChange(!value)}
        style={{
          width: "36px",
          height: "20px",
          borderRadius: "10px",
          background: value ? "var(--gold)" : "var(--black-3)",
          border: "1px solid " + (value ? "var(--gold)" : "var(--border)"),
          cursor: "pointer",
          position: "relative",
          flexShrink: 0,
          transition: "all 0.2s",
          padding: 0,
        }}
      >
        <span style={{
          position: "absolute",
          top: "2px",
          left: value ? "18px" : "2px",
          width: "14px",
          height: "14px",
          borderRadius: "50%",
          background: "white",
          transition: "left 0.2s",
        }} />
      </button>
      <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>{label}</span>
    </div>
  );
}

function Grid({ cols = 2, children }: { cols?: number; children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: "16px" }}>
      {children}
    </div>
  );
}

export default function BrandForm({ mode, initialBrand }: BrandFormProps) {
  const router = useRouter();

  const [name, setName] = useState(initialBrand?.name ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initialBrand?.websiteUrl ?? "");
  const [wpApiUrl, setWpApiUrl] = useState(initialBrand?.wp.apiUrl ?? "");
  const [wpUsername, setWpUsername] = useState(initialBrand?.wp.username ?? "");
  const [wpPassword, setWpPassword] = useState(initialBrand?.wp.applicationPassword ?? "");
  const [wpPostStatus, setWpPostStatus] = useState<"draft" | "pending">(initialBrand?.wp.defaultPostStatus ?? "draft");
  const [wpSeoPlugin, setWpSeoPlugin] = useState<"yoast" | "rankmath" | "none">(initialBrand?.wp.seoPlugin ?? "yoast");
  const [wpGutenberg, setWpGutenberg] = useState(initialBrand?.wp.useGutenberg ?? true);
  const [wpContentMode, setWpContentMode] = useState<ContentMode>(
    initialBrand?.wp.contentMode ??
    (initialBrand?.wp.useGutenberg === false ? "classic_html" : "gutenberg")
  );
  const [wpDefaultCategory, setWpDefaultCategory] = useState(initialBrand?.wp.defaultCategory?.toString() ?? "");
  const [wpDefaultAuthor, setWpDefaultAuthor] = useState(initialBrand?.wp.defaultAuthor?.toString() ?? "");
  const [primaryColor, setPrimaryColor] = useState(initialBrand?.style.primaryColor ?? "#0070c5");
  const [secondaryColor, setSecondaryColor] = useState(initialBrand?.style.secondaryColor ?? "#054c84");
  const [accentColor, setAccentColor] = useState(initialBrand?.style.accentColor ?? "");
  const [backgroundColor, setBackgroundColor] = useState(initialBrand?.style.backgroundColor ?? "");
  const [textColor, setTextColor] = useState(initialBrand?.style.textColor ?? "");
  const [fontHeading, setFontHeading] = useState(initialBrand?.style.fontHeading ?? "");
  const [fontBody, setFontBody] = useState(initialBrand?.style.fontBody ?? "");
  const [headingStyle, setHeadingStyle] = useState(initialBrand?.style.headingStyle ?? "");
  const [buttonStyle, setButtonStyle] = useState(initialBrand?.style.buttonStyle ?? "");
  const [formality, setFormality] = useState<"informeel" | "neutraal" | "formeel">(initialBrand?.tone.formality ?? "neutraal");
  const [perspective, setPerspective] = useState<"je/jij" | "u" | "wij" | "men">(initialBrand?.tone.perspective ?? "je/jij");
  const [doelgroep, setDoelgroep] = useState(initialBrand?.tone.doelgroep ?? "");
  const [kenmerken, setKenmerken] = useState<string[]>(initialBrand?.tone.kenmerken ?? []);
  const [kenmerkenInput, setKenmerkenInput] = useState("");
  const [merkpersoonlijkheid, setMerkpersoonlijkheid] = useState(initialBrand?.tone.merkpersoonlijkheid ?? "");
  const [verbodenWoorden, setVerbodenWoorden] = useState((initialBrand?.tone.verbodenWoorden ?? []).join(", "));
  const [verplichtWoorden, setVerplichtWoorden] = useState((initialBrand?.tone.verplichtWoorden ?? []).join(", "));
  const [voorbeeldZinnen, setVoorbeeldZinnen] = useState((initialBrand?.tone.voorbeeldZinnen ?? []).join("\n"));
  const [schrijfregels, setSchrijfregels] = useState((initialBrand?.tone.schrijfregels ?? []).join("\n"));
  const [metaDescriptionStyle, setMetaDescriptionStyle] = useState(initialBrand?.seo.metaDescriptionStyle ?? "Max 155 tekens, begin met actief werkwoord");
  const [slugStyle, setSlugStyle] = useState(initialBrand?.seo.slugStyle ?? "Kort, geen stopwoorden, max 4 woorden");
  const [internalLinkingNotes, setInternalLinkingNotes] = useState(initialBrand?.seo.internalLinkingNotes ?? "");
  const [focusKeywordPlacement, setFocusKeywordPlacement] = useState(initialBrand?.seo.focusKeywordPlacement ?? "");
  const [defaultFocusRegion, setDefaultFocusRegion] = useState(initialBrand?.seo.defaultFocusRegion ?? "");
  const [introStyle, setIntroStyle] = useState(initialBrand?.contentStructure.introStyle ?? "");
  const [outroStyle, setOutroStyle] = useState(initialBrand?.contentStructure.outroStyle ?? "");
  const [preferredCtaText, setPreferredCtaText] = useState(initialBrand?.contentStructure.preferredCtaText ?? "");
  const [preferredCtaUrl, setPreferredCtaUrl] = useState(initialBrand?.contentStructure.preferredCtaUrl ?? "");
  const [useTableOfContents, setUseTableOfContents] = useState(initialBrand?.contentStructure.useTableOfContents ?? false);
  const [imagePlaceholders, setImagePlaceholders] = useState(initialBrand?.contentStructure.imagePlaceholders ?? false);
  const [referenceContent, setReferenceContent] = useState<{ title: string; url: string; content: string }[]>(initialBrand?.referenceContent ?? []);
  const [refUrlInput, setRefUrlInput] = useState("");

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [testingWp, setTestingWp] = useState(false);
  const [fetchingRef, setFetchingRef] = useState(false);
  const [wpTestResult, setWpTestResult] = useState<{ ok: boolean; error?: string; userName?: string } | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (mode === "new" && websiteUrl) {
      setWpApiUrl(`${websiteUrl.replace(/\/$/, "")}/wp-json/wp/v2`);
    }
  }, [websiteUrl, mode]);

  async function handleDetect() {
    if (!websiteUrl) { setError("Vul eerst een website URL in"); return; }
    setDetecting(true); setError(""); setSuccess("");
    try {
      const res = await fetch("/api/scrape-brand", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: websiteUrl }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Detectie mislukt");
      if (data.style) {
        if (data.style.primaryColor) setPrimaryColor(data.style.primaryColor);
        if (data.style.secondaryColor) setSecondaryColor(data.style.secondaryColor);
        if (data.style.accentColor) setAccentColor(data.style.accentColor);
        if (data.style.backgroundColor) setBackgroundColor(data.style.backgroundColor);
        if (data.style.textColor) setTextColor(data.style.textColor);
        if (data.style.fontHeading) setFontHeading(data.style.fontHeading);
        if (data.style.fontBody) setFontBody(data.style.fontBody);
        if (data.style.headingStyle) setHeadingStyle(data.style.headingStyle);
        if (data.style.buttonStyle) setButtonStyle(data.style.buttonStyle);
      }
      if (data.tone) {
        if (data.tone.formality) setFormality(data.tone.formality);
        if (data.tone.perspective) setPerspective(data.tone.perspective);
        if (data.tone.doelgroep) setDoelgroep(data.tone.doelgroep);
        if (data.tone.kenmerken?.length) setKenmerken(data.tone.kenmerken);
        if (data.tone.merkpersoonlijkheid) setMerkpersoonlijkheid(data.tone.merkpersoonlijkheid);
        if (data.tone.verbodenWoorden?.length) setVerbodenWoorden(data.tone.verbodenWoorden.join(", "));
        if (data.tone.verplichtWoorden?.length) setVerplichtWoorden(data.tone.verplichtWoorden.join(", "));
        if (data.tone.voorbeeldZinnen?.length) setVoorbeeldZinnen(data.tone.voorbeeldZinnen.join("\n"));
        if (data.tone.schrijfregels?.length) setSchrijfregels(data.tone.schrijfregels.join("\n"));
      }
      if (data.seo) {
        if (data.seo.metaDescriptionStyle) setMetaDescriptionStyle(data.seo.metaDescriptionStyle);
        if (data.seo.slugStyle) setSlugStyle(data.seo.slugStyle);
        if (data.seo.focusKeywordPlacement) setFocusKeywordPlacement(data.seo.focusKeywordPlacement);
      }
      if (data.referenceContent?.length) setReferenceContent(data.referenceContent);
      if (data.contentStructure) {
        if (data.contentStructure.introStyle) setIntroStyle(data.contentStructure.introStyle);
        if (data.contentStructure.outroStyle) setOutroStyle(data.contentStructure.outroStyle);
        if (data.contentStructure.preferredCtaText) setPreferredCtaText(data.contentStructure.preferredCtaText);
        if (data.contentStructure.preferredCtaUrl) setPreferredCtaUrl(data.contentStructure.preferredCtaUrl);
      }

      // Toon samenvatting van wat er gevonden is
      const found = [];
      if (data.style?.primaryColor) found.push("kleuren");
      if (data.style?.fontHeading) found.push("fonts");
      if (data.tone?.kenmerken?.length) found.push("tone of voice");
      if (data.referenceContent?.length) found.push(`${data.referenceContent.length} blogposts`);
      if (data.siteStructure?.pages?.length) found.push(`${data.siteStructure.pages.length} pagina's`);
      if (data.siteStructure?.blogCategories?.length) found.push(`categorieën`);
      setSuccess(`✓ Analyse klaar — gevonden: ${found.join(", ")}. Controleer en sla op.`);
    } catch (err: any) { setError(err.message); }
    finally { setDetecting(false); }
  }

  async function handleTestWp() {
    if (!wpUsername || !wpPassword) { setError("Vul eerst username en application password in"); return; }
    setTestingWp(true); setWpTestResult(null); setError("");
    try {
      const body: any = { brandId: initialBrand?.id ?? "__test__" };
      if (mode === "new") body.wpCredentials = { apiUrl: wpApiUrl, username: wpUsername, applicationPassword: wpPassword };
      const res = await fetch("/api/test-wp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      setWpTestResult(await res.json());
    } catch (err: any) { setWpTestResult({ ok: false, error: err.message }); }
    finally { setTestingWp(false); }
  }

  async function handleFetchRef() {
    if (!refUrlInput.trim()) return;
    setFetchingRef(true); setError("");
    try {
      const postSlug = refUrlInput.trim().replace(/\/$/, "").split("/").pop();
      const apiBase = wpApiUrl || `${websiteUrl.replace(/\/$/, "")}/wp-json/wp/v2`;
      const headers: Record<string, string> = {};
      if (wpUsername && wpPassword) headers.Authorization = `Basic ${btoa(`${wpUsername}:${wpPassword}`)}`;
      const res = await fetch(`${apiBase}/posts?slug=${postSlug}&_embed`, { headers });
      if (res.ok) {
        const posts = await res.json();
        if (posts.length > 0) {
          const post = posts[0];
          const title = post.title?.rendered || postSlug || "";
          const content = (post.content?.rendered || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 3000);
          setReferenceContent(prev => [...prev, { title, url: refUrlInput.trim(), content }]);
          setRefUrlInput(""); return;
        }
      }
      setReferenceContent(prev => [...prev, { title: postSlug || refUrlInput, url: refUrlInput.trim(), content: "" }]);
      setRefUrlInput("");
    } catch (err: any) { setError(`Kon referentie niet ophalen: ${err.message}`); }
    finally { setFetchingRef(false); }
  }

  function handleKenmerkKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === ",") && kenmerkenInput.trim()) {
      e.preventDefault();
      const value = kenmerkenInput.trim().replace(/,$/, "");
      if (value && !kenmerken.includes(value)) setKenmerken(prev => [...prev, value]);
      setKenmerkenInput("");
    }
    if (e.key === "Backspace" && !kenmerkenInput && kenmerken.length > 0) setKenmerken(prev => prev.slice(0, -1));
  }

  function buildBrand(): BrandProfile {
    const id = initialBrand?.id ?? slugify(name);
    const base = createEmptyBrand(id, name, websiteUrl);
    return {
      ...base, id, name, websiteUrl,
      createdAt: initialBrand?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      wp: {
        apiUrl: wpApiUrl || `${websiteUrl.replace(/\/$/, "")}/wp-json/wp/v2`,
        username: wpUsername, applicationPassword: wpPassword,
        defaultPostStatus: wpPostStatus, seoPlugin: wpSeoPlugin, useGutenberg: wpGutenberg,
        contentMode: wpContentMode,
        ...(wpDefaultCategory && { defaultCategory: parseInt(wpDefaultCategory) }),
        ...(wpDefaultAuthor && { defaultAuthor: parseInt(wpDefaultAuthor) }),
      },
      style: {
        primaryColor, secondaryColor,
        ...(accentColor && { accentColor }), ...(backgroundColor && { backgroundColor }),
        ...(textColor && { textColor }), ...(fontHeading && { fontHeading }),
        ...(fontBody && { fontBody }), ...(headingStyle && { headingStyle }),
        ...(buttonStyle && { buttonStyle }),
      },
      tone: {
        formality, perspective, doelgroep, kenmerken,
        ...(merkpersoonlijkheid && { merkpersoonlijkheid }),
        ...(verbodenWoorden && { verbodenWoorden: verbodenWoorden.split(",").map(w => w.trim()).filter(Boolean) }),
        ...(verplichtWoorden && { verplichtWoorden: verplichtWoorden.split(",").map(w => w.trim()).filter(Boolean) }),
        ...(voorbeeldZinnen && { voorbeeldZinnen: voorbeeldZinnen.split("\n").map(s => s.trim()).filter(Boolean) }),
        ...(schrijfregels && { schrijfregels: schrijfregels.split("\n").map(s => s.trim()).filter(Boolean) }),
      },
      referenceContent,
      seo: {
        metaDescriptionStyle, slugStyle,
        ...(internalLinkingNotes && { internalLinkingNotes }),
        ...(focusKeywordPlacement && { focusKeywordPlacement }),
        ...(defaultFocusRegion && { defaultFocusRegion }),
      },
      contentStructure: {
        ...(introStyle && { introStyle }), ...(outroStyle && { outroStyle }),
        ...(preferredCtaText && { preferredCtaText }), ...(preferredCtaUrl && { preferredCtaUrl }),
        useTableOfContents, imagePlaceholders,
      },
    };
  }

  async function handleSave() {
    if (!name.trim()) { setError("Naam is verplicht"); return; }
    if (!websiteUrl.trim()) { setError("Website URL is verplicht"); return; }
    setSaving(true); setError(""); setSuccess("");
    const brand = buildBrand();
    try {
      const res = await fetch(mode === "new" ? "/api/brands" : `/api/brands/${brand.id}`, {
        method: mode === "new" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(brand),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Opslaan mislukt");
      if (mode === "new") { router.push(`/brands/${data.id}`); }
      else { setSuccess("Opgeslagen"); window.scrollTo({ top: 0, behavior: "smooth" }); }
    } catch (err: any) { setError(err.message); }
    finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!initialBrand) return;
    if (!confirm(`Weet je zeker dat je "${initialBrand.name}" wilt verwijderen?`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/brands/${initialBrand.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Verwijderen mislukt");
      router.push("/brands");
    } catch (err: any) { setError(err.message); setDeleting(false); }
  }

  const inputStyle = (focused?: boolean) => ({
    ...S.input,
    borderColor: focused ? "var(--gold)" : "var(--border)",
  });

  const textareaStyle = { ...S.input, resize: "vertical" as const, minHeight: "80px" };
  const selectStyle = { ...S.input, cursor: "pointer" };

  return (
    <div style={{ maxWidth: "720px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "32px" }}>
        <div>
          <h1 style={{ fontSize: "22px", fontWeight: 600, color: "var(--text)", margin: 0, letterSpacing: "-0.02em" }}>
            {mode === "new" ? "Nieuwe klant" : initialBrand?.name ?? "Brand bewerken"}
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "13.5px", marginTop: "4px" }}>
            {mode === "new" ? "Maak een nieuw brand profile aan" : "Pas het brand profile aan"}
          </p>
        </div>
        {mode === "edit" && (
          <button onClick={handleDelete} disabled={deleting} style={{
            ...S.btn,
            background: "rgba(248,113,113,0.06)",
            borderColor: "rgba(248, 113, 113, 0.2)",
            color: "var(--error)",
          }}>
            {deleting ? "Verwijderen..." : "Verwijder"}
          </button>
        )}
      </div>

      {error && (
        <div style={{ padding: "12px 16px", background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.15)", borderRadius: "8px", color: "var(--error)", fontSize: "13.5px", marginBottom: "16px" }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ padding: "12px 16px", background: "rgba(62,207,142,0.06)", border: "1px solid rgba(62,207,142,0.2)", borderRadius: "8px", color: "var(--success)", fontSize: "13.5px", marginBottom: "16px" }}>
          {success}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

        {/* Algemeen */}
        <Section title="Algemeen" icon="⊞">
          <Field label="Klantnaam *">
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Bakkerij De Graankorrel" style={S.input} />
          </Field>
          <Field label="Website URL *">
            <div style={{ display: "flex", gap: "8px" }}>
              <input type="url" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} placeholder="https://www.voorbeeld.nl" style={{ ...S.input, flex: 1 }} />
              <button onClick={handleDetect} disabled={detecting || !websiteUrl} style={{
                ...S.btn,
                background: detecting || !websiteUrl ? "var(--black-3)" : "var(--gold)",
                borderColor: detecting || !websiteUrl ? "var(--border)" : "var(--gold)",
                color: detecting || !websiteUrl ? "var(--text-dim)" : "var(--black)",
                whiteSpace: "nowrap",
                cursor: detecting || !websiteUrl ? "not-allowed" : "pointer",
              }}>
                {detecting ? "Analyseren..." : "Detecteer stijl"}
              </button>
            </div>
            {detecting && <p style={{ fontSize: "12px", color: "var(--gold)", marginTop: "6px" }}>AI analyseert website, blogposts, pagina's en schrijfstijl... 20-40 sec</p>}
          </Field>
        </Section>

        {/* WordPress */}
        <Section title="WordPress" icon="⊕">
          <Field label="REST API URL" hint="Wordt automatisch ingevuld">
            <input type="url" value={wpApiUrl} onChange={e => setWpApiUrl(e.target.value)} placeholder="https://www.voorbeeld.nl/wp-json/wp/v2" style={S.input} />
          </Field>
          <Grid>
            <Field label="Gebruikersnaam">
              <input type="text" value={wpUsername} onChange={e => setWpUsername(e.target.value)} placeholder="clickwave-bot" autoComplete="off" style={S.input} />
            </Field>
            <Field label="Application Password" hint="WP Admin → Gebruikers → Profiel">
              <input type="password" value={wpPassword} onChange={e => { setWpPassword(e.target.value); setWpTestResult(null); }} placeholder="xxxx xxxx xxxx xxxx" autoComplete="new-password" style={S.input} />
            </Field>
          </Grid>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button onClick={handleTestWp} disabled={testingWp || !wpUsername || !wpPassword} style={{
              ...S.btn,
              background: "var(--black-3)",
              color: "var(--text-muted)",
              cursor: testingWp || !wpUsername || !wpPassword ? "not-allowed" : "pointer",
              opacity: testingWp || !wpUsername || !wpPassword ? 0.5 : 1,
            }}>
              {testingWp ? "Testen..." : "Test connectie"}
            </button>
            {wpTestResult && (
              <span style={{ fontSize: "13px", color: wpTestResult.ok ? "var(--success)" : "var(--error)" }}>
                {wpTestResult.ok ? `✓ Verbonden als ${wpTestResult.userName}` : `✗ ${wpTestResult.error}`}
              </span>
            )}
          </div>
          <Grid>
            <Field label="Post status">
              <select value={wpPostStatus} onChange={e => setWpPostStatus(e.target.value as "draft" | "pending")} style={selectStyle}>
                <option value="draft">Draft</option>
                <option value="pending">Ter beoordeling</option>
              </select>
            </Field>
            <Field label="SEO plugin">
              <select value={wpSeoPlugin} onChange={e => setWpSeoPlugin(e.target.value as "yoast" | "rankmath" | "none")} style={selectStyle}>
                <option value="yoast">Yoast SEO</option>
                <option value="rankmath">Rank Math</option>
                <option value="none">Geen</option>
              </select>
            </Field>
          </Grid>
          <Grid>
            <Field label="Standaard categorie ID">
              <input type="number" value={wpDefaultCategory} onChange={e => setWpDefaultCategory(e.target.value)} placeholder="1" style={S.input} />
            </Field>
            <Field label="Standaard auteur ID">
              <input type="number" value={wpDefaultAuthor} onChange={e => setWpDefaultAuthor(e.target.value)} placeholder="1" style={S.input} />
            </Field>
          </Grid>
          <Toggle value={wpGutenberg} onChange={setWpGutenberg} label="Gutenberg blocks gebruiken" />

          <Field
            label="Content output formaat"
            hint="Hoe moet de AI gegenereerde content klaarzetten voor WordPress?"
          >
            <select
              value={wpContentMode}
              onChange={(e) => setWpContentMode(e.target.value as ContentMode)}
              style={selectStyle}
            >
              {CONTENT_MODES.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <p style={{ fontSize: "11.5px", color: "var(--text-dim)", margin: "6px 0 0" }}>
              {CONTENT_MODES.find((m) => m.value === wpContentMode)?.desc ?? ""}
            </p>
          </Field>
        </Section>

        {/* Visuele stijl */}
        <Section title="Visuele stijl" icon="◈">
          <Grid cols={3}>
            {[
              { label: "Primaire kleur", value: primaryColor, set: setPrimaryColor },
              { label: "Secundaire kleur", value: secondaryColor, set: setSecondaryColor },
              { label: "Accentkleur", value: accentColor, set: setAccentColor },
              { label: "Achtergrond", value: backgroundColor, set: setBackgroundColor },
              { label: "Tekstkleur", value: textColor, set: setTextColor },
            ].map(({ label, value, set }) => (
              <Field key={label} label={label}>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <div style={{ position: "relative", width: "36px", height: "36px", flexShrink: 0 }}>
                    <input type="color" value={value || "#000000"} onChange={e => set(e.target.value)}
                      style={{ width: "36px", height: "36px", padding: "2px", border: "1px solid var(--border)", borderRadius: "6px", cursor: "pointer", background: "var(--black-3)" }} />
                  </div>
                  <input type="text" value={value} onChange={e => set(e.target.value)} placeholder="#000000" style={{ ...S.input, flex: 1 }} />
                </div>
              </Field>
            ))}
          </Grid>
          <Grid>
            <Field label="Heading font">
              <input type="text" value={fontHeading} onChange={e => setFontHeading(e.target.value)} placeholder="Playfair Display" style={S.input} />
            </Field>
            <Field label="Body font">
              <input type="text" value={fontBody} onChange={e => setFontBody(e.target.value)} placeholder="Inter" style={S.input} />
            </Field>
          </Grid>
          <Field label="Heading stijl">
            <input type="text" value={headingStyle} onChange={e => setHeadingStyle(e.target.value)} placeholder="Groot, bold, donkerblauw, sentence case" style={S.input} />
          </Field>
          <Field label="Knop stijl">
            <input type="text" value={buttonStyle} onChange={e => setButtonStyle(e.target.value)} placeholder="Afgerond, blauw, witte tekst" style={S.input} />
          </Field>
        </Section>

        {/* Tone of voice */}
        <Section title="Tone of voice" icon="◎">
          <Grid>
            <Field label="Formaliteit">
              <select value={formality} onChange={e => setFormality(e.target.value as "informeel" | "neutraal" | "formeel")} style={selectStyle}>
                <option value="informeel">Informeel</option>
                <option value="neutraal">Neutraal</option>
                <option value="formeel">Formeel</option>
              </select>
            </Field>
            <Field label="Perspectief">
              <select value={perspective} onChange={e => setPerspective(e.target.value as "je/jij" | "u" | "wij" | "men")} style={selectStyle}>
                <option value="je/jij">Je / jij</option>
                <option value="u">U</option>
                <option value="wij">Wij / we</option>
                <option value="men">Men</option>
              </select>
            </Field>
          </Grid>
          <Field label="Doelgroep">
            <textarea value={doelgroep} onChange={e => setDoelgroep(e.target.value)} rows={2} placeholder="MKB-ondernemers in de bouw, 30-55 jaar..." style={textareaStyle} />
          </Field>
          <Field label="Toonkenmerken" hint="Typ en druk Enter of komma">
            <div style={{
              minHeight: "40px", padding: "6px 10px",
              background: "var(--black-3)", border: "1px solid var(--border)", borderRadius: "8px",
              display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center",
            }}>
              {kenmerken.map(k => (
                <span key={k} style={{
                  display: "flex", alignItems: "center", gap: "4px",
                  padding: "2px 10px 2px 10px", borderRadius: "20px",
                  background: "rgba(201,168,76,0.1)", border: "1px solid rgba(92,110,248,0.25)",
                  color: "var(--gold)", fontSize: "12px",
                }}>
                  {k}
                  <button type="button" onClick={() => setKenmerken(prev => prev.filter(x => x !== k))}
                    style={{ background: "none", border: "none", color: "var(--gold)", cursor: "pointer", padding: "0 0 0 2px", fontSize: "14px", lineHeight: 1 }}>×</button>
                </span>
              ))}
              <input type="text" value={kenmerkenInput} onChange={e => setKenmerkenInput(e.target.value)} onKeyDown={handleKenmerkKeyDown}
                placeholder={kenmerken.length === 0 ? "Energiek, helder, no-nonsense..." : ""}
                style={{ flex: 1, minWidth: "120px", background: "transparent", border: "none", outline: "none", color: "var(--text)", fontSize: "13.5px", fontFamily: "inherit" }} />
            </div>
          </Field>
          <Field label="Merkpersoonlijkheid">
            <textarea value={merkpersoonlijkheid} onChange={e => setMerkpersoonlijkheid(e.target.value)} rows={2} placeholder="Een betrouwbare vakman die complexe zaken eenvoudig uitlegt" style={textareaStyle} />
          </Field>
          <Grid>
            <Field label="Verboden woorden" hint="Komma-gescheiden">
              <textarea value={verbodenWoorden} onChange={e => setVerbodenWoorden(e.target.value)} rows={2} placeholder="innovatief, oplossing, traject" style={textareaStyle} />
            </Field>
            <Field label="Verplichte woorden" hint="Komma-gescheiden">
              <textarea value={verplichtWoorden} onChange={e => setVerplichtWoorden(e.target.value)} rows={2} placeholder="vakmanschap, persoonlijk advies" style={textareaStyle} />
            </Field>
          </Grid>
          <Field label="Voorbeeldzinnen" hint="Één per regel">
            <textarea value={voorbeeldZinnen} onChange={e => setVoorbeeldZinnen(e.target.value)} rows={3} placeholder={"Wij geloven in kwaliteit boven kwantiteit."} style={textareaStyle} />
          </Field>
          <Field label="Schrijfregels" hint="Één per regel">
            <textarea value={schrijfregels} onChange={e => setSchrijfregels(e.target.value)} rows={3} placeholder={"Gebruik nooit passieve zinnen."} style={textareaStyle} />
          </Field>
        </Section>

        {/* SEO */}
        <Section title="SEO" icon="◉">
          <Field label="Meta description stijl">
            <input type="text" value={metaDescriptionStyle} onChange={e => setMetaDescriptionStyle(e.target.value)} placeholder="Max 155 tekens, begin met actief werkwoord" style={S.input} />
          </Field>
          <Field label="Slug stijl">
            <input type="text" value={slugStyle} onChange={e => setSlugStyle(e.target.value)} placeholder="Kort, geen stopwoorden, max 4 woorden" style={S.input} />
          </Field>
          <Field label="Interne linking notities">
            <textarea value={internalLinkingNotes} onChange={e => setInternalLinkingNotes(e.target.value)} rows={2} placeholder="Link altijd naar /diensten/ en /contact/" style={textareaStyle} />
          </Field>
          <Grid>
            <Field label="Keyword plaatsing">
              <input type="text" value={focusKeywordPlacement} onChange={e => setFocusKeywordPlacement(e.target.value)} placeholder="In titel, eerste alinea, H2" style={S.input} />
            </Field>
            <Field label="Focus regio">
              <input type="text" value={defaultFocusRegion} onChange={e => setDefaultFocusRegion(e.target.value)} placeholder="Barneveld, Gelderland" style={S.input} />
            </Field>
          </Grid>
        </Section>

        {/* Contentstructuur */}
        <Section title="Contentstructuur" icon="≡">
          <Field label="Introstijl">
            <textarea value={introStyle} onChange={e => setIntroStyle(e.target.value)} rows={2} placeholder="Begin altijd met een herkenbare situatie voor de lezer" style={textareaStyle} />
          </Field>
          <Field label="Outrostijl">
            <textarea value={outroStyle} onChange={e => setOutroStyle(e.target.value)} rows={2} placeholder="Sluit af met 2 zinnen samenvatting + CTA" style={textareaStyle} />
          </Field>
          <Grid>
            <Field label="CTA tekst">
              <input type="text" value={preferredCtaText} onChange={e => setPreferredCtaText(e.target.value)} placeholder="Neem vrijblijvend contact op" style={S.input} />
            </Field>
            <Field label="CTA URL">
              <input type="url" value={preferredCtaUrl} onChange={e => setPreferredCtaUrl(e.target.value)} placeholder="https://www.voorbeeld.nl/contact/" style={S.input} />
            </Field>
          </Grid>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <Toggle value={useTableOfContents} onChange={setUseTableOfContents} label="Inhoudsopgave toevoegen" />
            <Toggle value={imagePlaceholders} onChange={setImagePlaceholders} label="Afbeelding placeholders invoegen" />
          </div>
        </Section>

        {/* Referentiecontent */}
        <Section title="Referentiecontent" icon="⊛">
          <p style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: "-8px" }}>
            Voeg URLs toe van bestaande blogartikelen. De AI leert hiervan hoe de klant schrijft.
          </p>
          <div style={{ display: "flex", gap: "8px" }}>
            <input type="url" value={refUrlInput} onChange={e => setRefUrlInput(e.target.value)} onKeyDown={e => e.key === "Enter" && handleFetchRef()}
              placeholder="https://www.voorbeeld.nl/blog/artikel-naam/" style={{ ...S.input, flex: 1 }} />
            <button onClick={handleFetchRef} disabled={fetchingRef || !refUrlInput.trim()} style={{
              ...S.btn,
              background: "var(--black-3)",
              color: "var(--text-muted)",
              cursor: fetchingRef || !refUrlInput.trim() ? "not-allowed" : "pointer",
              opacity: fetchingRef || !refUrlInput.trim() ? 0.5 : 1,
              whiteSpace: "nowrap",
            }}>
              {fetchingRef ? "Ophalen..." : "Voeg toe"}
            </button>
          </div>
          {referenceContent.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {referenceContent.map((ref, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "flex-start", gap: "12px",
                  padding: "12px 14px",
                  background: "var(--black-3)", borderRadius: "8px",
                  border: "1px solid var(--border)",
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text)", margin: "0 0 2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {ref.title || ref.url}
                    </p>
                    <a href={ref.url} target="_blank" rel="noopener" style={{ fontSize: "11.5px", color: "var(--text-dim)", textDecoration: "none" }}>
                      {ref.url}
                    </a>
                    {!ref.content && <p style={{ fontSize: "11.5px", color: "var(--warning)", margin: "4px 0 0" }}>Geen content geladen</p>}
                  </div>
                  <button onClick={() => setReferenceContent(prev => prev.filter((_, j) => j !== i))}
                    style={{ background: "none", border: "none", color: "var(--text-dim)", cursor: "pointer", fontSize: "18px", lineHeight: 1, padding: "0 2px" }}>×</button>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Save */}
        <div style={{ paddingBottom: "48px" }}>
          <button onClick={handleSave} disabled={saving} style={{
            width: "100%",
            padding: "12px 24px",
            background: saving ? "var(--black-3)" : "var(--gold)",
            border: "none",
            borderRadius: "10px",
            color: saving ? "var(--text-dim)" : "var(--black)",
            fontSize: "14px",
            fontWeight: 600,
            cursor: saving ? "not-allowed" : "pointer",
            fontFamily: "inherit",
            transition: "all 0.15s",
          }}>
            {saving ? "Opslaan..." : mode === "new" ? "Brand aanmaken →" : "Wijzigingen opslaan →"}
          </button>
        </div>

      </div>
    </div>
  );
}
