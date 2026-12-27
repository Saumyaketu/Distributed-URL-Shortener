import mongoose from "mongoose";
import logger from "../observability/logger.js";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    logger.info({ event: "mongodb_connected" }, "MongoDB Connected");
  } catch (error) {
    logger.fatal({ event: "mongodb_connection_error", err: error }, "MongoDB connection failed");
    process.exit(1);
  }
};

export default connectDB;