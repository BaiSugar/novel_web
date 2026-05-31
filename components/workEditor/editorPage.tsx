"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";

import { AiGenerationResultPushDialog } from "@/components/ai/aiGenerationResultPushDialog";
import { AiHistoryDialog } from "@/components/ai/aiHistoryDialog";
import { CreativeToolPromptDialog } from "@/components/home/creative/creativeToolPromptDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createNovelChapter,
  deleteNovelChapter,
  fetchChapterOutline,
  fetchNovelBookInfo,
  fetchNovelBooks,
  fetchNovelChapter,
  fetchNovelChapters,
  updateNovelChapter,
} from "@/lib/api/novel";
import { fetchEditorAiQuickActionPreference } from "@/lib/api/userPreferences";
import {
  AI_CHAPTER_OUTLINE_PANEL_CONFIG,
  AI_CONTINUE_PANEL_CONFIG,
  AI_GENERATE_PANEL_CONFIG,
  AI_POLISH_PANEL_CONFIG,
} from "@/lib/mock/workEditor";
import {
  CHAPTER_SUMMARY_DIALOG_TEXT,
  CHAPTER_SUMMARY_PROMPT_CONFIG,
  EDITOR_AUTOSAVE,
  EDITOR_CHAPTER_DELETE_DIALOG_TEXT,
  EDITOR_MEMO_PANEL_CONFIG,
  EDITOR_UI_TEXT,
  EDITOR_AI_CHAT_PANEL_LIMITS,
  EDITOR_AI_CHAT_PANEL_TEXT,
  EDITOR_AI_QUICK_ACTION_LIMITS,
  EDITOR_AI_QUICK_ACTION_TEXT,
  AI_WORK_GENERATE_PANEL_TEXT,
} from "@/lib/config/constants";
import { parseEditorContent, serializeEditorContent } from "@/lib/utils";
import { validateEditorDiffProposal } from "@/lib/utils/aiEditorDiff";
import {
  getEditorAiQuickResultTitle,
  runEditorAiQuickGeneration,
  type EditorAiQuickGenerationController,
} from "@/lib/utils/aiEditorQuickGeneration";
import {
  getDefaultEditorAiShortcutConfig,
  mergeEditorAiShortcutConfig,
} from "@/lib/utils/aiEditorShortcutStore";
import { appMessage } from "@/lib/utils/message";
import type { Book, Chapter, ChapterListItem, UpdateChapterRequest } from "@/types/api";
import type { AiConversationHistorySelection, AiEditorDiffProposal } from "@/types/ai";
import type { ChapterSummaryGenerationResponse } from "@/types/novel";
import type {
  EditorAiChatDiffProposalApplyResult,
  EditorAiChatDiffProposalRevealHandler,
  EditorAiQuickActionId,
  EditorAiQuickResultState,
  EditorCanvasDiffPreview,
  EditorCanvasHandle,
  EditorCanvasSnapshot,
  EditorDiffTextRange,
  EditorChapter,
  EditorInfoItem,
  EditorInsightSection,
  EditorQuickAction,
  EditorSaveStatus,
  EditorToolbarAction,
  WorkEditorDocument,
} from "@/types/workEditor";
import { AiQuickResultPopover } from "@/components/workEditor/aiQuickResultPopover";
import { AiShortcutSettingsDialog } from "@/components/workEditor/aiShortcutSettingsDialog";
import { ChapterSummaryDialog, type ChapterSummaryDialogBusyAction } from "@/components/workEditor/chapterSummaryDialog";
import { EditorCanvas } from "@/components/workEditor/editorCanvas";
import { EditorLeftPanel } from "@/components/workEditor/editorLeftPanel";
import { EditorMemoPanel } from "@/components/workEditor/editorMemoPanel";
import { EditorResizeHandle } from "@/components/workEditor/editorResizeHandle";
import {
  EditorRightPanel,
  type RightPanelTabId,
} from "@/components/workEditor/editorRightPanel";
import { EditorSecondaryPanel } from "@/components/workEditor/editorSecondaryPanel";
import { EditorTopbar } from "@/components/workEditor/editorTopbar";

const LEFT_PANEL_DEFAULT = 300;
const RIGHT_PANEL_DEFAULT = 640;
const SPLIT_CHAPTER_LIST_WIDTH = 240;
const AI_GENERATE_PANEL_DEFAULT = 568;
const LEFT_PANEL_MIN = 248;
const LEFT_PANEL_MAX = 420;
const RIGHT_PANEL_MIN = 260;
const SPLIT_PANEL_MIN = 280;

const EDITOR_TOOLBAR_ACTIONS: EditorToolbarAction[] = [
  { id: "aiWrite", label: "AI写作" },
  { id: "aiPolish", label: "AI扩写润色" },
  { id: "aiProof", label: "AI续写正文" },
  { id: "chapterCheck", label: "章纲" },
  { id: "aiOutline", label: "AI拆书" },
  { id: "aiReview", label: "AI审稿" },
  { id: "aiFix", label: "AI纠错" },
  { id: "aiRemove", label: "AI去痕" },
  { id: "moreTools", label: "更多AI工具" },
  { id: "scriptEdit", label: "剧本改编" },
];

const EDITOR_CHAPTER_TOOLS: EditorQuickAction[] = [
  { id: "newChapter", label: "新建章节", icon: "square-plus" },
  { id: "importChapter", label: "导入", icon: "file-plus-2" },
  { id: "sortChapter", label: "排序", icon: "arrow-up-down" },
  { id: "more", label: "更多", icon: "ellipsis" },
];

function genreLabel(type: string): string {
  return type === "SCRIPT" ? "剧本" : "小说";
}

function formatSaveTime(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function mapChapterListItem(apiChapter: ChapterListItem): EditorChapter {
  return {
    id: apiChapter.id,
    title: apiChapter.title,
    words: apiChapter.wordCount,
    order: apiChapter.order,
    createdAt: apiChapter.createdAt,
    content: [],
    summary: apiChapter.summary ?? "",
    isBookmarked: false,
  };
}

function mapChapterDetail(apiChapter: Chapter): Pick<EditorChapter, "content" | "words" | "title" | "createdAt" | "order" | "summary"> {
  return {
    title: apiChapter.title,
    words: apiChapter.wordCount,
    order: apiChapter.order,
    createdAt: apiChapter.createdAt,
    content: parseEditorContent(apiChapter.content ?? ""),
    summary: apiChapter.summary ?? "",
  };
}

function buildMeta(book: Book, chapterCount: number): EditorInfoItem[] {
  const status = book.archived ? "已归档" : book.isTrash ? "已删除" : "连载中";
  return [
    { id: "status", label: "状态", value: status },
    { id: "chapterCount", label: "章节", value: String(chapterCount) },
    { id: "wordCount", label: "总字数", value: `${book.totalWords} 字` },
    { id: "updatedAt", label: "最近保存", value: formatSaveTime(book.updatedAt) },
  ];
}

function buildDefaultInsights(): EditorInsightSection[] {
  return [
    {
      id: "empty",
      title: "开始前建议",
      description: "先建立第一章，再用 AI 工具补完节奏和悬念。",
      items: [],
    },
  ];
}

function buildEditorDocument(book: Book, chapters: ChapterListItem[]): WorkEditorDocument {
  return {
    workId: book.id,
    title: book.name,
    genre: genreLabel(book.type),
    saveTime: formatSaveTime(book.updatedAt),
    totalPages: 0,
    activePage: 0,
    chapterLabel: "",
    chapterTools: EDITOR_CHAPTER_TOOLS,
    toolbarActions: EDITOR_TOOLBAR_ACTIONS,
    chapters: chapters
      .slice()
      .sort((a, b) => b.order - a.order)
      .map(mapChapterListItem),
    insights: buildDefaultInsights(),
    meta: buildMeta(book, chapters.length),
  };
}

interface EditorPageProps {
  workId: number;
}

type DragSide = "left" | "right" | "split" | null;
type SecondarySelectionState = {
  source: "default" | "manual";
  chapterId: number | null;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getEditorCanvasDiffPreviewId(
  proposal: AiEditorDiffProposal,
  chapterId: number,
) {
  return `${proposal.jobId}-${proposal.messageId}-${chapterId}`;
}

function getEditorCanvasDiffPreviewProposalPrefix(proposal: AiEditorDiffProposal) {
  return `${proposal.jobId}-${proposal.messageId}-`;
}

function buildEditorCanvasDiffPreview(
  proposal: AiEditorDiffProposal,
  chapterId: number,
): EditorCanvasDiffPreview {
  return {
    id: getEditorCanvasDiffPreviewId(proposal, chapterId),
    chapterId,
    title: proposal.target?.chapterTitle?.trim() || proposal.documentId || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalTargetFallback,
    operations: proposal.operations.map((operation) => ({
      id: operation.id,
      range: operation.range,
      oldText: operation.oldText,
      newText: operation.newText,
      ...(operation.reason ? { reason: operation.reason } : {}),
    })),
  };
}

function getActiveChapter(
  chapters: EditorChapter[],
  activeChapterId: number | null,
) {
  return chapters.find((chapter) => chapter.id === activeChapterId) ?? null;
}

function getSummaryDialogChapter(
  chapters: EditorChapter[],
  summaryChapterId: number | null,
) {
  return chapters.find((chapter) => chapter.id === summaryChapterId) ?? null;
}

function chapterSavePatchEqual(
  a: UpdateChapterRequest | undefined,
  b: UpdateChapterRequest | undefined,
) {
  return Boolean(
    a &&
      b &&
      a.title === b.title &&
      a.content === b.content &&
      a.summary === b.summary
  );
}

function resolveGeneratedSummary(data: ChapterSummaryGenerationResponse) {
  const summary = data.summary?.trim();
  if (summary) return summary;
  return data.content?.join("\n").trim() ?? "";
}

function isEditorAiQuickResultActionId(actionId: EditorAiQuickActionId): actionId is EditorAiQuickResultState["actionId"] {
  return actionId !== "aiContinueInline";
}

function createEditorAiQuickResultId(actionId: EditorAiQuickActionId) {
  return `${actionId}-${Date.now()}`;
}

type PendingDiffRevealTask = {
  previewId: string | null;
  chapterId: number;
  range: EditorDiffTextRange;
  attempts: number;
};

export function EditorPage({ workId }: EditorPageProps) {
  const [document, setDocument] = useState<WorkEditorDocument | null>(null);
  const [currentBook, setCurrentBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const primaryEditorCanvasRef = useRef<EditorCanvasHandle | null>(null);
  const [chapters, setChapters] = useState<EditorChapter[]>([]);
  const [leftWidth, setLeftWidth] = useState(LEFT_PANEL_DEFAULT);
  const [rightWidth, setRightWidth] = useState(RIGHT_PANEL_DEFAULT);
  const [splitLeftRatio, setSplitLeftRatio] = useState(50);
  const [dragging, setDragging] = useState<DragSide>(null);
  const [activeChapterId, setActiveChapterId] = useState<number | null>(null);
  const [rightPanelMode, setRightPanelMode] =
    useState<RightPanelTabId | null>(null);
  const [secondarySelection, setSecondarySelection] =
    useState<SecondarySelectionState>({
      source: "default",
      chapterId: null,
    });

  const [chapterContentCache, setChapterContentCache] = useState<Map<number, string[]>>(new Map());
  const [chapterSaveStatus, setChapterSaveStatus] = useState<Map<number, EditorSaveStatus>>(new Map());
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const [summaryPromptDialogOpen, setSummaryPromptDialogOpen] = useState(false);
  const [summaryChapterId, setSummaryChapterId] = useState<number | null>(null);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [summaryBusyAction, setSummaryBusyAction] = useState<ChapterSummaryDialogBusyAction | null>(null);
  const [deleteChapterId, setDeleteChapterId] = useState<number | null>(null);
  const [deletingChapterId, setDeletingChapterId] = useState<number | null>(null);
  const [memoPanelOpen, setMemoPanelOpen] = useState(false);
  const [aiHistoryDialogOpen, setAiHistoryDialogOpen] = useState(false);
  const [selectedAiHistoryConversation, setSelectedAiHistoryConversation] = useState<AiConversationHistorySelection | null>(null);
  const [editorSelectedText, setEditorSelectedText] = useState("");
  const [aiPolishInitialText, setAiPolishInitialText] = useState("");
  const [aiShortcutConfig, setAiShortcutConfig] = useState(() => getDefaultEditorAiShortcutConfig());
  const [aiShortcutSettingsOpen, setAiShortcutSettingsOpen] = useState(false);
  const [aiQuickResult, setAiQuickResult] = useState<EditorAiQuickResultState | null>(null);
  const [aiChatDiffPreview, setAiChatDiffPreview] = useState<EditorCanvasDiffPreview | null>(null);
  const [aiQuickMemoPushResult, setAiQuickMemoPushResult] = useState<EditorAiQuickResultState | null>(null);
  const [aiChatMemoPushContent, setAiChatMemoPushContent] = useState("");
  const [aiQuickMemoPushWorks, setAiQuickMemoPushWorks] = useState<Book[]>([]);
  const [aiQuickMemoPushWorksLoading, setAiQuickMemoPushWorksLoading] = useState(false);
  const [aiExpandInstruction, setAiExpandInstruction] = useState<string>(EDITOR_AI_QUICK_ACTION_TEXT.expandInstructionDefault);
  const aiQuickGenerationControllerRef = useRef<EditorAiQuickGenerationController | null>(null);
  const aiQuickGenerationActionRef = useRef<EditorAiQuickActionId | null>(null);
  const aiQuickGenerationRunIdRef = useRef(0);
  const aiQuickInlineContentRef = useRef("");
  const aiQuickSnapshotRef = useRef<EditorCanvasSnapshot | null>(null);
  const saveTimersRef = useRef<Map<number, number>>(new Map());
  const latestSavePatchRef = useRef<Map<number, UpdateChapterRequest>>(new Map());
  const loadingChapterDetailRef = useRef<Set<number>>(new Set());
  const pendingDiffRevealTaskRef = useRef<PendingDiffRevealTask | null>(null);

  const setChapterSaveState = useCallback((chapterId: number, status: EditorSaveStatus) => {
    startTransition(() => {
      setChapterSaveStatus((prev) => {
        const next = new Map(prev);
        next.set(chapterId, status);
        return next;
      });
    });
  }, []);

  const updateDocumentSaveTime = useCallback((savedAt: string) => {
    const formattedSaveTime = formatSaveTime(savedAt);
    if (!formattedSaveTime) return;

    setDocument((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        saveTime: formattedSaveTime,
        meta: prev.meta.map((item) =>
          item.id === "updatedAt" ? { ...item, value: formattedSaveTime } : item,
        ),
      };
    });
  }, []);

  const updateChapter = useCallback((
    chapterId: number,
    updater: (chapter: EditorChapter) => EditorChapter,
  ) => {
    setChapters((currentChapters) =>
      currentChapters.map((chapter) =>
        chapter.id === chapterId ? updater(chapter) : chapter,
      ),
    );
  }, []);

  const applySavedChapterPatch = useCallback((
    chapterId: number,
    savedChapter: Chapter,
    requestPatch: UpdateChapterRequest,
  ) => {
    const savedSummary = savedChapter.summary ?? requestPatch.summary ?? "";
    updateChapter(chapterId, (chapter) => ({
      ...chapter,
      title: requestPatch.title !== undefined ? savedChapter.title : chapter.title,
      words: savedChapter.wordCount,
      order: savedChapter.order,
      createdAt: savedChapter.createdAt,
      summary: requestPatch.summary !== undefined ? savedSummary : chapter.summary,
    }));
    if (requestPatch.summary !== undefined) {
      setSummaryDraft((current) =>
        summaryChapterId === chapterId && current === requestPatch.summary
          ? savedSummary
          : current,
      );
    }
    updateDocumentSaveTime(savedChapter.updatedAt);
  }, [summaryChapterId, updateChapter, updateDocumentSaveTime]);

  const attemptChapterSave = useCallback((chapterId: number) => {
    const patchToSave = latestSavePatchRef.current.get(chapterId);
    if (!patchToSave || (patchToSave.title === undefined && patchToSave.content === undefined && patchToSave.summary === undefined)) return;

    const requestPatch = { ...patchToSave };
    setChapterSaveState(chapterId, "saving");

    void updateNovelChapter({ chapterId, ...requestPatch })
      .then((response) => {
        const latestPatch = latestSavePatchRef.current.get(chapterId);
        if (chapterSavePatchEqual(latestPatch, requestPatch)) {
          latestSavePatchRef.current.delete(chapterId);
          setChapterSaveState(chapterId, "saved");
          applySavedChapterPatch(chapterId, response.data, requestPatch);
        }
      })
      .catch(() => {
        const latestPatch = latestSavePatchRef.current.get(chapterId);
        if (chapterSavePatchEqual(latestPatch, requestPatch)) {
          setChapterSaveState(chapterId, "failed");
        }
      });
  }, [applySavedChapterPatch, setChapterSaveState]);

  const scheduleChapterSave = useCallback((chapterId: number, patch: UpdateChapterRequest) => {
    if (chapterId <= 0 || (patch.title === undefined && patch.content === undefined && patch.summary === undefined)) return;

    const nextPatch = {
      ...(latestSavePatchRef.current.get(chapterId) ?? {}),
      ...patch,
    };
    latestSavePatchRef.current.set(chapterId, nextPatch);
    setChapterSaveState(chapterId, "saving");

    const existingTimer = saveTimersRef.current.get(chapterId);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }

    const timer = window.setTimeout(() => {
      saveTimersRef.current.delete(chapterId);
      attemptChapterSave(chapterId);
    }, EDITOR_AUTOSAVE.delayMs);

    saveTimersRef.current.set(chapterId, timer);
  }, [attemptChapterSave, setChapterSaveState]);

  const saveChapterPatchNow = useCallback(async (chapterId: number, patch: UpdateChapterRequest) => {
    const existingTimer = saveTimersRef.current.get(chapterId);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      saveTimersRef.current.delete(chapterId);
    }

    const requestPatch = {
      ...(latestSavePatchRef.current.get(chapterId) ?? {}),
      ...patch,
    };
    if (requestPatch.title === undefined && requestPatch.content === undefined && requestPatch.summary === undefined) {
      throw new Error("No chapter changes to save");
    }

    latestSavePatchRef.current.set(chapterId, requestPatch);
    setChapterSaveState(chapterId, "saving");

    try {
      const response = await updateNovelChapter({ chapterId, ...requestPatch });
      const latestPatch = latestSavePatchRef.current.get(chapterId);
      if (chapterSavePatchEqual(latestPatch, requestPatch)) {
        latestSavePatchRef.current.delete(chapterId);
        setChapterSaveState(chapterId, "saved");
        applySavedChapterPatch(chapterId, response.data, requestPatch);
      }
      return response.data;
    } catch (error) {
      const latestPatch = latestSavePatchRef.current.get(chapterId);
      if (chapterSavePatchEqual(latestPatch, requestPatch)) {
        setChapterSaveState(chapterId, "failed");
      }
      throw error;
    }
  }, [applySavedChapterPatch, setChapterSaveState]);

  const handleSaveNow = useCallback(() => {
    const chapterId = activeChapterId;
    if (!chapterId || chapterId <= 0) return;

    const existingTimer = saveTimersRef.current.get(chapterId);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      saveTimersRef.current.delete(chapterId);
    }

    const patchToSave = latestSavePatchRef.current.get(chapterId);
    if (patchToSave && (patchToSave.title !== undefined || patchToSave.content !== undefined || patchToSave.summary !== undefined)) {
      attemptChapterSave(chapterId);
      return;
    }

    const activeChapter = chapters.find((chapter) => chapter.id === chapterId);
    if (!activeChapter) return;

    setChapterSaveState(chapterId, "saving");
    void updateNovelChapter({
      chapterId,
      title: activeChapter.title,
      content: serializeEditorContent(chapterContentCache.get(chapterId) ?? activeChapter.content),
      summary: activeChapter.summary,
    })
      .then((response) => {
        setChapterSaveState(chapterId, "saved");
        updateDocumentSaveTime(response.data.updatedAt);
      })
      .catch(() => {
        setChapterSaveState(chapterId, "failed");
      });
  }, [activeChapterId, attemptChapterSave, chapterContentCache, chapters, setChapterSaveState, updateDocumentSaveTime]);

  const setChapterContent = useCallback((chapterId: number, content: string[]) => {
    setChapterContentCache((prev) => {
      const next = new Map(prev);
      next.set(chapterId, content);
      return next;
    });
    scheduleChapterSave(chapterId, { content: serializeEditorContent(content) });
  }, [scheduleChapterSave]);

  const commitChapterContent = useCallback((chapterId: number, content: string[]) => {
    setChapterContentCache((prev) => {
      const next = new Map(prev);
      next.set(chapterId, content);
      return next;
    });
    void saveChapterPatchNow(chapterId, { content: serializeEditorContent(content) }).catch(() => undefined);
  }, [saveChapterPatchNow]);

  const setChapterTitle = useCallback((chapterId: number, title: string) => {
    updateChapter(chapterId, (chapter) => ({
      ...chapter,
      title,
    }));
    scheduleChapterSave(chapterId, { title });
  }, [scheduleChapterSave, updateChapter]);

  const selectActiveChapter = useCallback((chapterId: number | null) => {
    setEditorSelectedText("");
    setActiveChapterId(chapterId);
  }, []);

  const handleOpenAiPolishPanel = useCallback((selectedText?: string) => {
    const text = (selectedText ?? editorSelectedText).trim();
    if (!text) {
      appMessage.info(EDITOR_UI_TEXT.aiPolishSelectionRequired);
      return;
    }

    setAiPolishInitialText(text);
    setRightWidth(AI_GENERATE_PANEL_DEFAULT);
    setRightPanelMode("aiPolish");
  }, [editorSelectedText]);

  const handleInsertAiGenerationResult = useCallback((content: string) => {
    const text = content.trim();
    if (!text) {
      appMessage.info(AI_WORK_GENERATE_PANEL_TEXT.generationInsertNoContentMessage);
      return;
    }

    if (!activeChapterId || activeChapterId <= 0) {
      appMessage.info(AI_WORK_GENERATE_PANEL_TEXT.generationInsertNoChapterMessage);
      return;
    }

    const inserted = primaryEditorCanvasRef.current?.insertTextAtSelection(text) ?? false;
    if (!inserted) {
      appMessage.error(AI_WORK_GENERATE_PANEL_TEXT.generationInsertFailedMessage);
      return;
    }

    appMessage.success(AI_WORK_GENERATE_PANEL_TEXT.generationInsertSuccessMessage);
  }, [activeChapterId]);

  const startEditorAiQuickGeneration = useCallback((
    actionId: EditorAiQuickActionId,
    snapshotOverride?: EditorCanvasSnapshot | null,
  ) => {
    const runningController = aiQuickGenerationControllerRef.current;
    if (actionId === "aiContinueInline" && runningController && aiQuickGenerationActionRef.current === "aiContinueInline") {
      aiQuickGenerationRunIdRef.current += 1;
      aiQuickGenerationControllerRef.current = null;
      aiQuickGenerationActionRef.current = null;
      runningController.cancel();

      const inserted = primaryEditorCanvasRef.current?.acceptInlineCompletion() ?? false;
      aiQuickInlineContentRef.current = "";
      if (inserted) {
        appMessage.success(EDITOR_AI_QUICK_ACTION_TEXT.continueAcceptedMessage);
      } else {
        primaryEditorCanvasRef.current?.clearInlineCompletion();
        appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.continueWaitingHint);
      }
      return;
    }

    const snapshot = snapshotOverride ?? primaryEditorCanvasRef.current?.getSnapshot() ?? null;
    if (!snapshot) {
      appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.noChapterMessage);
      return;
    }

    if (actionId === "aiExpandSelection" && (!snapshot.canReplaceSelection || !snapshot.selectedText.trim())) {
      appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.expandNoSelectionMessage);
      return;
    }

    aiQuickGenerationRunIdRef.current += 1;
    const runId = aiQuickGenerationRunIdRef.current;
    const previousController = aiQuickGenerationControllerRef.current;
    aiQuickGenerationControllerRef.current = null;
    aiQuickGenerationActionRef.current = null;
    previousController?.cancel();
    primaryEditorCanvasRef.current?.clearInlineCompletion();
    aiQuickInlineContentRef.current = "";

    const resultActionId = isEditorAiQuickResultActionId(actionId) ? actionId : null;
    const resultId = resultActionId ? createEditorAiQuickResultId(resultActionId) : null;

    if (resultActionId && resultId) {
      aiQuickSnapshotRef.current = snapshot;
      setAiQuickResult({
        id: resultId,
        actionId: resultActionId,
        chapterId: snapshot.chapterId,
        title: getEditorAiQuickResultTitle(resultActionId),
        content: "",
        displayText: EDITOR_AI_QUICK_ACTION_TEXT.popoverGeneratingLabel,
        displayKind: "progress",
        status: "waiting",
        error: null,
        selectionRange: snapshot.selectionRange,
      });
    } else {
      setAiQuickResult(null);
      aiQuickSnapshotRef.current = null;
      primaryEditorCanvasRef.current?.setInlineCompletion({
        text: "",
        displayText: EDITOR_AI_QUICK_ACTION_TEXT.inlineGeneratingLabel,
        displayKind: "progress",
        chapterId: snapshot.chapterId,
        anchor: snapshot.cursorPosition,
        createdAt: Date.now(),
      });
    }

    const controller = runEditorAiQuickGeneration({
      request: {
        actionId,
        snapshot,
        metadata: {
          novelId: document?.workId ?? workId,
          chapterId: snapshot.chapterId,
        },
        expandInstruction: aiExpandInstruction,
        actionSettings: aiShortcutConfig.actionSettings.find((setting) => setting.actionId === actionId),
      },
      onEvent: (event) => {
        if (aiQuickGenerationRunIdRef.current !== runId) return;
        const status = event.status;
        const content = event.content ?? "";
        const displayText = event.displayText ?? content;

        if (actionId === "aiContinueInline") {
          if (event.displayKind === "progress" && !aiQuickInlineContentRef.current.trim() && displayText.trim()) {
            primaryEditorCanvasRef.current?.setInlineCompletion({
              text: "",
              displayText,
              displayKind: "progress",
              chapterId: snapshot.chapterId,
              anchor: snapshot.cursorPosition,
              createdAt: Date.now(),
            });
          }

          if ((event.displayKind === "content" || status === "streaming" || status === "completed") && content.trim()) {
            aiQuickInlineContentRef.current = content;
            primaryEditorCanvasRef.current?.setInlineCompletion({
              text: content,
              displayText: displayText || content,
              displayKind: "content",
              chapterId: snapshot.chapterId,
              anchor: snapshot.cursorPosition,
              createdAt: Date.now(),
            });
          }

          if (status === "completed" && !content.trim()) {
            appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.continueEmptyMessage);
          }

          if (status === "failed") {
            primaryEditorCanvasRef.current?.clearInlineCompletion();
            aiQuickInlineContentRef.current = "";
            appMessage.error(event.error ?? EDITOR_AI_QUICK_ACTION_TEXT.generationFailedMessage);
          }

          if (status === "canceled") {
            primaryEditorCanvasRef.current?.clearInlineCompletion();
            aiQuickInlineContentRef.current = "";
            appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.generationCanceledMessage);
          }
          return;
        }

        if (!resultId) return;
        setAiQuickResult((current) => {
          if (!current || current.id !== resultId) return current;
          const hasContent = Boolean(current.content.trim());
          const isProgressAfterContent = hasContent && event.displayKind === "progress";
          const nextContent = isProgressAfterContent ? current.content : event.content ?? current.content;
          const nextDisplayKind = isProgressAfterContent
            ? current.displayKind
            : event.displayKind ?? (event.content !== undefined ? "content" : current.displayKind);
          const nextDisplayText = isProgressAfterContent
            ? current.displayText
            : event.displayText ?? (event.content !== undefined ? nextContent : current.displayText);

          return {
            ...current,
            status: isProgressAfterContent ? current.status : status ?? current.status,
            content: nextContent,
            displayKind: nextDisplayKind,
            displayText: nextDisplayText,
            error: event.error === undefined ? current.error : event.error,
          };
        });
      },
    });

    aiQuickGenerationControllerRef.current = controller;
    aiQuickGenerationActionRef.current = actionId;
    void controller.promise.catch(() => undefined).finally(() => {
      if (aiQuickGenerationRunIdRef.current === runId) {
        aiQuickGenerationControllerRef.current = null;
        aiQuickGenerationActionRef.current = null;
      }
    });
  }, [aiExpandInstruction, aiShortcutConfig.actionSettings, document?.workId, workId]);

  const stopEditorAiQuickGeneration = useCallback((options?: { silent?: boolean }) => {
    const controller = aiQuickGenerationControllerRef.current;
    if (!controller) return;

    const actionId = aiQuickGenerationActionRef.current;
    aiQuickGenerationRunIdRef.current += 1;
    aiQuickGenerationControllerRef.current = null;
    aiQuickGenerationActionRef.current = null;
    controller.cancel();

    if (actionId === "aiContinueInline") {
      primaryEditorCanvasRef.current?.clearInlineCompletion();
      aiQuickInlineContentRef.current = "";
    }

    if (!options?.silent) {
      setAiQuickResult((current) => {
        if (!current) return current;
        const hasContent = Boolean(current.content.trim());
        return {
          ...current,
          status: "canceled",
          displayKind: hasContent ? current.displayKind : "progress",
          displayText: hasContent ? current.displayText : EDITOR_AI_QUICK_ACTION_TEXT.generationCanceledMessage,
        };
      });
      appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.generationCanceledMessage);
    }
  }, []);

  const handleCloseAiQuickResult = useCallback(() => {
    stopEditorAiQuickGeneration({ silent: true });
    setAiQuickResult(null);
    aiQuickSnapshotRef.current = null;
  }, [stopEditorAiQuickGeneration]);

  const loadAiQuickMemoPushWorks = useCallback(async () => {
    setAiQuickMemoPushWorksLoading(true);
    try {
      const response = await fetchNovelBooks({
        page: 1,
        pageSize: EDITOR_AI_QUICK_ACTION_LIMITS.pushWorkSelectorPageSize,
        archived: false,
        isTrash: 0,
      });
      const items = response.data.items ?? [];
      setAiQuickMemoPushWorks(
        currentBook && !items.some((item) => item.id === currentBook.id)
          ? [currentBook, ...items]
          : items,
      );
    } catch {
      setAiQuickMemoPushWorks(currentBook ? [currentBook] : []);
      appMessage.error(EDITOR_AI_QUICK_ACTION_TEXT.pushMemoWorkListFailedMessage);
    } finally {
      setAiQuickMemoPushWorksLoading(false);
    }
  }, [currentBook]);

  const handleOpenAiQuickMemoPush = useCallback(() => {
    if (!aiQuickResult?.content.trim()) {
      appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.popoverEmptyContent);
      return;
    }

    setAiQuickMemoPushResult({
      ...aiQuickResult,
      content: aiQuickResult.content.trim(),
    });
    void loadAiQuickMemoPushWorks();
  }, [aiQuickResult, loadAiQuickMemoPushWorks]);

  const handleCloseAiQuickMemoPush = useCallback(() => {
    setAiQuickMemoPushResult(null);
  }, []);

  const handleInsertAiChatMessageToEnd = useCallback((content: string) => {
    const text = content.trim();
    if (!text) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.messageActionEmptyMessage);
      return;
    }

    if (!activeChapterId || activeChapterId <= 0) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.messageInsertNoChapterMessage);
      return;
    }

    const inserted = primaryEditorCanvasRef.current?.insertTextAtEnd(text) ?? false;
    if (!inserted) {
      appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.messageInsertFailedMessage);
      return;
    }

    appMessage.success(EDITOR_AI_CHAT_PANEL_TEXT.messageInsertSuccessMessage);
  }, [activeChapterId]);

  const handleOpenAiChatMemoPush = useCallback((content: string) => {
    const text = content.trim();
    if (!text) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.messageActionEmptyMessage);
      return;
    }

    setAiChatMemoPushContent(text);
    void loadAiQuickMemoPushWorks();
  }, [loadAiQuickMemoPushWorks]);

  const handleSelectAiHistoryConversation = useCallback((selection: AiConversationHistorySelection) => {
    setSelectedAiHistoryConversation(selection);
    setRightPanelMode("dialog");
    setRightWidth((current) => Math.max(current, RIGHT_PANEL_DEFAULT));
  }, []);

  const handleCaptureAiChatDiffSnapshot = useCallback(() => {
    return primaryEditorCanvasRef.current?.getDiffSnapshot() ?? null;
  }, []);

  const revealAiChatDiffRange = useCallback((range: EditorDiffTextRange) => {
    const revealed = primaryEditorCanvasRef.current?.revealTextRange(range) ?? false;
    if (!revealed) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.diffProposalRevealFailedMessage);
    }
    return revealed;
  }, []);

  const handleRevealAiChatDiffProposal = useCallback<EditorAiChatDiffProposalRevealHandler>((proposal, operationId, options) => {
    if (proposal.target?.novelId && proposal.target.novelId !== workId) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.diffProposalWrongWorkMessage);
      return;
    }

    const operation = proposal.operations.find((item) => item.id === operationId);
    if (!operation) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.diffProposalRevealNoOperationMessage);
      return;
    }

    const showPreview = options?.showPreview !== false;
    const targetChapterId = proposal.target?.chapterId;
    const previewChapterId = targetChapterId ?? activeChapterId;
    const previewId = previewChapterId ? getEditorCanvasDiffPreviewId(proposal, previewChapterId) : null;
    if (showPreview && previewChapterId) {
      setAiChatDiffPreview(buildEditorCanvasDiffPreview(proposal, previewChapterId));
    } else {
      pendingDiffRevealTaskRef.current = null;
      setAiChatDiffPreview(null);
    }

    if (targetChapterId && targetChapterId !== activeChapterId) {
      pendingDiffRevealTaskRef.current = {
        previewId: showPreview ? previewId ?? getEditorCanvasDiffPreviewId(proposal, targetChapterId) : null,
        chapterId: targetChapterId,
        range: operation.range,
        attempts: 0,
      };
      selectActiveChapter(targetChapterId);
      setSecondarySelection({ source: "default", chapterId: null });
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.diffProposalJumpPendingMessage);
      return;
    }

    pendingDiffRevealTaskRef.current = null;
    revealAiChatDiffRange(operation.range);
  }, [activeChapterId, revealAiChatDiffRange, selectActiveChapter, workId]);

  const handleDismissAiChatDiffProposal = useCallback((proposal: AiEditorDiffProposal) => {
    const targetChapterId = proposal.target?.chapterId ?? activeChapterId;
    const previewId = targetChapterId ? getEditorCanvasDiffPreviewId(proposal, targetChapterId) : null;
    const proposalPrefix = getEditorCanvasDiffPreviewProposalPrefix(proposal);

    if (previewId && pendingDiffRevealTaskRef.current?.previewId === previewId) {
      pendingDiffRevealTaskRef.current = null;
    }

    setAiChatDiffPreview((current) => {
      if (!current) return current;
      if (previewId && current.id === previewId) return null;
      return current.id.startsWith(proposalPrefix) ? null : current;
    });
  }, [activeChapterId]);

  const handleApplyAiChatDiffProposal = useCallback(async (
    proposal: AiEditorDiffProposal,
  ): Promise<EditorAiChatDiffProposalApplyResult> => {
    if (proposal.target?.novelId && proposal.target.novelId !== workId) {
      return {
        status: "stale",
        message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalWrongWorkMessage,
      };
    }

    if (proposal.target?.chapterId && proposal.target.chapterId !== activeChapterId) {
      return {
        status: "stale",
        message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalWrongChapterMessage,
      };
    }

    const snapshot = primaryEditorCanvasRef.current?.getDiffSnapshot() ?? null;
    const validation = await validateEditorDiffProposal(proposal, snapshot);
    if (validation.status !== "valid") {
      return {
        status: validation.status,
        message: validation.message,
      };
    }

    const applied = primaryEditorCanvasRef.current?.replaceTextRanges(validation.applyOperations) ?? false;
    if (!applied) {
      return {
        status: "invalid",
        message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalApplyFailedMessage,
      };
    }

    return {
      status: "applied",
      message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalApplySuccessMessage,
    };
  }, [activeChapterId, workId]);

  const handleCloseAiChatMemoPush = useCallback(() => {
    setAiChatMemoPushContent("");
  }, []);

  const handleInsertAiQuickResult = useCallback(() => {
    const text = aiQuickResult?.content.trim() ?? "";
    if (!text) {
      appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.popoverEmptyContent);
      return;
    }

    const inserted = aiQuickResult?.actionId === "aiExpandSelection" && aiQuickResult.selectionRange
      ? primaryEditorCanvasRef.current?.insertTextAtPosition(aiQuickResult.selectionRange.to, text) ?? false
      : primaryEditorCanvasRef.current?.insertTextAtSelection(text) ?? false;
    if (!inserted) {
      appMessage.error(EDITOR_AI_QUICK_ACTION_TEXT.resultInsertFailedMessage);
      return;
    }

    appMessage.success(EDITOR_AI_QUICK_ACTION_TEXT.resultInsertedMessage);
  }, [aiQuickResult]);

  const handleReplaceAiQuickResult = useCallback(() => {
    const text = aiQuickResult?.content.trim() ?? "";
    const range = aiQuickResult?.selectionRange;
    if (!text || !range) {
      appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.popoverEmptyContent);
      return;
    }

    const replaced = primaryEditorCanvasRef.current?.replaceTextRange(range, text) ?? false;
    if (!replaced) {
      appMessage.error(EDITOR_AI_QUICK_ACTION_TEXT.resultInsertFailedMessage);
      return;
    }

    appMessage.success(EDITOR_AI_QUICK_ACTION_TEXT.resultReplacedMessage);
    setAiQuickResult(null);
    aiQuickSnapshotRef.current = null;
  }, [aiQuickResult]);

  const handleRegenerateAiQuickResult = useCallback(() => {
    if (!aiQuickResult) return;
    startEditorAiQuickGeneration(aiQuickResult.actionId, aiQuickSnapshotRef.current);
  }, [aiQuickResult, startEditorAiQuickGeneration]);

  const persistChapterSummary = useCallback(async (chapterId: number, summary: string) => {
    const savedChapter = await saveChapterPatchNow(chapterId, { summary });
    return savedChapter.summary ?? summary;
  }, [saveChapterPatchNow]);

  const handleSummaryDraftChange = useCallback((summary: string) => {
    const chapterId = summaryChapterId;
    setSummaryDraft(summary);
    if (!chapterId || chapterId <= 0) return;

    scheduleChapterSave(chapterId, { summary });
  }, [scheduleChapterSave, summaryChapterId]);

  const generateChapterSummary = useCallback(async (chapterId: number) => {
    const response = await fetchChapterOutline(chapterId);
    const generatedSummary = resolveGeneratedSummary(response.data);
    if (!generatedSummary) {
      throw new Error(CHAPTER_SUMMARY_DIALOG_TEXT.generateEmpty);
    }
    return generatedSummary;
  }, []);

  const handleRefreshChapterSummary = useCallback(async () => {
    const chapterId = summaryChapterId;
    if (!chapterId || chapterId <= 0) {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.noChapterMessage);
      return;
    }

    setSummaryBusyAction("refresh");
    try {
      const response = await fetchNovelChapter(chapterId);
      const detail = mapChapterDetail(response.data);
      updateChapter(chapterId, (chapter) => ({
        ...chapter,
        ...detail,
      }));
      setChapterContentCache((prev) => {
        const next = new Map(prev);
        next.set(chapterId, detail.content);
        return next;
      });
      setSummaryDraft(detail.summary);
      appMessage.success(CHAPTER_SUMMARY_DIALOG_TEXT.refreshSuccess);
    } catch {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.refreshFailed);
    } finally {
      setSummaryBusyAction(null);
    }
  }, [summaryChapterId, updateChapter]);

  const handleOpenSummaryPromptDialog = useCallback(() => {
    const chapterId = summaryChapterId;
    if (!chapterId || chapterId <= 0) {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.noChapterMessage);
      return;
    }

    setSummaryPromptDialogOpen(true);
  }, [summaryChapterId]);

  const handleSummaryDialogOpenChange = useCallback((open: boolean) => {
    setSummaryDialogOpen(open);
    if (!open) {
      setSummaryPromptDialogOpen(false);
    }
  }, []);

  const handleQuickGenerateChapterSummary = useCallback(async () => {
    const chapterId = summaryChapterId;
    if (!chapterId || chapterId <= 0) {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.noChapterMessage);
      return;
    }

    setSummaryBusyAction("quickGenerate");
    try {
      const generatedSummary = await generateChapterSummary(chapterId);
      const savedSummary = await persistChapterSummary(chapterId, generatedSummary);
      setSummaryDraft(savedSummary);
      appMessage.success(CHAPTER_SUMMARY_DIALOG_TEXT.quickGenerateSuccess);
    } catch (error) {
      const message = error instanceof Error ? error.message : CHAPTER_SUMMARY_DIALOG_TEXT.saveFailed;
      appMessage.error(message);
    } finally {
      setSummaryBusyAction(null);
    }
  }, [generateChapterSummary, persistChapterSummary, summaryChapterId]);

  const handleBatchGenerateChapterSummaries = useCallback(async () => {
    const targetChapters = chapters.filter((chapter) => chapter.id > 0);
    if (!targetChapters.length) {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.noChapterMessage);
      return;
    }

    setSummaryBusyAction("batchGenerate");
    try {
      let savedCount = 0;
      let selectedSavedSummary: string | null = null;

      for (const chapter of targetChapters) {
        try {
          const generatedSummary = await generateChapterSummary(chapter.id);
          const savedSummary = await persistChapterSummary(chapter.id, generatedSummary);
          savedCount += 1;
          if (chapter.id === summaryChapterId) {
            selectedSavedSummary = savedSummary;
          }
        } catch {
          // 批量生成允许单章失败，最后根据是否有成功项给出结果。
        }
      }

      if (savedCount === 0) {
        throw new Error(CHAPTER_SUMMARY_DIALOG_TEXT.batchGenerateFailed);
      }

      if (selectedSavedSummary !== null) {
        setSummaryDraft(selectedSavedSummary);
      }
      appMessage.success(CHAPTER_SUMMARY_DIALOG_TEXT.batchGenerateSuccess);
    } catch {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.batchGenerateFailed);
    } finally {
      setSummaryBusyAction(null);
    }
  }, [chapters, generateChapterSummary, persistChapterSummary, summaryChapterId]);

  const handleSaveChapterSummary = useCallback(async () => {
    const chapterId = summaryChapterId;
    if (!chapterId || chapterId <= 0) {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.noChapterMessage);
      return;
    }

    setSummaryBusyAction("save");
    try {
      const savedSummary = await persistChapterSummary(chapterId, summaryDraft);
      setSummaryDraft(savedSummary);
      appMessage.success(CHAPTER_SUMMARY_DIALOG_TEXT.saveSuccess);
    } catch {
      appMessage.error(CHAPTER_SUMMARY_DIALOG_TEXT.saveFailed);
    } finally {
      setSummaryBusyAction(null);
    }
  }, [persistChapterSummary, summaryChapterId, summaryDraft]);

  const handleCreateChapter = useCallback(async () => {
    const title = `第${chapters.length + 1}章`;
    try {
      const resp = await createNovelChapter({ bookId: workId, title });
      const newChapter = {
        ...mapChapterListItem(resp.data),
        ...mapChapterDetail(resp.data),
      };
      setChapters((prev) =>
        [...prev, newChapter].sort((a, b) => b.order - a.order),
      );
      setChapterContentCache((prev) => {
        const next = new Map(prev);
        next.set(newChapter.id, newChapter.content);
        return next;
      });
      selectActiveChapter(newChapter.id);
    } catch {
      // TODO: 接入 toast 提示
    }
  }, [workId, chapters.length, selectActiveChapter]);

  const handleChapterAction = useCallback((chapterId: number, actionId: string) => {
    const targetChapter = chapters.find((chapter) => chapter.id === chapterId);
    if (!targetChapter || chapterId <= 0) {
      appMessage.error(
        actionId === "delete"
          ? EDITOR_CHAPTER_DELETE_DIALOG_TEXT.noChapterMessage
          : CHAPTER_SUMMARY_DIALOG_TEXT.noChapterMessage,
      );
      return;
    }

    if (actionId === "delete") {
      setDeleteChapterId(chapterId);
      return;
    }

    if (actionId !== "summary") return;

    setSummaryChapterId(chapterId);
    setSummaryDraft(targetChapter.summary);
    setSummaryBusyAction(null);
    setSummaryDialogOpen(true);
  }, [chapters]);

  const handleConfirmDeleteChapter = useCallback(async () => {
    const chapterId = deleteChapterId;
    const targetChapter = chapters.find((chapter) => chapter.id === chapterId);
    if (!chapterId || chapterId <= 0 || !targetChapter) {
      appMessage.error(EDITOR_CHAPTER_DELETE_DIALOG_TEXT.noChapterMessage);
      setDeleteChapterId(null);
      return;
    }

    const remainingChapters = chapters.filter((chapter) => chapter.id !== chapterId);
    setDeletingChapterId(chapterId);
    try {
      await deleteNovelChapter(chapterId);
      const nextActiveChapterId = remainingChapters[0]?.id ?? null;
      const pendingTimer = saveTimersRef.current.get(chapterId);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        saveTimersRef.current.delete(chapterId);
      }
      latestSavePatchRef.current.delete(chapterId);
      loadingChapterDetailRef.current.delete(chapterId);
      if (pendingDiffRevealTaskRef.current?.chapterId === chapterId) {
        pendingDiffRevealTaskRef.current = null;
      }

      setChapters((currentChapters) =>
        currentChapters.filter((chapter) => chapter.id !== chapterId),
      );
      setChapterContentCache((prev) => {
        const next = new Map(prev);
        next.delete(chapterId);
        return next;
      });
      setAiChatDiffPreview((current) => current?.chapterId === chapterId ? null : current);
      setChapterSaveStatus((prev) => {
        const next = new Map(prev);
        next.delete(chapterId);
        return next;
      });
      setEditorSelectedText("");
      setActiveChapterId((current) =>
        current === chapterId ? nextActiveChapterId : current,
      );
      setSecondarySelection((current) =>
        current.chapterId === chapterId
          ? { source: "default", chapterId: null }
          : current,
      );
      if (summaryChapterId === chapterId) {
        setSummaryDialogOpen(false);
        setSummaryPromptDialogOpen(false);
        setSummaryChapterId(null);
        setSummaryDraft("");
        setSummaryBusyAction(null);
      }
      setDeleteChapterId(null);
      appMessage.success(EDITOR_CHAPTER_DELETE_DIALOG_TEXT.success);
    } catch {
      appMessage.error(EDITOR_CHAPTER_DELETE_DIALOG_TEXT.failed);
    } finally {
      setDeletingChapterId(null);
    }
  }, [chapters, deleteChapterId, summaryChapterId]);

  useEffect(() => {
    let cancelled = false;

    async function loadAiShortcutPreference() {
      try {
        const response = await fetchEditorAiQuickActionPreference();
        if (cancelled) return;

        setAiShortcutConfig((current) => mergeEditorAiShortcutConfig(current, response.data));
      } catch {
        if (!cancelled) {
          appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.shortcutLoadFailedMessage);
        }
      }
    }

    void loadAiShortcutPreference();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      try {
        const [bookResp, chaptersResp] = await Promise.all([
          fetchNovelBookInfo(workId),
          fetchNovelChapters(workId),
        ]);
        if (cancelled) return;

        const doc = buildEditorDocument(bookResp.data, chaptersResp.data);
        const defaultChapterId = doc.chapters[0]?.id ?? null;
        setCurrentBook(bookResp.data);
        setDocument(doc);
        setChapters(doc.chapters);
        // TODO: 排序功能上线后，这里需要按用户排序规则调整打开时默认选中的章节。
        setActiveChapterId(defaultChapterId);
        setChapterContentCache(new Map());
        setChapterSaveStatus(new Map());
        setEditorSelectedText("");
        setSummaryDialogOpen(false);
        setSummaryChapterId(null);
        setSummaryDraft("");
        setSummaryBusyAction(null);
        setDeleteChapterId(null);
        setDeletingChapterId(null);
        setAiChatDiffPreview(null);
      } catch {
        if (!cancelled) {
          setCurrentBook(null);
          setDocument(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [workId]);

  useEffect(() => {
    const chapterIds = [activeChapterId, secondarySelection.chapterId].filter(
      (chapterId): chapterId is number => Boolean(chapterId && chapterId > 0),
    );
    const chapterId = chapterIds.find((id) => {
      if (chapterContentCache.has(id)) return false;
      if (latestSavePatchRef.current.has(id)) return false;
      return !loadingChapterDetailRef.current.has(id);
    });
    if (!chapterId) return;

    let cancelled = false;
    loadingChapterDetailRef.current.add(chapterId);

    fetchNovelChapter(chapterId)
      .then((resp) => {
        if (cancelled || latestSavePatchRef.current.has(chapterId)) return;
        const detail = mapChapterDetail(resp.data);
        setChapters((prev) =>
          prev.map((chapter) =>
            chapter.id === chapterId ? { ...chapter, ...detail } : chapter,
          ),
        );
        setChapterContentCache((prev) => {
          const next = new Map(prev);
          next.set(chapterId, detail.content);
          return next;
        });
      })
      .catch(() => undefined)
      .finally(() => {
        loadingChapterDetailRef.current.delete(chapterId);
      });

    return () => {
      cancelled = true;
    };
  }, [activeChapterId, secondarySelection.chapterId, chapterContentCache]);

  useEffect(() => {
    const task = pendingDiffRevealTaskRef.current;
    if (!task || task.chapterId !== activeChapterId) return;
    if (task.previewId && aiChatDiffPreview?.id !== task.previewId) {
      pendingDiffRevealTaskRef.current = null;
      return;
    }
    if (!chapterContentCache.has(task.chapterId)) return;

    let cancelled = false;
    let timer: number | null = null;

    const tryReveal = () => {
      if (cancelled) return;
      const currentTask = pendingDiffRevealTaskRef.current;
      if (!currentTask || currentTask.chapterId !== activeChapterId) return;
      if (currentTask.previewId && aiChatDiffPreview?.id !== currentTask.previewId) {
        pendingDiffRevealTaskRef.current = null;
        return;
      }

      const revealed = primaryEditorCanvasRef.current?.revealTextRange(currentTask.range) ?? false;
      if (revealed) {
        pendingDiffRevealTaskRef.current = null;
        return;
      }

      if (currentTask.attempts >= EDITOR_AI_CHAT_PANEL_LIMITS.diffRevealRetryLimit) {
        pendingDiffRevealTaskRef.current = null;
        appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.diffProposalRevealFailedMessage);
        return;
      }

      pendingDiffRevealTaskRef.current = {
        ...currentTask,
        attempts: currentTask.attempts + 1,
      };
      timer = window.setTimeout(tryReveal, EDITOR_AI_CHAT_PANEL_LIMITS.diffRevealRetryDelayMs);
    };

    timer = window.setTimeout(tryReveal, EDITOR_AI_CHAT_PANEL_LIMITS.diffRevealRetryDelayMs);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [activeChapterId, aiChatDiffPreview?.id, chapterContentCache]);

  useEffect(() => {
    aiQuickGenerationRunIdRef.current += 1;
    const activeController = aiQuickGenerationControllerRef.current;
    aiQuickGenerationActionRef.current = null;
    aiQuickInlineContentRef.current = "";
    activeController?.cancel();
    primaryEditorCanvasRef.current?.clearInlineCompletion();
    aiQuickSnapshotRef.current = null;

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setAiQuickResult(null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeChapterId]);

  useEffect(() => {
    if (!aiQuickResult || aiQuickResult.chapterId !== activeChapterId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      handleCloseAiQuickResult();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [aiQuickResult, activeChapterId, handleCloseAiQuickResult]);

  useEffect(() => {
    const handleOnline = () => {
      for (const chapterId of latestSavePatchRef.current.keys()) {
        if (!saveTimersRef.current.has(chapterId)) {
          attemptChapterSave(chapterId);
        }
      }
    };

    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, [attemptChapterSave]);

  useEffect(() => {
    const saveTimers = saveTimersRef.current;

    return () => {
      for (const timer of saveTimers.values()) {
        clearTimeout(timer);
      }
      saveTimers.clear();
    };
  }, []);

  if (isLoading) {
    return (
      <div className="grid h-dvh place-items-center bg-background">
        <p className="text-sm text-muted-foreground">加载中...</p>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="grid h-dvh place-items-center bg-background">
        <div className="rounded-3xl border border-dashed border-[#d6dde8] bg-white/90 px-8 py-10 text-center shadow-sm dark:border-white/10 dark:bg-card/90">
          <p className="text-base font-semibold text-[#1f2937] dark:text-foreground">
            {EDITOR_UI_TEXT.workNotFoundTitle}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {EDITOR_UI_TEXT.workNotFoundDescription}
          </p>
        </div>
      </div>
    );
  }

  const activeChapter = getActiveChapter(chapters, activeChapterId);
  const activeChatChapter = activeChapter
    ? {
        id: activeChapter.id,
        title: activeChapter.title,
        words: activeChapter.words,
        content: chapterContentCache.get(activeChapter.id) ?? activeChapter.content,
      }
    : null;
  const summaryDialogChapter = getSummaryDialogChapter(chapters, summaryChapterId);
  const deleteDialogChapter = getActiveChapter(chapters, deleteChapterId);
  const summaryDialogDirty = summaryDraft !== (summaryDialogChapter?.summary ?? "");
  const secondaryChapterId = secondarySelection.chapterId ?? activeChapterId;
  const secondaryChapter = getActiveChapter(chapters, secondaryChapterId);
  const activeDiffPreview =
    activeChapter && aiChatDiffPreview?.chapterId === activeChapter.id ? aiChatDiffPreview : null;

  const handlePointerDown = (
    side: "left" | "right" | "split",
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    const container = side === "split" ? splitContainerRef.current : containerRef.current;
    if (!container) return;

    setDragging(side);
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = container.getBoundingClientRect();
    const startX = event.clientX;
    const startLeftWidth = leftWidth;
    const startRightWidth = rightWidth;
    const startSplitLeftRatio = splitLeftRatio;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const canvasMinWidth = Math.max(280, Math.round(rect.width * 0.25));
      if (side === "split") {
        const nextSplitLeftWidth = clamp(
          (rect.width * startSplitLeftRatio) / 100 + deltaX,
          SPLIT_PANEL_MIN,
          rect.width - SPLIT_PANEL_MIN,
        );
        setSplitLeftRatio((nextSplitLeftWidth / rect.width) * 100);
      } else if (side === "left") {
        const nextLeftWidth = clamp(
          startLeftWidth + deltaX,
          LEFT_PANEL_MIN,
          Math.min(LEFT_PANEL_MAX, rect.width - rightWidth - canvasMinWidth),
        );
        setLeftWidth(nextLeftWidth);
      } else {
        const nextRightWidth = clamp(
          startRightWidth - deltaX,
          RIGHT_PANEL_MIN,
          Math.min(rect.width - leftWidth - canvasMinWidth),
        );
        setRightWidth(nextRightWidth);
      }
    };

    const handlePointerUp = () => {
      setDragging(null);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  return (
    <>
      <div className="relative flex h-dvh flex-col overflow-hidden bg-[#f4f7fb] dark:bg-background">
      <EditorTopbar
        saveTime={document.saveTime}
        toolbarActions={document.toolbarActions}
        memoLabel={EDITOR_MEMO_PANEL_CONFIG.title}
        memoPanelOpen={memoPanelOpen}
        onMemoPanelToggle={() => setMemoPanelOpen((current) => !current)}
        onAiHistoryOpen={() => setAiHistoryDialogOpen(true)}
        onAiShortcutSettingsOpen={() => setAiShortcutSettingsOpen(true)}
        onSaveNow={handleSaveNow}
        onToolbarAction={(actionId, selectedText) => {
          if (actionId === "aiWrite" || actionId === "aiProof" || actionId === "chapterCheck") {
            const targetMode = actionId === "chapterCheck" ? "aiChapterOutline" : actionId === "aiProof" ? "aiContinue" : "aiWrite";
            setRightPanelMode((currentMode) => {
              if (currentMode === targetMode) return null;
              setRightWidth(AI_GENERATE_PANEL_DEFAULT);
              return targetMode;
            });
            return;
          }

          if (actionId === "aiPolish") {
            handleOpenAiPolishPanel(selectedText);
          }
        }}
      />

      <div
        ref={containerRef}
        className="flex min-h-0 flex-1 gap-0 pl-1 pr-0 pb-1 pt-1"
      >
        <div className="min-h-0 shrink-0" style={{ width: leftWidth }}>
          <EditorLeftPanel
            bookTitle={document.title}
            genre={document.genre}
            chapterCount={chapters.length}
            chapterTools={document.chapterTools}
            chapters={chapters}
            activeChapterId={activeChapterId}
            onSelectChapter={(chapterId) => {
              selectActiveChapter(chapterId);
            }}
            onCreateChapter={handleCreateChapter}
            onChapterAction={handleChapterAction}
          />
        </div>

        <EditorResizeHandle
          side="left"
          dragging={dragging === "left"}
          onPointerDown={handlePointerDown}
        />

        <div className="min-w-0 flex-1 pl-1">
          {rightPanelMode === "split" ? (
            <div ref={splitContainerRef} className="flex h-full min-h-0 gap-0">
              <div
                className="min-h-0 min-w-0 shrink-0"
                style={{ width: `${splitLeftRatio}%` }}
              >
                <EditorCanvas
                  ref={primaryEditorCanvasRef}
                  chapter={activeChapter}
                  layout="split"
                  syncContent={
                    activeChapter
                      ? chapterContentCache.get(activeChapter.id) ?? null
                      : null
                  }
                  saveStatus={
                    activeChapter
                      ? chapterSaveStatus.get(activeChapter.id) ?? "idle"
                      : "idle"
                  }
                  diffPreview={activeDiffPreview}
                  aiShortcutBindings={aiShortcutConfig.bindings}
                  onAiQuickAction={startEditorAiQuickGeneration}
                  onAiQuickInlineCancel={() => stopEditorAiQuickGeneration({ silent: true })}
                  onSelectionTextChange={setEditorSelectedText}
                  onPolishSelection={handleOpenAiPolishPanel}
                  onContentChange={(content) => {
                    if (!activeChapter) return;
                    if (aiQuickGenerationActionRef.current === "aiContinueInline") {
                      stopEditorAiQuickGeneration({ silent: true });
                    }
                    setAiChatDiffPreview((current) => current?.chapterId === activeChapter.id ? null : current);
                    setChapterContent(activeChapter.id, content);
                  }}
                  onContentCommit={(content) => {
                    if (!activeChapter) return;
                    commitChapterContent(activeChapter.id, content);
                  }}
                  onTitleChange={(value) => {
                    if (!activeChapter) return;
                    setChapterTitle(activeChapter.id, value);
                  }}
                  onContentCountChange={(count) => {
                    if (!activeChapter) return;
                    updateChapter(activeChapter.id, (chapter) => ({
                      ...chapter,
                      words: count,
                    }));
                  }}
                />
              </div>

              <EditorResizeHandle
                side="split"
                dragging={dragging === "split"}
                onPointerDown={handlePointerDown}
              />

              <div className="min-h-0 min-w-0 flex-1 pl-1">
                <EditorSecondaryPanel
                  chapters={chapters}
                  activeChapterId={activeChapterId}
                  selectedChapterId={secondaryChapterId}
                  secondaryChapter={secondaryChapter}
                  syncContent={
                    secondaryChapter
                      ? chapterContentCache.get(secondaryChapter.id) ?? null
                      : null
                  }
                  saveStatus={
                    secondaryChapter
                      ? chapterSaveStatus.get(secondaryChapter.id) ?? "idle"
                      : "idle"
                  }
                  onContentChange={(content) => {
                    if (!secondaryChapter) return;
                    setChapterContent(secondaryChapter.id, content);
                  }}
                  onSelectionChange={(chapterId) => {
                    setSecondarySelection({
                      source: "manual",
                      chapterId,
                    });
                  }}
                  onTitleChange={(chapterId, value) => {
                    setChapterTitle(chapterId, value);
                  }}
                  onContentCountChange={(chapterId, count) => {
                    updateChapter(chapterId, (chapter) => ({
                      ...chapter,
                      words: count,
                    }));
                  }}
                />
              </div>
            </div>
          ) : (
            <EditorCanvas
              ref={primaryEditorCanvasRef}
              chapter={activeChapter}
              syncContent={
                activeChapter
                  ? chapterContentCache.get(activeChapter.id) ?? null
                  : null
              }
              saveStatus={
                activeChapter
                  ? chapterSaveStatus.get(activeChapter.id) ?? "idle"
                  : "idle"
              }
              diffPreview={activeDiffPreview}
              aiShortcutBindings={aiShortcutConfig.bindings}
              onAiQuickAction={startEditorAiQuickGeneration}
              onAiQuickInlineCancel={() => stopEditorAiQuickGeneration({ silent: true })}
              onSelectionTextChange={setEditorSelectedText}
              onPolishSelection={handleOpenAiPolishPanel}
              onContentChange={(content) => {
                if (!activeChapter) return;
                if (aiQuickGenerationActionRef.current === "aiContinueInline") {
                  stopEditorAiQuickGeneration({ silent: true });
                }
                setAiChatDiffPreview((current) => current?.chapterId === activeChapter.id ? null : current);
                setChapterContent(activeChapter.id, content);
              }}
              onContentCommit={(content) => {
                if (!activeChapter) return;
                commitChapterContent(activeChapter.id, content);
              }}
              onTitleChange={(value) => {
                if (!activeChapter) return;
                setChapterTitle(activeChapter.id, value);
              }}
              onContentCountChange={(count) => {
                if (!activeChapter) return;
                updateChapter(activeChapter.id, (chapter) => ({
                  ...chapter,
                  words: count,
                }));
              }}
              onCanvasClick={() => selectActiveChapter(null)}
            />
          )}
        </div>

        {rightPanelMode !== "split" ? (
          <EditorResizeHandle
            side="right"
            dragging={dragging === "right"}
            onPointerDown={handlePointerDown}
          />
        ) : null}

        <div
          className="hidden min-h-0 shrink-0 md:block"
          style={{
            width:
              rightPanelMode === "split"
                ? SPLIT_CHAPTER_LIST_WIDTH
                : rightPanelMode
                  ? rightWidth
                  : 56,
          }}
        >
          <EditorRightPanel
            workId={document.workId}
            aiPanelConfig={
              rightPanelMode === "aiPolish"
                ? AI_POLISH_PANEL_CONFIG
                : rightPanelMode === "aiChapterOutline"
                  ? AI_CHAPTER_OUTLINE_PANEL_CONFIG
                  : rightPanelMode === "aiContinue"
                    ? AI_CONTINUE_PANEL_CONFIG
                    : AI_GENERATE_PANEL_CONFIG
            }
            aiInitialPlot={aiPolishInitialText}
            chatContext={{
              workId: document.workId,
              activeChapter: activeChatChapter,
            }}
            selectedChatConversation={selectedAiHistoryConversation}
            chapters={chapters}
            activeChapterId={
              rightPanelMode === "split" ? secondaryChapterId : activeChapterId
            }
            activeMode={rightPanelMode}
            onInsertAiGenerationResult={handleInsertAiGenerationResult}
            onInsertAiChatMessageToEnd={handleInsertAiChatMessageToEnd}
            onPushAiChatMessageToMemo={handleOpenAiChatMemoPush}
            onCaptureAiChatDiffSnapshot={handleCaptureAiChatDiffSnapshot}
            onApplyAiChatDiffProposal={handleApplyAiChatDiffProposal}
            onRevealAiChatDiffProposal={handleRevealAiChatDiffProposal}
            onDismissAiChatDiffProposal={handleDismissAiChatDiffProposal}
            onModeChange={(mode) => {
              setRightPanelMode(mode);
              if (mode === "split") {
                setSecondarySelection({ source: "default", chapterId: activeChapterId });
              }
            }}
            onSelectChapter={(chapterId) => {
              if (rightPanelMode === "split") {
                setSecondarySelection({
                  source: "manual",
                  chapterId,
                });
              } else {
                selectActiveChapter(chapterId);
                setSecondarySelection({
                  source: "default",
                  chapterId: null,
                });
              }
            }}
          />
        </div>
      </div>
      <AiHistoryDialog
        open={aiHistoryDialogOpen}
        workId={document.workId}
        workTitle={document.title}
        activeConversationId={selectedAiHistoryConversation?.conversation.id ?? null}
        onOpenChange={setAiHistoryDialogOpen}
        onSelectConversation={handleSelectAiHistoryConversation}
      />
      <EditorMemoPanel
        open={memoPanelOpen}
        workId={document.workId}
        config={EDITOR_MEMO_PANEL_CONFIG}
        onOpenChange={setMemoPanelOpen}
      />
      <AiQuickResultPopover
        result={aiQuickResult}
        expandInstruction={aiExpandInstruction}
        onExpandInstructionChange={setAiExpandInstruction}
        onInsert={handleInsertAiQuickResult}
        onReplace={handleReplaceAiQuickResult}
        onClose={handleCloseAiQuickResult}
        onStop={stopEditorAiQuickGeneration}
        onRegenerate={handleRegenerateAiQuickResult}
        onPushToMemo={handleOpenAiQuickMemoPush}
      />
      {aiShortcutSettingsOpen ? (
        <AiShortcutSettingsDialog
          open={aiShortcutSettingsOpen}
          config={aiShortcutConfig}
          onOpenChange={setAiShortcutSettingsOpen}
          onConfigChange={setAiShortcutConfig}
        />
      ) : null}
      </div>

      {aiQuickMemoPushResult ? (
        <AiGenerationResultPushDialog
          key={aiQuickMemoPushResult.id}
          open={Boolean(aiQuickMemoPushResult)}
          target="memo"
          content={aiQuickMemoPushResult.content}
          defaultTitle={aiQuickMemoPushResult.title || EDITOR_AI_QUICK_ACTION_TEXT.pushMemoDefaultTitle}
          works={aiQuickMemoPushWorks}
          worksLoading={aiQuickMemoPushWorksLoading}
          initialWorkId={currentBook?.id ?? document.workId}
          onOpenChange={(open) => {
            if (!open) handleCloseAiQuickMemoPush();
          }}
          onPushed={handleCloseAiQuickMemoPush}
        />
      ) : null}

      {aiChatMemoPushContent ? (
        <AiGenerationResultPushDialog
          key={`chat-message-${aiChatMemoPushContent}`}
          open={Boolean(aiChatMemoPushContent)}
          target="memo"
          content={aiChatMemoPushContent}
          defaultTitle={EDITOR_AI_CHAT_PANEL_TEXT.messagePushMemoDefaultTitle}
          works={aiQuickMemoPushWorks}
          worksLoading={aiQuickMemoPushWorksLoading}
          initialWorkId={currentBook?.id ?? document.workId}
          onOpenChange={(open) => {
            if (!open) handleCloseAiChatMemoPush();
          }}
          onPushed={handleCloseAiChatMemoPush}
        />
      ) : null}

      <ChapterSummaryDialog
        open={summaryDialogOpen}
        chapter={summaryDialogChapter}
        value={summaryDraft}
        dirty={summaryDialogDirty}
        busyAction={summaryBusyAction}
        onOpenChange={handleSummaryDialogOpenChange}
        onValueChange={handleSummaryDraftChange}
        onRefresh={handleRefreshChapterSummary}
        onQuickGenerate={handleQuickGenerateChapterSummary}
        onBatchGenerate={handleBatchGenerateChapterSummaries}
        onOpenPromptGenerator={handleOpenSummaryPromptDialog}
        onSave={handleSaveChapterSummary}
      />

      <Dialog
        open={deleteChapterId !== null}
        onOpenChange={(open) => {
          if (deletingChapterId) return;
          if (!open) setDeleteChapterId(null);
        }}
      >
        <DialogContent className="gap-5 rounded-[28px] border border-[#fee2e2] bg-white p-6 shadow-[0_20px_48px_rgba(190,18,60,0.12)] dark:border-rose-500/20 dark:bg-card">
          <DialogHeader className="gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                <CircleAlert className="size-5" />
              </span>
              <DialogTitle className="text-lg font-semibold text-[#1f2937] dark:text-foreground">
                {EDITOR_CHAPTER_DELETE_DIALOG_TEXT.title}
              </DialogTitle>
            </div>
            <DialogDescription className="leading-6 text-[#64748b] dark:text-muted-foreground">
              {EDITOR_CHAPTER_DELETE_DIALOG_TEXT.description(deleteDialogChapter?.title ?? "")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deletingChapterId !== null}
              onClick={() => setDeleteChapterId(null)}
            >
              {EDITOR_CHAPTER_DELETE_DIALOG_TEXT.cancelAction}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingChapterId !== null}
              onClick={handleConfirmDeleteChapter}
            >
              {deletingChapterId !== null
                ? EDITOR_CHAPTER_DELETE_DIALOG_TEXT.deletingAction
                : EDITOR_CHAPTER_DELETE_DIALOG_TEXT.confirmAction}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CreativeToolPromptDialog
        toolName={CHAPTER_SUMMARY_PROMPT_CONFIG.toolName}
        categoryId={CHAPTER_SUMMARY_PROMPT_CONFIG.categoryId}
        open={summaryPromptDialogOpen}
        onOpenChange={setSummaryPromptDialogOpen}
      />
    </>
  );
}
