import { appConfig } from "@/lib/config/env";
import { API_CONTENT_TYPE, API_ERROR_MESSAGES } from "@/lib/config/constants";
import type { ApiEnvelope, ApiErrorBody } from "@/types/api";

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

export async function requestApi<T>(path: string, options: RequestOptions = {}) {
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), options.timeoutMs ?? appConfig.apiTimeoutMs);

  try {
    const response = await fetch(resolveApiUrl(path), {
      ...options,
      headers: {
        Accept: API_CONTENT_TYPE,
        "Content-Type": API_CONTENT_TYPE,
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    const payload = await parseJsonSafely(response);

    if (!response.ok) {
      const body = payload as ApiErrorBody | undefined;
      throw new ApiClientError(body?.message ?? response.statusText, response.status, body);
    }

    return payload as ApiEnvelope<T>;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}