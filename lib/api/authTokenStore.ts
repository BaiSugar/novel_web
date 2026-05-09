import { AUTH_STORAGE_KEYS } from "@/lib/config/constants";
import type { AuthTokens } from "@/types/api";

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
  if (!canUseStorage()) {
    return null;
  }

  return (
    window.localStorage.getItem(AUTH_STORAGE_KEYS.accessToken) ??
    window.sessionStorage.getItem(AUTH_STORAGE_KEYS.accessToken)
  );
}

export function getRefreshToken() {
  if (!canUseStorage()) {
    return null;
  }

  return window.localStorage.getItem(AUTH_STORAGE_KEYS.refreshToken);
}

export function storeAuthTokens(tokens: AuthTokens, rememberMe?: boolean) {
  if (!canUseStorage()) {
    return;
  }

  const expiresAt = Date.now() + tokens.expiresIn * 1000;

  if (rememberMe) {
    window.localStorage.setItem(AUTH_STORAGE_KEYS.accessToken, tokens.accessToken);
  } else {
    window.sessionStorage.setItem(AUTH_STORAGE_KEYS.accessToken, tokens.accessToken);
  }

  window.localStorage.setItem(AUTH_STORAGE_KEYS.refreshToken, tokens.refreshToken);
  window.localStorage.setItem(AUTH_STORAGE_KEYS.expiresAt, String(expiresAt));
}

export function clearAuthTokens() {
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