import mongoose from "mongoose";
import Url from "../models/Url.js";
import { acquireKey } from "./tokenBuffer.service.js";
import { deleteCachedUrl } from "./cache.service.js";
import { addToBloomFilter } from "./bloom.service.js";

export const createShortUrl = async (originalUrl, userId, expiresAt) => {
  const shortCode = await acquireKey();

  const url = await Url.create({
    originalUrl,
    shortCode,
    user: userId,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  });

  // Register in Bloom Filter for instant positive detection
  await addToBloomFilter(shortCode);

  return url;
};

export const getUrlByShortCode = async (shortCode) => {
  const url = await Url.findOne({
    shortCode,
    isActive: true,
  });

  if (!url) {
    throw new Error("URL not found");
  }

  return url;
};

export const getUserUrls = async (userId) => {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const urls = await Url.aggregate([
    { $match: { user: userObjectId } },
    {
      $lookup: {
        from: "analytics",
        localField: "_id",
        foreignField: "urlId",
        as: "clicks",
      },
    },
    {
      $addFields: {
        clickCount: { $size: "$clicks" },
      },
    },
    {
      $project: {
        clicks: 0,
      },
    },
    { $sort: { createdAt: -1 } },
  ]);

  return urls;
};

export const getUrlById = async (urlId) => {
  return await Url.findById(urlId);
};

export const deleteUserUrl = async (urlId, userId) => {
  const url = await Url.findOne({
    _id: urlId,
    user: userId,
  });

  if (!url) {
    throw new Error("URL not found");
  }

  await deleteCachedUrl(url.shortCode);
  await url.deleteOne();

  return true;
};

export const updateUserUrl = async (urlId, userId, originalUrl) => {
  const url = await Url.findOne({
    _id: urlId,
    user: userId,
  });

  if (!url) {
    throw new Error("URL not found");
  }

  url.originalUrl = originalUrl;

  await deleteCachedUrl(url.shortCode);
  await url.save();

  return url;
};
