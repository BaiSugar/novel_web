import { DEFAULT_API_TIMEOUT_MS, ENV_KEYS } from "./constants";

function parsePositiveInteger(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const appConfig = {
  apiBaseUrl: process.env[ENV_KEYS.apiBaseUrl]?.trim() ?? "",
  apiTimeoutMs: parsePositiveInteger(process.env[ENV_KEYS.apiTimeoutMs], DEFAULT_API_TIMEOUT_MS),
} as const;