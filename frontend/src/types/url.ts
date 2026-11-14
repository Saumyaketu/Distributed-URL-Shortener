export interface Url {
  _id: string;
  originalUrl: string;
  shortCode: string;
  isActive: boolean;
  customAlias?: string;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  clickCount?: number;
}

export interface ClickRecord {
  _id?: string;
  ipAddress: string;
  referrer: string;
  userAgent?: string;
  device: "Desktop" | "Mobile" | "Tablet" | string;
  browser: string;
  os: string;
  clickedAt: string;
}

export interface BreakdownItem {
  device?: string;
  browser?: string;
  os?: string;
  source?: string;
  count: number;
}

export interface DailyClickItem {
  date: string;
  clicks: number;
}

export interface UrlAnalytics {
  totalClicks: number;
  uniqueVisitors: number;
  dailyClicks: DailyClickItem[];
  topReferrers: { source: string; count: number }[];
  deviceBreakdown: { device: string; count: number }[];
  browserBreakdown?: { browser: string; count: number }[];
  osBreakdown?: { os: string; count: number }[];
  recentClicks: ClickRecord[];
}

export interface AnalyticsResponse {
  url: Url;
  analytics: UrlAnalytics;
}

export interface OverviewAnalytics {
  totalUrls: number;
  totalClicks: number;
  uniqueVisitors: number;
  activeUrls: number;
  expiredUrls: number;
  dailyClicks: DailyClickItem[];
  topReferrers: { source: string; count: number }[];
  deviceBreakdown: { device: string; count: number }[];
  browserBreakdown: { browser: string; count: number }[];
  topPerformingUrls: {
    id: string;
    shortCode: string;
    originalUrl: string;
    clicks: number;
  }[];
}
