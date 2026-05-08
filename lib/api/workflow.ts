import { API_ENDPOINTS } from "@/lib/config/constants";
import type { ApiEnvelope } from "@/types/api";
import type {
  FavoriteToggleResponse,
  FavoriteWorkflow,
  MyWorkflow,
  SharedWorkflow,
  TogglePresetParams,
  WorkflowCategory,
  WorkflowDetail,
  WorkflowListResponse,
  WorkflowRunRecord,
} from "@/types/workflow";
import { requestApi } from "./client";

// ---- 共享工作流 ----

export interface FetchSharedParams {
  page: number;
  per_page: number;
  category?: string;
  search?: string;
  order_by?: string;
  is_preset?: number;
}

export async function fetchSharedWorkflows(params: FetchSharedParams) {
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(params.page));
  searchParams.set("per_page", String(params.per_page));
  if (params.category) searchParams.set("category", params.category);
  if (params.search) searchParams.set("search", params.search);
  if (params.order_by) searchParams.set("order_by", params.order_by);
  if (params.is_preset !== undefined) searchParams.set("is_preset", String(params.is_preset));

  return requestApi<WorkflowListResponse>(
    `${API_ENDPOINTS.sharedWorkflows}?${searchParams.toString()}`
  );
}

export async function fetchWorkflowDetail(id: number) {
  return requestApi<WorkflowDetail>(API_ENDPOINTS.workflowDetail(id));
}

export async function rateWorkflow(id: number, rating: number) {
  return requestApi<{ rating: number }>(API_ENDPOINTS.workflowRate(id), {
    method: "POST",
    body: { rating },
  });
}

// ---- 我的工作流 ----

export interface FetchMyWorkflowsParams {
  page: number;
  page_size: number;
  search?: string;
}

export async function fetchMyWorkflows(params: FetchMyWorkflowsParams) {
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(params.page));
  searchParams.set("page_size", String(params.page_size));
  if (params.search) searchParams.set("search", params.search);

  return requestApi<{ data: MyWorkflow[]; next_page_url: string | null }>(
    `${API_ENDPOINTS.myWorkflows}?${searchParams.toString()}`
  );
}

export async function deleteWorkflow(id: number) {
  return requestApi<null>(API_ENDPOINTS.deleteWorkflow(id), {
    method: "DELETE",
  });
}

export async function submitWorkflow(id: number) {
  return requestApi<MyWorkflow>(API_ENDPOINTS.submitWorkflow(id), {
    method: "POST",
  });
}

// ---- 收藏 ----

export async function toggleFavorite(id: number) {
  return requestApi<FavoriteToggleResponse>(API_ENDPOINTS.toggleFavorite(id), {
    method: "POST",
  });
}

export async function checkFavoriteStatus(id: number) {
  return requestApi<{ is_favorited: boolean }>(
    `/workflows/${id}/favorite/status`
  );
}

export interface FetchFavoritesParams {
  page: number;
  page_size: number;
}

export async function fetchFavoriteWorkflows(params: FetchFavoritesParams) {
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(params.page));
  searchParams.set("page_size", String(params.page_size));

  return requestApi<{ data: FavoriteWorkflow[]; next_page_url: string | null }>(
    `${API_ENDPOINTS.favoriteWorkflows}?${searchParams.toString()}`
  );
}

// ---- 预设 ----

export async function togglePreset(params: TogglePresetParams) {
  return requestApi<{ is_preset: boolean }>(API_ENDPOINTS.togglePreset(params.id), {
    method: "POST",
    body: { is_preset: params.value },
  });
}

// ---- 运行历史 ----

export async function fetchWorkflowRunHistory(workflowId: number) {
  return requestApi<{ data: WorkflowRunRecord[] }>(
    `${API_ENDPOINTS.workflowRunHistory}?workflow_id=${workflowId}`
  );
}

// ---- 分类 ----

export async function fetchWorkflowCategories() {
  return requestApi<{ data: WorkflowCategory[] }>(API_ENDPOINTS.workflowCategories);
}