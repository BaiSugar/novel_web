import { DEFAULT_API_TIMEOUT_MS, DEFAULT_AI_GENERATION_TIMEOUT_MS, ENV_KEYS } from "./constants";

function parsePositiveInteger(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const appConfig = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "",
  apiTimeoutMs: parsePositiveInteger(process.env.NEXT_PUBLIC_API_TIMEOUT_MS, DEFAULT_API_TIMEOUT_MS),
  aiGenerationTimeoutMs: parsePositiveInteger(
    process.env.NEXT_PUBLIC_AI_GENERATION_TIMEOUT_MS,
    DEFAULT_AI_GENERATION_TIMEOUT_MS,
  ),
  useMock: process.env.NEXT_PUBLIC_USE_MOCK?.trim() === "true",
} as const;