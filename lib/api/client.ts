import { appConfig } from "@/lib/config/env";
import { API_CONTENT_TYPE, API_ENDPOINTS, API_ERROR_MESSAGES } from "@/lib/config/constants";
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

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  timeoutMs?: number;
  auth?: boolean;
  skipAuthRefresh?: boolean;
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
  const { auth = true, body, headers, skipAuthRefresh: _skipAuthRefresh, timeoutMs: _timeoutMs, ...requestOptions } = options;
  void _skipAuthRefresh;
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

    return payload as ApiEnvelope<T>;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

async function refreshTokens() {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return null;
  }

  try {
    const response = await sendRequest<AuthSession>(API_ENDPOINTS.auth.refresh, {
      method: "POST",
      body: { refreshToken },
      auth: false,
      skipAuthRefresh: true,
    });

    storeAuthTokens(response.data.tokens);
    return response.data;
  } catch {
    clearAuthTokens();
    return null;
  }
}

export async function requestApi<T>(path: string, options: RequestOptions = {}) {
  try {
    return await sendRequest<T>(path, options);
  } catch (error) {
    const shouldRefresh =
      error instanceof ApiClientError &&
      error.status === 401 &&
      options.auth !== false &&
      options.skipAuthRefresh !== true;

    if (!shouldRefresh) {
      throw error;
    }

    const refreshedSession = await refreshTokens();

    if (!refreshedSession) {
      throw error;
    }

    return sendRequest<T>(path, {
      ...options,
      skipAuthRefresh: true,
    });
  }
}