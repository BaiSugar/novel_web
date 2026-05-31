import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFile() {
  try {
    const envBuffer = readFileSync(resolve(process.cwd(), ".env"));
    const hasNullBytes = envBuffer.includes(0);
    const raw = hasNullBytes ? envBuffer.toString("utf16le") : envBuffer.toString("utf8");
    const content = raw.replace(/^\uFEFF/, "");

    const result = {};
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      result[trimmed.slice(0, idx)] = trimmed.slice(idx + 1);
    }
    return result;
  } catch {
    return {};
  }
}

const localEnv = loadEnvFile();

const nextConfig = {
  output: "standalone",
  env: {
    NEXT_PUBLIC_API_BASE_URL: localEnv.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_API_TIMEOUT_MS: localEnv.NEXT_PUBLIC_API_TIMEOUT_MS,
    NEXT_PUBLIC_USE_MOCK: localEnv.NEXT_PUBLIC_USE_MOCK,
  },
};

export default nextConfig;