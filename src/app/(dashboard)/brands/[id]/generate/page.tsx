"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BrandProfile, ContentBriefing, GeneratedContent } from "@/lib/types";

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

  // Briefing state
  const [type, setType] = useState<"blog" | "page">("blog");
  const [topic, setTopic] = useState("");
  const [title, setTitle] = useState("");
  const [keywords, setKeywords] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [targetLength, setTargetLength] = useState<ContentBriefing["targetLength"]>("middel");
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [internalLinks, setInternalLinks] = useState("");

  useEffect(() => {
    fetch(`/api/brands/${id}`)
      .then(res => res.json())
      .then(data => { setBrand(data); setLoading(false); })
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
      ...(keywords && { keywords: keywords.split(",").map(k => k.trim()).filter(Boolean) }),
      ...(secondaryKeywords && { secondaryKeywords: secondaryKeywords.split(",").map(k => k.trim()).filter(Boolean) }),
      ...(additionalInstructions && { additionalInstructions }),
      ...(internalLinks && { internalLinksToInclude: internalLinks.split("\n").map(l => l.trim()).filter(Boolean) }),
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
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId: id, content, type }),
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

  if (loading) return <p className="text-gray-500 animate-pulse">Laden...</p>;
  if (!brand) return <p className="text-red-400">Brand niet gevonden</p>;

  const inputCls = "w-full px-3 py-2 bg-[#1f2937] border border-gray-700 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500";

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{brand.name}</h1>
        <p className="text-gray-500 text-sm">Content genereren</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Linkerkolom: briefing */}
        <div className="space-y-4">
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold text-lg">Briefing</h2>

            <div className="flex gap-2">
              {(["blog", "page"] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`px-4 py-2 rounded-lg text-sm transition-colors ${type === t ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}
                >
                  {t === "blog" ? "Blogartikel" : "Pagina"}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Onderwerp / briefing *</label>
              <textarea
                value={topic}
                onChange={e => setTopic(e.target.value)}
                rows={5}
                placeholder="Beschrijf zo gedetailleerd mogelijk wat je wilt..."
                className={inputCls + " resize-y"}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Gewenste titel (optioneel)</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Laat leeg om automatisch te genereren" className={inputCls} />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Focus keywords (komma-gescheiden)</label>
              <input type="text" value={keywords} onChange={e => setKeywords(e.target.value)} placeholder="keyword 1, keyword 2" className={inputCls} />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Secundaire keywords (komma-gescheiden)</label>
              <input type="text" value={secondaryKeywords} onChange={e => setSecondaryKeywords(e.target.value)} placeholder="secondary 1, secondary 2" className={inputCls} />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Lengte</label>
              <select value={targetLength} onChange={e => setTargetLength(e.target.value as ContentBriefing["targetLength"])} className={inputCls}>
                <option value="kort">Kort (~500 woorden)</option>
                <option value="middel">Middel (~1000 woorden)</option>
                <option value="lang">Lang (~1500 woorden)</option>
                <option value="uitgebreid">Uitgebreid (~2500 woorden)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Extra instructies (optioneel)</label>
              <textarea value={additionalInstructions} onChange={e => setAdditionalInstructions(e.target.value)} rows={3} placeholder="Speciale wensen, invalshoek, etc." className={inputCls + " resize-y"} />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Interne links (één per regel, optioneel)</label>
              <textarea
                value={internalLinks}
                onChange={e => setInternalLinks(e.target.value)}
                rows={2}
                placeholder={`${brand.websiteUrl}/diensten/\n${brand.websiteUrl}/contact/`}
                className={inputCls + " resize-y"}
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating || !topic.trim()}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium rounded-lg transition-colors"
            >
              {generating ? "Content wordt gegenereerd..." : "Genereer content"}
            </button>
          </div>
        </div>

        {/* Rechterkolom: preview */}
        <div className="space-y-4">
          {error && (
            <div className="bg-red-900/30 border border-red-800 rounded-xl p-4 text-red-300 text-sm">{error}</div>
          )}

          {generating && (
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-12 text-center">
              <div className="animate-pulse">
                <div className="w-8 h-8 bg-blue-600 rounded-full mx-auto mb-4" />
                <p className="text-gray-400">Content wordt gegenereerd...</p>
                <p className="text-gray-600 text-xs mt-1">Dit kan 10-30 seconden duren</p>
              </div>
            </div>
          )}

          {content && !generating && (
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-lg">Preview</h2>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Titel</label>
                <input type="text" value={content.title} onChange={e => setContent({ ...content, title: e.target.value })} className={inputCls} />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Slug</label>
                <input type="text" value={content.slug} onChange={e => setContent({ ...content, slug: e.target.value })} className={inputCls} />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Meta description
                  <span className={`ml-2 text-xs ${content.metaDescription.length >= 140 && content.metaDescription.length <= 155 ? "text-green-400" : "text-yellow-400"}`}>
                    {content.metaDescription.length} tekens
                  </span>
                </label>
                <textarea
                  value={content.metaDescription}
                  onChange={e => setContent({ ...content, metaDescription: e.target.value })}
                  rows={2}
                  className={inputCls + " resize-none"}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Excerpt</label>
                <textarea value={content.excerpt} onChange={e => setContent({ ...content, excerpt: e.target.value })} rows={2} className={inputCls + " resize-none"} />
              </div>

              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>~{content.wordCount} woorden</span>
                <span>·</span>
                <span>{content.estimatedReadingTime} min leestijd</span>
                {content.suggestedTags?.length > 0 && (
                  <>
                    <span>·</span>
                    <span>{content.suggestedTags.slice(0, 3).join(", ")}</span>
                  </>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm text-gray-400">Content</label>
                  <button onClick={() => setShowRawHtml(!showRawHtml)} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
                    {showRawHtml ? "Toon preview" : "Toon HTML"}
                  </button>
                </div>
                {showRawHtml ? (
                  <textarea
                    value={content.content}
                    onChange={e => setContent({ ...content, content: e.target.value })}
                    rows={16}
                    className={inputCls + " resize-y font-mono text-xs"}
                  />
                ) : (
                  <div
                    className="prose prose-invert prose-sm max-w-none p-4 bg-[#1f2937] rounded-lg border border-gray-700 max-h-96 overflow-y-auto text-gray-300 [&_h2]:text-white [&_h3]:text-white [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-medium [&_a]:text-blue-400"
                    dangerouslySetInnerHTML={{ __html: content.content.replace(/<!--[^>]*-->/g, "") }}
                  />
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg transition-colors"
                >
                  Opnieuw genereren
                </button>
                <button
                  onClick={handlePublish}
                  disabled={publishing}
                  className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 text-white font-medium text-sm rounded-lg transition-colors"
                >
                  {publishing ? "Publiceren..." : `Publiceer als ${brand.wp.defaultPostStatus} naar WordPress`}
                </button>
              </div>

              {publishResult?.success && (
                <div className="bg-green-900/30 border border-green-800 rounded-lg p-4">
                  <p className="text-green-300 text-sm font-medium">Gepubliceerd!</p>
                  <a href={publishResult.editUrl} target="_blank" rel="noopener" className="text-green-400 hover:text-green-300 text-sm underline">
                    Bekijk in WordPress →
                  </a>
                </div>
              )}
            </div>
          )}

          {!content && !generating && !error && (
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-12 text-center">
              <p className="text-gray-600">Vul links een briefing in en klik op &quot;Genereer content&quot;</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
