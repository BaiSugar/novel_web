import type {
  AI_CONTEXT_ASSOCIATION_GROUP_KEYS,
  AI_CONTEXT_SOURCE_KEYS,
} from "@/lib/config/constants";

export type AiModelHealthStatus = "SMOOTH" | "CONGESTED" | "OUTAGE";

export type AiConversationMode = "STANDARD" | "AGENT";

export type AiConversationStatus = "ACTIVE" | "ARCHIVED" | "DELETED";

export type AiMessageRole = "SYSTEM" | "USER" | "ASSISTANT" | "TOOL";

export type AiMessageStatus = "ACTIVE" | "PENDING" | "SUPERSEDED" | "FAILED";

export type AiGenerationJobStatus = "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELED";

export type AiGenerationFailureCode = "AGENT_ITERATION_EXCEEDED" | (string & {});

export type AiModelSlotTag = "hot" | "free" | "new" | "beta";

export type AiFailoverStrategy = "SEQUENTIAL" | "ROUND_ROBIN";

export type AiReasoningEffort = "NONE" | "LOW" | "MEDIUM" | "HIGH" | "XHIGH";

export type AiModelCapability =
  | "TEXT_CHAT"
  | "TOOL_CALLING"
  | "STREAMING"
  | "IMAGE_GENERATION"
  | "MULTI_MODAL_INPUT"
  | "JSON_MODE";

export interface AiQuickWritingMetadata {
  chapterFullTextCount?: number;
}

export interface AiMetadata {
  novelId?: number;
  chapterId?: number;
  scene?: string;
  quickWriting?: AiQuickWritingMetadata;
}

export type AiEditorDiffMode = "novel_multi_diff" | "chapter_auto_diff";

export interface AiEditorDiffTextRange {
  start: number;
  end: number;
}

export interface AiEditorNovelMultiDiffRequest {
  mode: "novel_multi_diff";
  documentId?: string;
  docVersion?: string;
  baseHash: string;
  baseText: string;
  caretOffset: number;
  selection?: AiEditorDiffTextRange;
}

export interface AiEditorChapterAutoDiffRequest {
  mode: "chapter_auto_diff";
}

export type AiEditorDiffRequest = AiEditorNovelMultiDiffRequest | AiEditorChapterAutoDiffRequest;

export interface AiEditorDiffOperation {
  id: string;
  type: "replace";
  range: AiEditorDiffTextRange;
  oldText: string;
  newText: string;
  reason?: string;
}

export interface AiEditorDiffCursor {
  offset: number;
}

export interface AiEditorDiffTarget {
  novelId: number;
  chapterId: number;
  chapterTitle?: string;
}

export interface AiEditorDiffProposal {
  jobId: number;
  messageId: number;
  mode: AiEditorDiffMode;
  target?: AiEditorDiffTarget;
  documentId?: string;
  docVersion?: string;
  baseHash: string;
  baseLength: number;
  operations: AiEditorDiffOperation[];
  caret?: AiEditorDiffCursor;
  cursor?: AiEditorDiffCursor;
  summary?: string;
}

export type AiJsonRecord = Record<string, unknown>;

export interface AiTokenUsage {
  prompt: number;
  completion: number;
  total: number;
}

export interface AiModelPublicItem {
  id: number;
  name: string;
  description: string;
  temperature: number | null;
  tags: AiModelSlotTag[];
  status: AiModelHealthStatus;
}

export interface AiModelStateLatest {
  modelId: number;
  temperature: number;
}

export interface AiModelsResponse {
  items: AiModelPublicItem[];
  lastSelected: AiModelStateLatest | null;
}

export interface AiPromptStateTemplate {
  id: number;
  name: string;
  categoryId: number | null;
  categoryName: string | null;
}

export interface AiPromptStateLatestItem {
  categoryId: number;
  promptTemplate: AiPromptStateTemplate | null;
}

export type AiPromptStateLatest = AiPromptStateLatestItem[];

export interface UpdateAiModelStateRequest {
  modelId: number;
  temperature: number;
}

export interface UpdateAiPromptStateRequest {
  categoryId: number;
  promptTemplateId?: number | null;
}

export interface AiConversationModelSlotSnapshot {
  name: string;
  status: AiModelHealthStatus;
}

export interface AiConversationItem {
  id: number;
  userId: number;
  title: string;
  mode: AiConversationMode;
  modelId: number;
  systemPrompt: string | null;
  metadata: AiMetadata | null;
  status: AiConversationStatus;
  messageCount: number;
  lastMessageAt: string | null;
  modelSlot?: AiConversationModelSlotSnapshot | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAiConversationRequest {
  title?: string;
  mode?: AiConversationMode;
  modelId: number;
  systemPrompt?: string | null;
  metadata?: AiMetadata | null;
}

export type UpdateAiConversationRequest = Partial<CreateAiConversationRequest>;

export interface FetchAiConversationsParams {
  page?: number;
  pageSize?: number;
  status?: Exclude<AiConversationStatus, "DELETED">;
  novelId?: number;
  chapterId?: number;
  keyword?: string;
}

export type AiHistoryDialogStatusFilter = "ALL" | Exclude<AiConversationStatus, "DELETED">;

export type AiHistoryDialogScopeFilter = "CURRENT_WORK" | "ALL";

export interface AiConversationHistorySelection {
  conversation: AiConversationItem;
  selectedAt: number;
}

export interface AiPaginatedItems<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ArchiveAiConversationRequest {
  archived: boolean;
}

export interface AiToolCall {
  id?: string;
  type?: string;
  name?: string;
  arguments?: AiJsonRecord;
  [key: string]: unknown;
}

export interface AiMessageItem {
  id: number;
  conversationId: number;
  parentMessageId: number | null;
  role: AiMessageRole;
  status: AiMessageStatus;
  content: string;
  contentRedacted?: boolean;
  toolCalls: unknown[] | null;
  toolCallId: string | null;
  toolName: string | null;
  generationInput?: StartAiGenerationStreamRequest | null;
  diffProposal?: AiEditorDiffProposal | null;
  diff_proposal?: AiEditorDiffProposal | null;
  editProposal?: AiEditorDiffProposal | null;
  edit_proposal?: AiEditorDiffProposal | null;
  reasoningContent?: string | null;
  reasoning_content?: string | null;
  reasoning?: string | null;
  thinkingContent?: string | null;
  thinking_content?: string | null;
  metadata?: AiJsonRecord | null;
  streamParts?: unknown[] | null;
  stream_parts?: unknown[] | null;
  events?: unknown[] | null;
  tokenUsage: AiTokenUsage | null;
  modelId: number | null;
  jobId: number | null;
  seq: number;
  createdAt: string;
  updatedAt: string;
}

export interface FetchAiMessagesParams {
  cursor?: number;
  limit?: number;
  includeSuperseded?: boolean;
}

export interface AiMessageCursorPage {
  items: AiMessageItem[];
  nextCursor: number | null;
}

export interface AiGenerationCategoryContext {
  categoryId: number;
  content: string;
}

export interface StartAiGenerationStreamRequest {
  mode: AiConversationMode;
  modelId: number;
  temperature?: number;
  conversationId?: number;
  promptTemplateIds?: number[];
  promptInputs?: AiJsonRecord;
  userMessage?: string;
  contextItemIds?: number[];
  chapterIds?: number[];
  chapterSummaryIds?: number[];
  categoryContexts?: AiGenerationCategoryContext[];
  metadata?: AiMetadata;
  editorDiff?: AiEditorDiffRequest;
}

export interface RetryAiGenerationStreamRequest {
  targetMessageId: number;
}

export interface AiGenerationJobItem {
  id: number;
  conversationId: number;
  userId: number;
  mode: AiConversationMode;
  modelId: number;
  status: AiGenerationJobStatus;
  anchorMessageId: number | null;
  retryTargetId: number | null;
  clientRequestId: string | null;
  iterationCount: number;
  maxIterations: number;
  errorCode: AiGenerationFailureCode | null;
  errorMessage: string | null;
  tokenUsage: AiTokenUsage | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AiGenerationStreamEventName =
  | "job.created"
  | "message.delta"
  | "message.reasoning_delta"
  | "message.completed"
  | "tool.call"
  | "tool.result"
  | "job.iteration"
  | "edit.proposal"
  | "job.succeeded"
  | "job.failed"
  | "job.canceled"
  | "keepalive";

export type AiGenerationStreamEvent =
  | { event: "job.created"; data: { jobId: number; conversationId: number } }
  | { event: "message.delta"; data: { jobId: number; messageId: number; delta: string } }
  | { event: "message.reasoning_delta"; data: { jobId: number; messageId: number; delta: string } }
  | {
      event: "message.completed";
      data: {
        jobId: number;
        messageId: number;
        content: string;
        usage?: AiTokenUsage;
        toolCalls?: AiToolCall[];
      };
    }
  | { event: "tool.call"; data: { jobId: number; toolCallId: string; name: string; arguments: unknown } }
  | { event: "tool.result"; data: { jobId: number; toolCallId: string; name: string; result: unknown } }
  | { event: "job.iteration"; data: { jobId: number; iteration: number; maxIterations: number } }
  | { event: "edit.proposal"; data: AiEditorDiffProposal }
  | { event: "job.succeeded"; data: { jobId: number; result?: unknown } }
  | { event: "job.failed"; data: { jobId: number; errorCode: AiGenerationFailureCode; message: string } }
  | { event: "job.canceled"; data: { jobId: number } }
  | { event: "keepalive"; data: { ts: number | string } };

export interface AiStreamController {
  response: Response;
  stream: ReadableStream<Uint8Array>;
  abort: () => void;
}

export type AiContextSourceKey = typeof AI_CONTEXT_SOURCE_KEYS[keyof typeof AI_CONTEXT_SOURCE_KEYS];

export type AiContextAssociationSourceKey = typeof AI_CONTEXT_ASSOCIATION_GROUP_KEYS[keyof typeof AI_CONTEXT_ASSOCIATION_GROUP_KEYS];

export interface AiContextAssociationOption {
  id: number;
  label: string;
  description: string;
  folderId: number | null;
  folderName: string;
  words: number;
  order?: number | null;
  summaryId?: number | null;
  chapterSummaryId?: number | null;
  hasContent?: boolean;
  hasSummary?: boolean;
}

export type AiContextSourceSummary = {
  id?: number;
  key: AiContextSourceKey;
  name: string;
};

export interface AiContextItem {
  id: number;
  source: AiContextSourceSummary;
  folderId?: number | null;
  title: string;
  summary: string | null;
  renderedText?: string | null;
  selected?: boolean;
  order?: number | null;
  summaryId?: number | null;
  chapterSummaryId?: number | null;
  hasContent?: boolean;
  hasSummary?: boolean;
  contentAvailable?: boolean;
  summaryAvailable?: boolean;
}

export interface AiContextItemSelectionStateGroup {
  source: AiContextSourceSummary;
  contextItemIds: number[];
  selectedContextItemIds: number[];
  items: AiContextItem[];
}

export interface AiContextItemSelectionState {
  novelId?: number;
  groups: AiContextItemSelectionStateGroup[];
}

export interface FetchAiContextItemSelectionStateParams {
  novelId?: number;
}

export interface UpdateAiContextItemSelectionStateRequest {
  novelId: number;
  sourceKey: AiContextSourceKey;
  contextItemIds?: number[];
}

export interface FetchAiContextItemsParams {
  novelId?: number;
  sourceKey?: AiContextSourceKey;
  chapterId?: number;
  folderId?: number;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAiImageGenerationRequest {
  modelId: number;
  promptTemplateId?: number;
  promptInputs?: AiJsonRecord;
  prompt?: string;
  metadata?: AiMetadata;
  size?: string;
  quality?: string;
  n?: number;
  clientRequestId?: string;
}

export interface AiImageGenerationOptions {
  size?: string;
  quality?: string;
  n?: number;
}

export interface AiImageGenerationResult {
  urls: string[];
  [key: string]: unknown;
}

export interface AiImageGenerationJobItem {
  id: number;
  userId: number;
  modelId: number;
  status: AiGenerationJobStatus;
  clientRequestId: string | null;
  prompt: string;
  promptRedacted: boolean;
  promptHash: string | null;
  metadata: AiMetadata | null;
  options: AiImageGenerationOptions;
  result: AiImageGenerationResult | null;
  errorCode: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AiModelDefinitionSummary {
  id: number;
  identifier: string;
  displayName: string;
  enabled: boolean;
}

export interface AiModelSlotAdmin {
  id: number;
  displayName: string;
  description: string | null;
  tags: AiModelSlotTag[];
  sortOrder: number;
  enabled: boolean;
  failoverStrategy: AiFailoverStrategy;
  defaultTemperature: number | null;
  boundModelId: number | null;
  boundModel: AiModelDefinitionSummary | null;
  status: AiModelHealthStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertAiModelSlotRequest {
  id?: number;
  displayName?: string;
  description?: string;
  tags?: AiModelSlotTag[];
  sortOrder?: number;
  enabled?: boolean;
  failoverStrategy?: AiFailoverStrategy;
  defaultTemperature?: number | null;
  boundModelId?: number | null;
}

export interface BindAiModelSlotRequest {
  modelId: number | null;
}

export interface ModelDefinitionAdmin {
  id: number;
  identifier: string;
  displayName: string;
  contextWindow: number;
  maxOutputTokens: number;
  defaultTemperature: number;
  reasoningEffort: AiReasoningEffort;
  extraParams: AiJsonRecord | null;
  capabilities: AiModelCapability[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FetchModelDefinitionsParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
}

export interface UpsertModelDefinitionRequest {
  identifier?: string;
  displayName?: string;
  contextWindow?: number;
  maxOutputTokens?: number;
  defaultTemperature?: number;
  reasoningEffort?: AiReasoningEffort;
  extraParams?: AiJsonRecord | null;
  capabilities?: AiModelCapability[];
  enabled?: boolean;
}

export interface ProviderAccountAdmin {
  id: number;
  platform: string;
  label: string;
  baseUrl: string;
  apiKeyMasked: string;
  extraHeaders: AiJsonRecord | null;
  extraParams: AiJsonRecord | null;
  priority: number;
  weight: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FetchProviderAccountsParams {
  page?: number;
  pageSize?: number;
  platform?: string;
  enabled?: boolean;
}

export interface UpsertProviderAccountRequest {
  platform?: string;
  label?: string;
  baseUrl?: string;
  apiKey?: string;
  extraHeaders?: AiJsonRecord | null;
  extraParams?: AiJsonRecord | null;
  priority?: number;
  weight?: number;
  enabled?: boolean;
}

export interface ProviderAccountHealthAdmin {
  modelId: number;
  accountId: number;
  successCount: number;
  failureCount: number;
  p95LatencyMs: number | null;
  consecutiveFailures: number;
  circuitOpenUntil: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastErrorCode: string | null;
  updatedAt: string;
}

export interface ModelAccountBindingAdmin {
  modelId: number;
  accountId: number;
  priority: number;
  enabled: boolean;
  account: ProviderAccountAdmin;
  health: ProviderAccountHealthAdmin | null;
  createdAt: string;
  updatedAt: string;
}

export interface BindModelAccountRequest {
  accountId: number;
  priority?: number;
  enabled?: boolean;
}

export interface UpdateModelAccountBindingRequest {
  priority?: number;
  enabled?: boolean;
}

export interface ReorderModelAccountBindingsRequest {
  orders: Array<{
    accountId: number;
    priority: number;
  }>;
}

export interface FetchProviderAccountHealthParams {
  modelId?: number;
  accountId?: number;
  platform?: string;
}