import { Router } from "express";
import mongoose from "mongoose";
import { isRedisConnected } from "../config/redis.js";
import { metricsRegistry } from "../observability/metrics.js";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: process.env.SERVICE_NAME || "url-shortener-api",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

router.get("/ready", (req, res) => {
  const mongoUp = mongoose.connection.readyState === 1;
  const redisUp = isRedisConnected();
  const requireRedis = process.env.READY_REQUIRE_REDIS === "true";

  const isReady = mongoUp && (!requireRedis || redisUp);
  const overallStatus = !mongoUp
    ? "not_ready"
    : redisUp
      ? "ready"
      : requireRedis
        ? "not_ready"
        : "degraded";

  res.status(isReady ? 200 : 503).json({
    success: isReady,
    status: overallStatus,
    dependencies: {
      mongodb: mongoUp ? "up" : "down",
      redis: redisUp ? "up" : "down",
    },
    timestamp: new Date().toISOString(),
  });
});

router.get("/metrics", async (req, res, next) => {
  try {
    const expectedToken = process.env.METRICS_TOKEN;
    if (expectedToken) {
      const authHeader = req.headers.authorization;
      const bearerToken = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7)
        : null;
      const headerToken = req.headers["x-metrics-token"];
      if (bearerToken !== expectedToken && headerToken !== expectedToken) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }
    }

    res.set("Content-Type", metricsRegistry.contentType);
    res.end(await metricsRegistry.metrics());
  } catch (error) {
    next(error);
  }
});

export default router;
