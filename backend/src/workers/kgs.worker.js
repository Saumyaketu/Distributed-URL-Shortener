import dotenv from "dotenv";
dotenv.config();

import connectDB from "../config/db.js";
import { connectRedis, isRedisConnected } from "../config/redis.js";
import {
  replenishKeyPool,
  getKeyPoolLength,
  DEFAULT_BATCH_SIZE,
  DEFAULT_LOW_WATERMARK,
} from "../services/kgs.service.js";
import logger, { setServiceName } from "../observability/logger.js";

setServiceName(process.env.SERVICE_NAME || "url-shortener-kgs-worker");

const CHECK_INTERVAL_MS = parseInt(process.env.KGS_CHECK_INTERVAL_MS || "5000", 10);
const TARGET_WATERMARK = parseInt(
  process.env.KGS_LOW_WATERMARK || String(DEFAULT_LOW_WATERMARK),
  10,
);
const BATCH_SIZE = parseInt(
  process.env.KGS_BATCH_SIZE || String(DEFAULT_BATCH_SIZE),
  10,
);

let isRunning = true;
let checkTimer = null;

const runKgsCycle = async () => {
  if (!isRunning) return;

  try {
    if (isRedisConnected()) {
      const currentCount = await getKeyPoolLength();
      if (currentCount < TARGET_WATERMARK) {
        logger.info(
          {
            event: "kgs_worker_replenishing",
            currentPoolSize: currentCount,
            lowWatermark: TARGET_WATERMARK,
            batchSize: BATCH_SIZE,
          },
          `Pool size (${currentCount}) < Watermark (${TARGET_WATERMARK}); generating ${BATCH_SIZE} keys`,
        );
        const result = await replenishKeyPool({
          lowWatermark: TARGET_WATERMARK,
          batchSize: BATCH_SIZE,
        });

        if (result.replenished) {
          logger.info(
            {
              event: "kgs_worker_replenished",
              generatedCount: result.generatedCount,
              currentPoolSize: result.currentPoolSize,
            },
            `Generated ${result.generatedCount} keys; total pool size: ${result.currentPoolSize}`,
          );
        }
      }
    } else {
      logger.warn({ event: "kgs_worker_redis_disconnected" }, "Redis disconnected; waiting for reconnection");
    }
  } catch (error) {
    logger.error({ event: "kgs_worker_cycle_error", err: error }, "KGS worker cycle error");
  } finally {
    if (isRunning) {
      checkTimer = setTimeout(runKgsCycle, CHECK_INTERVAL_MS);
    }
  }
};

const startWorker = async () => {
  logger.info(
    {
      event: "kgs_worker_starting",
      lowWatermark: TARGET_WATERMARK,
      batchSize: BATCH_SIZE,
      checkIntervalMs: CHECK_INTERVAL_MS,
    },
    "Starting Key Generation Service (KGS) Worker",
  );

  try {
    await connectDB();
    await connectRedis();

    // Run first cycle immediately
    await runKgsCycle();
  } catch (error) {
    logger.fatal({ event: "kgs_worker_startup_failed", err: error }, "KGS Worker startup failed");
    process.exit(1);
  }
};

const shutdown = () => {
  logger.info({ event: "kgs_worker_shutdown" }, "Shutting down KGS Worker gracefully");
  isRunning = false;
  if (checkTimer) clearTimeout(checkTimer);
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startWorker();
