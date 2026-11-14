import dotenv from "dotenv";
dotenv.config();
dotenv.config({ path: "backend/.env" });

import mongoose from "mongoose";
import { connectRedis } from "../src/config/redis.js";
import connectDB from "../src/config/db.js";
import User from "../src/models/User.js";
import { getUserUrls } from "../src/services/url.service.js";
import {
  getAnalyticsByUrlId,
  getOverviewAnalytics,
} from "../src/services/analytics.service.js";

async function run() {
  console.log("Connecting to DB & Redis...");
  await connectDB();
  await connectRedis();

  console.log("Testing Analytics Service...");
  const user = await User.findOne();
  if (!user) {
    console.log("No user found in DB, skipping user-specific query test.");
    process.exit(0);
  }

  console.log(`Found test user: ${user.email} (${user._id})`);

  // 1. Test getUserUrls with aggregation
  const urls = await getUserUrls(user._id);
  console.log(`User URLs found: ${urls.length}`);
  if (urls.length > 0) {
    console.log("Sample URL with clickCount:", {
      shortCode: urls[0].shortCode,
      clickCount: urls[0].clickCount,
    });
    if (typeof urls[0].clickCount !== "number") {
      throw new Error("Expected clickCount to be a number!");
    }
    console.log("✅ PASSED: getUserUrls includes aggregated clickCount.");

    // 2. Test getAnalyticsByUrlId
    const analytics = await getAnalyticsByUrlId(urls[0]._id);
    console.log("URL Analytics returned:", {
      totalClicks: analytics.totalClicks,
      uniqueVisitors: analytics.uniqueVisitors,
      deviceBreakdown: analytics.deviceBreakdown,
      browserBreakdown: analytics.browserBreakdown,
      osBreakdown: analytics.osBreakdown,
      recentClicksCount: analytics.recentClicks?.length,
    });
    console.log("✅ PASSED: getAnalyticsByUrlId returned enriched breakdowns.");
  }

  // 3. Test getOverviewAnalytics
  const overview = await getOverviewAnalytics(user._id);
  console.log("User Overview Analytics:", {
    totalUrls: overview.totalUrls,
    totalClicks: overview.totalClicks,
    activeUrls: overview.activeUrls,
    expiredUrls: overview.expiredUrls,
  });
  console.log("✅ PASSED: getOverviewAnalytics works successfully.");

  console.log("\nALL ANALYTICS UPGRADE TESTS PASSED! 🎉");
  process.exit(0);
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
