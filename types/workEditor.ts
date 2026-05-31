import type { AiEditorDiffProposal } from "@/types/ai";

export type EditorSaveStatus = "idle" | "saving" | "saved" | "failed";

export type EditorAiQuickActionId =
  | "aiContinueInline"
  | "aiPlotAdvice"
  | "aiExpandSelection";

export interface EditorAiShortcutBinding {
  actionId: EditorAiQuickActionId;
  key: string;
  enabled: boolean;
}

export type EditorAiQuickContextMode = "auto" | "cursorWindow" | "fullChapter";

export type EditorAiQuickPromptMode = "default" | "custom";

export type EditorAiQuickPromptTemplateId = number | null;

export interface EditorAiQuickActionSetting {
  actionId: EditorAiQuickActionId;
  promptMode: EditorAiQuickPromptMode;
  promptCategoryId: number | null;
  promptCategoryName: string | null;
  promptTemplateId: EditorAiQuickPromptTemplateId;
  promptTemplateLabel: string | null;
  customPrompt: string;
  contextMode: EditorAiQuickContextMode;
  contextBeforeMaxLength: number;
  contextAfterMaxLength: number;
  chapterFullTextCount: number;
}

export interface EditorAiShortcutConfig {
  version: number;
  bindings: EditorAiShortcutBinding[];
  actionSettings: EditorAiQuickActionSetting[];
  updatedAt: string | null;
}

export interface EditorAiQuickActionPreferenceSetting {
  actionId: EditorAiQuickActionId;
  contextMode: EditorAiQuickContextMode;
  contextBeforeLength: number;
  contextAfterLength: number;
  chapterFullTextCount: number;
  promptMode: EditorAiQuickPromptMode;
  promptCategoryId: number | null;
  promptCategoryName: string | null;
  promptTemplateId: EditorAiQuickPromptTemplateId;
  promptTemplateLabel: string | null;
  customPrompt: string;
}

export interface EditorAiShortcutConfigRequest {
  version: number;
  bindings: EditorAiShortcutBinding[];
  actionSettings: EditorAiQuickActionPreferenceSetting[];
}

export interface EditorAiQuickActionPreferenceResponse {
  version: number;
  bindings: EditorAiShortcutBinding[];
  actionSettings?: EditorAiQuickActionPreferenceSetting[];
  settings?: EditorAiQuickActionPreferenceSetting[];
  actions?: EditorAiQuickActionPreferenceSetting[];
  updatedAt?: string | null;
}

export interface EditorAiQuickActionMeta {
  id: EditorAiQuickActionId;
  label: string;
  description: string;
  defaultKey: string;
}

export type EditorAiQuickResultActionId = Exclude<EditorAiQuickActionId, "aiContinueInline">;

export type EditorAiQuickGenerationStatus = "idle" | "waiting" | "streaming" | "completed" | "failed" | "canceled";

export type EditorAiQuickDisplayKind = "progress" | "content";

export interface EditorAiQuickResultState {
  id: string;
  actionId: EditorAiQuickResultActionId;
  chapterId: number;
  title: string;
  content: string;
  displayText: string;
  displayKind: EditorAiQuickDisplayKind;
  status: EditorAiQuickGenerationStatus;
  error: string | null;
  selectionRange?: EditorTextRange;
}

export interface EditorTextRange {
  from: number;
  to: number;
}

export interface EditorDiffTextRange {
  start: number;
  end: number;
}

export interface EditorCanvasDiffSnapshot {
  chapterId: number;
  plainText: string;
  documentId: string;
  docVersion?: string;
  caretOffset: number;
  selection: EditorDiffTextRange;
}

export interface EditorCanvasSnapshot {
  chapterId: number;
  plainText: string;
  beforeCursor: string;
  afterCursor: string;
  selectedText: string;
  canReplaceSelection: boolean;
  cursorPosition: number;
  selectionRange: EditorTextRange;
}

export interface EditorCanvasDiffPreviewOperation {
  id: string;
  range: EditorDiffTextRange;
  oldText: string;
  newText: string;
  reason?: string;
}

export interface EditorCanvasDiffPreview {
  id: string;
  chapterId: number;
  title: string;
  operations: EditorCanvasDiffPreviewOperation[];
}

export interface EditorAiActionRequest {
  actionId: EditorAiQuickActionId;
  snapshot: EditorCanvasSnapshot;
  modelId?: number;
  metadata?: {
    novelId?: number;
    chapterId?: number;
    scene?: string;
    quickWriting?: {
      chapterFullTextCount?: number;
    };
  };
  expandInstruction?: string;
  actionSettings?: EditorAiQuickActionSetting;
}

export type EditorAiChatMessageRole = "user" | "assistant";

export type EditorAiChatDiffProposalStatus =
  | "pending"
  | "applying"
  | "applied"
  | "stale"
  | "invalid"
  | "dismissed";

export interface EditorAiChatDiffProposalApplyResult {
  status: Exclude<EditorAiChatDiffProposalStatus, "pending" | "applying" | "dismissed">;
  message: string;
}

export interface EditorAiChatDiffProposalRevealOptions {
  showPreview?: boolean;
}

export type EditorAiChatDiffProposalRevealHandler = (
  proposal: AiEditorDiffProposal,
  operationId: string,
  options?: EditorAiChatDiffProposalRevealOptions,
) => void;

export type EditorAiChatToolEventStatus = "running" | "completed" | "failed" | "interrupted";

export type EditorAiChatStreamPart =
  | { id: string; kind: "content"; content: string }
  | { id: string; kind: "reasoning"; content: string }
  | { id: string; kind: "tool"; toolCallId: string };

export interface EditorAiChatToolResultItem {
  title: string;
  detail: string | null;
}

export interface EditorAiChatToolEvent {
  id: string;
  toolCallId: string;
  name: string;
  title: string;
  items: EditorAiChatToolResultItem[];
  status: EditorAiChatToolEventStatus;
  input?: unknown;
  output?: unknown;
}

export interface EditorAiChatMessage {
  id: string;
  role: EditorAiChatMessageRole;
  content: string;
  status?: "waiting" | "streaming" | "completed" | "failed" | "canceled";
  toolEvents?: EditorAiChatToolEvent[];
  streamParts?: EditorAiChatStreamPart[];
  remoteMessageId?: number;
  jobId?: number;
  reasoningContent?: string;
  reasoningCollapsed?: boolean;
  reasoningCompact?: boolean;
  diffProposal?: AiEditorDiffProposal;
  diffProposalStatus?: EditorAiChatDiffProposalStatus;
  diffProposalMessage?: string | null;
}

export interface EditorAiChatContextChapter {
  id: number;
  title: string;
  words: number;
  content: string[];
}

export interface EditorAiChatPanelContext {
  workId: number;
  activeChapter: EditorAiChatContextChapter | null;
  activeDiffSnapshot?: EditorCanvasDiffSnapshot | null;
}

export interface EditorInlineCompletionState {
  text: string;
  displayText?: string;
  displayKind?: EditorAiQuickDisplayKind;
  chapterId: number;
  anchor: number;
  createdAt: number;
}

export interface EditorCanvasHandle {
  insertTextAtSelection: (content: string) => boolean;
  insertTextAtPosition: (position: number, content: string) => boolean;
  insertTextAtEnd: (content: string) => boolean;
  replaceTextRange: (range: EditorTextRange, content: string) => boolean;
  replaceTextRanges: (operations: Array<{ range: EditorTextRange; content: string }>) => boolean;
  revealTextRange: (range: EditorDiffTextRange) => boolean;
  getSnapshot: () => EditorCanvasSnapshot | null;
  getDiffSnapshot: (docVersion?: string) => EditorCanvasDiffSnapshot | null;
  setInlineCompletion: (state: EditorInlineCompletionState) => boolean;
  clearInlineCompletion: () => void;
  acceptInlineCompletion: () => boolean;
}

export type EditorMemoScope = "global" | "local";

export interface EditorMemoFolder {
  id: string;
  apiId: number | null;
  parentId: string | null;
  parentApiId: number | null;
  name: string;
  scope: EditorMemoScope;
}

export interface EditorMemoItem {
  id: string;
  apiId: number | null;
  folderId: string | null;
  folderApiId: number | null;
  scope: EditorMemoScope;
  title: string;
  content: string;
  createdAt?: string;
  updatedAt: string;
}

export interface EditorMemoPanelConfig {
  title: string;
  defaultPosition: {
    top: number;
    left: number;
  };
  size: {
    width: number;
    height: number;
    minWidth: number;
    minHeight: number;
    sidebarWidth: number;
    viewportMargin: number;
    visibleWidthWhenOutOfView: number;
    visibleHeightWhenOutOfView: number;
  };
  pageSize: number;
  autoSaveDelayMs: number;
  searchPlaceholder: string;
  actions: {
    newFolder: string;
    newMemo: string;
    batch: string;
    exitBatch: string;
    batchDelete: string;
    delete: string;
    deleteFolder: string;
    close: string;
    resize: string;
    renameFolder: string;
    confirmFolderName: string;
    cancelFolderName: string;
    renameMemo: string;
    confirmMemoTitle: string;
    cancelMemoTitle: string;
  };
  folderName: {
    maxLength: number;
    createPlaceholder: string;
    renamePlaceholder: string;
    emptyError: string;
    duplicateError: string;
  };
  memoTitle: {
    maxLength: number;
    renamePlaceholder: string;
    emptyError: string;
  };
  statusText: {
    loading: string;
    loadFailed: string;
    retry: string;
    saving: string;
    saveFailed: string;
    createFailed: string;
    deleteFailed: string;
    folderCreateFailed: string;
    folderRenameFailed: string;
    folderDeleteFailed: string;
  };
  sections: Record<EditorMemoScope, string>;
  fields: {
    titleLabel: string;
    titlePlaceholder: string;
    contentLabel: string;
    contentPlaceholder: string;
  };
  metaLabels: {
    createdAt: string;
    updatedAt: string;
    wordCount: string;
  };
  emptyTitle: string;
  emptyDescription: string;
  savedStatus: string;
  defaultMemoTitle: string;
  itemCountUnit: string;
}

export interface EditorToolbarAction {
  id: string;
  label: string;
}

export interface AiGenerateSection {
  id: "style" | "requirement";
  categoryId: number;
  title: string;
  required?: boolean;
  customPromptPlaceholder: string;
  customPromptSource: "user_prompt";
  modeLabels: {
    quick: string;
    custom: string;
    more: string;
  };
}

export interface AiGeneratePanelConfig {
  title: string;
  tutorialLabel: string;
  advancedLabel: string;
  advancedDescription: string;
  modelLabel: string;
  plotLabel: string;
  plotHint?: string;
  plotShortcutHint: string;
  quickInputLabel: string;
  plotShortcutSuffix: string;
  plotPlaceholder: string;
  plotRequired: boolean;
  plotRequiredMessage: string;
  plotContextCategoryId: number;
  sections: AiGenerateSection[];
  disclaimer: string;
  generateLabel: string;
  maxPlotLength: number;
  customPromptMaxRows: number;
}

export interface EditorQuickAction {
  id: string;
  label: string;
  icon: string;
}

export interface EditorChapter {
  id: number;
  title: string;
  words: number;
  order: number;
  createdAt: string;
  content: string[];
  summary: string;
  isBookmarked?: boolean;
}

export interface EditorInfoItem {
  id: string;
  label: string;
  value: string;
}

export interface EditorInsightSection {
  id: string;
  title: string;
  description: string;
  items: string[];
}

export interface WorkEditorDocument {
  workId: number;
  title: string;
  genre: string;
  saveTime: string;
  totalPages: number;
  activePage: number;
  chapterLabel: string;
  chapterTools: EditorQuickAction[];
  toolbarActions: EditorToolbarAction[];
  chapters: EditorChapter[];
  insights: EditorInsightSection[];
  meta: EditorInfoItem[];
}
