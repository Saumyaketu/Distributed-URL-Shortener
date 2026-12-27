import { getRedisClient, isRedisConnected } from "../config/redis.js";
import { encodeBase62 } from "../utils/base62.js";
import Counter from "../models/Counter.js";
import {
  kgsReplenishRunsTotal,
  kgsKeysGeneratedTotal,
} from "../observability/metrics.js";
import { withSpan } from "../observability/tracer.js";
import logger from "../observability/logger.js";

const KEY_POOL_KEY = "key_pool:available";
const RANGE_COUNTER_KEY = "key_pool:range_counter";

export const DEFAULT_BATCH_SIZE = 5000;
export const DEFAULT_LOW_WATERMARK = 2000;

let isMigrated = false;

const ensureCounterInitialized = async () => {
  if (isMigrated) return;

  try {
    const existing = await Counter.findOne({ key: RANGE_COUNTER_KEY });
    if (!existing) {
      let startingValue = 0;

      // Check Redis counter if connected
      if (isRedisConnected()) {
        try {
          const client = getRedisClient();
          const redisVal = await client.get(RANGE_COUNTER_KEY);
          if (redisVal) {
            const parsed = parseInt(redisVal, 10);
            if (!isNaN(parsed) && parsed > startingValue) {
              startingValue = parsed;
            }
          }
        } catch (redisErr) {
          logger.warn(
            { event: "kgs_redis_counter_read_failed", err: redisErr },
            "Could not read Redis counter during initialization",
          );
        }
      }

      if (startingValue > 0) {
        await Counter.findOneAndUpdate(
          { key: RANGE_COUNTER_KEY },
          { $setOnInsert: { value: startingValue } },
          { upsert: true }
        );
        logger.info(
          { event: "kgs_counter_migrated", startingValue },
          `Migrated range counter to MongoDB Counter model at ${startingValue}`,
        );
      }
    }
    isMigrated = true;
  } catch (err) {
    logger.error({ event: "kgs_counter_init_error", err }, "Error checking counter initialization");
  }
};


export const allocateRangeBlock = async (blockSize = DEFAULT_BATCH_SIZE) => {
  return withSpan("kgs.allocate_range_block", { "kgs.block_size": blockSize }, async (span) => {
    await ensureCounterInitialized();

    try {
      const doc = await Counter.findOneAndUpdate(
        { key: RANGE_COUNTER_KEY },
        { $inc: { value: blockSize } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );

      const endId = typeof doc.value === "number" ? doc.value : parseInt(doc.value, 10);
      const startId = endId - blockSize + 1;
      span.setAttribute("kgs.start_id", startId);
      span.setAttribute("kgs.end_id", endId);
      return { startId, endId };
    } catch (error) {
      logger.error({ event: "kgs_range_allocation_failed", blockSize, err: error }, "MongoDB range allocation failed");
      throw new Error("Failed to allocate ID range block");
    }
  });
};


export const generateKeysForRange = (startId, endId) => {
  const keys = [];
  for (let id = startId; id <= endId; id++) {
    keys.push(encodeBase62(id));
  }
  return keys;
};


export const replenishKeyPool = async ({
  lowWatermark = DEFAULT_LOW_WATERMARK,
  batchSize = DEFAULT_BATCH_SIZE,
} = {}) => {
  return withSpan(
    "kgs.replenish_key_pool",
    { "kgs.low_watermark": lowWatermark, "kgs.batch_size": batchSize },
    async (span) => {
      if (!isRedisConnected()) {
        kgsReplenishRunsTotal.inc({ status: "redis_offline" });
        span.setAttribute("kgs.status", "redis_offline");
        logger.warn({ event: "kgs_replenish_skipped_redis_offline" }, "Cannot replenish Redis key pool: Redis not connected");
        return { replenished: false, generatedCount: 0, currentPoolSize: 0 };
      }

      try {
        const client = getRedisClient();
        const currentPoolSize = await client.lLen(KEY_POOL_KEY);
        span.setAttribute("kgs.pool_size_before", currentPoolSize);

        if (currentPoolSize >= lowWatermark) {
          kgsReplenishRunsTotal.inc({ status: "skipped" });
          span.setAttribute("kgs.status", "skipped");
          return { replenished: false, generatedCount: 0, currentPoolSize };
        }

        logger.info(
          { event: "kgs_pool_replenishing", currentPoolSize, lowWatermark, batchSize },
          `Key pool below watermark (${currentPoolSize} < ${lowWatermark}); replenishing ${batchSize} keys`,
        );

        const { startId, endId } = await allocateRangeBlock(batchSize);
        const keys = generateKeysForRange(startId, endId);

        // Push keys in chunks to avoid blowing Redis argument buffer limits
        const CHUNK_SIZE = 1000;
        for (let i = 0; i < keys.length; i += CHUNK_SIZE) {
          const chunk = keys.slice(i, i + CHUNK_SIZE);
          await client.rPush(KEY_POOL_KEY, chunk);
        }

        const newPoolSize = await client.lLen(KEY_POOL_KEY);
        kgsReplenishRunsTotal.inc({ status: "replenished" });
        kgsKeysGeneratedTotal.inc(keys.length);
        span.setAttribute("kgs.status", "replenished");
        span.setAttribute("kgs.pool_size_after", newPoolSize);
        logger.info(
          { event: "kgs_pool_replenished", generatedCount: keys.length, newPoolSize },
          `Key pool replenished. New pool size: ${newPoolSize}`,
        );

        return {
          replenished: true,
          generatedCount: keys.length,
          currentPoolSize: newPoolSize,
        };
      } catch (error) {
        kgsReplenishRunsTotal.inc({ status: "error" });
        span.setAttribute("kgs.status", "error");
        logger.error({ event: "kgs_replenish_failed", err: error }, "Error replenishing key pool");
        return { replenished: false, generatedCount: 0, currentPoolSize: 0 };
      }
    },
  );
};


export const getKeyPoolLength = async () => {
  if (!isRedisConnected()) return 0;
  try {
    const client = getRedisClient();
    return await client.lLen(KEY_POOL_KEY);
  } catch (error) {
    logger.error({ event: "kgs_pool_length_failed", err: error }, "Failed to read key pool length");
    return 0;
  }
};


export const popKeysFromRedis = async (count = 1) => {
  if (!isRedisConnected()) return [];

  try {
    const client = getRedisClient();
    if (count <= 1) {
      const key = await client.lPop(KEY_POOL_KEY);
      return key ? [key] : [];
    }

    let popped;
    if (typeof client.lPopCount === "function") {
      popped = await client.lPopCount(KEY_POOL_KEY, count);
    } else {
      popped = await client.lPop(KEY_POOL_KEY, count);
    }

    if (!popped) return [];
    return Array.isArray(popped) ? popped : [popped];
  } catch (error) {
    logger.error({ event: "kgs_pop_keys_failed", count, err: error }, "Error popping keys from Redis pool");
    return [];
  }
};
