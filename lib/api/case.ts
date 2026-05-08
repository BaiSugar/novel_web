import { API_ENDPOINTS } from "@/lib/config/constants";
import type { ApiEnvelope } from "@/types/api";
import type {
  CaseDetail,
  CaseItem,
  CaseListResponse,
  LikeCaseResponse,
} from "@/types/case";
import { requestApi } from "./client";

export interface FetchCasesParams {
  page: number;
  per_page: number;
}

export async function fetchCases(params: FetchCasesParams) {
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(params.page));
  searchParams.set("per_page", String(params.per_page));

  return requestApi<CaseListResponse>(
    `${API_ENDPOINTS.casesList}?${searchParams.toString()}`
  );
}

export async function fetchCaseDetail(id: number) {
  return requestApi<CaseDetail>(API_ENDPOINTS.caseDetail(id));
}

export async function likeCase(id: number) {
  return requestApi<LikeCaseResponse>(API_ENDPOINTS.caseLike(id), {
    method: "POST",
  });
}