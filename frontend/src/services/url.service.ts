import api from "../api/axios";
import type { Url } from "../types/url";

export const createUrl = async (
  originalUrl: string,
  expiresAt?: string,
  customAlias?: string,
) => {
  const response = await api.post("/urls", {
    originalUrl,
    expiresAt,
    customAlias,
  });
  return response.data;
};

export const getUserUrls = async (): Promise<{ success: boolean; count: number; data: Url[] }> => {
  const response = await api.get("/urls");
  return response.data;
};

export const updateUrl = async (
  id: string,
  originalUrl: string,
): Promise<{ success: boolean; data: Url }> => {
  const response = await api.patch(`/urls/${id}`, { originalUrl });
  return response.data;
};

export const deleteUrl = async (id: string): Promise<{ success: boolean }> => {
  const response = await api.delete(`/urls/${id}`);
  return response.data;
};
