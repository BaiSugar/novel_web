import { API_ENDPOINTS } from "@/lib/config/constants";
import type { CreativeToolApiItem } from "@/types/site";
import { requestApi } from "./client";

const { creativeTools } = API_ENDPOINTS;

export interface FetchCreativeToolsParams {
  categoryId?: number;
}

/** 获取创意工具列表（可选按提示词分类筛选） */
export function fetchCreativeTools(params?: FetchCreativeToolsParams) {
  const searchParams = new URLSearchParams();
  if (params?.categoryId !== undefined && params.categoryId !== 0) {
    searchParams.set("categoryId", String(params.categoryId));
  }
  const query = searchParams.toString();
  const url = query ? `${creativeTools.list}?${query}` : creativeTools.list;
  return requestApi<CreativeToolApiItem[]>(url);
}