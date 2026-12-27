import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";
import { connectRedis, isRedisConnected } from "./config/redis.js";
import { initTokenBuffer, getTokenBufferStats } from "./services/tokenBuffer.service.js";
import { getKeyPoolLength } from "./services/kgs.service.js";
import { hydrateBloomFilter } from "./services/bloom.service.js";
import { registerMetricCollectors } from "./observability/metrics.js";
import { shutdownTracing } from "./observability/tracing.js";
import logger from "./observability/logger.js";

const PORT = process.env.PORT || 5000;
let server = null;

registerMetricCollectors({
  getBufferDepth: () => getTokenBufferStats().bufferedCount,
  getPoolDepth: getKeyPoolLength,
  isMongoConnected: () => mongoose.connection.readyState === 1,
  isRedisConnected,
});

const startServer = async () => {
  try {
    await connectDB();
    await connectRedis();
    await initTokenBuffer();
    await hydrateBloomFilter();

    server = app.listen(PORT, () => {
      logger.info({ event: "server_started", port: PORT }, `Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.fatal({ event: "server_start_failed", err: error }, "Failed to start server");
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  logger.info({ event: "server_shutdown", signal }, `Shutting down server on ${signal}`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await shutdownTracing().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();