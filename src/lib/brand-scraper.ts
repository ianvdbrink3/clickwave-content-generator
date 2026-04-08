import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function scrapeBrandFromUrl(url: string) {
  // 1. Haal homepage op
  const homepageRes = await fetch(url, {
    headers: { "User-Agent": "Clickwave-Brand-Scraper/1.0" },
  });
  if (!homepageRes.ok) throw new Error(`Kan ${url} niet ophalen: ${homepageRes.status}`);
  const homepageHtml = await homepageRes.text();

  // 2. Haal CSS URLs op en fetch de eerste 3
  const cssMatches = homepageHtml.match(/href="([^"]*\.css[^"]*)"/g) || [];
  const cssUrls = cssMatches
    .map((m) => {
      const href = m.match(/href="([^"]*)"/)?.[1] || "";
      if (href.startsWith("http")) return href;
      if (href.startsWith("//")) return `https:${href}`;
      if (href.startsWith("/")) return `${url.replace(/\/$/, "")}${href}`;
      return `${url.replace(/\/$/, "")}/${href}`;
    })
    .slice(0, 3);

  let cssContent = "";
  for (const cssUrl of cssUrls) {
    try {
      const res = await fetch(cssUrl);
      if (res.ok) {
        const text = await res.text();
        cssContent += text.slice(0, 3000) + "\n";
      }
    } catch {
      // CSS niet beschikbaar, geen probleem
    }
  }

  // 3. Haal recente blogposts op via WP REST API
  let blogPosts: any[] = [];
  try {
    const apiBase = url.replace(/\/$/, "");
    const postsRes = await fetch(
      `${apiBase}/wp-json/wp/v2/posts?per_page=3&_embed`,
      { headers: { "User-Agent": "Clickwave-Brand-Scraper/1.0" } }
    );
    if (postsRes.ok) {
      blogPosts = await postsRes.json();
    }
  } catch {
    // REST API niet beschikbaar
  }

  const blogExcerpts = blogPosts.map((p: any) => {
    const title = p.title?.rendered || "";
    const rawContent = (p.content?.rendered || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1500);
    return { title, url: p.link || "", content: rawContent };
  });

  // 4. Stuur naar Claude voor analyse
  const analysis = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 3000,
    messages: [
      {
        role: "user",
        content: `Analyseer deze Nederlandse website en geef een gedetailleerd brand profile terug als JSON.

WEBSITE URL: ${url}

HOMEPAGE HTML (eerste 8000 tekens):
${homepageHtml.slice(0, 8000)}

CSS (eerste 6000 tekens):
${cssContent.slice(0, 6000)}

${blogExcerpts.length > 0 ? `BESTAANDE BLOGPOSTS (gebruik deze om tone of voice te analyseren):
${blogExcerpts.map((b) => `### ${b.title}\n${b.content}`).join("\n\n")}` : "Geen blogposts gevonden via de REST API."}

Geef ALLEEN een JSON object terug. Geen markdown backticks, geen uitleg, puur JSON. Structuur:

{
  "style": {
    "primaryColor": "#hex — de meest prominente merkkleur",
    "secondaryColor": "#hex — de tweede kleur",
    "accentColor": "#hex — accentkleur voor knoppen/links",
    "backgroundColor": "#hex — achtergrondkleur",
    "textColor": "#hex — standaard tekstkleur",
    "fontHeading": "naam van het heading font",
    "fontBody": "naam van het body font",
    "headingStyle": "beschrijf hoe headings eruitzien (grootte, case, gewicht)",
    "buttonStyle": "beschrijf de knopstijl (vorm, kleur, hover)"
  },
  "tone": {
    "formality": "informeel | neutraal | formeel",
    "perspective": "je/jij | u | wij | men",
    "doelgroep": "beschrijf de doelgroep in 1-2 zinnen",
    "kenmerken": ["kenmerk1", "kenmerk2", "kenmerk3"],
    "merkpersoonlijkheid": "beschrijf de merkpersoonlijkheid in 1 zin",
    "verbodenWoorden": ["woord1", "woord2"],
    "verplichtWoorden": ["woord1", "woord2"],
    "voorbeeldZinnen": ["zin1", "zin2"],
    "schrijfregels": ["regel1", "regel2"]
  },
  "seo": {
    "metaDescriptionStyle": "beschrijf de stijl",
    "slugStyle": "beschrijf de slug stijl",
    "focusKeywordPlacement": "beschrijf keyword plaatsing"
  },
  "referenceContent": [
    { "title": "titel", "url": "url", "content": "eerste 500 tekens van de content" }
  ]
}`,
      },
    ],
  });

  const textBlock = analysis.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Geen analyse response van Claude");
  }

  const clean = textBlock.text.replace(/```json\n?|```\n?/g, "").trim();

  try {
    return JSON.parse(clean);
  } catch {
    throw new Error(
      `Analyse kon niet geparsed worden. Response begint met: ${clean.slice(0, 200)}`
    );
  }
}
