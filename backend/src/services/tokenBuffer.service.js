import {
  popKeysFromRedis,
  replenishKeyPool,
  allocateRangeBlock,
  generateKeysForRange,
} from "./kgs.service.js";
import {
  tokenBufferRefillsTotal,
  tokenBufferEmergencyFallbacksTotal,
} from "../observability/metrics.js";
import { withSpan } from "../observability/tracer.js";
import logger from "../observability/logger.js";

const LOCAL_MIN_WATERMARK = 50;
const LOCAL_REFILL_BATCH = 200;
const EMERGENCY_BLOCK_SIZE = 50;

let buffer = [];
let refillPromise = null;

// Helper Functions
const refillLocalBuffer = async (count = LOCAL_REFILL_BATCH) => {
  try {
    let keys = await popKeysFromRedis(count);

    if (keys.length === 0) {
      const replenishResult = await replenishKeyPool({ batchSize: 5000 });
      if (replenishResult.replenished) {
        keys = await popKeysFromRedis(count);
        tokenBufferRefillsTotal.inc({
          source: "kgs_replenish",
          status: keys.length > 0 ? "success" : "empty",
        });
      } else {
        tokenBufferRefillsTotal.inc({ source: "redis", status: "empty" });
      }
    } else if (keys.length < count) {
      tokenBufferRefillsTotal.inc({ source: "redis", status: "success" });
      replenishKeyPool({ batchSize: 5000 }).catch((e) =>
        logger.error({ event: "token_buffer_async_replenish_failed", err: e }, "Async KGS replenishment failed"),
      );
    } else {
      tokenBufferRefillsTotal.inc({ source: "redis", status: "success" });
    }

    if (keys.length > 0) {
      buffer.push(...keys);
    }
  } catch (error) {
    tokenBufferRefillsTotal.inc({ source: "redis", status: "error" });
    logger.error({ event: "token_buffer_refill_failed", err: error }, "Error refilling local token buffer");
  }
};

const triggerAsyncRefill = () => {
  if (refillPromise) return;
  refillPromise = refillLocalBuffer().finally(() => {
    refillPromise = null;
  });
};

const emergencyFallbackKey = async () => {
  tokenBufferEmergencyFallbacksTotal.inc();
  try {
    const { startId, endId } = await allocateRangeBlock(EMERGENCY_BLOCK_SIZE);
    const keys = generateKeysForRange(startId, endId);

    const assignedKey = keys.shift();
    if (keys.length > 0) buffer.push(...keys);

    tokenBufferRefillsTotal.inc({ source: "emergency_fallback", status: "success" });
    return assignedKey;
  } catch (error) {
    tokenBufferRefillsTotal.inc({ source: "emergency_fallback", status: "error" });
    logger.error(
      { event: "token_buffer_emergency_fallback_failed", err: error },
      "Emergency fallback key generation failed",
    );
    throw new Error("Unable to generate short code. System unavailable.");
  }
};

// Exported Public API
export const initTokenBuffer = async () => {
  logger.info({ event: "token_buffer_init_started" }, "Initializing in-memory token buffer");
  await refillLocalBuffer(LOCAL_REFILL_BATCH);
  logger.info(
    { event: "token_buffer_initialized", bufferedCount: buffer.length },
    `In-memory buffer initialized with ${buffer.length} short codes`,
  );
};

export const acquireKey = async () => {
  return withSpan("token_buffer.acquire_key", async (span) => {
    span.setAttribute("buffer.depth_before", buffer.length);

    if (buffer.length > 0) {
      const key = buffer.shift();
      if (buffer.length <= LOCAL_MIN_WATERMARK) triggerAsyncRefill();
      span.setAttribute("buffer.source", "ram");
      return key;
    }

    if (!refillPromise) triggerAsyncRefill();
    await refillPromise;

    if (buffer.length > 0) {
      span.setAttribute("buffer.source", "redis_refill");
      return buffer.shift();
    }

    logger.warn(
      { event: "token_buffer_emergency_fallback" },
      "Redis pool empty or offline; engaging emergency range fallback",
    );
    span.setAttribute("buffer.source", "emergency_fallback");
    return await emergencyFallbackKey();
  });
};

export const getTokenBufferStats = () => ({
  bufferedCount: buffer.length,
  isRefilling: !!refillPromise,
  minWatermark: LOCAL_MIN_WATERMARK,
  refillBatch: LOCAL_REFILL_BATCH,
});
