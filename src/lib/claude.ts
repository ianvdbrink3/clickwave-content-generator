import Anthropic from "@anthropic-ai/sdk";
import { BrandProfile, ContentBriefing, GeneratedContent } from "./types";

const client = new Anthropic();

function buildSystemPrompt(brand: BrandProfile): string {
  const parts: string[] = [];

  parts.push(`Je bent een expert Nederlandse content schrijver voor ${brand.name}.
Je taak: schrijf content die ONONDERSCHEIDBAAR is van bestaande content op ${brand.websiteUrl}.

ABSOLUTE REGELS:
- Schrijf ALTIJD in het Nederlands
- NOOIT AI-clichés: geen "in het huidige digitale landschap", geen "het is belangrijk om te onthouden dat", geen "laten we eens kijken naar", geen "of het nu gaat om X of Y"
- Geen filler zinnen — elke zin moet waarde toevoegen
- Geen passieve zinsconstructies tenzij de schrijfregels dit vereisen
- Gebruik NOOIT een <h1> tag`);

  // Tone
  parts.push(`\n## TONE OF VOICE
- Formaliteit: ${brand.tone.formality}
- Aanspreken als: ${brand.tone.perspective}
- Doelgroep: ${brand.tone.doelgroep}`);

  if (brand.tone.kenmerken.length > 0) {
    parts.push(`- Toonkenmerken: ${brand.tone.kenmerken.join(", ")}`);
  }
  if (brand.tone.merkpersoonlijkheid) {
    parts.push(`- Merkpersoonlijkheid: ${brand.tone.merkpersoonlijkheid}`);
  }
  if (brand.tone.verbodenWoorden?.length) {
    parts.push(`- VERBODEN woorden/zinnen: ${brand.tone.verbodenWoorden.join(", ")}`);
  }
  if (brand.tone.verplichtWoorden?.length) {
    parts.push(`- VERPLICHTE woorden/zinnen: ${brand.tone.verplichtWoorden.join(", ")}`);
  }
  if (brand.tone.voorbeeldZinnen?.length) {
    parts.push(`- Voorbeeldzinnen (schrijf in EXACT deze stijl):\n${brand.tone.voorbeeldZinnen.map((z) => `  • ${z}`).join("\n")}`);
  }
  if (brand.tone.schrijfregels?.length) {
    parts.push(`- Schrijfregels:\n${brand.tone.schrijfregels.map((r) => `  • ${r}`).join("\n")}`);
  }

  // Stijl
  parts.push(`\n## MERKSTIJL
- Primaire kleur: ${brand.style.primaryColor}
- Secundaire kleur: ${brand.style.secondaryColor}
- Heading font: ${brand.style.fontHeading || "niet gespecificeerd"}
- Body font: ${brand.style.fontBody || "niet gespecificeerd"}`);

  // SEO
  parts.push(`\n## SEO REGELS
- Meta description: ${brand.seo.metaDescriptionStyle}
- Slug: ${brand.seo.slugStyle}`);
  if (brand.seo.focusKeywordPlacement) {
    parts.push(`- Keyword plaatsing: ${brand.seo.focusKeywordPlacement}`);
  }
  if (brand.seo.internalLinkingNotes) {
    parts.push(`- Interne links: ${brand.seo.internalLinkingNotes}`);
  }
  if (brand.seo.defaultFocusRegion) {
    parts.push(`- Focus regio: ${brand.seo.defaultFocusRegion}`);
  }

  // Contentstructuur
  parts.push(`\n## CONTENTSTRUCTUUR`);
  if (brand.contentStructure.introStyle) {
    parts.push(`- Intro: ${brand.contentStructure.introStyle}`);
  }
  if (brand.contentStructure.outroStyle) {
    parts.push(`- Outro: ${brand.contentStructure.outroStyle}`);
  }
  if (brand.contentStructure.preferredCtaText) {
    parts.push(`- CTA tekst: "${brand.contentStructure.preferredCtaText}"`);
  }
  if (brand.contentStructure.preferredCtaUrl) {
    parts.push(`- CTA link: ${brand.contentStructure.preferredCtaUrl}`);
  }
  if (brand.contentStructure.useTableOfContents) {
    parts.push(`- Begin met een inhoudsopgave (HTML links naar de H2 headings)`);
  }
  if (brand.contentStructure.imagePlaceholders) {
    parts.push(`- Voeg op logische plekken placeholders toe in het formaat: <!-- IMAGE: beschrijving van gewenste afbeelding -->`);
  }

  // Referentiecontent
  if (brand.referenceContent.length > 0) {
    parts.push(`\n## REFERENTIECONTENT (schrijf in EXACT dezelfde stijl als deze voorbeelden)`);
    brand.referenceContent.forEach((ref) => {
      parts.push(`\n### ${ref.title}\n${ref.content}`);
    });
  }

  // Technische output vereisten
  const gutenbergNote = brand.wp.useGutenberg
    ? `Lever de content als Gutenberg blocks:
- Alinea's: <!-- wp:paragraph --><p>tekst</p><!-- /wp:paragraph -->
- Headings: <!-- wp:heading {"level":2} --><h2>tekst</h2><!-- /wp:heading -->
- Lijsten: <!-- wp:list --><ul><li>item</li></ul><!-- /wp:list -->
- Geordende lijsten: <!-- wp:list {"ordered":true} --><ol><li>item</li></ol><!-- /wp:list -->`
    : "Lever de content als gewone HTML tags (p, h2, h3, ul, ol, strong, em, a).";

  parts.push(`\n## TECHNISCHE VEREISTEN
- ${gutenbergNote}
- Gebruik NOOIT een <h1> tag (die komt van de post title)
- Gebruik semantic HTML: h2, h3, p, ul/ol, strong, em, a
- Interne links als <a href="...">, externe links met target="_blank" rel="noopener"

## OUTPUT FORMAAT
Geef ALLEEN een JSON object terug. Geen markdown backticks, geen uitleg, puur JSON:
{
  "title": "De titel van het artikel",
  "slug": "url-slug-zonder-stopwoorden",
  "content": "Volledige HTML content als één string",
  "metaDescription": "Meta description, exact tussen 140-155 tekens, pakkend, met focus keyword",
  "excerpt": "Kort excerpt voor overzichtspagina's, max 300 tekens",
  "suggestedCategories": ["categorie"],
  "suggestedTags": ["tag1", "tag2", "tag3"],
  "estimatedReadingTime": 5,
  "wordCount": 1000,
  "keywordDensity": {"keyword": 1.5}
}`);

  return parts.join("\n");
}

function buildUserPrompt(briefing: ContentBriefing): string {
  const lengthMap: Record<string, string> = {
    kort: "ongeveer 500 woorden",
    middel: "ongeveer 1000 woorden",
    lang: "ongeveer 1500 woorden",
    uitgebreid: "ongeveer 2500 woorden",
  };

  const parts: string[] = [];

  parts.push(
    `Schrijf een ${briefing.type === "blog" ? "blogartikel" : "pagina"} over het volgende:`
  );
  parts.push(`\nONDERWERP: ${briefing.topic}`);

  if (briefing.title) {
    parts.push(`GEWENSTE TITEL: ${briefing.title}`);
  } else {
    parts.push(
      "TITEL: Bedenk zelf een pakkende, SEO-geoptimaliseerde titel. Geen clickbait."
    );
  }

  if (briefing.keywords?.length) {
    parts.push(`FOCUS KEYWORDS: ${briefing.keywords.join(", ")}`);
  }
  if (briefing.secondaryKeywords?.length) {
    parts.push(`SECUNDAIRE KEYWORDS: ${briefing.secondaryKeywords.join(", ")}`);
  }

  parts.push(`LENGTE: ${lengthMap[briefing.targetLength]}`);

  if (briefing.additionalInstructions) {
    parts.push(`EXTRA INSTRUCTIES: ${briefing.additionalInstructions}`);
  }
  if (briefing.internalLinksToInclude?.length) {
    parts.push(
      `VERPLICHTE INTERNE LINKS (verwerk deze natuurlijk in de tekst):\n${briefing.internalLinksToInclude.map((l) => `- ${l}`).join("\n")}`
    );
  }
  if (briefing.competitors?.length) {
    parts.push(
      `CONCURRERENDE CONTENT (schrijf beter dan deze):\n${briefing.competitors.map((c) => `- ${c}`).join("\n")}`
    );
  }

  return parts.join("\n");
}

export async function generateContent(
  brand: BrandProfile,
  briefing: ContentBriefing
): Promise<GeneratedContent> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 8000,
    system: buildSystemPrompt(brand),
    messages: [{ role: "user", content: buildUserPrompt(briefing) }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Geen tekst response van Claude");
  }

  const clean = textBlock.text.replace(/```json\n?|```\n?/g, "").trim();

  try {
    return JSON.parse(clean) as GeneratedContent;
  } catch {
    throw new Error(
      `Claude response kon niet als JSON geparsed worden. Response begint met: ${clean.slice(0, 200)}`
    );
  }
}
