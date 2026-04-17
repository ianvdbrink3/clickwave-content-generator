import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import {
  BrandProfile,
  ContentBriefing,
  ContentType,
  ContentValidationResult,
  GeneratedContent,
  ReferenceSnippets,
  StyleProfile,
  StyleProfileData,
  VisualStyleProfile,
  contentTypeToTemplateKey,
} from "./types";

const LENGTH_MAP: Record<string, string> = {
  kort: "approximately 500 words",
  middel: "approximately 1000 words",
  lang: "approximately 1500 words",
  uitgebreid: "approximately 2500 words",
};

const EMPTY_TEMPLATE = {
  exists: false,
  content_mode: "editorial" as const,
  section_order: [],
  preferred_blocks: [],
  cta_behavior: "",
  cta_allowed: true,
  faq_behavior: "",
  faq_allowed: false,
  schema_allowed: false,
  ending_behavior: "",
  notes: [],
};

const DEFAULT_VISUAL: VisualStyleProfile = {
  colors: {
    page_background: "#ffffff",
    section_background_light: "#f9f9f9",
    section_background_dark: "#1a1a2e",
    primary_text: "#111111",
    secondary_text: "#666666",
    text_on_dark: "#ffffff",
    primary_button_bg: "#0070c5",
    primary_button_text: "#ffffff",
    secondary_button_style: "outlined",
    accent: "#0070c5",
    link_color: "#0070c5",
    border_color: "#e0e0e0",
  },
  typography: {
    heading_font_style: "sans",
    body_font_style: "sans",
    heading_weight: "bold",
    body_weight: "regular",
    size_scale: "medium",
    line_height: "relaxed",
    heading_letter_spacing: "tight",
  },
  layout: {
    container_max_width: "1200px",
    content_max_width: "780px",
    section_spacing: "medium",
    vertical_rhythm: "medium",
    content_padding: "48px 64px",
  },
  buttons: {
    border_radius: "rounded",
    padding_style: "normal",
    primary_style: "solid",
    secondary_style: "outlined",
    text_transform: "none",
  },
  sections: {
    hero_style: "light",
    cta_section_style: "dark",
    alternating_backgrounds: false,
    card_style: "flat",
    separator_style: "line",
  },
  visual_identity: "professional",
};

// QW-4: Hard cap on forbidden-pattern lists to prevent pathological prompt bloat,
// while still letting Claude see the full meaningful list instead of just 6 items.
const FORBIDDEN_HARD_CAP = 50;

// ─── BUILD ────────────────────────────────────────────────────────────────────

export async function buildStyleProfileData(
  websiteContent: string,
  brand: BrandProfile
): Promise<StyleProfileData> {
  const systemPrompt = `You are a senior WordPress implementation engineer, Gutenberg block specialist, SEO content architect, and visual design extractor.

Your task: analyze the provided website HTML/content and return a complete style profile with BOTH content structure AND visual design tokens.

CRITICAL RULES:
1. Analyze SITE-WIDE rules first (tone, CTA, trust elements)
2. Analyze each PAGE TYPE separately — blog_post must NOT inherit service_page structure
3. Extract VISUAL DESIGN TOKENS: actual colors, typography style, layout dimensions, button styles
4. Only use classes and blocks you actually observe in the HTML — never hallucinate
5. For colors: extract from CSS variables, inline styles, class names, or infer from patterns
6. Forbidden patterns = what this site never does (e.g., no FAQ on blogs, no inline styles)
7. Extract REFERENCE SNIPPETS: real example text from the HTML for intro style, heading style, CTA style, endings
8. Extract FORBIDDEN PATTERNS: specific words/phrases/structural patterns that never appear

PAGE TYPE DETECTION:
- blog_post: editorial tone, reading time, author, short CTAs, no hard sales
- service_page: process steps, trust signals, pricing hints, strong CTA
- location_page: geo signals, local relevance, soft CTA
- landing_page: hero, problem/solution, social proof, conversion focus
- informational_page: neutral, educational, internal links

VISUAL EXTRACTION GUIDE:
- page_background: most common full-page background color
- section_background_light: alternate light section background
- section_background_dark: dark hero or CTA section background
- primary_text: main body text color
- primary_button_bg: actual CTA button background
- border_radius: sharp=0px, rounded=4-8px, pill=20px+
- visual_identity: overall feel (minimal/bold/editorial/luxury/technical/soft/professional)
- If exact values cannot be determined, use best inference and mark confidence accordingly

REFERENCE SNIPPETS GUIDE:
- intro_examples: copy the first 1-2 sentences of actual intros from the HTML (max 3 examples)
- heading_examples: actual H2/H3 text from the site (max 5)
- section_examples: a short real paragraph from the body (max 2, keep under 100 words each)
- ending_examples: the last paragraph or CTA text from pages (max 2)
- cta_examples: actual button/link text and surrounding sentence (max 3)
- meta_examples: meta description text if visible in HTML (max 2)
- brand_voice_examples: the single most representative sentence from the site

FORBIDDEN PATTERNS GUIDE — extract what this site NEVER does:
- forbidden_words: individual words that never appear
- forbidden_phrases: multi-word phrases never used
- forbidden_sections: structural sections never present (e.g., "no pricing table", "no testimonial carousel")
- forbidden_layout_patterns: layout choices never observed
- forbidden_schema_usage: schema types not used
- forbidden_cta_patterns: CTA styles not used
- forbidden_generic_marketing_phrases: generic phrases absent from this site
- forbidden_claim_types: claim types not made (e.g., "no delivery time guarantees")

OUTPUT: Return ONLY a valid JSON object. No markdown, no explanation, no backticks.

{
  "customer_profile_meta": { "profile_version": "3.0", "mode": "BUILD_STYLE_PROFILE", "site_url": "", "site_type": "", "analysis_confidence": "high|medium|low", "notes": [] },
  "site_wide_style_rules": {
    "tone_of_voice": { "style": "", "sentence_length": "", "formality": "", "cta_tone": "", "emotional_tone": "", "editorial_vs_commercial": "", "brand_positioning": "" },
    "content_rhythm": { "intro_length": "", "paragraph_density": "", "heading_density": "", "faq_usage": "", "internal_linking_style": "" },
    "layout_behavior": { "overall_style": "", "cta_position_tendency": "", "ending_tendency": "", "trust_section_tendency": "" }
  },
  "page_type_templates": {
    "blog_post": { "exists": false, "content_mode": "editorial", "section_order": [], "heading_pattern": "", "intro_behavior": "", "intro_max_paragraphs": 2, "section_length": "medium", "section_length_behavior": "", "image_behavior": "low", "preferred_blocks": [], "cta_behavior": "", "cta_allowed": true, "faq_behavior": "", "faq_allowed": false, "schema_behavior": "", "schema_allowed": false, "ending_behavior": "", "internal_link_behavior": "", "forbidden_behaviors": [], "notes": [] },
    "service_page": { "exists": false, "content_mode": "commercial", "section_order": [], "heading_pattern": "", "intro_behavior": "", "intro_max_paragraphs": 2, "section_length": "medium", "section_length_behavior": "", "image_behavior": "medium", "preferred_blocks": [], "cta_behavior": "", "cta_allowed": true, "faq_behavior": "", "faq_allowed": true, "schema_behavior": "", "schema_allowed": true, "ending_behavior": "", "internal_link_behavior": "", "forbidden_behaviors": [], "notes": [] },
    "location_page": { "exists": false, "content_mode": "hybrid", "section_order": [], "heading_pattern": "", "intro_behavior": "", "intro_max_paragraphs": 2, "section_length": "medium", "section_length_behavior": "", "image_behavior": "low", "preferred_blocks": [], "cta_behavior": "", "cta_allowed": true, "faq_behavior": "", "faq_allowed": true, "schema_behavior": "LocalBusiness", "schema_allowed": true, "ending_behavior": "", "internal_link_behavior": "", "forbidden_behaviors": [], "notes": [] },
    "landing_page": { "exists": false, "content_mode": "commercial", "section_order": [], "heading_pattern": "", "intro_behavior": "", "intro_max_paragraphs": 1, "section_length": "short", "section_length_behavior": "", "image_behavior": "medium", "preferred_blocks": [], "cta_behavior": "", "cta_allowed": true, "faq_behavior": "", "faq_allowed": false, "schema_behavior": "", "schema_allowed": false, "ending_behavior": "", "internal_link_behavior": "", "forbidden_behaviors": [], "notes": [] },
    "informational_page": { "exists": false, "content_mode": "editorial", "section_order": [], "heading_pattern": "", "intro_behavior": "", "intro_max_paragraphs": 2, "section_length": "medium", "section_length_behavior": "", "image_behavior": "low", "preferred_blocks": [], "cta_behavior": "", "cta_allowed": false, "faq_behavior": "", "faq_allowed": true, "schema_behavior": "FAQPage", "schema_allowed": true, "ending_behavior": "", "internal_link_behavior": "", "forbidden_behaviors": [], "notes": [] }
  },
  "reusable_section_patterns": { "hero_pattern": null, "intro_pattern": null, "benefits_pattern": null, "process_pattern": null, "faq_pattern": null, "cta_pattern": null, "trust_pattern": null, "blog_ending_pattern": null, "related_content_pattern": null },
  "reference_snippets": {
    "intro_examples": [], "heading_examples": [], "section_examples": [],
    "ending_examples": [], "cta_examples": [], "meta_examples": [],
    "brand_voice_examples": [],
    "by_page_type": {}
  },
  "forbidden_patterns_structured": {
    "forbidden_words": [], "forbidden_phrases": [], "forbidden_sections": [],
    "forbidden_layout_patterns": [], "forbidden_schema_usage": [],
    "forbidden_cta_patterns": [], "forbidden_generic_marketing_phrases": [],
    "forbidden_claim_types": []
  },
  "wordpress_implementation_rules": { "uses_gutenberg": true, "allowed_block_types": [], "common_block_nesting_patterns": [], "allowed_css_classes": [], "allowed_wrapper_patterns": [], "forbid_new_classes": true, "forbid_inline_styles": true, "allowed_custom_blocks": [] },
  "visual_style_profile": {
    "colors": { "page_background": "", "section_background_light": "", "section_background_dark": "", "primary_text": "", "secondary_text": "", "text_on_dark": "", "primary_button_bg": "", "primary_button_text": "", "secondary_button_style": "", "accent": "", "link_color": "", "border_color": "" },
    "typography": { "heading_font_style": "", "body_font_style": "", "heading_weight": "", "body_weight": "", "size_scale": "", "line_height": "", "heading_letter_spacing": "" },
    "layout": { "container_max_width": "", "content_max_width": "", "section_spacing": "", "vertical_rhythm": "", "content_padding": "" },
    "buttons": { "border_radius": "", "padding_style": "", "primary_style": "", "secondary_style": "", "text_transform": "" },
    "sections": { "hero_style": "", "cta_section_style": "", "alternating_backgrounds": false, "card_style": "", "separator_style": "" },
    "visual_identity": ""
  },
  "seo_content_rules": { "blog_style": "", "service_page_style": "", "location_page_style": "", "internal_linking_style": "", "keyword_usage_tendency": "", "search_intent_alignment_style": "" },
  "forbidden_patterns": [],
  "generation_guardrails": { "must_match_existing_structure": true, "must_match_page_type_template": true, "must_use_allowed_blocks_only": true, "must_use_allowed_classes_only": true, "must_not_invent_layouts": true, "must_apply_visual_style_in_preview": true },
  "profile_quality_notes": { "strong_signals": [], "weak_signals": [], "missing_inputs": [], "recommended_manual_review_points": [] }
}`;

  const userPrompt = `Website URL: ${brand.websiteUrl}\nBusiness: ${brand.name}\nBrand primary color: ${brand.style.primaryColor}\n\nWEBSITE CONTENT TO ANALYZE:\n${websiteContent.slice(0, 40000)}`;

  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-5"),
    system: systemPrompt,
    prompt: userPrompt,
    maxTokens: 8000,
  });

  const clean = text.replace(/^```(?:json)?\n?|\n?```$/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Style profile analysis failed — no JSON in response`);

  const parsed = JSON.parse(jsonMatch[0]) as StyleProfileData;

  // Fill missing page type templates
  const templates = parsed.page_type_templates ?? {};
  for (const t of ["blog_post", "service_page", "location_page", "landing_page", "informational_page"]) {
    if (!templates[t]) templates[t] = { ...EMPTY_TEMPLATE };
  }
  parsed.page_type_templates = templates as StyleProfileData["page_type_templates"];

  // Ensure reference_snippets exists
  if (!parsed.reference_snippets) {
    parsed.reference_snippets = {
      intro_examples: [], heading_examples: [], section_examples: [],
      ending_examples: [], cta_examples: [], meta_examples: [],
      brand_voice_examples: [], by_page_type: {},
    };
  }

  // Ensure forbidden_patterns_structured exists
  if (!parsed.forbidden_patterns_structured) {
    parsed.forbidden_patterns_structured = {
      forbidden_words: [], forbidden_phrases: [], forbidden_sections: [],
      forbidden_layout_patterns: [], forbidden_schema_usage: [],
      forbidden_cta_patterns: [], forbidden_generic_marketing_phrases: [],
      forbidden_claim_types: [],
    };
  }

  // Fall back to defaults for missing visual profile keys
  if (!parsed.visual_style_profile) {
    parsed.visual_style_profile = DEFAULT_VISUAL;
  } else {
    parsed.visual_style_profile.colors = { ...DEFAULT_VISUAL.colors, ...parsed.visual_style_profile.colors };
    parsed.visual_style_profile.typography = { ...DEFAULT_VISUAL.typography, ...parsed.visual_style_profile.typography };
    parsed.visual_style_profile.layout = { ...DEFAULT_VISUAL.layout, ...parsed.visual_style_profile.layout };
    parsed.visual_style_profile.buttons = { ...DEFAULT_VISUAL.buttons, ...parsed.visual_style_profile.buttons };
    parsed.visual_style_profile.sections = { ...DEFAULT_VISUAL.sections, ...parsed.visual_style_profile.sections };
  }

  // Always overlay known brand color as primary button bg if not explicitly set
  if (!parsed.visual_style_profile.colors.primary_button_bg) {
    parsed.visual_style_profile.colors.primary_button_bg = brand.style.primaryColor;
    parsed.visual_style_profile.colors.accent = brand.style.primaryColor;
    parsed.visual_style_profile.colors.link_color = brand.style.primaryColor;
  }

  return parsed;
}

// ─── GENERATE ─────────────────────────────────────────────────────────────────

export async function generateFromStyleProfile(
  profile: StyleProfile,
  briefing: ContentBriefing,
  brand: BrandProfile
): Promise<GeneratedContent> {
  const templateKey = contentTypeToTemplateKey(briefing.type);
  const template = profile.data.page_type_templates[templateKey] ?? EMPTY_TEMPLATE;
  const rules = profile.data.wordpress_implementation_rules;
  const tone = profile.data.site_wide_style_rules.tone_of_voice;
  const rhythm = profile.data.site_wide_style_rules.content_rhythm;
  const visual = profile.data.visual_style_profile ?? DEFAULT_VISUAL;
  const snippets = profile.data.reference_snippets;
  const forbidden = profile.data.forbidden_patterns_structured;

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

  // Build reference snippet section
  const snippetLines: string[] = [];
  if (snippets) {
    const pageSnippets = snippets.by_page_type?.[templateKey];
    const introExamples = pageSnippets?.intro_examples?.length
      ? pageSnippets.intro_examples
      : snippets.intro_examples;
    const headingExamples = pageSnippets?.heading_examples?.length
      ? pageSnippets.heading_examples
      : snippets.heading_examples;
    const ctaExamples = pageSnippets?.cta_examples?.length
      ? pageSnippets.cta_examples
      : snippets.cta_examples;

    if (introExamples?.length) {
      snippetLines.push(`REFERENCE INTRO STYLE (match rhythm, NOT copy literally):`);
      introExamples.slice(0, 2).forEach((s, i) => snippetLines.push(`  Example ${i + 1}: "${s}"`));
    }
    if (headingExamples?.length) {
      snippetLines.push(`REFERENCE HEADING STYLE:`);
      headingExamples.slice(0, 4).forEach((s) => snippetLines.push(`  - "${s}"`));
    }
    if (snippets.section_examples?.length) {
      snippetLines.push(`REFERENCE BODY SECTION STYLE (match density and sentence length):`);
      snippets.section_examples.slice(0, 1).forEach((s) => snippetLines.push(`  "${s.slice(0, 200)}..."`));
    }
    if (ctaExamples?.length) {
      snippetLines.push(`REFERENCE CTA STYLE:`);
      ctaExamples.slice(0, 2).forEach((s) => snippetLines.push(`  - "${s}"`));
    }
    if (snippets.brand_voice_examples?.length) {
      snippetLines.push(`BRAND VOICE EXAMPLE: "${snippets.brand_voice_examples[0]}"`);
    }
  }

  // ─── QW-4: Build forbidden patterns section ─────────────────────────────
  // Previously this was capped at 6–10 items per list, which meant Claude
  // only saw a small fraction of the patterns the profiler extracted. Caps
  // are now raised to FORBIDDEN_HARD_CAP (50) and items are formatted as a
  // bullet list instead of a comma string, which reads far more clearly
  // in the system prompt.
  const forbiddenLines: string[] = [];
  const fmtBulletList = (items: string[]) =>
    items.slice(0, FORBIDDEN_HARD_CAP).map((s) => `  - "${s}"`).join("\n");

  if (forbidden) {
    if (forbidden.forbidden_generic_marketing_phrases?.length) {
      forbiddenLines.push(
        `NEVER use these generic marketing phrases (regenerate if any appear):\n${fmtBulletList(forbidden.forbidden_generic_marketing_phrases)}`
      );
    }
    if (forbidden.forbidden_words?.length) {
      forbiddenLines.push(
        `NEVER use these words:\n${fmtBulletList(forbidden.forbidden_words)}`
      );
    }
    if (forbidden.forbidden_phrases?.length) {
      forbiddenLines.push(
        `NEVER use these phrases:\n${fmtBulletList(forbidden.forbidden_phrases)}`
      );
    }
    if (forbidden.forbidden_claim_types?.length) {
      forbiddenLines.push(
        `NEVER make these claim types:\n${fmtBulletList(forbidden.forbidden_claim_types)}`
      );
    }
    if (template.faq_allowed === false) {
      forbiddenLines.push(`NEVER include a FAQ section — this page type does not use them`);
    }
    if (template.schema_allowed === false) {
      forbiddenLines.push(`NEVER add schema markup — not used for this page type`);
    }
    if (template.cta_allowed === false) {
      forbiddenLines.push(`NEVER add a CTA — this page type does not include them`);
    }
  }
  // Always include site-level forbidden patterns (capped at FORBIDDEN_HARD_CAP,
  // previously capped at 8)
  if (profile.data.forbidden_patterns?.length) {
    forbiddenLines.push(
      `Site-wide forbidden patterns:\n${profile.data.forbidden_patterns
        .slice(0, FORBIDDEN_HARD_CAP)
        .map((s) => `  - ${s}`)
        .join("\n")}`
    );
  }

  const systemLines = [
    `You are a WordPress content generator. Generate content INDISTINGUISHABLE from the client's existing website.`,
    ``,
    `STORED STYLE PROFILE — SOURCE OF TRUTH:`,
    `Site: ${profile.data.customer_profile_meta.site_url}`,
    `Site type: ${profile.data.customer_profile_meta.site_type}`,
    `Visual identity: ${visual.visual_identity}`,
    ``,
    `TONE:`,
    `- Style: ${tone.style}`,
    `- Formality: ${tone.formality}`,
    `- Sentence length: ${tone.sentence_length}`,
    `- Emotional tone: ${tone.emotional_tone ?? "neutral"}`,
    `- Editorial vs commercial: ${tone.editorial_vs_commercial ?? "balanced"}`,
    `- CTA tone: ${tone.cta_tone}`,
    ``,
    `CONTENT RHYTHM:`,
    `- Intro: ${rhythm.intro_length}`,
    `- Max intro paragraphs: ${template.intro_max_paragraphs ?? 2}`,
    `- Paragraph density: ${rhythm.paragraph_density}`,
    `- Heading density: ${rhythm.heading_density}`,
    `- FAQ usage: ${rhythm.faq_usage}`,
    ``,
    `PAGE TYPE: ${templateKey}`,
    `Content mode: ${template.content_mode ?? "editorial"}`,
    `Section order (FOLLOW EXACTLY): ${template.section_order.join(" → ") || "(not defined)"}`,
    `Heading pattern: ${template.heading_pattern ?? "H2 for sections, H3 for subsections"}`,
    `Intro behavior: ${template.intro_behavior ?? "medium"}`,
    `Section length: ${template.section_length ?? "medium"} — ${template.section_length_behavior ?? ""}`,
    `CTA: ${template.cta_behavior || "subtle at end"}`,
    `FAQ: ${template.faq_behavior || "none"}`,
    `Ending: ${template.ending_behavior || "CTA"}`,
    ...(template.forbidden_behaviors?.length
      ? [`Forbidden for this page type:\n${template.forbidden_behaviors.map((b) => `  - ${b}`).join("\n")}`]
      : []),
    ``,
    snippetLines.length ? snippetLines.join("\n") : "",
    snippetLines.length ? "" : "",
    forbiddenLines.length ? `HARD CONSTRAINTS — FORBIDDEN:` : "",
    ...forbiddenLines,
    ``,
    `ANTI-GENERIC RULE: If this output could fit any other business in this industry, it is TOO GENERIC. Every paragraph must be specific to ${brand.name} and their actual audience.`,
    ``,
    `WORDPRESS:`,
    `Allowed blocks: ${rules.allowed_block_types.join(", ") || "core/paragraph, core/heading, core/list, core/buttons, core/button, core/quote, core/separator, core/group"}`,
    `Allowed classes: ${rules.allowed_css_classes.join(", ") || "WordPress core classes only"}`,
    `Forbid new classes: ${rules.forbid_new_classes}`,
    `Forbid inline styles: ${rules.forbid_inline_styles}`,
    ``,
    `BRAND:`,
    `- Name: ${brand.name}`,
    `- Audience: ${brand.tone.doelgroep}`,
    `- Language: ${langLabel}`,
    forbiddenWords,
    requiredWords,
    ``,
    `ABSOLUTE RULES:`,
    `- NEVER use <h1> tags`,
    `- NEVER invent CSS classes`,
    `- NEVER deviate from page type section order`,
    `- Write in ${langLabel}`,
    `- Do NOT import blog structure into service pages or vice versa`,
    `- Match the stored tone exactly`,
    `- Match the reference snippet rhythm — not the words, the cadence`,
  ].filter((l) => l !== undefined).join("\n");

  const lines: string[] = [
    `Generate a ${templateKey} page matching the stored style profile exactly.`,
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
  lines.push(`{\n  "title": "Page title",\n  "slug": "url-slug",\n  "content": "Full Gutenberg block HTML as one string",\n  "metaDescription": "140-155 characters",\n  "excerpt": "Max 300 characters",\n  "suggestedCategories": ["category"],\n  "suggestedTags": ["tag1", "tag2"],\n  "estimatedReadingTime": 5,\n  "wordCount": 1000${productExtra}\n}`);

  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-5"),
    system: systemLines,
    prompt: lines.join("\n"),
    maxTokens: 8000,
  });

  const clean = text.replace(/^```(?:json)?\n?|\n?```$/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Geen JSON gevonden in style-profile response`);

  return JSON.parse(jsonMatch[0]) as GeneratedContent;
}

// ─── VALIDATE ─────────────────────────────────────────────────────────────────

export function validateGeneratedContent(
  content: GeneratedContent,
  profile: StyleProfile,
  briefing: ContentBriefing
): import("./types").ContentValidationResult {
  const issues: import("./types").ContentValidationIssue[] = [];
  const templateKey = contentTypeToTemplateKey(briefing.type);
  const template = profile.data.page_type_templates[templateKey];
  const forbidden = profile.data.forbidden_patterns_structured;
  const html = content.content.toLowerCase();
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  // 1. FAQ constraint
  if (template?.faq_allowed === false) {
    const hasFaq =
      html.includes("<h2") && (html.includes("veelgestelde") || html.includes("faq") || html.includes("frequently")) ||
      html.includes('"@type":"faqpage"') ||
      html.includes("<!-- wp:heading") && text.includes("faq");
    if (hasFaq) {
      issues.push({ rule: "faq_not_allowed", severity: "error", detail: `FAQ section present but faq_allowed=false for ${templateKey}` });
    }
  }

  // 2. Schema constraint
  if (template?.schema_allowed === false) {
    if (html.includes("application/ld+json") || html.includes("@type")) {
      issues.push({ rule: "schema_not_allowed", severity: "error", detail: `Schema markup present but schema_allowed=false for ${templateKey}` });
    }
  }

  // 3. CTA constraint
  if (template?.cta_allowed === false) {
    if (html.includes("wp-block-button") || html.includes("<a ") && (text.includes("neem contact") || text.includes("vraag aan") || text.includes("boek nu"))) {
      issues.push({ rule: "cta_not_allowed", severity: "warning", detail: `CTA element detected but cta_allowed=false for ${templateKey}` });
    }
  }

  // 4. Forbidden words
  if (forbidden?.forbidden_words?.length) {
    for (const word of forbidden.forbidden_words) {
      if (word && text.includes(word.toLowerCase())) {
        issues.push({ rule: "forbidden_word", severity: "warning", detail: `Forbidden word used: "${word}"` });
      }
    }
  }

  // 5. Forbidden phrases
  if (forbidden?.forbidden_phrases?.length) {
    for (const phrase of forbidden.forbidden_phrases) {
      if (phrase && text.includes(phrase.toLowerCase())) {
        issues.push({ rule: "forbidden_phrase", severity: "error", detail: `Forbidden phrase used: "${phrase}"` });
      }
    }
  }

  // 6. Forbidden generic marketing phrases
  if (forbidden?.forbidden_generic_marketing_phrases?.length) {
    for (const phrase of forbidden.forbidden_generic_marketing_phrases) {
      if (phrase && text.includes(phrase.toLowerCase())) {
        issues.push({ rule: "generic_phrase", severity: "warning", detail: `Generic marketing phrase used: "${phrase}"` });
      }
    }
  }

  // 7. Inline styles (if disallowed)
  if (profile.data.wordpress_implementation_rules.forbid_inline_styles) {
    if (html.includes("style=\"") || html.includes("style='")) {
      issues.push({ rule: "inline_style", severity: "warning", detail: "Inline styles used but forbid_inline_styles=true" });
    }
  }

  // 8. H1 tag
  if (html.includes("<h1")) {
    issues.push({ rule: "h1_forbidden", severity: "error", detail: "<h1> tag found in content — forbidden in WordPress context" });
  }

  // 9. Generic AI clichés
  const aiCliches = [
    "in het huidige digitale landschap",
    "in today's digital landscape",
    "het is belangrijk om te onthouden",
    "laten we eens kijken naar",
    "als we kijken naar",
    "in een wereld waar",
  ];
  for (const cliche of aiCliches) {
    if (text.includes(cliche)) {
      issues.push({ rule: "ai_cliche", severity: "warning", detail: `AI cliché detected: "${cliche}"` });
    }
  }

  const errors = issues.filter((i) => i.severity === "error");
  return { passed: errors.length === 0, issues };
}

// ─── RETRY WRAPPER (HIR-2) ───────────────────────────────────────────────────
/**
 * Generate with closed-loop validation. If validation finds errors
 * (severity=error), regenerate with the issue list injected as feedback.
 *
 * Warnings do not trigger a retry — they are reported but accepted.
 * Errors are treated as hard-stops that must be fixed.
 *
 * Max attempts is configurable (default 2) to bound cost.
 */
export async function generateFromStyleProfileWithRetry(
  profile: StyleProfile,
  briefing: ContentBriefing,
  brand: BrandProfile,
  options: { maxAttempts?: number } = {}
): Promise<{
  content: GeneratedContent;
  validation: ContentValidationResult;
  attempts: number;
  attemptHistory: Array<{ validation: ContentValidationResult }>;
}> {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 2);
  const attemptHistory: Array<{ validation: ContentValidationResult }> = [];

  let lastContent: GeneratedContent | null = null;
  let lastValidation: ContentValidationResult | null = null;
  let previousErrors: string[] = [];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const content = await generateFromStyleProfile(
      profile,
      // On retry, stuff the previous errors into additionalInstructions so
      // the next attempt explicitly knows what to avoid. This is the
      // feedback-loop mechanism HIR-2 describes.
      attempt === 1
        ? briefing
        : {
            ...briefing,
            additionalInstructions: [
              briefing.additionalInstructions ?? "",
              ``,
              `PREVIOUS ATTEMPT FAILED VALIDATION. Fix these issues in this retry:`,
              ...previousErrors.map((e) => `- ${e}`),
              ``,
              `Regenerate the entire content addressing every issue above.`,
            ].filter(Boolean).join("\n"),
          },
      brand
    );

    const validation = validateGeneratedContent(content, profile, briefing);
    attemptHistory.push({ validation });

    lastContent = content;
    lastValidation = validation;

    if (validation.passed) {
      return { content, validation, attempts: attempt, attemptHistory };
    }

    // Collect error details for the next retry's feedback
    previousErrors = validation.issues
      .filter((i) => i.severity === "error")
      .map((i) => `[${i.rule}] ${i.detail}`);

    // If no errors (only warnings), we're done even if passed=false edge-case
    if (previousErrors.length === 0) {
      return { content, validation, attempts: attempt, attemptHistory };
    }
  }

  // Max attempts reached — return the last attempt with its validation state
  return {
    content: lastContent!,
    validation: lastValidation!,
    attempts: maxAttempts,
    attemptHistory,
  };
}
