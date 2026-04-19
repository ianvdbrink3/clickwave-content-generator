import { BrandProfile, GeneratedContent, WpPublishResult } from "./types";
import { renderContent } from "./renderer";

function getAuthHeader(brand: BrandProfile): string {
  const credentials = Buffer.from(
    `${brand.wp.username}:${brand.wp.applicationPassword}`
  ).toString("base64");
  return `Basic ${credentials}`;
}

export async function testConnection(
  brand: BrandProfile
): Promise<{ ok: boolean; error?: string; userName?: string }> {
  try {
    const res = await fetch(`${brand.wp.apiUrl}/users/me`, {
      headers: { Authorization: getAuthHeader(brand) },
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return {
        ok: false,
        error: `HTTP ${res.status}: ${(body as any).message || res.statusText}`,
      };
    }

    const user = await res.json();
    return { ok: true, userName: user.name };
  } catch (error: any) {
    return { ok: false, error: error.message };
  }
}

export async function publishToWordPress(
  brand: BrandProfile,
  content: GeneratedContent,
  type: "post" | "page" | "product" = "post"
): Promise<WpPublishResult> {
  // Pick WP REST endpoint based on post type. For product we still hit the
  // standard WP pages endpoint in v1 — WooCommerce's own /wc/v3/products
  // endpoint has a different schema that's out of scope for Fase 1.
  const endpointPath =
    type === "post" ? "posts" :
    type === "page" ? "pages" :
    "posts"; // product falls back to post for now
  const endpoint = `${brand.wp.apiUrl}/${endpointPath}`;

  // ─── Fase 1: Render content according to brand's content mode ──────────
  // The LLM generates Gutenberg HTML; renderer.ts converts to the target
  // format. For Elementor mode, we also get extra post_meta to include.
  const rendered = renderContent(content.content, brand);

  const body: Record<string, any> = {
    title: content.title,
    slug: content.slug,
    content: rendered.content,
    excerpt: content.excerpt,
    status: brand.wp.defaultPostStatus,
  };

  if (brand.wp.defaultCategory && type === "post") {
    body.categories = [brand.wp.defaultCategory];
  }
  if (brand.wp.defaultAuthor) {
    body.author = brand.wp.defaultAuthor;
  }

  // ─── Post meta ─────────────────────────────────────────────────────────
  // We collect meta values from three sources:
  //   1. SEO plugin (Yoast / RankMath) — meta description + focus keyword
  //   2. Elementor mode — _elementor_data + _elementor_edit_mode
  //   3. Brand-configured defaults (future)
  //
  // Note: WP REST API only accepts meta keys that are registered via
  // register_post_meta() with show_in_rest=true. Yoast and RankMath plugins
  // register their own keys. For Elementor meta to work, the Clickwave
  // Bridge plugin (Fase 2) must register those keys — without the plugin,
  // the elementor meta is silently ignored by WP. That's okay: the classic
  // HTML fallback content is still present, so the post remains viewable.
  const meta: Record<string, any> = {};

  if (content.metaDescription) {
    if (brand.wp.seoPlugin === "yoast") {
      meta._yoast_wpseo_metadesc = content.metaDescription;
      meta._yoast_wpseo_focuskw = content.suggestedTags?.[0] || "";
    } else if (brand.wp.seoPlugin === "rankmath") {
      meta.rank_math_description = content.metaDescription;
      meta.rank_math_focus_keyword = content.suggestedTags?.[0] || "";
    }
  }

  if (rendered.meta?.elementorData) {
    meta._elementor_data = rendered.meta.elementorData;
    meta._elementor_edit_mode = rendered.meta.elementorEditMode ?? "builder";
    // Elementor also needs a template type hint. "wp-page" is generic enough
    // to work for both pages and posts; Elementor Pro themes sometimes use
    // "wp-post" but we keep it simple here.
    meta._elementor_template_type = type === "page" ? "wp-page" : "wp-post";
  }

  if (Object.keys(meta).length > 0) {
    body.meta = meta;
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: getAuthHeader(brand),
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      return {
        success: false,
        error: `WordPress API error ${res.status}: ${(errorBody as any).message || res.statusText}`,
      };
    }

    const result = await res.json();
    return {
      success: true,
      postId: result.id,
      postUrl: result.link,
      editUrl: `${brand.websiteUrl.replace(/\/$/, "")}/wp-admin/post.php?post=${result.id}&action=edit`,
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getCategories(
  brand: BrandProfile
): Promise<{ id: number; name: string; slug: string }[]> {
  try {
    const res = await fetch(
      `${brand.wp.apiUrl}/categories?per_page=100&hide_empty=false`,
      { headers: { Authorization: getAuthHeader(brand) } }
    );
    if (!res.ok) return [];
    const cats = await res.json();
    return cats.map((c: any) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    }));
  } catch {
    return [];
  }
}

export async function getRecentPosts(
  brand: BrandProfile,
  count: number = 5
): Promise<{ id: number; title: string; link: string; content: string }[]> {
  try {
    const res = await fetch(
      `${brand.wp.apiUrl}/posts?per_page=${count}&_embed`,
      { headers: { Authorization: getAuthHeader(brand) } }
    );
    if (!res.ok) return [];
    const posts = await res.json();
    return posts.map((p: any) => ({
      id: p.id,
      title: p.title?.rendered || "",
      link: p.link || "",
      content: (p.content?.rendered || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    }));
  } catch {
    return [];
  }
}
