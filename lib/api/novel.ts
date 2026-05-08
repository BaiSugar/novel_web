import { API_ENDPOINTS } from "@/lib/config/constants";
import type { NovelGenerationRequest, NovelGenerationResult } from "@/types/api";
import { requestApi } from "./client";

export async function generateNovel(payload: NovelGenerationRequest) {
  return requestApi<NovelGenerationResult>(API_ENDPOINTS.generateNovel, {
    method: "POST",
    body: payload,
  });
}

export async function checkApiHealth() {
  return requestApi<{ status: string }>(API_ENDPOINTS.health);
}