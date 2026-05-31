import { AUTH_STORAGE_KEYS } from "@/lib/config/constants";
import type { AuthTokens } from "@/types/api";

/** accessToken 仅存内存，不持久化；页面刷新后丢失，走 401 自动刷新 */
let accessToken: string | null = null;

export interface StoredAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

/** token 剩余有效期低于此阈值（毫秒）时视为即将过期，默认 60 秒 */
export const TOKEN_EXPIRY_THRESHOLD_MS = 60_000;

export interface RememberedCredentials {
  account: string;
  password: string;
}

function canUseStorage() {
  return typeof window !== "undefined";
}

export function getAccessToken() {
  return accessToken;
}

export function getRefreshToken() {
  if (!canUseStorage()) {
    return null;
  }

  return window.localStorage.getItem(AUTH_STORAGE_KEYS.refreshToken);
}

export function storeAuthTokens(tokens: AuthTokens, rememberMe?: boolean) {
  void rememberMe;
  accessToken = tokens.accessToken;

  if (!canUseStorage()) {
    return;
  }

  const expiresAt = Date.now() + tokens.expiresIn * 1000;

  window.localStorage.setItem(AUTH_STORAGE_KEYS.refreshToken, tokens.refreshToken);
  window.localStorage.setItem(AUTH_STORAGE_KEYS.expiresAt, String(expiresAt));
}

export function clearAuthTokens() {
  accessToken = null;

  if (!canUseStorage()) {
    return;
  }

  window.sessionStorage.removeItem(AUTH_STORAGE_KEYS.accessToken);
  window.localStorage.removeItem(AUTH_STORAGE_KEYS.accessToken);
  window.localStorage.removeItem(AUTH_STORAGE_KEYS.refreshToken);
  window.localStorage.removeItem(AUTH_STORAGE_KEYS.expiresAt);
}

export function getTokenExpiresAt(): number | null {
  if (!canUseStorage()) {
    return null;
  }

  const raw = window.localStorage.getItem(AUTH_STORAGE_KEYS.expiresAt);
  if (!raw) return null;

  const ts = Number(raw);
  return Number.isFinite(ts) ? ts : null;
}

/** 判断 access token 是否已过期或即将过期（默认阈值 60 秒） */
export function isTokenExpiring(thresholdMs = TOKEN_EXPIRY_THRESHOLD_MS): boolean {
  const expiresAt = getTokenExpiresAt();
  if (expiresAt === null) return false;
  return Date.now() + thresholdMs >= expiresAt;
}

export function saveCredentials(credentials: RememberedCredentials) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(
    AUTH_STORAGE_KEYS.rememberedCredentials,
    JSON.stringify(credentials),
  );
}

export function loadCredentials(): RememberedCredentials | null {
  if (!canUseStorage()) {
    return null;
  }

  const raw = window.localStorage.getItem(AUTH_STORAGE_KEYS.rememberedCredentials);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.account === "string" && typeof parsed.password === "string") {
      return parsed as RememberedCredentials;
    }
  } catch {
    // corrupted storage entry
  }

  return null;
}

export function clearCredentials() {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEYS.rememberedCredentials);
}

const AUTH_COOKIE_NAME = "kose_authed";

export function setAuthCookie() {
  if (!canUseStorage()) {
    return;
  }

  document.cookie = `${AUTH_COOKIE_NAME}=1; path=/; max-age=2592000; SameSite=Lax`;
}

export function clearAuthCookie() {
  if (!canUseStorage()) {
    return;
  }

  document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0`;
}