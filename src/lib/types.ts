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
