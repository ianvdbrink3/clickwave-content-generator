export interface BrandProfile {
  id: string;
  name: string;
  websiteUrl: string;
  createdAt: string;
  updatedAt: string;

  wp: {
    apiUrl: string;
    username: string;
    applicationPassword: string;
    defaultPostStatus: "draft" | "pending";
    defaultCategory?: number;
    defaultAuthor?: number;
    seoPlugin: "yoast" | "rankmath" | "none";
    useGutenberg: boolean;
  };

  style: {
    primaryColor: string;
    secondaryColor: string;
    accentColor?: string;
    backgroundColor?: string;
    textColor?: string;
    fontHeading?: string;
    fontBody?: string;
    headingStyle?: string;
    buttonStyle?: string;
  };

  tone: {
    formality: "informeel" | "neutraal" | "formeel";
    perspective: "je/jij" | "u" | "wij" | "men";
    doelgroep: string;
    kenmerken: string[];
    merkpersoonlijkheid?: string;
    verbodenWoorden?: string[];
    verplichtWoorden?: string[];
    voorbeeldZinnen?: string[];
    schrijfregels?: string[];
  };

  referenceContent: {
    title: string;
    url: string;
    content: string;
  }[];

  seo: {
    metaDescriptionStyle: string;
    slugStyle: string;
    internalLinkingNotes?: string;
    focusKeywordPlacement?: string;
    defaultFocusRegion?: string;
  };

  contentStructure: {
    introStyle?: string;
    outroStyle?: string;
    preferredCtaText?: string;
    preferredCtaUrl?: string;
    useTableOfContents?: boolean;
    imagePlaceholders?: boolean;
  };

  language?: string;
}

export type ContentType = "blog" | "page" | "product" | "landing" | "faq";

export interface ContentBriefing {
  brandId: string;
  type: ContentType;
  topic: string;
  title?: string;
  keywords?: string[];
  secondaryKeywords?: string[];
  targetLength: "kort" | "middel" | "lang" | "uitgebreid";
  additionalInstructions?: string;
  competitors?: string[];
  internalLinksToInclude?: string[];
  productAttributes?: { name: string; value: string }[];
  productPrice?: string;
}

export interface GeneratedContent {
  title: string;
  slug: string;
  content: string;
  metaDescription: string;
  excerpt: string;
  suggestedCategories: string[];
  suggestedTags: string[];
  estimatedReadingTime: number;
  wordCount: number;
  keywordDensity?: Record<string, number>;
  shortDescription?: string;
  productAttributes?: { name: string; value: string }[];
}

export interface WpPublishResult {
  success: boolean;
  postId?: number;
  postUrl?: string;
  editUrl?: string;
  error?: string;
}

export interface SavedContent {
  id: string;
  brandId: string;
  briefing: ContentBriefing;
  content: GeneratedContent;
  wpResult?: WpPublishResult;
  createdAt: string;
}

// ─── Style Profile System ──────────────────────────────────────────────────

export interface StyleProfilePageTypeTemplate {
  exists: boolean;
  content_mode?: "editorial" | "commercial" | "hybrid" | string;
  section_order: string[];
  heading_pattern?: string;
  intro_behavior?: string;
  section_length?: "short" | "medium" | "long" | string;
  image_behavior?: "low" | "medium" | "high" | string;
  preferred_blocks: string[];
  cta_behavior: string;
  faq_behavior: string;
  schema_behavior?: string;
  ending_behavior: string;
  internal_link_behavior?: string;
  forbidden_behaviors?: string[];
  notes: string[];
}

export interface VisualStyleProfile {
  colors: {
    page_background: string;
    section_background_light: string;
    section_background_dark: string;
    primary_text: string;
    secondary_text: string;
    text_on_dark: string;
    primary_button_bg: string;
    primary_button_text: string;
    secondary_button_style: string;
    accent: string;
    link_color: string;
    border_color: string;
  };
  typography: {
    heading_font_style: "serif" | "sans" | "modern" | "minimal" | string;
    body_font_style: "serif" | "sans" | "modern" | "minimal" | string;
    heading_weight: "light" | "regular" | "semibold" | "bold" | "extrabold" | string;
    body_weight: "light" | "regular" | "medium" | string;
    size_scale: "small" | "medium" | "large" | string;
    line_height: "tight" | "normal" | "relaxed" | string;
    heading_letter_spacing: "tight" | "normal" | "wide" | string;
  };
  layout: {
    container_max_width: string;
    content_max_width: string;
    section_spacing: "tight" | "medium" | "loose" | string;
    vertical_rhythm: "tight" | "medium" | "loose" | string;
    content_padding: string;
  };
  buttons: {
    border_radius: "sharp" | "rounded" | "pill" | string;
    padding_style: "compact" | "normal" | "spacious" | string;
    primary_style: string;
    secondary_style: string;
    text_transform: "none" | "uppercase" | "capitalize" | string;
  };
  sections: {
    hero_style: "image" | "dark" | "light" | "minimal" | "gradient" | string;
    cta_section_style: "dark" | "light" | "inverted" | "brand" | string;
    alternating_backgrounds: boolean;
    card_style: "flat" | "shadowed" | "bordered" | "none" | string;
    separator_style: "none" | "line" | "space" | "decorative" | string;
  };
  visual_identity: "minimal" | "luxury" | "editorial" | "technical" | "bold" | "soft" | "professional" | string;
  css_custom_properties?: Record<string, string>;
}

export interface StyleProfileData {
  customer_profile_meta: {
    profile_version: string;
    mode: string;
    site_url: string;
    site_type: string;
    analysis_confidence: string;
    notes: string[];
  };
  site_wide_style_rules: {
    tone_of_voice: {
      style: string;
      sentence_length: string;
      formality: string;
      cta_tone: string;
      emotional_tone?: string;
      editorial_vs_commercial?: string;
      brand_positioning?: string;
    };
    content_rhythm: {
      intro_length: string;
      paragraph_density: string;
      heading_density: string;
      faq_usage: string;
      internal_linking_style?: string;
    };
    layout_behavior: {
      overall_style: string;
      cta_position_tendency: string;
      ending_tendency: string;
      trust_section_tendency: string;
    };
  };
  page_type_templates: {
    blog_post: StyleProfilePageTypeTemplate;
    service_page: StyleProfilePageTypeTemplate;
    location_page: StyleProfilePageTypeTemplate;
    landing_page: StyleProfilePageTypeTemplate;
    informational_page: StyleProfilePageTypeTemplate;
    [key: string]: StyleProfilePageTypeTemplate;
  };
  reusable_section_patterns: {
    hero_pattern: string | null;
    intro_pattern: string | null;
    benefits_pattern: string | null;
    process_pattern: string | null;
    faq_pattern: string | null;
    cta_pattern: string | null;
    trust_pattern: string | null;
    blog_ending_pattern: string | null;
    related_content_pattern?: string | null;
  };
  wordpress_implementation_rules: {
    uses_gutenberg: boolean;
    allowed_block_types: string[];
    common_block_nesting_patterns: string[];
    allowed_css_classes: string[];
    allowed_wrapper_patterns: string[];
    forbid_new_classes: boolean;
    forbid_inline_styles: boolean;
    allowed_custom_blocks: string[];
  };
  visual_style_profile: VisualStyleProfile;
  seo_content_rules: {
    blog_style: string;
    service_page_style: string;
    location_page_style: string;
    internal_linking_style: string;
    keyword_usage_tendency: string;
    search_intent_alignment_style: string;
  };
  forbidden_patterns: string[];
  generation_guardrails: {
    must_match_existing_structure: boolean;
    must_match_page_type_template: boolean;
    must_use_allowed_blocks_only: boolean;
    must_use_allowed_classes_only: boolean;
    must_not_invent_layouts: boolean;
    must_apply_visual_style_in_preview: boolean;
  };
  profile_quality_notes: {
    strong_signals: string[];
    weak_signals: string[];
    missing_inputs: string[];
    recommended_manual_review_points: string[];
  };
}

export interface StyleProfile {
  id: string;
  brandId: string;
  name: string;
  websiteAnalyzed: string;
  createdAt: string;
  data: StyleProfileData;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

export function createEmptyBrand(id: string, name: string, websiteUrl: string): BrandProfile {
  const now = new Date().toISOString();
  return {
    id,
    name,
    websiteUrl,
    createdAt: now,
    updatedAt: now,
    language: "nl",
    wp: {
      apiUrl: `${websiteUrl.replace(/\/$/, "")}/wp-json/wp/v2`,
      username: "",
      applicationPassword: "",
      defaultPostStatus: "draft",
      seoPlugin: "yoast",
      useGutenberg: true,
    },
    style: { primaryColor: "#0070c5", secondaryColor: "#054c84" },
    tone: { formality: "neutraal", perspective: "je/jij", doelgroep: "", kenmerken: [] },
    referenceContent: [],
    seo: {
      metaDescriptionStyle: "Max 155 tekens, begin met actief werkwoord",
      slugStyle: "Kort, geen stopwoorden, max 4 woorden",
    },
    contentStructure: {},
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u00e0-\u00e5]/g, "a")
    .replace(/[\u00e8-\u00eb]/g, "e")
    .replace(/[\u00ec-\u00ef]/g, "i")
    .replace(/[\u00f2-\u00f6]/g, "o")
    .replace(/[\u00f9-\u00fc]/g, "u")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
