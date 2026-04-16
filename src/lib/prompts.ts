import { BrandProfile, ContentBriefing, ContentType } from "./types";

const LANG_LABELS: Record<string, string> = {
  nl: "Nederlands",
  en: "Engels",
  de: "Duits",
  fr: "Frans",
  es: "Spaans",
};

const LENGTH_MAP: Record<string, string> = {
  kort: "ongeveer 500 woorden",
  middel: "ongeveer 1000 woorden",
  lang: "ongeveer 1500 woorden",
  uitgebreid: "ongeveer 2500 woorden",
};

export function buildSystemPrompt(brand: BrandProfile): string {
  const lang = LANG_LABELS[brand.language ?? "nl"] ?? "Nederlands";
  const parts: string[] = [];

  parts.push(
    `Je bent een expert ${lang}e content schrijver voor ${brand.name}.\nJe taak: schrijf content die ONONDERSCHEIDBAAR is van bestaande content op ${brand.websiteUrl}.\n\nABSOLUTE REGELS:\n- Schrijf ALTIJD in het ${lang}\n- NOOIT AI-clichés: geen "in het huidige digitale landschap", geen "het is belangrijk om te onthouden dat", geen "laten we eens kijken naar"\n- Geen filler zinnen — elke zin moet waarde toevoegen\n- Geen passieve zinsconstructies tenzij schrijfregels dit vereisen\n- Gebruik NOOIT een <h1> tag`
  );

  parts.push(
    `\n## TONE OF VOICE\n- Formaliteit: ${brand.tone.formality}\n- Aanspreken als: ${brand.tone.perspective}\n- Doelgroep: ${brand.tone.doelgroep}`
  );

  if (brand.tone.kenmerken.length > 0)
    parts.push(`- Toonkenmerken: ${brand.tone.kenmerken.join(", ")}`);
  if (brand.tone.merkpersoonlijkheid)
    parts.push(`- Merkpersoonlijkheid: ${brand.tone.merkpersoonlijkheid}`);
  if (brand.tone.verbodenWoorden?.length)
    parts.push(`- VERBODEN woorden: ${brand.tone.verbodenWoorden.join(", ")}`);
  if (brand.tone.verplichtWoorden?.length)
    parts.push(`- VERPLICHTE woorden: ${brand.tone.verplichtWoorden.join(", ")}`);
  if (brand.tone.voorbeeldZinnen?.length)
    parts.push(
      `- Voorbeeldzinnen:\n${brand.tone.voorbeeldZinnen.map((z) => `  • ${z}`).join("\n")}`
    );
  if (brand.tone.schrijfregels?.length)
    parts.push(
      `- Schrijfregels:\n${brand.tone.schrijfregels.map((r) => `  • ${r}`).join("\n")}`
    );

  parts.push(
    `\n## MERKSTIJL\n- Primaire kleur: ${brand.style.primaryColor}\n- Secundaire kleur: ${brand.style.secondaryColor}\n- Heading font: ${brand.style.fontHeading ?? "niet gespecificeerd"}\n- Body font: ${brand.style.fontBody ?? "niet gespecificeerd"}`
  );

  parts.push(
    `\n## SEO REGELS\n- Meta description: ${brand.seo.metaDescriptionStyle}\n- Slug: ${brand.seo.slugStyle}`
  );
  if (brand.seo.focusKeywordPlacement)
    parts.push(`- Keyword plaatsing: ${brand.seo.focusKeywordPlacement}`);
  if (brand.seo.internalLinkingNotes)
    parts.push(`- Interne links: ${brand.seo.internalLinkingNotes}`);
  if (brand.seo.defaultFocusRegion)
    parts.push(`- Focus regio: ${brand.seo.defaultFocusRegion}`);

  parts.push(`\n## CONTENTSTRUCTUUR`);
  if (brand.contentStructure.introStyle)
    parts.push(`- Intro: ${brand.contentStructure.introStyle}`);
  if (brand.contentStructure.outroStyle)
    parts.push(`- Outro: ${brand.contentStructure.outroStyle}`);
  if (brand.contentStructure.preferredCtaText)
    parts.push(`- CTA tekst: "${brand.contentStructure.preferredCtaText}"`);
  if (brand.contentStructure.preferredCtaUrl)
    parts.push(`- CTA link: ${brand.contentStructure.preferredCtaUrl}`);
  if (brand.contentStructure.useTableOfContents)
    parts.push(`- Begin met een inhoudsopgave (HTML links naar de H2 headings)`);
  if (brand.contentStructure.imagePlaceholders)
    parts.push(`- Voeg op logische plekken placeholders toe: <!-- IMAGE: beschrijving -->`);

  if (brand.referenceContent.length > 0) {
    parts.push(`\n## REFERENTIECONTENT (schrijf in EXACT dezelfde stijl)`);
    brand.referenceContent.forEach((ref) => {
      parts.push(`\n### ${ref.title}\n${ref.content}`);
    });
  }

  const gutenbergNote = brand.wp.useGutenberg
    ? `Alinea's: <!-- wp:paragraph --><p>tekst</p><!-- /wp:paragraph -->\nHeadings: <!-- wp:heading {"level":2} --><h2>tekst</h2><!-- /wp:heading -->\nLijsten: <!-- wp:list --><ul><li>item</li></ul><!-- /wp:list -->\nButtons: <!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link" href="url">tekst</a></div><!-- /wp:button --></div><!-- /wp:buttons -->\nQuote: <!-- wp:quote --><blockquote class="wp-block-quote"><p>tekst</p></blockquote><!-- /wp:quote -->\nSeparator: <!-- wp:separator --><hr class="wp-block-separator"/><!-- /wp:separator -->`
    : "Gebruik gewone HTML tags: p, h2, h3, ul, ol, strong, em, a.";

  parts.push(
    `\n## TECHNISCHE VEREISTEN\n- ${gutenbergNote}\n- Gebruik NOOIT een <h1> tag\n- Interne links als <a href="...">, externe links met target="_blank" rel="noopener"`
  );

  return parts.join("\n");
}

function blogPrompt(briefing: ContentBriefing): string {
  const parts: string[] = [
    `Schrijf een SEO-geoptimaliseerd blogartikel.\n`,
    `ONDERWERP: ${briefing.topic}`,
  ];
  if (briefing.title) parts.push(`GEWENSTE TITEL: ${briefing.title}`);
  else parts.push(`TITEL: Bedenk een pakkende, SEO-geoptimaliseerde titel. Geen clickbait.`);
  if (briefing.keywords?.length) parts.push(`FOCUS KEYWORDS: ${briefing.keywords.join(", ")}`);
  if (briefing.secondaryKeywords?.length)
    parts.push(`SECUNDAIRE KEYWORDS: ${briefing.secondaryKeywords.join(", ")}`);
  parts.push(`LENGTE: ${LENGTH_MAP[briefing.targetLength]}`);
  parts.push(
    `\nSTRUCTUUR VEREISTEN:\n- Begin met een hook (statistiek, vraag of concrete stelling) in de EERSTE zin\n- Eerste alinea max 3 zinnen — geef direct antwoord op de zoekvraag\n- Focus keyword in: eerste 100 woorden, minimaal 1x in een H2, laatste alinea\n- Sluit af met een FAQ sectie (3-4 vragen als h3 + p, plus JSON-LD FAQPage schema als wp:html block)\n- Eindig met een CTA alinea`
  );
  if (briefing.internalLinksToInclude?.length)
    parts.push(
      `VERPLICHTE INTERNE LINKS:\n${briefing.internalLinksToInclude.map((l) => `- ${l}`).join("\n")}`
    );
  if (briefing.additionalInstructions)
    parts.push(`EXTRA INSTRUCTIES: ${briefing.additionalInstructions}`);
  return parts.join("\n");
}

function pagePrompt(briefing: ContentBriefing): string {
  const parts: string[] = [
    `Schrijf een servicepagina / informatiepagina.\n`,
    `ONDERWERP: ${briefing.topic}`,
  ];
  if (briefing.title) parts.push(`GEWENSTE TITEL: ${briefing.title}`);
  if (briefing.keywords?.length) parts.push(`FOCUS KEYWORDS: ${briefing.keywords.join(", ")}`);
  parts.push(`LENGTE: ${LENGTH_MAP[briefing.targetLength]}`);
  parts.push(
    `\nSTRUCTUUR VEREISTEN:\n- Heldere H2 structuur (max 4-5 secties)\n- Geen opsomming van bullets als vervanging voor echte alinea's\n- Sluit af met een CTA`
  );
  if (briefing.internalLinksToInclude?.length)
    parts.push(
      `VERPLICHTE INTERNE LINKS:\n${briefing.internalLinksToInclude.map((l) => `- ${l}`).join("\n")}`
    );
  if (briefing.additionalInstructions)
    parts.push(`EXTRA INSTRUCTIES: ${briefing.additionalInstructions}`);
  return parts.join("\n");
}

function productPrompt(briefing: ContentBriefing): string {
  const parts: string[] = [
    `Schrijf een WooCommerce productpagina tekst.\n`,
    `PRODUCT: ${briefing.topic}`,
  ];
  if (briefing.title) parts.push(`PRODUCTNAAM: ${briefing.title}`);
  if (briefing.keywords?.length) parts.push(`FOCUS KEYWORDS: ${briefing.keywords.join(", ")}`);
  if (briefing.productPrice) parts.push(`PRIJS: ${briefing.productPrice}`);
  if (briefing.productAttributes?.length)
    parts.push(
      `PRODUCTATTRIBUTEN:\n${briefing.productAttributes.map((a) => `- ${a.name}: ${a.value}`).join("\n")}`
    );
  parts.push(
    `\nSTRUCTUUR VEREISTEN:\n- shortDescription: max 150 tekens, primair voordeel + doelgroep\n- content (lange beschrijving):\n  1. Openingsparagraaf: primair voordeel + voor wie\n  2. Specificaties als wp:list\n  3. "Voor wie is dit product" alinea\n  4. 3 veelgestelde productvragen als h3 + p\n  5. Vertrouwenssignalen (garantie, levering, retour) als slotalinea\n- Geen generieke loftuitingen`
  );
  if (briefing.additionalInstructions)
    parts.push(`EXTRA INSTRUCTIES: ${briefing.additionalInstructions}`);
  return parts.join("\n");
}

function landingPrompt(briefing: ContentBriefing): string {
  const parts: string[] = [
    `Schrijf een conversiegerichte landingspagina.\n`,
    `AANBOD/DIENST: ${briefing.topic}`,
  ];
  if (briefing.title) parts.push(`GEWENSTE HEADLINE: ${briefing.title}`);
  if (briefing.keywords?.length) parts.push(`FOCUS KEYWORDS: ${briefing.keywords.join(", ")}`);
  parts.push(`LENGTE: ${LENGTH_MAP[briefing.targetLength]}`);
  parts.push(
    `\nSTRUCTUUR (exacte volgorde als Gutenberg blocks):\n1. HERO: H2 headline + subkop alinea + CTA button\n2. PROBLEEM ERKENNING: 2-3 zinnen over de pijn van de doelgroep\n3. OPLOSSING: hoe dit aanbod het probleem oplost\n4. VOORDELEN: 3-4 voordelen als wp:list\n5. SOCIAL PROOF: 2 testimonials als wp:quote\n6. HOE HET WERKT: max 4 stappen als wp:list ordered\n7. CTA SECTIE: herhaal call-to-action met urgentie\n8. FAQ: 3 bezwaren als vragen + antwoorden\n\nGebruik wp:separator tussen hoofdsecties. Elke sectie begint met een H2.`
  );
  if (briefing.internalLinksToInclude?.length)
    parts.push(
      `VERPLICHTE INTERNE LINKS:\n${briefing.internalLinksToInclude.map((l) => `- ${l}`).join("\n")}`
    );
  if (briefing.additionalInstructions)
    parts.push(`EXTRA INSTRUCTIES: ${briefing.additionalInstructions}`);
  return parts.join("\n");
}

function faqPrompt(briefing: ContentBriefing): string {
  const parts: string[] = [
    `Schrijf een FAQ pagina met schema.org markup.\n`,
    `ONDERWERP: ${briefing.topic}`,
  ];
  if (briefing.keywords?.length) parts.push(`FOCUS KEYWORDS: ${briefing.keywords.join(", ")}`);
  parts.push(
    `\nSTRUCTUUR VEREISTEN:\n- Minimaal 8, maximaal 12 vragen\n- Elke vraag als H2 (of H3 met overkoepelende H2 categorieën)\n- Antwoord direct en informatief, geen bullshit\n- Voeg aan het EINDE een JSON-LD FAQPage schema block toe met ALLE vragen\n- Orden vragen van meest basaal naar meest specifiek`
  );
  if (briefing.additionalInstructions)
    parts.push(`EXTRA INSTRUCTIES: ${briefing.additionalInstructions}`);
  return parts.join("\n");
}

const OUTPUT_FORMAT_STANDARD = `\n\n## OUTPUT FORMAAT\nGeef ALLEEN een JSON object terug. Geen markdown backticks, geen uitleg:\n{
  "title": "De titel",
  "slug": "url-slug-zonder-stopwoorden",
  "content": "Volledige HTML content als één string",
  "metaDescription": "140-155 tekens, pakkend, met focus keyword",
  "excerpt": "Max 300 tekens",
  "suggestedCategories": ["categorie"],
  "suggestedTags": ["tag1", "tag2", "tag3"],
  "estimatedReadingTime": 5,
  "wordCount": 1000,
  "keywordDensity": {"keyword": 1.5}
}`;

const OUTPUT_FORMAT_PRODUCT = `\n\n## OUTPUT FORMAAT\nGeef ALLEEN een JSON object terug. Geen markdown backticks, geen uitleg:\n{
  "title": "Productnaam",
  "slug": "url-slug",
  "shortDescription": "Max 150 tekens",
  "content": "Volledige lange beschrijving HTML",
  "metaDescription": "140-155 tekens, met keyword",
  "excerpt": "Max 300 tekens",
  "suggestedCategories": ["categorie"],
  "suggestedTags": ["tag1", "tag2"],
  "estimatedReadingTime": 3,
  "wordCount": 600,
  "productAttributes": [{"name": "Materiaal", "value": "..."}]
}`;

export function buildUserPrompt(briefing: ContentBriefing): string {
  const typePrompts: Record<ContentType, (b: ContentBriefing) => string> = {
    blog: blogPrompt,
    page: pagePrompt,
    product: productPrompt,
    landing: landingPrompt,
    faq: faqPrompt,
  };
  const body = typePrompts[briefing.type](briefing);
  const format =
    briefing.type === "product" ? OUTPUT_FORMAT_PRODUCT : OUTPUT_FORMAT_STANDARD;
  return body + format;
}
