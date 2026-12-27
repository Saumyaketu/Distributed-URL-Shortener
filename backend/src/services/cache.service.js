import { getRedisClient, isRedisConnected } from "../config/redis.js";
import logger from "../observability/logger.js";

export const getCachedUrl = async (shortCode) => {
  if (!isRedisConnected()) return null;

  try {
    const client = getRedisClient();
    const data = await client.get(`url:${shortCode}`);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error({ event: "redis_cache_get_failed", shortCode, err: error }, "Redis cache get failed");
    return null;
  }
};

export const cacheUrl = async (shortCode, urlData, ttlSeconds = null) => {
  if (!isRedisConnected()) return;

  const expirationTime = ttlSeconds && ttlSeconds > 0 ? ttlSeconds : 3600;

  try {
    const client = getRedisClient();
    await client.set(`url:${shortCode}`, JSON.stringify(urlData), {
      EX: expirationTime,
    });
  } catch (error) {
    logger.error({ event: "redis_cache_set_failed", shortCode, err: error }, "Redis cache set failed");
  }
};

export const deleteCachedUrl = async (shortCode) => {
  if (!isRedisConnected()) return;

  try {
    const client = getRedisClient();
    await client.del(`url:${shortCode}`);
  } catch (error) {
    logger.error({ event: "redis_cache_del_failed", shortCode, err: error }, "Redis cache delete failed");
  }
};
