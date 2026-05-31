import { appConfig } from "@/lib/config/env";
import {
  API_CONTENT_TYPE,
  API_ENDPOINTS,
  API_ERROR_MESSAGES,
  API_STREAM_CONTENT_TYPE,
} from "@/lib/config/constants";
import type { ApiEnvelope, ApiErrorBody, AuthSession } from "@/types/api";

import { clearAuthTokens, getAccessToken, getRefreshToken, storeAuthTokens } from "./authTokenStore";

export class ApiClientError extends Error {
  readonly status: number;
  readonly body?: ApiErrorBody;

  constructor(message: string, status: number, body?: ApiErrorBody) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.body = body;
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  timeoutMs?: number;
  auth?: boolean;
}

export interface ApiStreamResult {
  response: Response;
  stream: ReadableStream<Uint8Array>;
  abort: () => void;
}

function resolveApiUrl(path: string) {
  if (!appConfig.apiBaseUrl) {
    throw new ApiClientError(API_ERROR_MESSAGES.missingBaseUrl, 0);
  }

  return new URL(path, appConfig.apiBaseUrl).toString();
}

async function parseJsonSafely(response: Response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiClientError(API_ERROR_MESSAGES.invalidJson, response.status);
  }
}

async function sendRequest<T>(path: string, options: RequestOptions = {}) {
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), options.timeoutMs ?? appConfig.apiTimeoutMs);
  const { auth = true, body, headers, timeoutMs: _timeoutMs, ...requestOptions } = options;
  void _timeoutMs;
  const accessToken = auth ? getAccessToken() : null;

  try {
    const response = await fetch(resolveApiUrl(path), {
      ...requestOptions,
      headers: {
        Accept: API_CONTENT_TYPE,
        "Content-Type": API_CONTENT_TYPE,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await parseJsonSafely(response);

    if (!response.ok) {
      const errorBody = payload as ApiErrorBody | undefined;
      throw new ApiClientError(errorBody?.message ?? response.statusText, response.status, errorBody);
    }

    const envelope = payload as ApiEnvelope<T> | null;
    if (envelope?.code === "UNAUTHORIZED") {
      throw new ApiClientError(
        envelope.message ?? "未登录",
        401,
        { code: envelope.code, message: envelope.message },
      );
    }

    return payload as ApiEnvelope<T>;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

async function sendStreamRequest(path: string, options: RequestOptions = {}): Promise<ApiStreamResult> {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? appConfig.aiGenerationTimeoutMs;
  const timeout = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  const { auth = true, body, headers, timeoutMs: _timeoutMs, signal, ...requestOptions } = options;
  void _timeoutMs;
  const accessToken = auth ? getAccessToken() : null;
  const abortFromCaller = () => controller.abort(signal?.reason);

  if (signal?.aborted) {
    abortFromCaller();
  } else {
    signal?.addEventListener("abort", abortFromCaller, { once: true });
  }

  try {
    const response = await fetch(resolveApiUrl(path), {
      ...requestOptions,
      headers: {
        Accept: API_STREAM_CONTENT_TYPE,
        "Content-Type": API_CONTENT_TYPE,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const payload = await parseJsonSafely(response);
      const errorBody = payload as ApiErrorBody | undefined;
      throw new ApiClientError(errorBody?.message ?? response.statusText, response.status, errorBody);
    }

    if (!response.body) {
      throw new ApiClientError(API_ERROR_MESSAGES.emptyStream, response.status);
    }

    return {
      response,
      stream: response.body,
      abort: () => controller.abort(),
    };
  } catch (error) {
    signal?.removeEventListener("abort", abortFromCaller);
    throw error;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

// ---- Token 刷新互斥锁 ----
// 同一时刻只允许一个刷新请求，并发 401 排队等待同一个结果

let refreshPromise: Promise<string> | null = null;

async function performTokenRefresh(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearAuthTokens();
    redirectToLogin();
    throw new ApiClientError("缺少 refresh token，请重新登录", 401);
  }

  const envelope = await sendRequest<AuthSession>(API_ENDPOINTS.auth.refresh, {
    method: "POST",
    body: { refreshToken },
    auth: false,
  });

  storeAuthTokens(envelope.data.tokens);
  return envelope.data.tokens.accessToken;
}

const NO_REFRESH_PATHS: ReadonlySet<string> = new Set([
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.refresh,
  API_ENDPOINTS.auth.logout,
]);

function redirectToLogin() {
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

function isDomAbortError(error: unknown) {
  return typeof DOMException !== "undefined" && error instanceof DOMException && error.name === "AbortError";
}

function isBackendUnavailableError(error: unknown) {
  return (
    error instanceof TypeError ||
    isDomAbortError(error) ||
    (error instanceof ApiClientError && error.status === 0)
  );
}

function isCallerCanceledRequest(options: RequestOptions, error: unknown) {
  return Boolean(options.signal?.aborted && isDomAbortError(error));
}

function shouldRedirectToLogin(path: string, options: RequestOptions, error: unknown) {
  return (
    options.auth !== false &&
    !NO_REFRESH_PATHS.has(path) &&
    !isCallerCanceledRequest(options, error) &&
    isBackendUnavailableError(error)
  );
}

function clearSessionAndRedirectToLogin() {
  clearAuthTokens();
  redirectToLogin();
}

export async function requestApi<T>(path: string, options: RequestOptions = {}) {
  try {
    return await sendRequest<T>(path, options);
  } catch (error) {
    if (shouldRedirectToLogin(path, options, error)) {
      clearSessionAndRedirectToLogin();
      throw error;
    }

    const isUnauthorized =
      error instanceof ApiClientError &&
      error.status === 401 &&
      options.auth !== false;

    if (!isUnauthorized) {
      throw error;
    }

    // 登录 / 注册 / 刷新 / 登出自身的 401 不尝试刷新，直接跳登录
    if (NO_REFRESH_PATHS.has(path)) {
      clearAuthTokens();
      redirectToLogin();
      throw error;
    }

    // 排队刷新：同一时刻只允许一个刷新，并发请求共享结果
    if (!refreshPromise) {
      refreshPromise = performTokenRefresh().finally(() => {
        refreshPromise = null;
      });
    }

    try {
      await refreshPromise;
      // 刷新成功后重试原请求，getAccessToken 会拿到新 token
      return await sendRequest<T>(path, options);
    } catch {
      // 刷新失败 → 清 token → 跳登录
      clearAuthTokens();
      redirectToLogin();
      throw error;
    }
  }
}

export async function requestApiStream(path: string, options: RequestOptions = {}) {
  try {
    return await sendStreamRequest(path, options);
  } catch (error) {
    if (shouldRedirectToLogin(path, options, error)) {
      clearSessionAndRedirectToLogin();
      throw error;
    }

    const isUnauthorized =
      error instanceof ApiClientError &&
      error.status === 401 &&
      options.auth !== false;

    if (!isUnauthorized) {
      throw error;
    }

    if (NO_REFRESH_PATHS.has(path)) {
      clearAuthTokens();
      redirectToLogin();
      throw error;
    }

    if (!refreshPromise) {
      refreshPromise = performTokenRefresh().finally(() => {
        refreshPromise = null;
      });
    }

    try {
      await refreshPromise;
      return await sendStreamRequest(path, options);
    } catch {
      clearAuthTokens();
      redirectToLogin();
      throw error;
    }
  }
}