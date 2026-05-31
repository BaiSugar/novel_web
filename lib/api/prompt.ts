import { API_ENDPOINTS } from "@/lib/config/constants";
import type { PaginatedItemsResponse } from "@/types/api";
import type {
  ApprovePromptRequest,
  CreatePromptRequest,
  PromptCategory,
  PromptFavoriteItem,
  PromptTemplate,
  PromptTemplateListItem,
  PromptTemplateVersion,
  PromptTemplateVersionDetail,
  UpdatePromptRequest,
} from "@/types/prompt";
import { requestApi } from "./client";

const { prompt: endpoints } = API_ENDPOINTS;

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue | QueryValue[]>;

function toQueryString(params?: QueryParams) {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      searchParams.set(key, value.filter((item) => item !== undefined && item !== null).join(","));
      continue;
    }

    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

function withQuery(path: string, params?: QueryParams) {
  return `${path}${toQueryString(params)}`;
}

/** 提示词列表查询参数 */
export interface FetchPromptsParams {
  page?: number;
  pageSize?: number;
  privacy?: string;
  approved?: boolean;
  keyword?: string;
  categoryId?: number;
  userId?: number;
}

export interface FetchPromptFavoritesParams {
  page?: number;
  pageSize?: number;
}

export interface FetchAllPromptFavoritesParams {
  pageSize: number;
}

/** 获取提示词列表 */
export function fetchPrompts(params?: FetchPromptsParams) {
  return requestApi<PaginatedItemsResponse<PromptTemplateListItem>>(
    withQuery(endpoints.list, params as QueryParams),
  );
}

/** 获取提示词详情 */
export function fetchPromptDetail(id: number) {
  return requestApi<PromptTemplate>(endpoints.detail(id));
}

/** 编辑前获取提示词详情（仅作者可访问，含正文） */
export function fetchPromptForEdit(id: number) {
  return requestApi<PromptTemplate>(endpoints.edit(id));
}

/** 创建提示词 */
export function createPrompt(payload: CreatePromptRequest) {
  return requestApi<PromptTemplate>(endpoints.create, {
    method: "POST",
    body: payload,
  });
}

/** 更新提示词 */
export function updatePrompt(id: number, payload: UpdatePromptRequest) {
  return requestApi<PromptTemplate>(endpoints.update(id), {
    method: "PUT",
    body: payload,
  });
}

/** 删除提示词 */
export function deletePrompt(id: number) {
  return requestApi<null>(endpoints.delete(id), {
    method: "DELETE",
  });
}

/** 审核提示词（管理员） */
export function approvePrompt(id: number, payload: ApprovePromptRequest) {
  return requestApi<PromptTemplate>(endpoints.approve(id), {
    method: "PUT",
    body: payload,
  });
}

/** 获取历史版本列表 */
export function fetchPromptVersions(id: number) {
  return requestApi<PromptTemplateVersion[]>(endpoints.versions(id));
}

/** 获取历史版本详情 */
export function fetchPromptVersionDetail(id: number, versionId: number) {
  return requestApi<PromptTemplateVersionDetail>(endpoints.versionDetail(id, versionId));
}

/** 恢复历史版本 */
export function restorePromptVersion(id: number, versionId: number) {
  return requestApi<PromptTemplate>(endpoints.restoreVersion(id, versionId), {
    method: "POST",
  });
}

/** 获取提示词分类列表 */
export function fetchPromptCategories() {
  return requestApi<PromptCategory[]>(endpoints.categories);
}

/** 获取我的提示词收藏列表 */
export function fetchPromptFavorites(params?: FetchPromptFavoritesParams) {
  return requestApi<PaginatedItemsResponse<PromptFavoriteItem>>(
    withQuery(endpoints.favorites, params as QueryParams),
  );
}

/** 获取完整的我的提示词收藏列表，用于本地按业务分类筛选 */
export async function fetchAllPromptFavorites({ pageSize }: FetchAllPromptFavoritesParams) {
  const firstPage = await fetchPromptFavorites({ page: 1, pageSize });
  const total = firstPage.data.total ?? firstPage.data.items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (totalPages === 1) {
    return firstPage;
  }

  const restPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) => fetchPromptFavorites({ page: index + 2, pageSize })),
  );

  return {
    ...firstPage,
    data: {
      ...firstPage.data,
      items: [
        ...firstPage.data.items,
        ...restPages.flatMap((response) => response.data.items),
      ],
      total,
      page: 1,
      pageSize,
    },
  };
}

/** 收藏提示词 */
export function favoritePrompt(promptTemplateId: number) {
  return requestApi<PromptFavoriteItem>(endpoints.favorite(promptTemplateId), {
    method: "PUT",
  });
}

/** 取消收藏提示词 */
export function unfavoritePrompt(promptTemplateId: number) {
  return requestApi<null>(endpoints.favorite(promptTemplateId), {
    method: "DELETE",
  });
}
