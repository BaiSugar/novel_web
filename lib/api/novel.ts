import { API_ENDPOINTS } from "@/lib/config/constants";
import type { ApiPrimitiveId, PaginatedResponse, NovelGenerationRequest, NovelGenerationResult } from "@/types/api";
import type { LikeCaseResponse, CaseDetail } from "@/types/case";
import type {
  AskMessage,
  AskMessageRequest,
  BatchChapterSummaryRequest,
  BatchChapterTitleRequest,
  ContinueChapterRequest,
  CreateNovelEntityResponse,
  NovelBookDir,
  NovelBookItem,
  NovelChapterItem,
  NovelKnowledgeItem,
  NovelSimpleDir,
  PosterGenerationRequest,
  PosterStatusParams,
} from "@/types/novel";
import type { AccessApplicationItem, CollectedByUserItem, CollectedUser, ShortcutItem } from "@/types/shortcut";
import type { ProductGroup, UserQuotaInfo } from "@/types/user";
import type { WorkflowDetail, WorkflowRunGroup, WorkflowRunGroupDetail } from "@/types/workflow";
import { requestApi } from "./client";

const { novel } = API_ENDPOINTS;

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue | QueryValue[]>;
type UnknownRecord = Record<string, unknown>;

function toQueryString(params?: QueryParams) {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      searchParams.set(key, value.filter((item) => item !== undefined && item !== null).join(","));
      continue;
    }

    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

function withQuery(path: string, params?: QueryParams) {
  return `${path}${toQueryString(params)}`;
}

export async function generateNovel(payload: NovelGenerationRequest) {
  return requestApi<NovelGenerationResult>(API_ENDPOINTS.generateNovel, {
    method: "POST",
    body: payload,
  });
}

export async function checkApiHealth() {
  return requestApi<{ status: string }>(API_ENDPOINTS.health);
}

export function fetchUserQuotaInfo(payload: UnknownRecord = {}) {
  return requestApi<UserQuotaInfo>(novel.userInfo, {
    method: "POST",
    body: payload,
  });
}

export function fetchProductList() {
  return requestApi<ProductGroup[]>(novel.productList);
}

export function fetchNovelBooks(params: {
  archived?: number;
  is_trash?: number;
  dir_id?: ApiPrimitiveId;
  page: number;
  per_page: number;
  keyword?: string;
}) {
  return requestApi<PaginatedResponse<NovelBookItem>>(withQuery(novel.booksPaginate, params));
}

export function fetchNovelBookInfo(id: ApiPrimitiveId) {
  return requestApi<NovelBookItem>(withQuery(novel.bookInfo, { id }));
}

export function fetchNovelBookDirs(id: ApiPrimitiveId) {
  return requestApi<NovelBookDir[]>(withQuery(novel.bookDirs, { id }));
}

export function createNovelBook(payload: UnknownRecord) {
  return requestApi<unknown>(novel.createBook, {
    method: "POST",
    body: payload,
  });
}

export function updateNovelBook(payload: UnknownRecord) {
  return requestApi<unknown>(novel.updateBook, {
    method: "POST",
    body: payload,
  });
}

export function deleteNovelBook(id: ApiPrimitiveId) {
  return requestApi<unknown>(novel.deleteBook, {
    method: "POST",
    body: { id },
  });
}

export function fetchNovelChapters(bookId: ApiPrimitiveId) {
  return requestApi<NovelChapterItem[]>(withQuery(novel.chapters, { book_id: bookId }));
}

export function fetchNovelChapter(chapterId: ApiPrimitiveId) {
  return requestApi<NovelChapterItem>(withQuery(novel.chapter, { chapter_id: chapterId }));
}

export function createNovelChapter(payload: { book_id: ApiPrimitiveId; volume_id?: ApiPrimitiveId }) {
  return requestApi<CreateNovelEntityResponse>(novel.createChapter, {
    method: "POST",
    body: payload,
  });
}

export function updateNovelChapterContent(payload: { chapter_id: ApiPrimitiveId; content: string }) {
  return requestApi<unknown>(novel.updateChapterContent, {
    method: "POST",
    body: payload,
  });
}

export function updateNovelChapterTitle(payload: { chapter_id: ApiPrimitiveId; title: string }) {
  return requestApi<unknown>(novel.updateChapterTitle, {
    method: "POST",
    body: payload,
  });
}

export function fetchNovelGlossary(bookId: ApiPrimitiveId) {
  return requestApi<NovelKnowledgeItem[]>(withQuery(novel.glossary, { id: bookId }));
}

export function fetchNovelGlossaryDirs(bookId: ApiPrimitiveId) {
  return requestApi<NovelSimpleDir[]>(withQuery(novel.glossaryDirs, { id: bookId }));
}

export function createNovelGlossary(payload: UnknownRecord) {
  return requestApi<CreateNovelEntityResponse>(novel.createGlossary, {
    method: "POST",
    body: payload,
  });
}

export function updateNovelGlossary(payload: UnknownRecord) {
  return requestApi<unknown>(novel.updateGlossary, {
    method: "POST",
    body: payload,
  });
}

export function fetchNovelCharacters(bookId: ApiPrimitiveId) {
  return requestApi<NovelKnowledgeItem[]>(withQuery(novel.characters, { id: bookId }));
}

export function fetchNovelCharacterDirs(bookId: ApiPrimitiveId) {
  return requestApi<NovelSimpleDir[]>(withQuery(novel.characterDirs, { id: bookId }));
}

export function createNovelCharacter(payload: UnknownRecord) {
  return requestApi<CreateNovelEntityResponse>(novel.createCharacter, {
    method: "POST",
    body: payload,
  });
}

export function updateNovelCharacter(payload: UnknownRecord) {
  return requestApi<unknown>(novel.updateCharacter, {
    method: "POST",
    body: payload,
  });
}

export function continueNovelChapter(payload: ContinueChapterRequest) {
  return requestApi<unknown>(novel.continueChapter, {
    method: "POST",
    body: payload,
  });
}

export function createBatchChapterSummary(payload: BatchChapterSummaryRequest) {
  return requestApi<unknown>(novel.batchChapterSummary, {
    method: "POST",
    body: payload,
  });
}

export function fetchBatchChapterSummaryRun(id: ApiPrimitiveId) {
  return requestApi<unknown>(novel.batchChapterSummaryRun(id));
}

export function stopBatchChapterSummary(id: ApiPrimitiveId) {
  return requestApi<unknown>(novel.stopBatchChapterSummary(id), {
    method: "POST",
  });
}

export function createBatchChapterTitle(payload: BatchChapterTitleRequest) {
  return requestApi<unknown>(novel.batchChapterTitle, {
    method: "POST",
    body: payload,
  });
}

export function createNovelPoster(payload: PosterGenerationRequest) {
  return requestApi<unknown>(novel.createPoster, {
    method: "POST",
    body: payload,
  });
}

export function fetchNovelPosterStatus(params: PosterStatusParams) {
  return requestApi<unknown>(withQuery(novel.createPosterStatus, { task_id: params.task_id }));
}

export function initAsk(payload: AskMessageRequest) {
  return requestApi<unknown>(novel.initAsk, {
    method: "POST",
    body: payload,
  });
}

export function fetchAskMessages(contextId: ApiPrimitiveId) {
  return requestApi<AskMessage[]>(withQuery(novel.askMessages, { context_id: contextId }));
}

export function editAskMessage(payload: { context_id: ApiPrimitiveId; id: ApiPrimitiveId; content: string }) {
  return requestApi<unknown>(novel.editAskMessage, {
    method: "POST",
    body: payload,
  });
}

export function deleteAskMessage(payload: { context_id: ApiPrimitiveId; id: ApiPrimitiveId }) {
  return requestApi<unknown>(novel.deleteAskMessage, {
    method: "POST",
    body: payload,
  });
}

export function fetchShortcuts(params: { type: number | string }) {
  return requestApi<ShortcutItem[]>(withQuery(novel.shortcuts, params));
}

export function fetchShortcutApplications(params: { page: number; per_page: number }) {
  return requestApi<PaginatedResponse<AccessApplicationItem>>(
    withQuery(novel.shortcutApplicationReceived, params)
  );
}

export function processShortcutApplication(payload: {
  id: ApiPrimitiveId;
  status: string | number;
  reply_reason?: string;
  valid_days?: number | null;
}) {
  return requestApi<unknown>(novel.shortcutApplicationProcess, {
    method: "POST",
    body: payload,
  });
}

export function fetchShortcutCollectedUsers(params: {
  shortcut_id: ApiPrimitiveId;
  page: number;
  per_page: number;
}) {
  return requestApi<PaginatedResponse<CollectedUser>>(
    withQuery(novel.shortcutCollectedUsers, params)
  );
}

export function fetchShortcutCollectedByUsers(uids: ApiPrimitiveId[]) {
  return requestApi<CollectedByUserItem[]>(withQuery(novel.shortcutCollectedByUsers, { uids }));
}

export function fetchNovelWorkflowDetail(id: ApiPrimitiveId, edit?: boolean) {
  return requestApi<WorkflowDetail>(withQuery(novel.workflow(id), { edit: edit ? 1 : undefined }));
}

export function fetchNovelWorkflows(params: QueryParams = {}) {
  return requestApi<PaginatedResponse<WorkflowDetail>>(withQuery(novel.workflowList, params));
}

export function fetchNovelWorkflowFavorites(params: QueryParams = {}) {
  return requestApi<PaginatedResponse<WorkflowDetail>>(withQuery(novel.workflowFavorites, params));
}

export function runNovelWorkflow(payload: UnknownRecord) {
  return requestApi<unknown>(novel.workflowRun, {
    method: "POST",
    body: payload,
  });
}

export function fetchNovelWorkflowRunGroups(params: {
  page: number;
  pageSize: number;
  onlyRunning?: boolean;
}) {
  return requestApi<PaginatedResponse<WorkflowRunGroup>>(
    withQuery(novel.workflowRunGroups, {
      ...params,
      onlyRunning: params.onlyRunning === undefined ? undefined : Number(params.onlyRunning),
    })
  );
}

export function fetchNovelWorkflowRunGroup(id: ApiPrimitiveId) {
  return requestApi<WorkflowRunGroupDetail>(novel.workflowRunGroup(id));
}

export function fetchWorkflowApplications(params: { page: number; per_page: number }) {
  return requestApi<PaginatedResponse<AccessApplicationItem>>(
    withQuery(novel.workflowApplicationReceived, params)
  );
}

export function processWorkflowApplication(payload: {
  id: ApiPrimitiveId;
  status: string | number;
  reply_reason?: string;
  valid_days?: number | null;
}) {
  return requestApi<unknown>(novel.workflowApplicationProcess, {
    method: "POST",
    body: payload,
  });
}

export function fetchWorkflowCollectedUsers(params: {
  workflow_id: ApiPrimitiveId;
  page: number;
  per_page: number;
}) {
  return requestApi<PaginatedResponse<CollectedUser>>(
    withQuery(novel.workflowCollectedUsers, params)
  );
}

export function fetchWorkflowCollectedByUsers(uids: ApiPrimitiveId[]) {
  return requestApi<CollectedByUserItem<WorkflowDetail>[]>(
    withQuery(novel.workflowCollectedByUsers, { uids })
  );
}

export function fetchPublicCaseDetail(id: ApiPrimitiveId) {
  return requestApi<CaseDetail>(withQuery(novel.caseDetailV1, { id }));
}

export function likePublicCase(id: ApiPrimitiveId) {
  return requestApi<LikeCaseResponse>(novel.likeCaseV1, {
    method: "POST",
    body: { id },
  });
}