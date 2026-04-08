"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { BrandProfile, createEmptyBrand, slugify } from "@/lib/types";

interface BrandFormProps {
  mode: "new" | "edit";
  initialBrand?: BrandProfile;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#111827] border border-gray-800 rounded-xl p-6 space-y-4">
      <h2 className="font-semibold text-base text-white border-b border-gray-800 pb-3">
        {title}
      </h2>
      {children}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm text-gray-400 mb-1">{label}</label>
      {hint && <p className="text-xs text-gray-600 mb-1">{hint}</p>}
      {children}
    </div>
  );
}

const inputCls = "w-full px-3 py-2 bg-[#1f2937] border border-gray-700 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500";
const textareaCls = inputCls + " resize-y";
const selectCls = "w-full px-3 py-2 bg-[#1f2937] border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500";

function Toggle({ value, onChange, label, hint }: { value: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={`relative w-10 h-6 rounded-full transition-colors flex-shrink-0 ${value ? "bg-blue-600" : "bg-gray-700"}`}
      >
        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${value ? "translate-x-5" : "translate-x-1"}`} />
      </button>
      <div>
        <span className="text-sm text-gray-300">{label}</span>
        {hint && <p className="text-xs text-gray-600">{hint}</p>}
      </div>
    </div>
  );
}

export default function BrandForm({ mode, initialBrand }: BrandFormProps) {
  const router = useRouter();

  // Algemeen
  const [name, setName] = useState(initialBrand?.name ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initialBrand?.websiteUrl ?? "");

  // WordPress
  const [wpApiUrl, setWpApiUrl] = useState(initialBrand?.wp.apiUrl ?? "");
  const [wpUsername, setWpUsername] = useState(initialBrand?.wp.username ?? "");
  const [wpPassword, setWpPassword] = useState(initialBrand?.wp.applicationPassword ?? "");
  const [wpPostStatus, setWpPostStatus] = useState<"draft" | "pending">(initialBrand?.wp.defaultPostStatus ?? "draft");
  const [wpSeoPlugin, setWpSeoPlugin] = useState<"yoast" | "rankmath" | "none">(initialBrand?.wp.seoPlugin ?? "yoast");
  const [wpGutenberg, setWpGutenberg] = useState(initialBrand?.wp.useGutenberg ?? true);
  const [wpDefaultCategory, setWpDefaultCategory] = useState(initialBrand?.wp.defaultCategory?.toString() ?? "");
  const [wpDefaultAuthor, setWpDefaultAuthor] = useState(initialBrand?.wp.defaultAuthor?.toString() ?? "");

  // Visuele stijl
  const [primaryColor, setPrimaryColor] = useState(initialBrand?.style.primaryColor ?? "#0070c5");
  const [secondaryColor, setSecondaryColor] = useState(initialBrand?.style.secondaryColor ?? "#054c84");
  const [accentColor, setAccentColor] = useState(initialBrand?.style.accentColor ?? "");
  const [backgroundColor, setBackgroundColor] = useState(initialBrand?.style.backgroundColor ?? "");
  const [textColor, setTextColor] = useState(initialBrand?.style.textColor ?? "");
  const [fontHeading, setFontHeading] = useState(initialBrand?.style.fontHeading ?? "");
  const [fontBody, setFontBody] = useState(initialBrand?.style.fontBody ?? "");
  const [headingStyle, setHeadingStyle] = useState(initialBrand?.style.headingStyle ?? "");
  const [buttonStyle, setButtonStyle] = useState(initialBrand?.style.buttonStyle ?? "");

  // Tone of voice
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

  // SEO
  const [metaDescriptionStyle, setMetaDescriptionStyle] = useState(initialBrand?.seo.metaDescriptionStyle ?? "Max 155 tekens, begin met actief werkwoord");
  const [slugStyle, setSlugStyle] = useState(initialBrand?.seo.slugStyle ?? "Kort, geen stopwoorden, max 4 woorden");
  const [internalLinkingNotes, setInternalLinkingNotes] = useState(initialBrand?.seo.internalLinkingNotes ?? "");
  const [focusKeywordPlacement, setFocusKeywordPlacement] = useState(initialBrand?.seo.focusKeywordPlacement ?? "");
  const [defaultFocusRegion, setDefaultFocusRegion] = useState(initialBrand?.seo.defaultFocusRegion ?? "");

  // Contentstructuur
  const [introStyle, setIntroStyle] = useState(initialBrand?.contentStructure.introStyle ?? "");
  const [outroStyle, setOutroStyle] = useState(initialBrand?.contentStructure.outroStyle ?? "");
  const [preferredCtaText, setPreferredCtaText] = useState(initialBrand?.contentStructure.preferredCtaText ?? "");
  const [preferredCtaUrl, setPreferredCtaUrl] = useState(initialBrand?.contentStructure.preferredCtaUrl ?? "");
  const [useTableOfContents, setUseTableOfContents] = useState(initialBrand?.contentStructure.useTableOfContents ?? false);
  const [imagePlaceholders, setImagePlaceholders] = useState(initialBrand?.contentStructure.imagePlaceholders ?? false);

  // Referentiecontent
  const [referenceContent, setReferenceContent] = useState<{ title: string; url: string; content: string }[]>(initialBrand?.referenceContent ?? []);
  const [refUrlInput, setRefUrlInput] = useState("");

  // UI state
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [testingWp, setTestingWp] = useState(false);
  const [fetchingRef, setFetchingRef] = useState(false);
  const [wpTestResult, setWpTestResult] = useState<{ ok: boolean; error?: string; userName?: string } | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Auto-fill API URL
  useEffect(() => {
    if (mode === "new" && websiteUrl) {
      const base = websiteUrl.replace(/\/$/, "");
      setWpApiUrl(`${base}/wp-json/wp/v2`);
    }
  }, [websiteUrl, mode]);

  async function handleDetect() {
    if (!websiteUrl) { setError("Vul eerst een website URL in"); return; }
    setDetecting(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/scrape-brand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: websiteUrl }),
      });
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
      setSuccess("Huisstijl gedetecteerd! Controleer de velden en pas aan waar nodig.");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDetecting(false);
    }
  }

  async function handleTestWp() {
    if (!wpUsername || !wpPassword) { setError("Vul eerst username en application password in"); return; }
    setTestingWp(true);
    setWpTestResult(null);
    setError("");
    try {
      const body: any = { brandId: initialBrand?.id ?? "__test__" };
      if (mode === "new") {
        body.wpCredentials = { apiUrl: wpApiUrl, username: wpUsername, applicationPassword: wpPassword };
      }
      const res = await fetch("/api/test-wp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      setWpTestResult(data);
    } catch (err: any) {
      setWpTestResult({ ok: false, error: err.message });
    } finally {
      setTestingWp(false);
    }
  }

  async function handleFetchRef() {
    if (!refUrlInput.trim()) return;
    setFetchingRef(true);
    setError("");
    try {
      const postSlug = refUrlInput.trim().replace(/\/$/, "").split("/").pop();
      const apiBase = wpApiUrl || `${websiteUrl.replace(/\/$/, "")}/wp-json/wp/v2`;
      const headers: Record<string, string> = {};
      if (wpUsername && wpPassword) {
        headers.Authorization = `Basic ${btoa(`${wpUsername}:${wpPassword}`)}`;
      }
      const res = await fetch(`${apiBase}/posts?slug=${postSlug}&_embed`, { headers });
      if (res.ok) {
        const posts = await res.json();
        if (posts.length > 0) {
          const post = posts[0];
          const title = post.title?.rendered || postSlug || "";
          const content = (post.content?.rendered || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 3000);
          setReferenceContent(prev => [...prev, { title, url: refUrlInput.trim(), content }]);
          setRefUrlInput("");
          return;
        }
      }
      setReferenceContent(prev => [...prev, { title: postSlug || refUrlInput, url: refUrlInput.trim(), content: "" }]);
      setRefUrlInput("");
    } catch (err: any) {
      setError(`Kon referentie niet ophalen: ${err.message}`);
    } finally {
      setFetchingRef(false);
    }
  }

  function handleKenmerkKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === ",") && kenmerkenInput.trim()) {
      e.preventDefault();
      const value = kenmerkenInput.trim().replace(/,$/, "");
      if (value && !kenmerken.includes(value)) setKenmerken(prev => [...prev, value]);
      setKenmerkenInput("");
    }
    if (e.key === "Backspace" && !kenmerkenInput && kenmerken.length > 0) {
      setKenmerken(prev => prev.slice(0, -1));
    }
  }

  function buildBrand(): BrandProfile {
    const id = initialBrand?.id ?? slugify(name);
    const base = createEmptyBrand(id, name, websiteUrl);
    return {
      ...base,
      id,
      name,
      websiteUrl,
      createdAt: initialBrand?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      wp: {
        apiUrl: wpApiUrl || `${websiteUrl.replace(/\/$/, "")}/wp-json/wp/v2`,
        username: wpUsername,
        applicationPassword: wpPassword,
        defaultPostStatus: wpPostStatus,
        seoPlugin: wpSeoPlugin,
        useGutenberg: wpGutenberg,
        ...(wpDefaultCategory && { defaultCategory: parseInt(wpDefaultCategory) }),
        ...(wpDefaultAuthor && { defaultAuthor: parseInt(wpDefaultAuthor) }),
      },
      style: {
        primaryColor,
        secondaryColor,
        ...(accentColor && { accentColor }),
        ...(backgroundColor && { backgroundColor }),
        ...(textColor && { textColor }),
        ...(fontHeading && { fontHeading }),
        ...(fontBody && { fontBody }),
        ...(headingStyle && { headingStyle }),
        ...(buttonStyle && { buttonStyle }),
      },
      tone: {
        formality,
        perspective,
        doelgroep,
        kenmerken,
        ...(merkpersoonlijkheid && { merkpersoonlijkheid }),
        ...(verbodenWoorden && { verbodenWoorden: verbodenWoorden.split(",").map(w => w.trim()).filter(Boolean) }),
        ...(verplichtWoorden && { verplichtWoorden: verplichtWoorden.split(",").map(w => w.trim()).filter(Boolean) }),
        ...(voorbeeldZinnen && { voorbeeldZinnen: voorbeeldZinnen.split("\n").map(s => s.trim()).filter(Boolean) }),
        ...(schrijfregels && { schrijfregels: schrijfregels.split("\n").map(s => s.trim()).filter(Boolean) }),
      },
      referenceContent,
      seo: {
        metaDescriptionStyle,
        slugStyle,
        ...(internalLinkingNotes && { internalLinkingNotes }),
        ...(focusKeywordPlacement && { focusKeywordPlacement }),
        ...(defaultFocusRegion && { defaultFocusRegion }),
      },
      contentStructure: {
        ...(introStyle && { introStyle }),
        ...(outroStyle && { outroStyle }),
        ...(preferredCtaText && { preferredCtaText }),
        ...(preferredCtaUrl && { preferredCtaUrl }),
        useTableOfContents,
        imagePlaceholders,
      },
    };
  }

  async function handleSave() {
    if (!name.trim()) { setError("Naam is verplicht"); return; }
    if (!websiteUrl.trim()) { setError("Website URL is verplicht"); return; }
    setSaving(true);
    setError("");
    setSuccess("");
    const brand = buildBrand();
    try {
      const res = await fetch(
        mode === "new" ? "/api/brands" : `/api/brands/${brand.id}`,
        {
          method: mode === "new" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(brand),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Opslaan mislukt");
      if (mode === "new") {
        router.push(`/brands/${data.id}`);
      } else {
        setSuccess("Brand opgeslagen");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialBrand) return;
    if (!confirm(`Weet je zeker dat je "${initialBrand.name}" wilt verwijderen? Dit kan niet ongedaan worden gemaakt.`)) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/brands/${initialBrand.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as any).error || "Verwijderen mislukt");
      }
      router.push("/brands");
    } catch (err: any) {
      setError(err.message);
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {mode === "new" ? "Nieuwe klant" : `${initialBrand?.name ?? "Brand"} bewerken`}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {mode === "new" ? "Maak een nieuw brand profile aan" : "Pas het brand profile aan"}
          </p>
        </div>
        {mode === "edit" && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2 bg-red-900/40 hover:bg-red-900/60 border border-red-800 text-red-400 text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            {deleting ? "Verwijderen..." : "Verwijder brand"}
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-800 rounded-xl p-4 text-red-300 text-sm">{error}</div>
      )}
      {success && (
        <div className="bg-green-900/30 border border-green-800 rounded-xl p-4 text-green-300 text-sm">{success}</div>
      )}

      {/* Sectie 1: Algemeen */}
      <Section title="Algemeen">
        <Field label="Klantnaam *">
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Bijv. Bakkerij De Graankorrel" className={inputCls} />
        </Field>
        <Field label="Website URL *">
          <div className="flex gap-2">
            <input type="url" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} placeholder="https://www.voorbeeld.nl" className={inputCls} />
            <button
              onClick={handleDetect}
              disabled={detecting || !websiteUrl}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm rounded-lg whitespace-nowrap transition-colors"
            >
              {detecting ? "Bezig..." : "Detecteer huisstijl"}
            </button>
          </div>
          {detecting && (
            <p className="text-xs text-blue-400 mt-1 animate-pulse">Website wordt geanalyseerd door AI... dit duurt 15-30 seconden</p>
          )}
        </Field>
      </Section>

      {/* Sectie 2: WordPress */}
      <Section title="WordPress">
        <Field label="WordPress REST API URL" hint="Wordt automatisch ingevuld op basis van de website URL">
          <input type="url" value={wpApiUrl} onChange={e => setWpApiUrl(e.target.value)} placeholder="https://www.voorbeeld.nl/wp-json/wp/v2" className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="WordPress gebruikersnaam">
            <input type="text" value={wpUsername} onChange={e => setWpUsername(e.target.value)} placeholder="clickwave-bot" autoComplete="off" className={inputCls} />
          </Field>
          <Field label="Application Password" hint="Aanmaken via WP Admin → Gebruikers → Profiel">
            <input type="password" value={wpPassword} onChange={e => { setWpPassword(e.target.value); setWpTestResult(null); }} placeholder="xxxx xxxx xxxx xxxx xxxx xxxx" autoComplete="new-password" className={inputCls} />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleTestWp}
            disabled={testingWp || !wpUsername || !wpPassword}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800 disabled:text-gray-600 text-gray-300 text-sm rounded-lg transition-colors"
          >
            {testingWp ? "Testen..." : "Test connectie"}
          </button>
          {wpTestResult && (
            <span className={`text-sm ${wpTestResult.ok ? "text-green-400" : "text-red-400"}`}>
              {wpTestResult.ok ? `✓ Verbonden als ${wpTestResult.userName}` : `✗ ${wpTestResult.error}`}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Standaard post status">
            <select value={wpPostStatus} onChange={e => setWpPostStatus(e.target.value as "draft" | "pending")} className={selectCls}>
              <option value="draft">Draft</option>
              <option value="pending">Ter beoordeling</option>
            </select>
          </Field>
          <Field label="SEO plugin">
            <select value={wpSeoPlugin} onChange={e => setWpSeoPlugin(e.target.value as "yoast" | "rankmath" | "none")} className={selectCls}>
              <option value="yoast">Yoast SEO</option>
              <option value="rankmath">Rank Math</option>
              <option value="none">Geen</option>
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Standaard categorie ID (optioneel)">
            <input type="number" value={wpDefaultCategory} onChange={e => setWpDefaultCategory(e.target.value)} placeholder="1" className={inputCls} />
          </Field>
          <Field label="Standaard auteur ID (optioneel)">
            <input type="number" value={wpDefaultAuthor} onChange={e => setWpDefaultAuthor(e.target.value)} placeholder="1" className={inputCls} />
          </Field>
        </div>
        <Toggle value={wpGutenberg} onChange={setWpGutenberg} label="Gutenberg blocks gebruiken" hint="Uitschakelen = gewone HTML" />
      </Section>

      {/* Sectie 3: Visuele stijl */}
      <Section title="Visuele stijl">
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: "Primaire kleur *", value: primaryColor, set: setPrimaryColor },
            { label: "Secundaire kleur *", value: secondaryColor, set: setSecondaryColor },
            { label: "Accentkleur", value: accentColor, set: setAccentColor },
            { label: "Achtergrondkleur", value: backgroundColor, set: setBackgroundColor },
            { label: "Tekstkleur", value: textColor, set: setTextColor },
          ].map(({ label, value, set }) => (
            <Field key={label} label={label}>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={value || "#000000"}
                  onChange={e => set(e.target.value)}
                  className="w-10 h-9 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <input type="text" value={value} onChange={e => set(e.target.value)} placeholder="#000000" className={inputCls + " flex-1"} />
              </div>
            </Field>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Heading font">
            <input type="text" value={fontHeading} onChange={e => setFontHeading(e.target.value)} placeholder="Bijv. Playfair Display" className={inputCls} />
          </Field>
          <Field label="Body font">
            <input type="text" value={fontBody} onChange={e => setFontBody(e.target.value)} placeholder="Bijv. Inter" className={inputCls} />
          </Field>
        </div>
        <Field label="Heading stijl beschrijving">
          <input type="text" value={headingStyle} onChange={e => setHeadingStyle(e.target.value)} placeholder="Bijv. Groot, bold, donkerblauw, sentence case" className={inputCls} />
        </Field>
        <Field label="Knop stijl beschrijving">
          <input type="text" value={buttonStyle} onChange={e => setButtonStyle(e.target.value)} placeholder="Bijv. Afgerond, blauw met witte tekst, subtiele schaduw" className={inputCls} />
        </Field>
      </Section>

      {/* Sectie 4: Tone of voice */}
      <Section title="Tone of voice">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Formaliteitsniveau">
            <select value={formality} onChange={e => setFormality(e.target.value as "informeel" | "neutraal" | "formeel")} className={selectCls}>
              <option value="informeel">Informeel</option>
              <option value="neutraal">Neutraal</option>
              <option value="formeel">Formeel</option>
            </select>
          </Field>
          <Field label="Aanspreekperspectief">
            <select value={perspective} onChange={e => setPerspective(e.target.value as "je/jij" | "u" | "wij" | "men")} className={selectCls}>
              <option value="je/jij">Je / jij</option>
              <option value="u">U</option>
              <option value="wij">Wij / we</option>
              <option value="men">Men</option>
            </select>
          </Field>
        </div>
        <Field label="Doelgroep" hint="Beschrijf wie de ideale lezer is">
          <textarea value={doelgroep} onChange={e => setDoelgroep(e.target.value)} rows={2} placeholder="Bijv. MKB-ondernemers in de bouw, 30-55 jaar, technisch onderlegd" className={textareaCls} />
        </Field>
        <Field label="Toonkenmerken" hint="Typ een kenmerk en druk Enter of komma">
          <div className="min-h-[44px] px-3 py-2 bg-[#1f2937] border border-gray-700 rounded-lg flex flex-wrap gap-1.5 items-center focus-within:border-blue-500">
            {kenmerken.map(k => (
              <span key={k} className="flex items-center gap-1 px-2 py-0.5 bg-blue-900/40 border border-blue-800 text-blue-300 text-xs rounded-full">
                {k}
                <button type="button" onClick={() => setKenmerken(prev => prev.filter(x => x !== k))} className="text-blue-400 hover:text-white transition-colors">×</button>
              </span>
            ))}
            <input
              type="text"
              value={kenmerkenInput}
              onChange={e => setKenmerkenInput(e.target.value)}
              onKeyDown={handleKenmerkKeyDown}
              placeholder={kenmerken.length === 0 ? "Energiek, helder, no-nonsense..." : ""}
              className="flex-1 min-w-[120px] bg-transparent text-sm text-white placeholder-gray-600 outline-none"
            />
          </div>
        </Field>
        <Field label="Merkpersoonlijkheid">
          <textarea value={merkpersoonlijkheid} onChange={e => setMerkpersoonlijkheid(e.target.value)} rows={2} placeholder="Bijv. Een betrouwbare vakman die complexe zaken eenvoudig uitlegt" className={textareaCls} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Verboden woorden / zinnen" hint="Komma-gescheiden">
            <textarea value={verbodenWoorden} onChange={e => setVerbodenWoorden(e.target.value)} rows={2} placeholder="innovatief, oplossing, traject" className={textareaCls} />
          </Field>
          <Field label="Verplichte woorden / zinnen" hint="Komma-gescheiden">
            <textarea value={verplichtWoorden} onChange={e => setVerplichtWoorden(e.target.value)} rows={2} placeholder="vakmanschap, persoonlijk advies" className={textareaCls} />
          </Field>
        </div>
        <Field label="Voorbeeldzinnen" hint="Één per regel — echte zinnen van de klant">
          <textarea value={voorbeeldZinnen} onChange={e => setVoorbeeldZinnen(e.target.value)} rows={3} placeholder={"Wij geloven in kwaliteit boven kwantiteit.\nEen eerlijk verhaal verdient een eerlijke prijs."} className={textareaCls} />
        </Field>
        <Field label="Schrijfregels" hint="Één per regel — specifieke stijlregels">
          <textarea value={schrijfregels} onChange={e => setSchrijfregels(e.target.value)} rows={3} placeholder={"Gebruik nooit passieve zinnen.\nEen alinea is maximaal 3 zinnen."} className={textareaCls} />
        </Field>
      </Section>

      {/* Sectie 5: SEO */}
      <Section title="SEO">
        <Field label="Meta description stijl">
          <input type="text" value={metaDescriptionStyle} onChange={e => setMetaDescriptionStyle(e.target.value)} placeholder="Max 155 tekens, begin met actief werkwoord" className={inputCls} />
        </Field>
        <Field label="Slug stijl">
          <input type="text" value={slugStyle} onChange={e => setSlugStyle(e.target.value)} placeholder="Kort, geen stopwoorden, max 4 woorden" className={inputCls} />
        </Field>
        <Field label="Interne linking notities">
          <textarea value={internalLinkingNotes} onChange={e => setInternalLinkingNotes(e.target.value)} rows={2} placeholder="Bijv. Link altijd naar /diensten/ en /contact/ als dat relevant is" className={textareaCls} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Focus keyword plaatsing">
            <input type="text" value={focusKeywordPlacement} onChange={e => setFocusKeywordPlacement(e.target.value)} placeholder="In titel, eerste alinea, minimaal 2 H2's" className={inputCls} />
          </Field>
          <Field label="Standaard focus regio">
            <input type="text" value={defaultFocusRegion} onChange={e => setDefaultFocusRegion(e.target.value)} placeholder="Bijv. Nederland, Gelderland, Barneveld" className={inputCls} />
          </Field>
        </div>
      </Section>

      {/* Sectie 6: Contentstructuur */}
      <Section title="Contentstructuur">
        <Field label="Introstijl" hint="Hoe beginnen artikelen op deze website?">
          <textarea value={introStyle} onChange={e => setIntroStyle(e.target.value)} rows={2} placeholder="Bijv. Begin altijd met een herkenbare situatie voor de lezer, zonder buzzwords" className={textareaCls} />
        </Field>
        <Field label="Outrostijl" hint="Hoe eindigen artikelen?">
          <textarea value={outroStyle} onChange={e => setOutroStyle(e.target.value)} rows={2} placeholder="Bijv. Sluit af met een samenvatting in 2 zinnen, gevolgd door de CTA" className={textareaCls} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Standaard CTA tekst">
            <input type="text" value={preferredCtaText} onChange={e => setPreferredCtaText(e.target.value)} placeholder="Neem vrijblijvend contact op" className={inputCls} />
          </Field>
          <Field label="Standaard CTA URL">
            <input type="url" value={preferredCtaUrl} onChange={e => setPreferredCtaUrl(e.target.value)} placeholder="https://www.voorbeeld.nl/contact/" className={inputCls} />
          </Field>
        </div>
        <div className="space-y-3">
          <Toggle value={useTableOfContents} onChange={setUseTableOfContents} label="Automatisch inhoudsopgave toevoegen" />
          <Toggle value={imagePlaceholders} onChange={setImagePlaceholders} label="Afbeelding placeholders invoegen" />
        </div>
      </Section>

      {/* Sectie 7: Referentiecontent */}
      <Section title="Referentiecontent">
        <p className="text-sm text-gray-500">Voeg URLs toe van bestaande blogartikelen. De AI leert hiervan hoe de klant schrijft.</p>
        <div className="flex gap-2">
          <input
            type="url"
            value={refUrlInput}
            onChange={e => setRefUrlInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleFetchRef()}
            placeholder="https://www.voorbeeld.nl/blog/artikel-naam/"
            className={inputCls}
          />
          <button
            onClick={handleFetchRef}
            disabled={fetchingRef || !refUrlInput.trim()}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-gray-300 text-sm rounded-lg whitespace-nowrap transition-colors"
          >
            {fetchingRef ? "Ophalen..." : "Voeg toe"}
          </button>
        </div>
        {referenceContent.length > 0 && (
          <div className="space-y-2">
            {referenceContent.map((ref, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-[#1f2937] rounded-lg border border-gray-700">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{ref.title || ref.url}</p>
                  <a href={ref.url} target="_blank" rel="noopener" className="text-xs text-gray-500 hover:text-blue-400 transition-colors truncate block">{ref.url}</a>
                  {ref.content ? (
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">{ref.content.slice(0, 120)}...</p>
                  ) : (
                    <p className="text-xs text-yellow-600 mt-1">Geen content geladen</p>
                  )}
                </div>
                <button onClick={() => setReferenceContent(prev => prev.filter((_, j) => j !== i))} className="text-gray-600 hover:text-red-400 transition-colors text-lg leading-none mt-0.5">×</button>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Opslaan */}
      <div className="pb-8">
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium rounded-lg transition-colors"
        >
          {saving ? "Opslaan..." : mode === "new" ? "Brand aanmaken" : "Wijzigingen opslaan"}
        </button>
      </div>
    </div>
  );
}
