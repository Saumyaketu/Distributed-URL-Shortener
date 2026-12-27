import {
  popKeysFromRedis,
  replenishKeyPool,
  allocateRangeBlock,
  generateKeysForRange,
} from "./kgs.service.js";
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
      }
    } else if (keys.length < count) {
      replenishKeyPool({ batchSize: 5000 }).catch((e) =>
        logger.error({ event: "token_buffer_async_replenish_failed", err: e }, "Async KGS replenishment failed"),
      );
    }

    if (keys.length > 0) {
      buffer.push(...keys);
    }
  } catch (error) {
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
  try {
    const { startId, endId } = await allocateRangeBlock(EMERGENCY_BLOCK_SIZE);
    const keys = generateKeysForRange(startId, endId);

    const assignedKey = keys.shift();
    if (keys.length > 0) buffer.push(...keys);

    return assignedKey;
  } catch (error) {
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
  if (buffer.length > 0) {
    const key = buffer.shift();
    if (buffer.length <= LOCAL_MIN_WATERMARK) triggerAsyncRefill();
    return key;
  }

  if (!refillPromise) triggerAsyncRefill();
  await refillPromise;

  if (buffer.length > 0) return buffer.shift();

  logger.warn(
    { event: "token_buffer_emergency_fallback" },
    "Redis pool empty or offline; engaging emergency range fallback",
  );
  return await emergencyFallbackKey();
};

export const getTokenBufferStats = () => ({
  bufferedCount: buffer.length,
  isRefilling: !!refillPromise,
  minWatermark: LOCAL_MIN_WATERMARK,
  refillBatch: LOCAL_REFILL_BATCH,
});
