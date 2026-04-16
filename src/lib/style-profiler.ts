import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { BrandProfile, ContentBriefing, GeneratedContent, StyleProfile, StyleProfileData } from "./types";

const LENGTH_MAP: Record<string, string> = {
  kort: "approximately 500 words",
  middel: "approximately 1000 words",
  lang: "approximately 1500 words",
  uitgebreid: "approximately 2500 words",
};

const EMPTY_TEMPLATE = {
  exists: false,
  section_order: [],
  preferred_blocks: [],
  cta_behavior: "",
  faq_behavior: "",
  intro_behavior: "",
  ending_behavior: "",
  notes: [],
};

const PROFILE_JSON_SCHEMA = `{
  "customer_profile_meta": {
    "profile_version": "1.0",
    "mode": "BUILD_STYLE_PROFILE",
    "site_url": "",
    "site_type": "",
    "analysis_confidence": "high|medium|low",
    "notes": []
  },
  "site_wide_style_rules": {
    "tone_of_voice": {
      "style": "",
      "sentence_length": "",
      "formality": "",
      "cta_tone": ""
    },
    "content_rhythm": {
      "intro_length": "",
      "paragraph_density": "",
      "heading_density": "",
      "faq_usage": ""
    },
    "layout_behavior": {
      "overall_style": "",
      "cta_position_tendency": "",
      "ending_tendency": "",
      "trust_section_tendency": ""
    }
  },
  "page_type_templates": {
    "blog_post": { "exists": false, "section_order": [], "preferred_blocks": [], "cta_behavior": "", "faq_behavior": "", "intro_behavior": "", "ending_behavior": "", "notes": [] },
    "service_page": { "exists": false, "section_order": [], "preferred_blocks": [], "cta_behavior": "", "faq_behavior": "", "intro_behavior": "", "ending_behavior": "", "notes": [] },
    "location_page": { "exists": false, "section_order": [], "preferred_blocks": [], "cta_behavior": "", "faq_behavior": "", "intro_behavior": "", "ending_behavior": "", "notes": [] },
    "landing_page": { "exists": false, "section_order": [], "preferred_blocks": [], "cta_behavior": "", "faq_behavior": "", "intro_behavior": "", "ending_behavior": "", "notes": [] },
    "informational_page": { "exists": false, "section_order": [], "preferred_blocks": [], "cta_behavior": "", "faq_behavior": "", "intro_behavior": "", "ending_behavior": "", "notes": [] }
  },
  "reusable_section_patterns": {
    "hero_pattern": null,
    "intro_pattern": null,
    "benefits_pattern": null,
    "process_pattern": null,
    "faq_pattern": null,
    "cta_pattern": null,
    "trust_pattern": null,
    "blog_ending_pattern": null
  },
  "wordpress_implementation_rules": {
    "uses_gutenberg": true,
    "allowed_block_types": [],
    "common_block_nesting_patterns": [],
    "allowed_css_classes": [],
    "allowed_wrapper_patterns": [],
    "forbid_new_classes": true,
    "forbid_inline_styles": true,
    "allowed_custom_blocks": []
  },
  "seo_content_rules": {
    "blog_style": "",
    "service_page_style": "",
    "location_page_style": "",
    "internal_linking_style": "",
    "keyword_usage_tendency": "",
    "search_intent_alignment_style": ""
  },
  "forbidden_patterns": [],
  "generation_guardrails": {
    "must_match_existing_structure": true,
    "must_match_page_type_template": true,
    "must_use_allowed_blocks_only": true,
    "must_use_allowed_classes_only": true,
    "must_not_invent_layouts": true
  },
  "profile_quality_notes": {
    "strong_signals": [],
    "weak_signals": [],
    "missing_inputs": [],
    "recommended_manual_review_points": []
  }
}`;

export async function buildStyleProfileData(
  websiteContent: string,
  brand: BrandProfile
): Promise<StyleProfileData> {
  const systemPrompt = `You are a senior WordPress implementation engineer, Gutenberg block specialist, and website structure analyst.

Your task: analyze the provided website content and return a structured customer style profile that can be used to generate new content matching the site exactly.

ANALYSIS RULES:
1. Analyze at SITE-WIDE level (tone, CTA patterns, trust elements, heading rhythm)
2. Then analyze each PAGE TYPE separately \u2014 never collapse all types into one template
3. Only claim block types and CSS classes you actually observe \u2014 never hallucinate
4. If a pattern is uncertain, mark confidence accordingly
5. Identify forbidden patterns (what this site never does)

PAGE TYPES TO DETECT (if data is available):
- blog_post: editorial content, FAQ, reading time, author info
- service_page: service description, process, trust signals, CTA
- location_page: local relevance, geo signals, local CTA
- landing_page: hero, problem/solution, social proof, conversion CTA
- informational_page: educational, neutral tone, internal links

WORDPRESS ANALYSIS:
- Identify actual Gutenberg blocks used (core/paragraph, core/heading, core/list, etc.)
- Identify CSS classes actually present (wp-block-*, custom classes)
- Detect if custom blocks or page builders are present
- Detect if inline styles are used or forbidden

OUTPUT: Return ONLY a valid JSON object matching this exact schema. No markdown, no explanation, no backticks.

${PROFILE_JSON_SCHEMA}`;

  const userPrompt = `Website URL: ${brand.websiteUrl}\nBusiness: ${brand.name}\n\nWEBSITE CONTENT TO ANALYZE:\n${websiteContent.slice(0, 40000)}`;

  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-5"),
    system: systemPrompt,
    prompt: userPrompt,
    maxTokens: 6000,
  });

  const clean = text.replace(/^```(?:json)?\n?|\n?```$/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Style profile analysis failed \u2014 no JSON in response`);

  const parsed = JSON.parse(jsonMatch[0]) as StyleProfileData;

  // Ensure all page type templates exist (fill with empty if missing)
  const templates = parsed.page_type_templates ?? {};
  for (const t of ["blog_post", "service_page", "location_page", "landing_page", "informational_page"]) {
    if (!templates[t]) templates[t] = { ...EMPTY_TEMPLATE };
  }
  parsed.page_type_templates = templates as StyleProfileData["page_type_templates"];

  return parsed;
}

export async function generateFromStyleProfile(
  profile: StyleProfile,
  briefing: ContentBriefing,
  brand: BrandProfile
): Promise<GeneratedContent> {
  const pageTypeMap: Record<string, string> = {
    blog: "blog_post",
    page: "service_page",
    landing: "landing_page",
    faq: "informational_page",
    product: "service_page",
  };
  const templateKey = pageTypeMap[briefing.type] ?? "informational_page";
  const template = profile.data.page_type_templates[templateKey] ?? EMPTY_TEMPLATE;
  const rules = profile.data.wordpress_implementation_rules;
  const tone = profile.data.site_wide_style_rules.tone_of_voice;
  const rhythm = profile.data.site_wide_style_rules.content_rhythm;

  const forbiddenWords = brand.tone.verbodenWoorden?.length
    ? `- Forbidden words: ${brand.tone.verbodenWoorden.join(", ")}`
    : "";
  const requiredWords = brand.tone.verplichtWoorden?.length
    ? `- Required words: ${brand.tone.verplichtWoorden.join(", ")}`
    : "";

  const langLabel =
    brand.language === "en" ? "English" :
    brand.language === "de" ? "German" :
    brand.language === "fr" ? "French" : "Dutch";

  const systemPrompt = [
    `You are a WordPress content generator. Generate content that is INDISTINGUISHABLE from the client's existing website.`,
    ``,
    `SOURCE OF TRUTH \u2014 STORED STYLE PROFILE:`,
    `Site: ${profile.data.customer_profile_meta.site_url}`,
    `Site type: ${profile.data.customer_profile_meta.site_type}`,
    `Confidence: ${profile.data.customer_profile_meta.analysis_confidence}`,
    ``,
    `TONE OF VOICE:`,
    `- Style: ${tone.style}`,
    `- Sentence length: ${tone.sentence_length}`,
    `- Formality: ${tone.formality}`,
    `- CTA tone: ${tone.cta_tone}`,
    ``,
    `CONTENT RHYTHM:`,
    `- Intro: ${rhythm.intro_length}`,
    `- Paragraph density: ${rhythm.paragraph_density}`,
    `- Heading density: ${rhythm.heading_density}`,
    `- FAQ usage: ${rhythm.faq_usage}`,
    ``,
    `PAGE TYPE TEMPLATE (${templateKey}):`,
    `Section order: ${template.section_order.join(" \u2192 ") || "(not specified)"}`,
    `Preferred blocks: ${template.preferred_blocks.join(", ") || "(not specified)"}`,
    `CTA: ${template.cta_behavior || "(not specified)"}`,
    `FAQ: ${template.faq_behavior || "(not specified)"}`,
    `Intro: ${template.intro_behavior || "(not specified)"}`,
    `Ending: ${template.ending_behavior || "(not specified)"}`,
    ``,
    `ALLOWED BLOCKS ONLY: ${rules.allowed_block_types.join(", ") || "core/paragraph, core/heading, core/list, core/buttons, core/button, core/quote, core/separator, core/group"}`,
    `ALLOWED CSS CLASSES: ${rules.allowed_css_classes.join(", ") || "(WordPress core classes only)"}`,
    `FORBID NEW CLASSES: ${rules.forbid_new_classes}`,
    `FORBID INLINE STYLES: ${rules.forbid_inline_styles}`,
    ``,
    `FORBIDDEN PATTERNS:`,
    ...(profile.data.forbidden_patterns.length
      ? profile.data.forbidden_patterns.map((p) => `- ${p}`)
      : ["- None specified"]),
    ``,
    `BRAND INFO:`,
    `- Name: ${brand.name}`,
    `- Website: ${brand.websiteUrl}`,
    `- Primary color: ${brand.style.primaryColor}`,
    `- Language: ${brand.language ?? "nl"}`,
    `- Audience: ${brand.tone.doelgroep}`,
    forbiddenWords,
    requiredWords,
    ``,
    `ABSOLUTE RULES:`,
    `- NEVER use <h1> tags`,
    `- NEVER invent CSS classes not in the allowed list`,
    `- NEVER add inline styles unless profile allows it`,
    `- NEVER deviate from the page type template section order`,
    `- Write in ${langLabel}`,
    `- Follow the stored tone exactly \u2014 do not be more salesy, more generic, or more creative than the profile allows`,
  ].filter((line) => line !== undefined).join("\n");

  const lines: string[] = [
    `Generate a ${briefing.type} page using the stored style profile.`,
    ``,
    `TOPIC: ${briefing.topic}`,
  ];
  if (briefing.title) lines.push(`TITLE: ${briefing.title}`);
  if (briefing.keywords?.length) lines.push(`FOCUS KEYWORDS: ${briefing.keywords.join(", ")}`);
  if (briefing.secondaryKeywords?.length) lines.push(`SECONDARY KEYWORDS: ${briefing.secondaryKeywords.join(", ")}`);
  lines.push(`LENGTH: ${LENGTH_MAP[briefing.targetLength] ?? "approximately 1000 words"}`);
  if (briefing.additionalInstructions) lines.push(`EXTRA INSTRUCTIONS: ${briefing.additionalInstructions}`);
  if (briefing.internalLinksToInclude?.length) {
    lines.push(`INTERNAL LINKS TO INCLUDE:`);
    briefing.internalLinksToInclude.forEach((l) => lines.push(l));
  }
  if (briefing.productPrice) lines.push(`PRICE: ${briefing.productPrice}`);

  const productExtra = briefing.type === "product"
    ? `,\n  "shortDescription": "Max 150 characters product summary",\n  "productAttributes": []`
    : "";

  lines.push("", "OUTPUT: Return ONLY a valid JSON object. No markdown backticks, no explanation.");
  lines.push(`{\n  "title": "Page title",\n  "slug": "url-slug",\n  "content": "Full Gutenberg block HTML as one string",\n  "metaDescription": "140-155 characters, with focus keyword",\n  "excerpt": "Max 300 characters",\n  "suggestedCategories": ["category"],\n  "suggestedTags": ["tag1", "tag2"],\n  "estimatedReadingTime": 5,\n  "wordCount": 1000${productExtra}\n}`);

  const userPrompt = lines.join("\n");

  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-5"),
    system: systemPrompt,
    prompt: userPrompt,
    maxTokens: 8000,
  });

  const clean = text.replace(/^```(?:json)?\n?|\n?```$/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Geen JSON gevonden in style-profile response`);

  return JSON.parse(jsonMatch[0]) as GeneratedContent;
}
