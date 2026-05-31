import type { PaginatedItemsResponse } from "@/types/api";

export type MemoScope = "GLOBAL" | "NOVEL";

export interface MemoFolder {
  id: number;
  scope: MemoScope;
  novelId: number | null;
  parentId: number | null;
  name: string;
  sortOrder: number;
  children: MemoFolder[];
  createdAt: string;
  updatedAt: string;
}

export interface MemoItem {
  id: number;
  scope: MemoScope;
  novelId: number | null;
  folderId: number | null;
  title: string;
  content: string;
  summary: string;
  renderedText: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type MemoListResponse = PaginatedItemsResponse<MemoItem>;

export interface FetchMemoFoldersParams {
  scope: MemoScope;
  novelId?: number;
}

export interface CreateMemoFolderRequest {
  scope: MemoScope;
  novelId?: number;
  parentId?: number | null;
  name: string;
  sortOrder?: number;
}

export interface UpdateMemoFolderRequest {
  name?: string;
  sortOrder?: number;
}

export interface MoveMemoFolderRequest {
  parentId?: number | null;
}

export interface FetchMemosParams {
  scope: MemoScope;
  novelId?: number;
  folderId?: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMemoRequest {
  scope: MemoScope;
  novelId?: number;
  folderId?: number | null;
  title: string;
  content: string;
  sortOrder?: number;
}

export interface UpdateMemoRequest {
  folderId?: number | null;
  title?: string;
  content?: string;
  sortOrder?: number;
}