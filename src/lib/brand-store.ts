import { kv } from "@vercel/kv";
import { BrandProfile } from "./types";

const PREFIX = "brand:";

export async function getAllBrands(): Promise<BrandProfile[]> {
  const keys = await kv.keys(`${PREFIX}*`);
  if (keys.length === 0) return [];
  const brands = await Promise.all(
    keys.map((key) => kv.get<BrandProfile>(key))
  );
  return (brands.filter(Boolean) as BrandProfile[]).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export async function getBrand(id: string): Promise<BrandProfile | null> {
  return kv.get<BrandProfile>(`${PREFIX}${id}`);
}

export async function saveBrand(brand: BrandProfile): Promise<void> {
  brand.updatedAt = new Date().toISOString();
  await kv.set(`${PREFIX}${brand.id}`, brand);
}

export async function deleteBrand(id: string): Promise<void> {
  await kv.del(`${PREFIX}${id}`);
}

export async function brandExists(id: string): Promise<boolean> {
  const brand = await kv.get(`${PREFIX}${id}`);
  return brand !== null;
}
