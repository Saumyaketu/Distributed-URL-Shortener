import { getRedisClient, isRedisConnected } from "../config/redis.js";
import { rateLimitDecisionsTotal } from "../observability/metrics.js";
import logger from "../observability/logger.js";

// In-memory fallback rate limiter for when Redis is offline
const memoryStore = new Map();

// Periodic cleanup every 5 minutes to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of memoryStore.entries()) {
    if (data.expiresAt < now) {
      memoryStore.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

const handleRateLimitInMemory = (key, prefix, windowInSeconds, maxRequests, res, next) => {
  try {
    const now = Date.now();
    const entry = memoryStore.get(key);

    if (!entry || entry.expiresAt < now) {
      memoryStore.set(key, { count: 1, expiresAt: now + windowInSeconds * 1000 });
      res.setHeader("X-RateLimit-Limit", maxRequests);
      res.setHeader("X-RateLimit-Remaining", maxRequests - 1);
      rateLimitDecisionsTotal.inc({ limiter: prefix, store: "memory", decision: "allowed" });
      return next();
    }

    if (entry.count >= maxRequests) {
      res.setHeader("X-RateLimit-Limit", maxRequests);
      res.setHeader("X-RateLimit-Remaining", 0);
      rateLimitDecisionsTotal.inc({ limiter: prefix, store: "memory", decision: "blocked" });
      return res.status(429).json({
        success: false,
        message: "Too many requests.",
        remainingRequests: 0,
      });
    }

    entry.count += 1;
    res.setHeader("X-RateLimit-Limit", maxRequests);
    res.setHeader("X-RateLimit-Remaining", maxRequests - entry.count);
    rateLimitDecisionsTotal.inc({ limiter: prefix, store: "memory", decision: "allowed" });
    return next();
  } catch (err) {
    rateLimitDecisionsTotal.inc({ limiter: prefix, store: "memory", decision: "error" });
    logger.error({ event: "rate_limit_memory_error", err }, "In-memory rate limiter error");
    next();
  }
};

export const createRateLimiter = ({ windowInSeconds, maxRequests, prefix }) => {
  return async (req, res, next) => {
    try {
      const ip = req.ip;
      const key = `rate_limit:${prefix}:${ip}`;

      if (isRedisConnected()) {
        try {
          const client = getRedisClient();
          const current = await client.get(key);

          if (!current) {
            await client.set(key, 1, {
              EX: windowInSeconds,
            });
            res.setHeader("X-RateLimit-Limit", maxRequests);
            res.setHeader("X-RateLimit-Remaining", maxRequests - 1);
            rateLimitDecisionsTotal.inc({ limiter: prefix, store: "redis", decision: "allowed" });
            return next();
          }

          const count = Number(current);

          if (count >= maxRequests) {
            res.setHeader("X-RateLimit-Limit", maxRequests);
            res.setHeader("X-RateLimit-Remaining", 0);
            rateLimitDecisionsTotal.inc({ limiter: prefix, store: "redis", decision: "blocked" });
            return res.status(429).json({
              success: false,
              message: "Too many requests.",
              remainingRequests: 0,
            });
          }

          await client.incr(key);
          res.setHeader("X-RateLimit-Limit", maxRequests);
          res.setHeader("X-RateLimit-Remaining", maxRequests - (count + 1));
          rateLimitDecisionsTotal.inc({ limiter: prefix, store: "redis", decision: "allowed" });
          return next();
        } catch (redisError) {
          logger.warn(
            { event: "rate_limit_redis_fallback", prefix, err: redisError },
            "Redis rate limiter failed. Falling back to in-memory store",
          );
          return handleRateLimitInMemory(key, prefix, windowInSeconds, maxRequests, res, next);
        }
      } else {
        return handleRateLimitInMemory(key, prefix, windowInSeconds, maxRequests, res, next);
      }
    } catch (error) {
      rateLimitDecisionsTotal.inc({ limiter: prefix, store: "unknown", decision: "error" });
      logger.error({ event: "rate_limit_error", prefix, err: error }, "Rate limiter error");
      next();
    }
  };
};

export const authLimiter = createRateLimiter({
  prefix: "auth",
  windowInSeconds: 15 * 60,
  maxRequests: 10,
});

export const createUrlLimiter = createRateLimiter({
  prefix: "url",
  windowInSeconds: 60 * 60,
  maxRequests: 100,
});
