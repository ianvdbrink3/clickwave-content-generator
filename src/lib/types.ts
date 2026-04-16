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

// ─── Style Profile System ────────────────────────────────────────────────────

export interface StyleProfilePageTypeTemplate {
  exists: boolean;
  section_order: string[];
  preferred_blocks: string[];
  cta_behavior: string;
  faq_behavior: string;
  intro_behavior: string;
  ending_behavior: string;
  notes: string[];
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
    };
    content_rhythm: {
      intro_length: string;
      paragraph_density: string;
      heading_density: string;
      faq_usage: string;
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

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
