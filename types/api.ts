export interface ApiEnvelope<T> {
  code: string;
  message: string;
  data: T;
  requestId?: string;
}

export type AuthRole = "ADMIN" | "AUTHOR";

export type AuthUserStatus = "ACTIVE" | "BANNED" | "DELETED";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: AuthRole;
  status: AuthUserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthSession {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  account: string;
  password: string;
  rememberMe?: boolean;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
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

export type ApiPrimitiveId = string | number;

export interface PaginatedResponse<T> {
  data: T[];
  total?: number;
  next_page_url?: string | null;
}

/** 作品类型：NOVEL（小说）、SCRIPT（剧本） */
export type BookType = "NOVEL" | "SCRIPT";

/** 作品项（新 RESTful API） */
export interface Book {
  id: number;
  userId: number;
  name: string;
  description: string;
  type: BookType;
  totalWords: number;
  order: number;
  archived: boolean;
  isTrash: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 作品列表分页响应 */
export interface PaginatedItemsResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 章节列表项（不含正文，正文通过章节详情接口按需加载） */
export interface ChapterListItem {
  id: number;
  bookId: number;
  title: string;
  order: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  summary: string | null;
}

/** 章节详情项（新 RESTful API） */
export interface Chapter extends ChapterListItem {
  content: string | null;
}

/** 创建/更新作品请求 */
export interface CreateBookRequest {
  name: string;
  description?: string;
  type?: BookType;
}

export type UpdateBookRequest = Partial<CreateBookRequest>;

/** 归档请求 */
export interface ArchiveBookRequest {
  archived: boolean;
}

/** 创建章节请求 */
export interface CreateChapterRequest {
  title: string;
  content?: string;
  summary?: string;
}

export type UpdateChapterRequest = Partial<CreateChapterRequest>;

/** 章节排序请求 */
export interface ReorderChaptersRequest {
  ids: number[];
}
