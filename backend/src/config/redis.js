import { createClient } from "redis";
import logger from "../observability/logger.js";

let redisClient = null;
let isRedisAvailable = false;

export const getRedisClient = () => {
  if (!redisClient) {
    throw new Error(
      "Redis client is not initialized. Call connectRedis() before using cache service.",
    );
  }

  return redisClient;
};

export const isRedisConnected = () => {
  return isRedisAvailable;
};

export const connectRedis = async () => {
  try {
    const redisUri = process.env.REDIS_URI;

    if (!redisUri) {
      logger.warn(
        { event: "redis_not_configured" },
        "REDIS_URI is not configured. Cache and Bloom filter disabled.",
      );
      isRedisAvailable = false;
      return;
    }

    const url = new URL(redisUri);
    const tlsEnabled = url.protocol === "rediss:";

    const clientOptions = {
      url: redisUri,
    };

    if (tlsEnabled) {
      clientOptions.socket = {
        tls: true,
        rejectUnauthorized: false,
      };
    }

    redisClient = createClient(clientOptions);

    redisClient.on("error", (err) => {
      logger.error({ event: "redis_error", err }, "Redis client error");
      isRedisAvailable = false;
    });

    redisClient.on("connect", () => {
      logger.info({ event: "redis_connected" }, "Redis Connected");
    });

    redisClient.on("ready", () => {
      logger.info({ event: "redis_ready" }, "Redis Ready");
      isRedisAvailable = true;
    });

    await redisClient.connect();
    isRedisAvailable = true;
    logger.info({ event: "redis_connected_success" }, "Redis connected successfully");
  } catch (error) {
    logger.error({ event: "redis_connect_failed", err: error }, "Failed to connect to Redis");
    isRedisAvailable = false;
  }
};
