import Analytics from "../models/Analytics.js";
import Url from "../models/Url.js";
import { UAParser } from "ua-parser-js";
import mongoose from "mongoose";
import { analyticsWriteErrorsTotal } from "../observability/metrics.js";
import logger from "../observability/logger.js";

export const recordClick = async ({
  urlId,
  ipAddress,
  userAgent,
  referrer,
}) => {
  try {
    await Analytics.create({
      urlId,
      ipAddress,
      userAgent,
      referrer,
    });
  } catch (error) {
    analyticsWriteErrorsTotal.inc();
    logger.error({ event: "analytics_record_failed", urlId, err: error }, "Failed to record analytics");
  }
};

export const getAnalyticsByUrlId = async (urlId) => {
  const urlObjectId = new mongoose.Types.ObjectId(urlId);

  const totalClicks = await Analytics.countDocuments({ urlId: urlObjectId });
  const uniqueVisitors = await Analytics.distinct("ipAddress", {
    urlId: urlObjectId,
  });

  const dailyClicks = await Analytics.aggregate([
    { $match: { urlId: urlObjectId } },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" },
        },
        clicks: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", clicks: 1 } },
  ]);

  const topReferrers = await Analytics.aggregate([
    { $match: { urlId: urlObjectId } },
    {
      $group: {
        _id: "$referrer",
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 8 },
    { $project: { _id: 0, source: "$_id", count: 1 } },
  ]);

  const clicks = await Analytics.find({ urlId: urlObjectId }).select(
    "userAgent",
  );
  const devices = {
    Desktop: 0,
    Mobile: 0,
    Tablet: 0,
  };
  const browsers = {};
  const osList = {};

  clicks.forEach((click) => {
    if (click.userAgent) {
      const parser = new UAParser(click.userAgent);
      const type = parser.getDevice().type;

      if (type === "mobile") {
        devices.Mobile++;
      } else if (type === "tablet") {
        devices.Tablet++;
      } else {
        devices.Desktop++;
      }

      const b = parser.getBrowser().name || "Other";
      browsers[b] = (browsers[b] || 0) + 1;

      const o = parser.getOS().name || "Other";
      osList[o] = (osList[o] || 0) + 1;
    } else {
      devices.Desktop++;
      browsers["Direct / Other"] = (browsers["Direct / Other"] || 0) + 1;
      osList["Other"] = (osList["Other"] || 0) + 1;
    }
  });

  const deviceBreakdown = Object.entries(devices).map(([device, count]) => ({
    device,
    count,
  }));

  const browserBreakdown = Object.entries(browsers)
    .map(([browser, count]) => ({ browser, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const osBreakdown = Object.entries(osList)
    .map(([os, count]) => ({ os, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const recentClicksRaw = await Analytics.find({ urlId: urlObjectId })
    .sort({ clickedAt: -1 })
    .limit(30);

  const recentClicks = recentClicksRaw.map((click) => {
    let device = "Desktop";
    let browser = "Unknown";
    let os = "Unknown";

    if (click.userAgent) {
      const parser = new UAParser(click.userAgent);
      const devType = parser.getDevice().type;
      device =
        devType === "mobile"
          ? "Mobile"
          : devType === "tablet"
            ? "Tablet"
            : "Desktop";
      browser = parser.getBrowser().name || "Unknown";
      os = parser.getOS().name || "Unknown";
    }

    return {
      _id: click._id,
      ipAddress: click.ipAddress || "Anonymous",
      referrer: click.referrer || "Direct",
      userAgent: click.userAgent,
      device,
      browser,
      os,
      clickedAt: click.clickedAt,
    };
  });

  return {
    totalClicks,
    uniqueVisitors: uniqueVisitors.length,
    dailyClicks,
    topReferrers,
    deviceBreakdown,
    browserBreakdown,
    osBreakdown,
    recentClicks,
  };
};

export const getOverviewAnalytics = async (userId) => {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const userUrls = await Url.find({ user: userObjectId }).sort({
    createdAt: -1,
  });

  if (userUrls.length === 0) {
    return {
      totalUrls: 0,
      totalClicks: 0,
      uniqueVisitors: 0,
      activeUrls: 0,
      expiredUrls: 0,
      dailyClicks: [],
      topReferrers: [],
      deviceBreakdown: [],
      browserBreakdown: [],
      topPerformingUrls: [],
    };
  }

  const urlIds = userUrls.map((u) => u._id);
  const totalUrls = userUrls.length;

  const now = new Date();
  const activeUrls = userUrls.filter(
    (u) => !u.expiresAt || new Date(u.expiresAt) > now,
  ).length;
  const expiredUrls = userUrls.filter(
    (u) => u.expiresAt && new Date(u.expiresAt) <= now,
  ).length;

  const totalClicks = await Analytics.countDocuments({
    urlId: { $in: urlIds },
  });

  const uniqueVisitors = await Analytics.distinct("ipAddress", {
    urlId: { $in: urlIds },
  });

  const dailyClicks = await Analytics.aggregate([
    { $match: { urlId: { $in: urlIds } } },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" },
        },
        clicks: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", clicks: 1 } },
  ]);

  const topReferrers = await Analytics.aggregate([
    { $match: { urlId: { $in: urlIds } } },
    {
      $group: {
        _id: "$referrer",
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 6 },
    { $project: { _id: 0, source: "$_id", count: 1 } },
  ]);

  const topUrlsAgg = await Analytics.aggregate([
    { $match: { urlId: { $in: urlIds } } },
    {
      $group: {
        _id: "$urlId",
        clicks: { $sum: 1 },
      },
    },
    { $sort: { clicks: -1 } },
    { $limit: 5 },
  ]);

  const topPerformingUrls = topUrlsAgg.map((tu) => {
    const match = userUrls.find((u) => u._id.toString() === tu._id.toString());
    return {
      id: tu._id,
      shortCode: match?.shortCode || "unknown",
      originalUrl: match?.originalUrl || "unknown",
      clicks: tu.clicks,
    };
  });

  const clicks = await Analytics.find({ urlId: { $in: urlIds } }).select(
    "userAgent",
  );
  const devices = { Desktop: 0, Mobile: 0, Tablet: 0 };
  const browsers = {};

  clicks.forEach((click) => {
    if (click.userAgent) {
      const parser = new UAParser(click.userAgent);
      const type = parser.getDevice().type;
      if (type === "mobile") devices.Mobile++;
      else if (type === "tablet") devices.Tablet++;
      else devices.Desktop++;

      const b = parser.getBrowser().name || "Other";
      browsers[b] = (browsers[b] || 0) + 1;
    } else {
      devices.Desktop++;
    }
  });

  const deviceBreakdown = Object.entries(devices).map(([device, count]) => ({
    device,
    count,
  }));

  const browserBreakdown = Object.entries(browsers)
    .map(([browser, count]) => ({ browser, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalUrls,
    totalClicks,
    uniqueVisitors: uniqueVisitors.length,
    activeUrls,
    expiredUrls,
    dailyClicks,
    topReferrers,
    deviceBreakdown,
    browserBreakdown,
    topPerformingUrls,
  };
};
