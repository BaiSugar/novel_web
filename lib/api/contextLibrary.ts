import { API_ENDPOINTS } from "@/lib/config/constants";
import type { PaginatedItemsResponse } from "@/types/api";
import type {
  ContextLibraryFolder,
  ContextLibraryItem,
  ContextLibraryNovelScopedRequest,
  ContextLibrarySource,
  CreateContextLibraryFolderRequest,
  CreateContextLibraryItemRequest,
  DeleteContextLibraryItemParams,
  FetchContextLibraryFoldersParams,
  FetchContextLibraryItemDetailParams,
  FetchContextLibraryItemsParams,
  MoveContextLibraryFolderRequest,
  UpdateContextLibraryFolderRequest,
  UpdateContextLibraryItemRequest,
} from "@/types/contextLibrary";

import { requestApi } from "./client";

const { contextLibrary: endpoints } = API_ENDPOINTS.ai;

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue | QueryValue[]>;
type ContextLibraryItemsResponseData = PaginatedItemsResponse<ContextLibraryItem> | ContextLibraryItem[];

function normalizeContextLibraryItems(data: ContextLibraryItemsResponseData): PaginatedItemsResponse<ContextLibraryItem> {
  if (Array.isArray(data)) {
    return {
      items: data,
      total: data.length,
      page: 1,
      pageSize: data.length,
    };
  }

  return data;
}

function toQueryString(params?: QueryParams) {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      const values = value.filter((item) => item !== undefined && item !== null);
      if (values.length > 0) {
        searchParams.set(key, values.map(String).join(","));
      }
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

export function fetchContextLibrarySources() {
  return requestApi<ContextLibrarySource[]>(endpoints.sources);
}

export function fetchContextLibraryFolders(params: FetchContextLibraryFoldersParams) {
  return requestApi<ContextLibraryFolder[]>(
    withQuery(endpoints.folders, { novelId: params.novelId, sourceKey: params.sourceKey }),
  );
}

export function createContextLibraryFolder(payload: CreateContextLibraryFolderRequest) {
  return requestApi<ContextLibraryFolder>(endpoints.folders, {
    method: "POST",
    body: payload,
  });
}

export function updateContextLibraryFolder(id: number, payload: UpdateContextLibraryFolderRequest) {
  return requestApi<ContextLibraryFolder>(endpoints.folder(id), {
    method: "PUT",
    body: payload,
  });
}

export function moveContextLibraryFolder(id: number, payload: MoveContextLibraryFolderRequest) {
  return requestApi<ContextLibraryFolder>(endpoints.moveFolder(id), {
    method: "PUT",
    body: payload,
  });
}

export function deleteContextLibraryFolder(id: number) {
  return requestApi<boolean | null>(endpoints.folder(id), {
    method: "DELETE",
  });
}

export async function fetchContextLibraryItems(params?: FetchContextLibraryItemsParams) {
  const response = await requestApi<ContextLibraryItemsResponseData>(
    withQuery(endpoints.items, params as unknown as QueryParams),
  );

  return {
    ...response,
    data: normalizeContextLibraryItems(response.data),
  };
}

export function createContextLibraryItem(payload: CreateContextLibraryItemRequest) {
  return requestApi<ContextLibraryItem>(endpoints.items, {
    method: "POST",
    body: payload,
  });
}

export function fetchContextLibraryItemDetail(id: number, params: FetchContextLibraryItemDetailParams) {
  return requestApi<ContextLibraryItem>(withQuery(endpoints.item(id), params as unknown as QueryParams));
}

export function updateContextLibraryItem(id: number, params: ContextLibraryNovelScopedRequest, payload: UpdateContextLibraryItemRequest) {
  return requestApi<ContextLibraryItem>(withQuery(endpoints.item(id), params as unknown as QueryParams), {
    method: "PUT",
    body: payload,
  });
}

export function deleteContextLibraryItem(id: number, params: DeleteContextLibraryItemParams) {
  return requestApi<boolean | null>(withQuery(endpoints.item(id), params as unknown as QueryParams), {
    method: "DELETE",
  });
}