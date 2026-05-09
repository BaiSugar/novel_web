import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function readLocalEnvFile() {
  const envBuffer = readFileSync(resolve(process.cwd(), ".env"));
  const hasNullBytes = envBuffer.includes(0);
  const content = hasNullBytes ? envBuffer.toString("utf16le") : envBuffer.toString("utf8");
  return content.replace(/^\uFEFF/, "");
}

function readLocalEnv() {
  try {
    return Object.fromEntries(
      readLocalEnvFile()
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#") && line.includes("="))
        .map((line) => {
          const separatorIndex = line.indexOf("=");
          return [line.slice(0, separatorIndex), line.slice(separatorIndex + 1)];
        }),
    );
  } catch {
    return {};
  }
}

const localEnv = readLocalEnv();

const nextConfig = {
  env: {
    NEXT_PUBLIC_API_BASE_URL: localEnv.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_API_TIMEOUT_MS: localEnv.NEXT_PUBLIC_API_TIMEOUT_MS,
    NEXT_PUBLIC_USE_MOCK: localEnv.NEXT_PUBLIC_USE_MOCK,
  },
};

export default nextConfig;