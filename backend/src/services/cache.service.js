import { getRedisClient, isRedisConnected } from "../config/redis.js";
import { redisCacheOperationsTotal } from "../observability/metrics.js";
import { withSpan } from "../observability/tracer.js";
import logger from "../observability/logger.js";

export const getCachedUrl = async (shortCode) => {
  return withSpan("cache.get_url", { "url.short_code": shortCode }, async (span) => {
    if (!isRedisConnected()) {
      redisCacheOperationsTotal.inc({ operation: "get", result: "skipped" });
      span.setAttribute("cache.result", "skipped");
      return null;
    }

    try {
      const client = getRedisClient();
      const data = await client.get(`url:${shortCode}`);
      if (data) {
        redisCacheOperationsTotal.inc({ operation: "get", result: "hit" });
        span.setAttribute("cache.hit", true);
        return JSON.parse(data);
      }
      redisCacheOperationsTotal.inc({ operation: "get", result: "miss" });
      span.setAttribute("cache.hit", false);
      return null;
    } catch (error) {
      redisCacheOperationsTotal.inc({ operation: "get", result: "error" });
      span.setAttribute("cache.result", "error");
      logger.error({ event: "redis_cache_get_failed", shortCode, err: error }, "Redis cache get failed");
      return null;
    }
  });
};

export const cacheUrl = async (shortCode, urlData, ttlSeconds = null) => {
  return withSpan("cache.set_url", { "url.short_code": shortCode }, async (span) => {
    if (!isRedisConnected()) {
      redisCacheOperationsTotal.inc({ operation: "set", result: "skipped" });
      span.setAttribute("cache.result", "skipped");
      return;
    }

    const expirationTime = ttlSeconds && ttlSeconds > 0 ? ttlSeconds : 3600;
    span.setAttribute("cache.ttl_seconds", expirationTime);

    try {
      const client = getRedisClient();
      await client.set(`url:${shortCode}`, JSON.stringify(urlData), {
        EX: expirationTime,
      });
      redisCacheOperationsTotal.inc({ operation: "set", result: "ok" });
    } catch (error) {
      redisCacheOperationsTotal.inc({ operation: "set", result: "error" });
      logger.error({ event: "redis_cache_set_failed", shortCode, err: error }, "Redis cache set failed");
    }
  });
};

export const deleteCachedUrl = async (shortCode) => {
  if (!isRedisConnected()) {
    redisCacheOperationsTotal.inc({ operation: "del", result: "skipped" });
    return;
  }

  try {
    const client = getRedisClient();
    await client.del(`url:${shortCode}`);
    redisCacheOperationsTotal.inc({ operation: "del", result: "ok" });
  } catch (error) {
    redisCacheOperationsTotal.inc({ operation: "del", result: "error" });
    logger.error({ event: "redis_cache_del_failed", shortCode, err: error }, "Redis cache delete failed");
  }
};
