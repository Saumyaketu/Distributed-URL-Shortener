import api from "../api/axios";
import type { UrlAnalytics, OverviewAnalytics, Url } from "../types/url";

export interface AnalyticsResponse {
  url: Url;
  analytics: UrlAnalytics;
}

export const getUrlAnalytics = async (urlId: string): Promise<AnalyticsResponse> => {
  const response = await api.get(`/analytics/${urlId}`);
  return response.data.data;
};

export const getOverviewAnalytics = async (): Promise<OverviewAnalytics> => {
  const response = await api.get("/analytics/overview");
  return response.data.data;
};
