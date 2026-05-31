export type ContextLibrarySourceKey = "character" | "glossary";

export interface ContextLibrarySourceFieldSchema {
  [key: string]: unknown;
}

export interface ContextLibrarySource {
  id: number;
  key: ContextLibrarySourceKey;
  name: string;
  description: string;
  fieldSchema?: ContextLibrarySourceFieldSchema[];
  renderTemplate?: string;
  enabled?: boolean;
  sortOrder?: number;
}

export interface ContextLibraryFolder {
  id: number;
  novelId: number;
  sourceId: number;
  sourceKey?: ContextLibrarySourceKey;
  name: string;
  parentId: number | null;
  sortOrder: number;
  children: ContextLibraryFolder[];
  createdAt: string;
  updatedAt: string;
}

export interface ContextLibraryCharacterData {
  name: string;
  gender: string;
  personality: string;
  background: string;
  appearance: string;
}

export interface ContextLibraryGlossaryData {
  name: string;
  definition: string;
}

export type ContextLibraryItemData = ContextLibraryCharacterData | ContextLibraryGlossaryData;

export interface ContextLibrarySourceSummary {
  id?: number;
  key: ContextLibrarySourceKey;
  name: string;
}

export interface ContextLibraryItemBase<TData extends ContextLibraryItemData = ContextLibraryItemData> {
  id: number;
  sourceKey?: ContextLibrarySourceKey;
  source_key?: ContextLibrarySourceKey;
  source?: ContextLibrarySourceSummary;
  folderId: number | null;
  folder_id?: number | null;
  title: string;
  summary: string;
  renderedText: string;
  rendered_text?: string;
  data: TData;
  createdAt: string;
  created_at?: string;
  updatedAt: string;
  updated_at?: string;
}

export type ContextLibraryCharacterItem = ContextLibraryItemBase<ContextLibraryCharacterData> & {
  sourceKey?: "character";
};

export type ContextLibraryGlossaryItem = ContextLibraryItemBase<ContextLibraryGlossaryData> & {
  sourceKey?: "glossary";
};

export type ContextLibraryItem = ContextLibraryCharacterItem | ContextLibraryGlossaryItem;

export interface ContextLibraryNovelScopedRequest {
  novelId: number;
}

export interface FetchContextLibraryFoldersParams extends ContextLibraryNovelScopedRequest {
  sourceKey: ContextLibrarySourceKey;
}

export interface CreateContextLibraryFolderRequest extends ContextLibraryNovelScopedRequest {
  sourceKey: ContextLibrarySourceKey;
  name: string;
  parentId?: number | null;
  sortOrder?: number;
}

export interface UpdateContextLibraryFolderRequest {
  name?: string;
  sortOrder?: number;
}

export interface MoveContextLibraryFolderRequest {
  parentId?: number | null;
}

export interface FetchContextLibraryItemsParams extends ContextLibraryNovelScopedRequest {
  sourceKey?: ContextLibrarySourceKey;
  folderId?: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateContextLibraryCharacterItemRequest extends ContextLibraryNovelScopedRequest {
  sourceKey: "character";
  folderId?: number | null;
  data: ContextLibraryCharacterData;
}

export interface CreateContextLibraryGlossaryItemRequest extends ContextLibraryNovelScopedRequest {
  sourceKey: "glossary";
  folderId?: number | null;
  data: ContextLibraryGlossaryData;
}

export type CreateContextLibraryItemRequest =
  | CreateContextLibraryCharacterItemRequest
  | CreateContextLibraryGlossaryItemRequest;

export type FetchContextLibraryItemDetailParams = ContextLibraryNovelScopedRequest;

export type UpdateContextLibraryItemRequest = {
  folderId?: number | null;
  data?: Partial<ContextLibraryCharacterData> | Partial<ContextLibraryGlossaryData>;
};

export type DeleteContextLibraryItemParams = ContextLibraryNovelScopedRequest;