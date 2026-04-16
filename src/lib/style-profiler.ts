import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import {
  BrandProfile,
  ContentBriefing,
  GeneratedContent,
  StyleProfile,
  StyleProfileData,
  VisualStyleProfile,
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
  faq_behavior: "",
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

const PROFILE_JSON_SCHEMA = `{
  "customer_profile_meta": {
    "profile_version": "2.0",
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
      "cta_tone": "",
      "emotional_tone": "",
      "editorial_vs_commercial": "",
      "brand_positioning": ""
    },
    "content_rhythm": {
      "intro_length": "",
      "paragraph_density": "",
      "heading_density": "",
      "faq_usage": "",
      "internal_linking_style": ""
    },
    "layout_behavior": {
      "overall_style": "",
      "cta_position_tendency": "",
      "ending_tendency": "",
      "trust_section_tendency": ""
    }
  },
  "page_type_templates": {
    "blog_post": {
      "exists": false, "content_mode": "editorial",
      "section_order": [], "heading_pattern": "",
      "intro_behavior": "", "section_length": "medium",
      "image_behavior": "low", "preferred_blocks": [],
      "cta_behavior": "", "faq_behavior": "",
      "schema_behavior": "", "ending_behavior": "",
      "internal_link_behavior": "",
      "forbidden_behaviors": [], "notes": []
    },
    "service_page": {
      "exists": false, "content_mode": "commercial",
      "section_order": [], "heading_pattern": "",
      "intro_behavior": "", "section_length": "medium",
      "image_behavior": "medium", "preferred_blocks": [],
      "cta_behavior": "", "faq_behavior": "",
      "schema_behavior": "", "ending_behavior": "",
      "internal_link_behavior": "",
      "forbidden_behaviors": [], "notes": []
    },
    "location_page": {
      "exists": false, "content_mode": "hybrid",
      "section_order": [], "heading_pattern": "",
      "intro_behavior": "", "section_length": "medium",
      "image_behavior": "low", "preferred_blocks": [],
      "cta_behavior": "", "faq_behavior": "",
      "schema_behavior": "", "ending_behavior": "",
      "internal_link_behavior": "",
      "forbidden_behaviors": [], "notes": []
    },
    "landing_page": {
      "exists": false, "content_mode": "commercial",
      "section_order": [], "heading_pattern": "",
      "intro_behavior": "", "section_length": "short",
      "image_behavior": "medium", "preferred_blocks": [],
      "cta_behavior": "", "faq_behavior": "",
      "schema_behavior": "", "ending_behavior": "",
      "internal_link_behavior": "",
      "forbidden_behaviors": [], "notes": []
    },
    "informational_page": {
      "exists": false, "content_mode": "editorial",
      "section_order": [], "heading_pattern": "",
      "intro_behavior": "", "section_length": "medium",
      "image_behavior": "low", "preferred_blocks": [],
      "cta_behavior": "", "faq_behavior": "",
      "schema_behavior": "", "ending_behavior": "",
      "internal_link_behavior": "",
      "forbidden_behaviors": [], "notes": []
    }
  },
  "reusable_section_patterns": {
    "hero_pattern": null, "intro_pattern": null,
    "benefits_pattern": null, "process_pattern": null,
    "faq_pattern": null, "cta_pattern": null,
    "trust_pattern": null, "blog_ending_pattern": null,
    "related_content_pattern": null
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
  "visual_style_profile": {
    "colors": {
      "page_background": "",
      "section_background_light": "",
      "section_background_dark": "",
      "primary_text": "",
      "secondary_text": "",
      "text_on_dark": "",
      "primary_button_bg": "",
      "primary_button_text": "",
      "secondary_button_style": "",
      "accent": "",
      "link_color": "",
      "border_color": ""
    },
    "typography": {
      "heading_font_style": "",
      "body_font_style": "",
      "heading_weight": "",
      "body_weight": "",
      "size_scale": "",
      "line_height": "",
      "heading_letter_spacing": ""
    },
    "layout": {
      "container_max_width": "",
      "content_max_width": "",
      "section_spacing": "",
      "vertical_rhythm": "",
      "content_padding": ""
    },
    "buttons": {
      "border_radius": "",
      "padding_style": "",
      "primary_style": "",
      "secondary_style": "",
      "text_transform": ""
    },
    "sections": {
      "hero_style": "",
      "cta_section_style": "",
      "alternating_backgrounds": false,
      "card_style": "",
      "separator_style": ""
    },
    "visual_identity": ""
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
    "must_not_invent_layouts": true,
    "must_apply_visual_style_in_preview": true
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
  const systemPrompt = `You are a senior WordPress implementation engineer, Gutenberg block specialist, SEO content architect, and visual design extractor.

Your task: analyze the provided website HTML/content and return a complete style profile with BOTH content structure AND visual design tokens.

CRITICAL RULES:
1. Analyze SITE-WIDE rules first (tone, CTA, trust elements)
2. Analyze each PAGE TYPE separately — blog_post must NOT inherit service_page structure
3. Extract VISUAL DESIGN TOKENS: actual colors, typography style, layout dimensions, button styles
4. Only use classes and blocks you actually observe in the HTML — never hallucinate
5. For colors: extract from CSS variables, inline styles, class names, or infer from patterns
6. Forbidden patterns = what this site never does (e.g., no FAQ on blogs, no inline styles)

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

OUTPUT: Return ONLY a valid JSON object. No markdown, no explanation, no backticks.

${PROFILE_JSON_SCHEMA}`;

  const userPrompt = `Website URL: ${brand.websiteUrl}\nBusiness: ${brand.name}\nBrand primary color: ${brand.style.primaryColor}\n\nWEBSITE CONTENT TO ANALYZE:\n${websiteContent.slice(0, 40000)}`;

  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-5"),
    system: systemPrompt,
    prompt: userPrompt,
    maxTokens: 7000,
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

  // Fall back to defaults for missing visual profile keys
  if (!parsed.visual_style_profile) {
    parsed.visual_style_profile = DEFAULT_VISUAL;
  } else {
    // Ensure all color keys exist
    parsed.visual_style_profile.colors = {
      ...DEFAULT_VISUAL.colors,
      ...parsed.visual_style_profile.colors,
    };
    parsed.visual_style_profile.typography = {
      ...DEFAULT_VISUAL.typography,
      ...parsed.visual_style_profile.typography,
    };
    parsed.visual_style_profile.layout = {
      ...DEFAULT_VISUAL.layout,
      ...parsed.visual_style_profile.layout,
    };
    parsed.visual_style_profile.buttons = {
      ...DEFAULT_VISUAL.buttons,
      ...parsed.visual_style_profile.buttons,
    };
    parsed.visual_style_profile.sections = {
      ...DEFAULT_VISUAL.sections,
      ...parsed.visual_style_profile.sections,
    };
  }

  // Always overlay known brand color as primary button bg if not explicitly set
  if (
    !parsed.visual_style_profile.colors.primary_button_bg ||
    parsed.visual_style_profile.colors.primary_button_bg === ""
  ) {
    parsed.visual_style_profile.colors.primary_button_bg = brand.style.primaryColor;
    parsed.visual_style_profile.colors.accent = brand.style.primaryColor;
    parsed.visual_style_profile.colors.link_color = brand.style.primaryColor;
  }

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
  const visual = profile.data.visual_style_profile ?? DEFAULT_VISUAL;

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
    `- Paragraph density: ${rhythm.paragraph_density}`,
    `- Heading density: ${rhythm.heading_density}`,
    `- FAQ usage: ${rhythm.faq_usage}`,
    ``,
    `PAGE TYPE: ${templateKey}`,
    `Content mode: ${template.content_mode ?? "editorial"}`,
    `Section order: ${template.section_order.join(" → ") || "(not defined)"}`,
    `Heading pattern: ${template.heading_pattern ?? "H2 for sections, H3 for subsections"}`,
    `Intro behavior: ${template.intro_behavior ?? "medium"}`,
    `Section length: ${template.section_length ?? "medium"}`,
    `CTA: ${template.cta_behavior || "subtle at end"}`,
    `FAQ: ${template.faq_behavior || "none"}`,
    `Ending: ${template.ending_behavior || "CTA"}`,
    ...(template.forbidden_behaviors?.length
      ? [`Forbidden for this page type:\n${template.forbidden_behaviors.map((b) => `  - ${b}`).join("\n")}`]
      : []),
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
  ].filter(Boolean).join("\n");

  const lines: string[] = [
    `Generate a ${briefing.type} page matching the stored style profile exactly.`,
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
