import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const HEADERS = { "User-Agent": "Clickwave-Brand-Scraper/1.0" };

async function fetchText(url: string): Promise<string> {
  try {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  }
}

function resolveUrl(base: string, href: string): string {
  if (!href) return "";
  if (href.startsWith("http")) return href;
  if (href.startsWith("//")) return `https:${href}`;
  const origin = new URL(base).origin;
  return href.startsWith("/") ? `${origin}${href}` : `${origin}/${href}`;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractLinks(html: string, base: string): string[] {
  const matches = html.match(/href="([^"#?][^"]*)"/g) || [];
  return matches
    .map(m => m.match(/href="([^"]*)"/)?.[1] || "")
    .map(href => resolveUrl(base, href))
    .filter(url => {
      try {
        const u = new URL(url);
        const b = new URL(base);
        return u.hostname === b.hostname && !url.match(/\.(jpg|jpeg|png|gif|svg|pdf|zip|mp4|webp)/i);
      } catch { return false; }
    });
}

async function fetchWpPosts(baseUrl: string, count = 5): Promise<{title: string; url: string; content: string}[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/posts?per_page=${count}&_embed`, {
      headers: HEADERS, signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return [];
    const posts = await res.json();
    return posts.map((p: any) => ({
      title: p.title?.rendered || "",
      url: p.link || "",
      content: stripHtml(p.content?.rendered || "").slice(0, 2000),
    }));
  } catch { return []; }
}

async function fetchWpPages(baseUrl: string): Promise<{title: string; url: string; content: string}[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/pages?per_page=10&_embed`, {
      headers: HEADERS, signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return [];
    const pages = await res.json();
    return pages.map((p: any) => ({
      title: p.title?.rendered || "",
      url: p.link || "",
      content: stripHtml(p.content?.rendered || "").slice(0, 1000),
    }));
  } catch { return []; }
}

async function fetchWpMenus(baseUrl: string): Promise<string[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/menus`, {
      headers: HEADERS, signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return [];
    const menus = await res.json();
    if (!Array.isArray(menus)) return [];
    return menus.flatMap((m: any) => 
      (m.items || []).map((i: any) => i.title || i.label || "")
    ).filter(Boolean);
  } catch { return []; }
}

async function fetchWpCategories(baseUrl: string): Promise<string[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/categories?per_page=20&hide_empty=true`, {
      headers: HEADERS, signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return [];
    const cats = await res.json();
    return cats.map((c: any) => c.name).filter(Boolean);
  } catch { return []; }
}

export async function scrapeBrandFromUrl(url: string) {
  const baseUrl = url.replace(/\/$/, "");

  // Parallel ophalen van alle data
  const [
    homepageHtml,
    wpPosts,
    wpPages,
    wpMenuItems,
    wpCategories,
  ] = await Promise.all([
    fetchText(baseUrl),
    fetchWpPosts(baseUrl, 5),
    fetchWpPages(baseUrl),
    fetchWpMenus(baseUrl),
    fetchWpCategories(baseUrl),
  ]);

  if (!homepageHtml) throw new Error(`Kan ${url} niet ophalen`);

  // CSS ophalen
  const cssMatches = homepageHtml.match(/href="([^"]*\.css[^"]*)"/g) || [];
  const cssUrls = cssMatches
    .map(m => resolveUrl(baseUrl, m.match(/href="([^"]*)"/)?.[1] || ""))
    .filter(Boolean)
    .slice(0, 3);

  let cssContent = "";
  for (const cssUrl of cssUrls) {
    const text = await fetchText(cssUrl);
    if (text) cssContent += text.slice(0, 3000) + "\n";
  }

  // Homepage tekst extraheren
  const homepageText = stripHtml(homepageHtml).slice(0, 3000);

  // Navigatielinks uit HTML halen als wp menus leeg zijn
  const navLinks = wpMenuItems.length > 0 ? wpMenuItems :
    Array.from(new Set(
      (homepageHtml.match(/<nav[^>]*>[\s\S]*?<\/nav>/gi) || [""])
        .join(" ")
        .match(/href="([^"#][^"]*)"[^>]*>([^<]+)</g)
        ?.map(m => m.match(/>([^<]+)</)?.[1]?.trim() || "")
        .filter(t => t.length > 0 && t.length < 40) || []
    )).slice(0, 10) as string[];

  // Sitestructuur samenvatten
  const siteStructure = {
    navigation: navLinks,
    pages: wpPages.map(p => ({ title: p.title, url: p.url })),
    blogCategories: wpCategories,
    totalBlogPosts: wpPosts.length,
  };

  // Bouw een rijke context op voor Claude
  const contextParts: string[] = [];

  contextParts.push(`WEBSITE: ${url}`);

  contextParts.push(`\nNAVIGATIESTRUCTUUR:
${navLinks.length > 0 ? navLinks.map(l => `- ${l}`).join("\n") : "Niet beschikbaar"}`);

  contextParts.push(`\nPAGINA\'S:
${wpPages.length > 0 ? wpPages.map(p => `- ${p.title}: ${p.url}`).join("\n") : "Niet via REST API beschikbaar"}`);

  if (wpCategories.length > 0) {
    contextParts.push(`\nBLOG CATEGORIEËN: ${wpCategories.join(", ")}`);
  }

  contextParts.push(`\nHOMEPAGE TEKST (eerste 3000 tekens):
${homepageText}`);

  contextParts.push(`\nCSS (eerste 6000 tekens):
${cssContent.slice(0, 6000)}`);

  if (wpPosts.length > 0) {
    contextParts.push(`\nBESTAANDE BLOGPOSTS (voor tone of voice analyse):`);
    wpPosts.forEach(post => {
      contextParts.push(`\n### ${post.title}\nURL: ${post.url}\n${post.content}`);
    });
  }

  if (wpPages.length > 0) {
    contextParts.push(`\nPAGINA CONTENT (voor schrijfstijl analyse):`);
    wpPages.slice(0, 3).forEach(page => {
      if (page.content) contextParts.push(`\n### ${page.title}\n${page.content}`);
    });
  }

  // Claude analyse
  const analysis = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4000,
    messages: [{
      role: "user",
      content: `Analyseer deze Nederlandse website grondig en geef een volledig ingevuld brand profile terug.

${contextParts.join("\n")}

Analyseer op basis van bovenstaande data:
1. De exacte huisstijl (kleuren direct uit CSS, fonts)
2. De tone of voice (formeel/informeel, je/u, doelgroep) — baseer dit op de ECHTE content, niet op aannames
3. Terugkerende zinnen, woorden en CTA\'s die de klant gebruikt
4. Woorden die de klant NIET gebruikt (vermijdt)
5. De structuur van blogartikelen (hoe beginnen ze, hoe eindigen ze)
6. SEO-patronen (slug stijl, meta descriptions als zichtbaar)
7. De merkpersoonlijkheid

Geef ALLEEN een JSON object terug. Geen markdown, geen uitleg, puur JSON:

{
  "style": {
    "primaryColor": "#hex",
    "secondaryColor": "#hex",
    "accentColor": "#hex of null",
    "backgroundColor": "#hex",
    "textColor": "#hex",
    "fontHeading": "font naam",
    "fontBody": "font naam",
    "headingStyle": "beschrijving van heading stijl",
    "buttonStyle": "beschrijving van knop stijl"
  },
  "tone": {
    "formality": "informeel|neutraal|formeel",
    "perspective": "je/jij|u|wij|men",
    "doelgroep": "concrete beschrijving van de doelgroep",
    "kenmerken": ["kenmerk1", "kenmerk2", "kenmerk3", "kenmerk4"],
    "merkpersoonlijkheid": "één zin die de merkpersoonlijkheid omschrijft",
    "verbodenWoorden": ["woord1", "woord2"],
    "verplichtWoorden": ["woord1", "woord2"],
    "voorbeeldZinnen": ["echte zin uit de website", "echte zin uit de website"],
    "schrijfregels": ["regel1", "regel2", "regel3"]
  },
  "seo": {
    "metaDescriptionStyle": "beschrijving van de stijl",
    "slugStyle": "beschrijving van de slug stijl",
    "focusKeywordPlacement": "beschrijving"
  },
  "contentStructure": {
    "introStyle": "hoe beginnen artikelen",
    "outroStyle": "hoe eindigen artikelen",
    "preferredCtaText": "meest gebruikte CTA tekst",
    "preferredCtaUrl": "meest gebruikte CTA URL"
  },
  "referenceContent": [
    { "title": "titel van blogpost", "url": "volledige URL", "content": "eerste 500 tekens van de content" }
  ],
  "siteStructure": ${JSON.stringify(siteStructure)}
}`,
    }],
  });

  const textBlock = analysis.content.find(b => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("Geen analyse response van Claude");

  const clean = textBlock.text.replace(/```json\n?|```\n?/g, "").trim();

  try {
    return JSON.parse(clean);
  } catch {
    throw new Error(`Analyse kon niet geparsed worden. Response: ${clean.slice(0, 300)}`);
  }
}
