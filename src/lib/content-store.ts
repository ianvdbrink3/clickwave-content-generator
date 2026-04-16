import { Redis } from "@upstash/redis";
import { SavedContent } from "./types";

const redis = new Redis({
  url: (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)!,
  token: (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)!,
});

const PREFIX = "content:";

function key(brandId: string, id: string) {
  return `${PREFIX}${brandId}:${id}`;
}

export async function saveContent(item: SavedContent): Promise<void> {
  await redis.set(key(item.brandId, item.id), item);
  await redis.zadd(`${PREFIX}list:${item.brandId}`, {
    score: new Date(item.createdAt).getTime(),
    member: item.id,
  });
}

export async function getContentHistory(
  brandId: string,
  limit = 20
): Promise<SavedContent[]> {
  const ids = await redis.zrange(`${PREFIX}list:${brandId}`, 0, limit - 1, {
    rev: true,
  });
  if (!ids.length) return [];
  const items = await Promise.all(
    ids.map((id) => redis.get<SavedContent>(key(brandId, id as string)))
  );
  return items.filter(Boolean) as SavedContent[];
}

export async function getContent(
  brandId: string,
  id: string
): Promise<SavedContent | null> {
  return redis.get<SavedContent>(key(brandId, id));
}

export async function deleteContent(
  brandId: string,
  id: string
): Promise<void> {
  await redis.del(key(brandId, id));
  await redis.zrem(`${PREFIX}list:${brandId}`, id);
}
