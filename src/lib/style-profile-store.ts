import { Redis } from "@upstash/redis";
import { StyleProfile } from "./types";

const redis = new Redis({
  url: (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)!,
  token: (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)!,
});

const PREFIX = "styleprofile:";

function key(brandId: string, id: string) {
  return `${PREFIX}${brandId}:${id}`;
}

export async function saveStyleProfile(profile: StyleProfile): Promise<void> {
  await redis.set(key(profile.brandId, profile.id), profile);
  await redis.zadd(`${PREFIX}list:${profile.brandId}`, {
    score: new Date(profile.createdAt).getTime(),
    member: profile.id,
  });
}

export async function getStyleProfiles(brandId: string): Promise<StyleProfile[]> {
  const ids = await redis.zrange(`${PREFIX}list:${brandId}`, 0, -1, { rev: true });
  if (!ids.length) return [];
  const items = await Promise.all(
    ids.map((id) => redis.get<StyleProfile>(key(brandId, id as string)))
  );
  return items.filter(Boolean) as StyleProfile[];
}

export async function getStyleProfile(
  brandId: string,
  id: string
): Promise<StyleProfile | null> {
  return redis.get<StyleProfile>(key(brandId, id));
}

export async function deleteStyleProfile(brandId: string, id: string): Promise<void> {
  await redis.del(key(brandId, id));
  await redis.zrem(`${PREFIX}list:${brandId}`, id);
}
