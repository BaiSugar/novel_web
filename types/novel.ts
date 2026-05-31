import type { ApiPrimitiveId } from "./api";

export interface NovelBookItem {
  id: ApiPrimitiveId;
  name: string;
  description?: string;
  type?: string | number;
  total_words?: number;
  created_at?: string;
  order?: number;
}

export interface NovelBookDir {
  id: ApiPrimitiveId;
  name: string;
  intro?: string;
}

export interface NovelChapterItem {
  id?: ApiPrimitiveId;
  chapter_id?: ApiPrimitiveId;
  book_id?: ApiPrimitiveId;
  title?: string;
  content?: string;
  summary?: string;
  order?: number;
  marked?: boolean | number;
  created_at?: string;
  updated_at?: string;
}

export interface NovelKnowledgeItem {
  id: ApiPrimitiveId;
  name: string;
  explain: string;
  book_id: ApiPrimitiveId;
  dir_id: ApiPrimitiveId;
  show: boolean | number;
}

export interface NovelSimpleDir {
  id: ApiPrimitiveId;
  name: string;
}

export interface CreateNovelEntityResponse {
  id: ApiPrimitiveId;
}

export interface CreateNovelKnowledgeRequest {
  book_id: ApiPrimitiveId;
  dir_id?: ApiPrimitiveId | null;
  name: string;
  explain: string;
  show?: boolean | number;
}

export interface UpdateNovelKnowledgeRequest extends Partial<CreateNovelKnowledgeRequest> {
  id: ApiPrimitiveId;
}

export interface ContinueChapterRequest {
  book_id: ApiPrimitiveId;
  chapter_id: ApiPrimitiveId;
  model: string;
  expand_plot?: string;
  characters?: unknown[];
  glossaries?: unknown[];
  related_chapters?: unknown[];
  related_memos?: unknown[];
  continue_requirement_id?: ApiPrimitiveId | null;
  is_novice?: boolean;
  continue_requirement?: string;
  continue_plot?: string;
  temperature?: number;
  related_words?: number;
}

export interface BatchChapterSummaryRunResponse {
  id?: ApiPrimitiveId;
  status?: string;
  content?: string;
  summary?: string;
  summaries?: Record<string, string>;
  result?: {
    content?: string;
    summary?: string;
    summaries?: Record<string, string>;
  };
}

export interface ChapterSummaryGenerationResponse {
  content?: string[];
  summary?: string;
}

export interface BatchChapterSummaryRequest {
  chapter_ids: ApiPrimitiveId[];
  book_id: ApiPrimitiveId;
  explode_requirement?: string;
  explode_requirement_id?: ApiPrimitiveId | null;
  model: string;
  temperature?: number;
  mode?: string;
  extra?: string;
}

export type BatchChapterTitleRequest = Record<string, unknown>;

export interface PosterGenerationRequest {
  prompt: string;
  cover_style?: string;
  cover_style_id?: ApiPrimitiveId;
  book_name?: string;
  author?: string;
  sub_name?: string;
  prompt_variables?: Record<string, unknown>;
  model?: string;
  ref_image?: string;
  merge_images?: unknown;
  merge_base_image?: string;
  merge_text_image?: string;
}

export interface PosterStatusParams {
  task_id: ApiPrimitiveId;
}

export interface AskMessageRequest {
  message: string;
}

export interface AskMessage {
  id: ApiPrimitiveId;
  context_id?: ApiPrimitiveId;
  role?: string;
  content?: string;
  created_at?: string;
}