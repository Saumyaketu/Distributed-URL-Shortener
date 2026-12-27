import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import connectDB from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { initTokenBuffer } from "./services/tokenBuffer.service.js";
import { hydrateBloomFilter } from "./services/bloom.service.js";
import logger from "./observability/logger.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await connectRedis();
    await initTokenBuffer();
    await hydrateBloomFilter();

    app.listen(PORT, () => {
      logger.info({ event: "server_started", port: PORT }, `Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.fatal({ event: "server_start_failed", err: error }, "Failed to start server");
    process.exit(1);
  }
};

startServer();