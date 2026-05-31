import { API_ENDPOINTS } from "@/lib/config/constants";
import type {
  CreateMemoFolderRequest,
  CreateMemoRequest,
  FetchMemoFoldersParams,
  FetchMemosParams,
  MemoFolder,
  MemoItem,
  MemoListResponse,
  MoveMemoFolderRequest,
  UpdateMemoFolderRequest,
  UpdateMemoRequest,
} from "@/types/memo";

import { requestApi } from "./client";

const { memos: endpoints } = API_ENDPOINTS;

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue>;

function toQueryString(params?: QueryParams) {
  if (!params) return "";

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

function withQuery(path: string, params?: QueryParams) {
  return `${path}${toQueryString(params)}`;
}

export function fetchMemoFolders(params: FetchMemoFoldersParams) {
  return requestApi<MemoFolder[]>(
    withQuery(endpoints.folders, { scope: params.scope, novelId: params.novelId }),
  );
}

export function createMemoFolder(payload: CreateMemoFolderRequest) {
  return requestApi<MemoFolder>(endpoints.folders, {
    method: "POST",
    body: payload,
  });
}

export function updateMemoFolder(id: number, payload: UpdateMemoFolderRequest) {
  return requestApi<MemoFolder>(endpoints.folder(id), {
    method: "PUT",
    body: payload,
  });
}

export function moveMemoFolder(id: number, payload: MoveMemoFolderRequest) {
  return requestApi<MemoFolder>(endpoints.moveFolder(id), {
    method: "PUT",
    body: payload,
  });
}

export function deleteMemoFolder(id: number) {
  return requestApi<boolean | null>(endpoints.folder(id), {
    method: "DELETE",
  });
}

export function fetchMemos(params: FetchMemosParams) {
  return requestApi<MemoListResponse>(
    withQuery(endpoints.items, {
      scope: params.scope,
      novelId: params.novelId,
      folderId: params.folderId,
      keyword: params.keyword,
      page: params.page,
      pageSize: params.pageSize,
    }),
  );
}

export function createMemo(payload: CreateMemoRequest) {
  return requestApi<MemoItem>(endpoints.items, {
    method: "POST",
    body: payload,
  });
}

export function fetchMemoDetail(id: number) {
  return requestApi<MemoItem>(endpoints.item(id));
}

export function updateMemo(id: number, payload: UpdateMemoRequest) {
  return requestApi<MemoItem>(endpoints.item(id), {
    method: "PUT",
    body: payload,
  });
}

export function deleteMemo(id: number) {
  return requestApi<boolean | null>(endpoints.item(id), {
    method: "DELETE",
  });
}