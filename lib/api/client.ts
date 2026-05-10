import { appConfig } from "@/lib/config/env";
import { API_CONTENT_TYPE, API_ERROR_MESSAGES } from "@/lib/config/constants";
import type { ApiEnvelope, ApiErrorBody } from "@/types/api";

import { clearAuthTokens, getAccessToken } from "./authTokenStore";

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

function redirectToLogin() {
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

export async function requestApi<T>(path: string, options: RequestOptions = {}) {
  try {
    return await sendRequest<T>(path, options);
  } catch (error) {
    const isUnauthorized =
      error instanceof ApiClientError &&
      error.status === 401 &&
      options.auth !== false;

    if (!isUnauthorized) {
      throw error;
    }

    clearAuthTokens();
    redirectToLogin();
    throw error;
  }
}