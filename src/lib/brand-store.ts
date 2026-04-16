import { Redis } from "@upstash/redis";
import { BrandProfile } from "./types";

// Supports both naming conventions:
// - UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN (new)
// - KV_REST_API_URL / KV_REST_API_TOKEN (from old @vercel/kv integration)
const redis = new Redis({
  url: (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)!,
  token: (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)!,
});

const PREFIX = "brand:";

export async function getAllBrands(): Promise<BrandProfile[]> {
  const keys = await redis.keys(`${PREFIX}*`);
  if (keys.length === 0) return [];
  const brands = await Promise.all(
    keys.map((key) => redis.get<BrandProfile>(key))
  );
  return (brands.filter(Boolean) as BrandProfile[]).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export async function getBrand(id: string): Promise<BrandProfile | null> {
  return redis.get<BrandProfile>(`${PREFIX}${id}`);
}

export async function saveBrand(brand: BrandProfile): Promise<void> {
  brand.updatedAt = new Date().toISOString();
  await redis.set(`${PREFIX}${brand.id}`, brand);
}

export async function deleteBrand(id: string): Promise<void> {
  await redis.del(`${PREFIX}${id}`);
}

export async function brandExists(id: string): Promise<boolean> {
  const brand = await redis.get(`${PREFIX}${id}`);
  return brand !== null;
}
