import dotenv from "dotenv";
dotenv.config();

import http from "node:http";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { connectRedis, isRedisConnected } from "../config/redis.js";
import {
  replenishKeyPool,
  getKeyPoolLength,
  DEFAULT_BATCH_SIZE,
  DEFAULT_LOW_WATERMARK,
} from "../services/kgs.service.js";
import {
  metricsRegistry,
  registerMetricCollectors,
} from "../observability/metrics.js";
import { withSpan } from "../observability/tracer.js";
import { shutdownTracing } from "../observability/tracing.js";
import logger, { setServiceName } from "../observability/logger.js";

const WORKER_SERVICE_NAME = process.env.SERVICE_NAME || "url-shortener-kgs-worker";
setServiceName(WORKER_SERVICE_NAME);

const WORKER_METRICS_PORT = parseInt(process.env.WORKER_METRICS_PORT || "9091", 10);

registerMetricCollectors({
  getPoolDepth: getKeyPoolLength,
  isMongoConnected: () => mongoose.connection.readyState === 1,
  isRedisConnected,
});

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
let metricsServer = null;

const startWorkerMetricsServer = () => {
  metricsServer = http.createServer(async (req, res) => {
    const path = req.url?.split("?")[0];
    if (path === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          success: true,
          status: "ok",
          service: WORKER_SERVICE_NAME,
          uptimeSeconds: Math.floor(process.uptime()),
        }),
      );
      return;
    }

    if (path === "/ready") {
      const mongoUp = mongoose.connection.readyState === 1;
      const redisUp = isRedisConnected();
      const ready = mongoUp && redisUp;
      res.writeHead(ready ? 200 : 503, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          success: ready,
          status: ready ? "ready" : "not_ready",
          dependencies: {
            mongodb: mongoUp ? "up" : "down",
            redis: redisUp ? "up" : "down",
          },
        }),
      );
      return;
    }

    if (path === "/metrics") {
      try {
        res.writeHead(200, { "Content-Type": metricsRegistry.contentType });
        res.end(await metricsRegistry.metrics());
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end(err.message);
      }
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: false, message: "Not found" }));
  });

  metricsServer.listen(WORKER_METRICS_PORT, () => {
    logger.info(
      { event: "kgs_worker_metrics_listening", port: WORKER_METRICS_PORT },
      `KGS Worker metrics server listening on port ${WORKER_METRICS_PORT}`,
    );
  });
};

const runKgsCycle = async () => {
  if (!isRunning) return;

  try {
    await withSpan("kgs.worker.cycle", async () => {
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
    });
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
    startWorkerMetricsServer();

    // Run first cycle immediately
    await runKgsCycle();
  } catch (error) {
    logger.fatal({ event: "kgs_worker_startup_failed", err: error }, "KGS Worker startup failed");
    process.exit(1);
  }
};

const shutdown = async () => {
  logger.info({ event: "kgs_worker_shutdown" }, "Shutting down KGS Worker gracefully");
  isRunning = false;
  if (checkTimer) clearTimeout(checkTimer);
  if (metricsServer) metricsServer.close();
  await shutdownTracing().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startWorker();
