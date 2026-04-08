import { BrandProfile, GeneratedContent, WpPublishResult } from "./types";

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
  type: "post" | "page" = "post"
): Promise<WpPublishResult> {
  const endpoint = `${brand.wp.apiUrl}/${type === "post" ? "posts" : "pages"}`;

  const body: Record<string, any> = {
    title: content.title,
    slug: content.slug,
    content: content.content,
    excerpt: content.excerpt,
    status: brand.wp.defaultPostStatus,
  };

  if (brand.wp.defaultCategory && type === "post") {
    body.categories = [brand.wp.defaultCategory];
  }
  if (brand.wp.defaultAuthor) {
    body.author = brand.wp.defaultAuthor;
  }

  // SEO meta velden
  if (content.metaDescription) {
    if (brand.wp.seoPlugin === "yoast") {
      body.meta = {
        _yoast_wpseo_metadesc: content.metaDescription,
        _yoast_wpseo_focuskw: content.suggestedTags?.[0] || "",
      };
    } else if (brand.wp.seoPlugin === "rankmath") {
      body.meta = {
        rank_math_description: content.metaDescription,
        rank_math_focus_keyword: content.suggestedTags?.[0] || "",
      };
    }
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
