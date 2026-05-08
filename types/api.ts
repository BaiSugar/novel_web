export interface ApiEnvelope<T> {
  code: string;
  message: string;
  data: T;
  requestId?: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  requestId?: string;
  details?: unknown;
}

export interface NovelGenerationRequest {
  genre: string;
  premise: string;
  protagonist: string;
  tone: string;
  targetLength: string;
}

export interface NovelGenerationResult {
  title: string;
  synopsis: string;
  worldBuilding: string[];
  characters: Array<{
    name: string;
    role: string;
    motivation: string;
  }>;
  chapterOutline: Array<{
    chapter: number;
    title: string;
    hook: string;
  }>;
}

/** 作品项 */
export interface WorkItem {
  id: number;
  title: string;
  cover?: string;
  author: string;
  status: string;
  statusType: "draft" | "serial" | "completed";
  chapters: number;
  words: number;
  updatedAt: string;
  description?: string;
}

/** 作品列表分页响应 */
export interface WorkListResponse {
  data: WorkItem[];
  next_page_url: string | null;
}