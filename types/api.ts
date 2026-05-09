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
