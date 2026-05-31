"use client";

import {
  Copy,
  Download,
  FilePlus2,
  ArrowDown,
  ChevronDown,
  Cpu,
  Loader2,
  MessageCircleMore,
  Plus,
  Send,
  Square,
  Sparkles,
} from "lucide-react";
import { type KeyboardEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { AiContextAssociationSelector } from "@/components/ai/aiContextAssociationSelector";
import { AiMarkdownContent } from "@/components/ai/aiMarkdownContent";
import { AiModelSettingDialog, type AiModelSelectionValue } from "@/components/ai/aiModelSettingDialog";
import { AiToolCallList } from "@/components/ai/aiToolCallList";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { EditorAiChatPromptDialog } from "@/components/workEditor/editorAiChatPromptDialog";
import {
  cancelAiGenerationJob,
  consumeAiGenerationStream,
  fetchAiContextItems,
  fetchAiContextItemSelectionState,
  fetchAiMessages,
  fetchAiModels,
  startAiGenerationStream,
  updateAiContextItemSelectionState,
  updateModelState,
  updatePromptState,
} from "@/lib/api/ai";
import { fetchContextLibraryFolders } from "@/lib/api/contextLibrary";
import { fetchMemoFolders, fetchMemos } from "@/lib/api/memo";
import { fetchPromptCategories, fetchPromptDetail } from "@/lib/api/prompt";
import {
  AI_CONTEXT_ASSOCIATION_GROUP_KEYS,
  AI_CONTEXT_ASSOCIATION_GROUP_ORDER,
  AI_CONTEXT_ASSOCIATION_PANEL_TEXT,
  AI_CONTEXT_ASSOCIATION_QUERY_CONFIG,
  AI_CONTEXT_ASSOCIATION_STORAGE_GROUP_ORDER,
  AI_CONTEXT_SOURCE_KEYS,
  EDITOR_AI_CHAT_PANEL_DEFAULTS,
  AI_MODEL_SETTING_DIALOG_LIMITS,
  AI_MODEL_SETTING_DIALOG_TEXT,
  EDITOR_AI_CHAT_PANEL_LIMITS,
  EDITOR_AI_CHAT_PANEL_TEXT,
  resolveAiGenerationFailureMessage,
} from "@/lib/config/constants";
import {
  cn,
  countTextWords,
  isAiChapterSummaryAvailable,
  splitSelectedAiContextAssociations,
} from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import {
  buildEditorDiffRequestFromSnapshot,
  resolveEditorDiffModeFromUserMessage,
} from "@/lib/utils/aiEditorDiff";
import {
  getLatestAiGenerationInput,
  toEditorAiChatMessagesFromHistory,
} from "@/lib/utils/aiConversationMessages";
import type {
  AiContextAssociationOption,
  AiContextAssociationSourceKey,
  AiContextItem,
  AiConversationHistorySelection,
  AiConversationMode,
  AiEditorDiffProposal,
  AiModelPublicItem,
  StartAiGenerationStreamRequest,
} from "@/types/ai";
import type { ContextLibraryFolder, ContextLibrarySourceKey } from "@/types/contextLibrary";
import type { MemoFolder, MemoItem } from "@/types/memo";
import type { PromptCategory, PromptTemplateListItem } from "@/types/prompt";
import type {
  EditorAiChatDiffProposalApplyResult,
  EditorAiChatDiffProposalRevealHandler,
  EditorAiChatMessage,
  EditorAiChatPanelContext,
  EditorAiChatStreamPart,
  EditorAiChatToolEvent,
  EditorAiChatToolResultItem,
  EditorCanvasDiffSnapshot,
} from "@/types/workEditor";

interface EditorAiChatPanelProps {
  context: EditorAiChatPanelContext;
  contextLibraryRefreshKey?: number;
  selectedConversation?: AiConversationHistorySelection | null;
  onManageContextLibrary?: (sourceKey: ContextLibrarySourceKey) => void;
  onInsertMessageToEnd?: (content: string) => void;
  onPushMessageToMemo?: (content: string) => void;
  onCaptureDiffSnapshot?: () => EditorCanvasDiffSnapshot | null;
  onApplyDiffProposal?: (proposal: AiEditorDiffProposal) => Promise<EditorAiChatDiffProposalApplyResult>;
  onRevealDiffProposal?: EditorAiChatDiffProposalRevealHandler;
  onDismissDiffProposal?: (proposal: AiEditorDiffProposal) => void;
}

function stripAiReasoningContent(markdown: string) {
  return markdown
    .replace(/<details>\s*<summary>[^<]*(?:思维链|思考过程|推理过程|reasoning|thinking)[\s\S]*?<\/details>/gi, "")
    .replace(/<(?:think|thinking|reasoning|analysis)>[\s\S]*?<\/(?:think|thinking|reasoning|analysis)>/gi, "")
    .replace(/<(?:think|thinking|reasoning|analysis)>[\s\S]*$/gi, "")
    .replace(
      /(^|\n)\s*(?:#{1,6}\s*)?(?:思维链|思考过程|推理过程|Chain of Thought|Reasoning|Thinking)\s*[:：]?\s*[\s\S]*?(?=(?:\n\s*(?:#{1,6}\s*)?(?:正文|最终答案|生成结果|结果|Final Answer|Answer)\s*[:：]?)|$)/gi,
      "\n",
    )
    .replace(/^\s*(?:#{1,6}\s*)?(?:正文|最终答案|生成结果|结果|Final Answer|Answer)\s*[:：]\s*/gim, "")
    .trim();
}

function createMessageId(role: EditorAiChatMessage["role"]) {
  return `${role}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createEmptyContextAssociationRecord(): Record<AiContextAssociationSourceKey, number[]> {
  return {
    character: [],
    glossary: [],
    memo: [],
    chapter: [],
    chapterSummary: [],
  };
}

function createEmptyContextOptionRecord(): Record<AiContextAssociationSourceKey, AiContextAssociationOption[]> {
  return {
    character: [],
    glossary: [],
    memo: [],
    chapter: [],
    chapterSummary: [],
  };
}

function flattenContextLibraryFolders(folders: ContextLibraryFolder[]): Array<Pick<ContextLibraryFolder, "id" | "name">> {
  return folders.flatMap((folder) => [
    { id: folder.id, name: folder.name },
    ...flattenContextLibraryFolders(folder.children ?? []),
  ]);
}

function flattenMemoFolders(folders: MemoFolder[]): Array<Pick<MemoFolder, "id" | "name">> {
  return folders.flatMap((folder) => [
    { id: folder.id, name: folder.name },
    ...flattenMemoFolders(folder.children ?? []),
  ]);
}

function getContextAssociationSourceKey(item: AiContextItem): AiContextAssociationSourceKey | null {
  const key = item.source.key;
  if (key === AI_CONTEXT_SOURCE_KEYS.character) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.character;
  if (key === AI_CONTEXT_SOURCE_KEYS.glossary) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.glossary;
  if (key === AI_CONTEXT_SOURCE_KEYS.memo) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.memo;
  if (key === AI_CONTEXT_SOURCE_KEYS.chapter) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter;
  if (key === AI_CONTEXT_SOURCE_KEYS.chapterSummary) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary;
  return null;
}

function toAssociationOption(
  item: AiContextItem,
  folderNameById: Map<number, string>,
  fallbackFolderName: string,
): AiContextAssociationOption {
  const folderId = item.folderId ?? null;
  const sourceKey = getContextAssociationSourceKey(item);
  const textForCount = item.renderedText || item.summary || item.title;
  const summaryText = item.renderedText || item.summary || "";
  const hasContent = item.hasContent ?? item.contentAvailable;
  const hasSummary = sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary
    ? (item.hasSummary ?? item.summaryAvailable ?? true) && summaryText.trim().length > 0
    : item.hasSummary ?? item.summaryAvailable;

  return {
    id: item.id,
    label: item.title,
    description: item.summary ?? "",
    folderId,
    folderName: folderId === null ? fallbackFolderName : folderNameById.get(folderId) ?? fallbackFolderName,
    words: countTextWords(textForCount),
    order: item.order,
    summaryId: item.summaryId,
    chapterSummaryId: item.chapterSummaryId ?? item.summaryId,
    hasContent,
    hasSummary,
  };
}

function toMemoAssociationOption(
  item: MemoItem,
  folderNameById: Map<number, string>,
  fallbackFolderName: string,
): AiContextAssociationOption {
  const folderId = item.folderId ?? null;
  const textForCount = item.renderedText || item.summary || item.content || item.title;

  return {
    id: item.id,
    label: item.title,
    description: item.summary ?? "",
    folderId,
    folderName: folderId === null ? fallbackFolderName : folderNameById.get(folderId) ?? fallbackFolderName,
    words: countTextWords(textForCount),
  };
}

function resolveModelSelection(availableModels: AiModelPublicItem[], lastSelected?: { modelId: number; temperature?: number } | null) {
  const latestModel = Number.isFinite(lastSelected?.modelId)
    ? availableModels.find((model) => model.id === lastSelected?.modelId && model.status !== "OUTAGE")
    : undefined;
  const fallbackModel = availableModels.find((model) => model.status !== "OUTAGE") ?? null;
  const selectedModel = latestModel ?? fallbackModel;

  return {
    modelId: selectedModel?.id ?? null,
    temperature: selectedModel
      ? lastSelected?.temperature ?? selectedModel.temperature ?? AI_MODEL_SETTING_DIALOG_LIMITS.defaultTemperature
      : null,
  };
}

function isAbortGenerationError(error: unknown) {
  return (
    (typeof DOMException !== "undefined" && error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

function trimChatContextText(content: string[]) {
  return content.join("\n").slice(0, EDITOR_AI_CHAT_PANEL_LIMITS.contextPreviewMaxLength).trim();
}

function buildChatUserMessage(question: string, context: EditorAiChatPanelContext, includeCurrentChapter: boolean) {
  const chapter = includeCurrentChapter ? context.activeChapter : null;
  const chapterContent = chapter ? trimChatContextText(chapter.content) : "";
  const lines = [
    chapter ? EDITOR_AI_CHAT_PANEL_TEXT.currentChapterBlockTitle : null,
    chapter ? EDITOR_AI_CHAT_PANEL_TEXT.currentChapterMeta(chapter.title, chapter.words) : null,
    chapter ? "" : null,
    chapter ? EDITOR_AI_CHAT_PANEL_TEXT.currentChapterContentTitle : null,
    chapter ? chapterContent || EDITOR_AI_CHAT_PANEL_TEXT.currentChapterContentEmpty : null,
    "",
    EDITOR_AI_CHAT_PANEL_TEXT.userQuestionTitle,
    question,
  ];

  return lines.filter((line): line is string => line !== null).join("\n").trim();
}

function uniqueNumberIds(ids: number[]) {
  return Array.from(new Set(ids.filter((id) => Number.isFinite(id))));
}

function buildContextSelectionFromGenerationInput(
  generationInput: StartAiGenerationStreamRequest,
  contextOptions: Record<AiContextAssociationSourceKey, AiContextAssociationOption[]>,
) {
  const nextSelection = createEmptyContextAssociationRecord();
  const sourceByContextItemId = new Map<number, AiContextAssociationSourceKey>();

  for (const sourceKey of AI_CONTEXT_ASSOCIATION_STORAGE_GROUP_ORDER) {
    if (sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter || sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary) continue;
    for (const option of contextOptions[sourceKey]) {
      sourceByContextItemId.set(option.id, sourceKey);
    }
  }

  for (const id of generationInput.contextItemIds ?? []) {
    const sourceKey = sourceByContextItemId.get(id) ?? AI_CONTEXT_ASSOCIATION_GROUP_KEYS.character;
    nextSelection[sourceKey].push(id);
  }

  nextSelection.chapter = [...(generationInput.chapterIds ?? [])];
  nextSelection.chapterSummary = [...(generationInput.chapterSummaryIds ?? [])];

  return {
    character: uniqueNumberIds(nextSelection.character),
    glossary: uniqueNumberIds(nextSelection.glossary),
    memo: uniqueNumberIds(nextSelection.memo),
    chapter: uniqueNumberIds(nextSelection.chapter),
    chapterSummary: uniqueNumberIds(nextSelection.chapterSummary),
  };
}

function isNearScrollBottom(element: HTMLDivElement) {
  return element.scrollHeight - element.scrollTop - element.clientHeight < EDITOR_AI_CHAT_PANEL_LIMITS.scrollBottomThresholdPx;
}

function scrollMessagesToBottom(element: HTMLDivElement | null, behavior: ScrollBehavior = "smooth") {
  element?.scrollTo({ top: element.scrollHeight, behavior });
}

function updateAssistantMessage(
  messages: EditorAiChatMessage[],
  id: string,
  patch: Partial<EditorAiChatMessage>,
) {
  return messages.map((message) => (message.id === id ? { ...message, ...patch } : message));
}

function createContentStreamPart(content: string, index: number): EditorAiChatStreamPart {
  return {
    id: `content-${index}`,
    kind: "content",
    content,
  };
}

function createReasoningStreamPart(content: string, index: number): EditorAiChatStreamPart {
  return {
    id: `reasoning-${index}`,
    kind: "reasoning",
    content,
  };
}

function createToolStreamPart(toolCallId: string): EditorAiChatStreamPart {
  return {
    id: `tool-${toolCallId}`,
    kind: "tool",
    toolCallId,
  };
}

function getCurrentContentStreamPart(parts: EditorAiChatStreamPart[] | undefined) {
  const lastPart = parts?.[parts.length - 1];
  return lastPart?.kind === "content" ? lastPart : null;
}

function normalizeStreamContentParts(parts: EditorAiChatStreamPart[] | undefined, content: string) {
  const visibleContent = content.trim();
  if (!visibleContent) return parts;

  const currentContentPart = getCurrentContentStreamPart(parts);
  if (!currentContentPart) {
    return [...(parts ?? []), createContentStreamPart(visibleContent, parts?.length ?? 0)];
  }

  return parts?.map((part) => (
    part.id === currentContentPart.id && part.kind === "content"
      ? { ...part, content: visibleContent }
      : part
  ));
}

function appendReasoningStreamDelta(parts: EditorAiChatStreamPart[] | undefined, delta: string) {
  if (!delta) return parts;

  const currentParts = parts ?? [];
  const lastPart = currentParts[currentParts.length - 1];
  if (lastPart?.kind !== "reasoning") {
    return [...currentParts, createReasoningStreamPart(delta, currentParts.length)];
  }

  return currentParts.map((part) => (
    part.id === lastPart.id && part.kind === "reasoning"
      ? { ...part, content: `${part.content}${delta}` }
      : part
  ));
}

function createStreamPartsFromContentAndTools(content: string, toolEvents: EditorAiChatToolEvent[] | undefined) {
  const trimmedContent = content.trim();
  const visibleContent = trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage
    || trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.thinkingMessage
    || trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage
    ? ""
    : trimmedContent;
  const toolParts = toolEvents?.reduce<EditorAiChatStreamPart[]>(
    (result, toolEvent) => appendToolStreamPart(result, toolEvent.toolCallId),
    [],
  ) ?? [];

  if (!visibleContent) return toolParts;

  return [...toolParts, createContentStreamPart(visibleContent, toolParts.length)];
}

function appendToolStreamPart(parts: EditorAiChatStreamPart[] | undefined, toolCallId: string) {
  const currentParts = parts ?? [];
  if (currentParts.some((part) => part.kind === "tool" && part.toolCallId === toolCallId)) return currentParts;

  return [...currentParts, createToolStreamPart(toolCallId)];
}

function isUnknownRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getStringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getNumberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function getToolReadSourceLabel(sourceKey: string | null, fallbackName?: string | null) {
  if (fallbackName) return fallbackName;

  const labels = EDITOR_AI_CHAT_PANEL_TEXT.toolSourceReadLabels as Record<string, string>;
  return sourceKey ? labels[sourceKey] ?? sourceKey : labels.unknown;
}

function getToolSourceKeyFromArguments(args: unknown) {
  if (!isUnknownRecord(args)) return null;
  return getStringValue(args.sourceKey) ?? getStringValue(args.source);
}

function getToolSourceFromArguments(args: unknown, toolName?: string) {
  if (toolName === "novel_detail") return getToolReadSourceLabel("novel");
  return getToolReadSourceLabel(getToolSourceKeyFromArguments(args));
}

function getToolResultItems(result: unknown) {
  if (!isUnknownRecord(result) || !Array.isArray(result.items)) return [];
  return result.items.filter(isUnknownRecord);
}

function getToolResultSource(result: unknown, toolName?: string) {
  if (toolName === "novel_detail") return getToolReadSourceLabel("novel");
  if (!isUnknownRecord(result)) return EDITOR_AI_CHAT_PANEL_TEXT.toolSourceReadLabels.unknown;

  const sourceKey = getStringValue(result.sourceKey) ?? getStringValue(result.source);
  const items = getToolResultItems(result);
  const firstItemSource = items[0]?.source;

  if (isUnknownRecord(firstItemSource)) {
    return getToolReadSourceLabel(getStringValue(firstItemSource.key), getStringValue(firstItemSource.name));
  }

  return getToolReadSourceLabel(sourceKey);
}

function trimToolItemDetail(value: string) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= EDITOR_AI_CHAT_PANEL_LIMITS.toolItemDetailPreviewMaxLength) return normalized;
  return `${normalized.slice(0, EDITOR_AI_CHAT_PANEL_LIMITS.toolItemDetailPreviewMaxLength)}…`;
}

function getToolResultItemDetail(item: Record<string, unknown>) {
  const detail = getStringValue(item.summary)
    ?? getStringValue(item.description)
    ?? getStringValue(item.renderedText)
    ?? getStringValue(item.content)
    ?? null;

  return detail ? trimToolItemDetail(detail) : null;
}

function getToolResultDisplayItems(result: unknown, toolName?: string): EditorAiChatToolResultItem[] {
  const resultItems = getToolResultItems(result);
  if (resultItems.length > 0) {
    return resultItems.map((item) => {
      const title = getStringValue(item.title) ?? getStringValue(item.name);
      const id = getStringValue(item.id) ?? getNumberValue(item.id);

      return {
        title: title ?? (id === null ? EDITOR_AI_CHAT_PANEL_TEXT.toolUntitledItem : EDITOR_AI_CHAT_PANEL_TEXT.toolItemFallback(id)),
        detail: getToolResultItemDetail(item),
      };
    });
  }

  if (toolName === "novel_detail" && isUnknownRecord(result)) {
    const title = getStringValue(result.title) ?? getStringValue(result.name);
    if (title) {
      return [{ title, detail: getToolResultItemDetail(result) }];
    }
  }

  return [];
}

function getToolActionLabel(name: string) {
  const labels = EDITOR_AI_CHAT_PANEL_TEXT.toolActionLabels as Record<string, string>;
  return labels[name] ?? null;
}

function createToolCallEvent(data: { toolCallId: string; name: string; arguments: unknown }): EditorAiChatToolEvent {
  const action = getToolActionLabel(data.name);
  const source = getToolSourceFromArguments(data.arguments, data.name);

  return {
    id: data.toolCallId,
    toolCallId: data.toolCallId,
    name: data.name,
    title: action
      ? EDITOR_AI_CHAT_PANEL_TEXT.toolActionCallTitle(action)
      : EDITOR_AI_CHAT_PANEL_TEXT.toolCallTitle(source),
    items: [],
    status: "running",
    input: data.arguments,
  };
}

function createToolResultEvent(data: { toolCallId: string; name: string; result: unknown }): EditorAiChatToolEvent {
  const action = getToolActionLabel(data.name);
  const source = getToolResultSource(data.result, data.name);
  const items = getToolResultDisplayItems(data.result, data.name);
  const total = isUnknownRecord(data.result) ? getNumberValue(data.result.total) : null;
  const itemCount = total ?? items.length;

  return {
    id: data.toolCallId,
    toolCallId: data.toolCallId,
    name: data.name,
    title: action
      ? EDITOR_AI_CHAT_PANEL_TEXT.toolActionResultTitle(action)
      : EDITOR_AI_CHAT_PANEL_TEXT.toolResultTitle(source, itemCount),
    items,
    status: "completed",
    output: data.result,
  };
}

function upsertAssistantToolEvent(
  messages: EditorAiChatMessage[],
  id: string,
  toolEvent: EditorAiChatToolEvent,
) {
  return messages.map((message) => {
    if (message.id !== id) return message;

    const toolEvents = message.toolEvents ?? [];
    const currentIndex = toolEvents.findIndex((item) => item.toolCallId === toolEvent.toolCallId);
    const nextToolEvents = currentIndex >= 0
      ? toolEvents.map((item, index) => index === currentIndex ? { ...item, ...toolEvent, input: toolEvent.input ?? item.input } : item)
      : [...toolEvents, toolEvent];

    return { ...message, toolEvents: nextToolEvents };
  });
}

function settleAssistantRunningToolEvents(
  messages: EditorAiChatMessage[],
  id: string,
  status: Extract<EditorAiChatToolEvent["status"], "failed" | "interrupted">,
) {
  const isInterrupted = status === "interrupted";
  const fallbackItem: EditorAiChatToolResultItem = {
    title: isInterrupted
      ? EDITOR_AI_CHAT_PANEL_TEXT.toolCallInterruptedTitle
      : EDITOR_AI_CHAT_PANEL_TEXT.toolCallFailedTitle,
    detail: isInterrupted
      ? EDITOR_AI_CHAT_PANEL_TEXT.toolCallInterruptedDetail
      : EDITOR_AI_CHAT_PANEL_TEXT.toolCallFailedDetail,
  };

  return messages.map((message) => {
    if (message.id !== id || !message.toolEvents?.length) return message;

    return {
      ...message,
      toolEvents: message.toolEvents.map((toolEvent) => (
        toolEvent.status === "running"
          ? {
              ...toolEvent,
              title: fallbackItem.title,
              items: toolEvent.items.length > 0 ? toolEvent.items : [fallbackItem],
              status,
            }
          : toolEvent
      )),
    };
  });
}

function hasRuntimeAssistantState(message: EditorAiChatMessage) {
  return (message.toolEvents?.length ?? 0) > 0 || Boolean(message.diffProposal) || Boolean(message.reasoningContent?.trim());
}

function isAssistantPlaceholderContent(content: string) {
  const trimmedContent = content.trim();
  return (
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage ||
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.thinkingMessage ||
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage
  );
}

function hasPendingAssistantState(messages: EditorAiChatMessage[]) {
  return messages.some((message) => {
    if (message.role !== "assistant") return false;
    if (message.status === "waiting" || message.status === "streaming") return true;
    if (message.toolEvents?.some((toolEvent) => toolEvent.status === "running")) return true;
    if (message.diffProposal || message.status === "failed" || message.status === "canceled") return false;
    return isAssistantPlaceholderContent(message.content);
  });
}

function hasTerminalAssistantHistoryState(messages: EditorAiChatMessage[]) {
  return messages.some((message) => {
    if (message.role !== "assistant") return false;
    if (message.status === "failed" || message.status === "canceled") return true;
    if (message.diffProposal) return true;
    return message.status === "completed" && !isAssistantPlaceholderContent(message.content);
  });
}

function hasPendingLocalAssistantState(messages: EditorAiChatMessage[]) {
  return messages.some((message) => {
    if (message.role !== "assistant") return false;
    return (
      message.status === "waiting" ||
      message.status === "streaming" ||
      message.toolEvents?.some((toolEvent) => toolEvent.status === "running") ||
      isAssistantPlaceholderContent(message.content)
    );
  });
}

function mergeLatestAssistantToolEvents(
  historyMessages: EditorAiChatMessage[],
  currentMessages: EditorAiChatMessage[],
) {
  const currentAssistantMessage = currentMessages
    .slice()
    .reverse()
    .find((message) => message.role === "assistant" && hasRuntimeAssistantState(message));

  if (!currentAssistantMessage) return historyMessages;

  const runtimePatch: Partial<EditorAiChatMessage> = {
    ...(currentAssistantMessage.streamParts?.length ? { streamParts: currentAssistantMessage.streamParts } : {}),
    ...(currentAssistantMessage.toolEvents?.length ? { toolEvents: currentAssistantMessage.toolEvents } : {}),
    ...(currentAssistantMessage.reasoningContent?.trim()
      ? {
          reasoningContent: currentAssistantMessage.reasoningContent,
          reasoningCollapsed: currentAssistantMessage.reasoningCollapsed,
          reasoningCompact: currentAssistantMessage.reasoningCompact,
        }
      : {}),
    ...(currentAssistantMessage.diffProposal
      ? {
          diffProposal: currentAssistantMessage.diffProposal,
          diffProposalStatus: currentAssistantMessage.diffProposalStatus,
          diffProposalMessage: currentAssistantMessage.diffProposalMessage,
        }
      : {}),
  };

  for (let index = historyMessages.length - 1; index >= 0; index -= 1) {
    if (historyMessages[index]?.role === "assistant") {
      return historyMessages.map((message, messageIndex) => (
        messageIndex === index
          ? { ...message, ...runtimePatch }
          : message
      ));
    }
  }

  return [...historyMessages, currentAssistantMessage];
}

function mergeConversationMessages(
  historyMessages: EditorAiChatMessage[],
  currentMessages: EditorAiChatMessage[],
  targetConversationId: number,
  currentConversationId: number | null,
  generating: boolean,
) {
  if (currentConversationId !== targetConversationId) return currentMessages;
  if (!currentMessages.length) return historyMessages;
  if (!historyMessages.length || generating) return currentMessages;

  const historyIds = new Set(historyMessages.map((message) => message.id));
  const localOnlyMessages = currentMessages.filter((message) => !historyIds.has(message.id));
  const hasInFlightLocalMessage = hasPendingLocalAssistantState(localOnlyMessages);
  const hasTerminalHistoryMessage = hasTerminalAssistantHistoryState(historyMessages);

  if (hasInFlightLocalMessage && !hasTerminalHistoryMessage) return currentMessages;

  return mergeLatestAssistantToolEvents(historyMessages, currentMessages);
}

function renderAssistantToolEvents(
  toolEvents: EditorAiChatToolEvent[] | undefined,
  expandedToolCallId: string | null,
  onToggleExpand: (toolCallId: string) => void,
  className = "mt-3 space-y-2 text-xs leading-5 text-slate-600 dark:text-muted-foreground",
) {
  return (
    <AiToolCallList
      toolEvents={toolEvents}
      expandedToolCallId={expandedToolCallId}
      onToggleExpand={onToggleExpand}
      className={className}
    />
  );
}

function ChatAssistantMessageActions({
  content,
  onCopy,
  onInsertEnd,
  onPushMemo,
}: {
  content: string;
  onCopy: (content: string) => void;
  onInsertEnd?: (content: string) => void;
  onPushMemo?: (content: string) => void;
}) {
  const text = content.trim();
  if (!text) return null;

  return (
    <div className="pointer-events-none absolute right-0 top-0 z-10 flex max-w-full -translate-y-full flex-wrap items-center justify-end gap-1 rounded-2xl border border-emerald-100 bg-white/95 p-1 text-[11px] font-medium text-slate-600 opacity-0 shadow-[0_10px_24px_rgba(15,118,110,0.14)] backdrop-blur transition-all duration-200 group-hover/ai-chat-message:pointer-events-auto group-hover/ai-chat-message:opacity-100 dark:border-white/10 dark:bg-card/95 dark:text-muted-foreground">
      <button
        type="button"
        className="inline-flex h-6 min-w-0 shrink-0 items-center gap-1 rounded-full px-2 whitespace-nowrap transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.97] dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
        onClick={() => onCopy(text)}
      >
        <Copy className="size-3" />
        {EDITOR_AI_CHAT_PANEL_TEXT.messageCopyAction}
      </button>
      {onInsertEnd ? (
        <button
          type="button"
          className="inline-flex h-6 min-w-0 shrink-0 items-center gap-1 rounded-full px-2 whitespace-nowrap transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.97] dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
          onClick={() => onInsertEnd(text)}
        >
          <FilePlus2 className="size-3" />
          {EDITOR_AI_CHAT_PANEL_TEXT.messageInsertEndAction}
        </button>
      ) : null}
      {onPushMemo ? (
        <button
          type="button"
          className="inline-flex h-6 min-w-0 shrink-0 items-center gap-1 rounded-full px-2 whitespace-nowrap transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.97] dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
          onClick={() => onPushMemo(text)}
        >
          <Download className="size-3" />
          {EDITOR_AI_CHAT_PANEL_TEXT.messagePushMemoAction}
        </button>
      ) : null}
    </div>
  );
}

function getDiffProposalTargetLabel(proposal: AiEditorDiffProposal) {
  return proposal.target?.chapterTitle?.trim() || proposal.documentId || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalTargetFallback;
}

function formatDiffPreviewText(prefix: "+" | "-", text: string) {
  return text.split("\n").map((line) => `${prefix} ${line}`).join("\n");
}

function getDiffProposalOperationLabel(operation: AiEditorDiffProposal["operations"][number]) {
  if (operation.oldText && operation.newText) return EDITOR_AI_CHAT_PANEL_TEXT.diffProposalReplacedLabel;
  if (operation.newText) return EDITOR_AI_CHAT_PANEL_TEXT.diffProposalInsertedLabel;
  return EDITOR_AI_CHAT_PANEL_TEXT.diffProposalDeletedLabel;
}

function renderDiffPreviewBlock(kind: "old" | "new", text: string) {
  const prefix = kind === "old" ? "-" : "+";
  const content = text || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalUnchangedPlaceholder;
  const toneClass = kind === "old"
    ? "border-rose-200 bg-rose-50/70 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
    : "border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200";

  return (
    <pre className={cn("max-h-32 overflow-hidden whitespace-pre-wrap break-words border-l-2 px-2.5 py-1", toneClass)}>
      {formatDiffPreviewText(prefix, content)}
    </pre>
  );
}

function ChatAssistantReasoningBlock({
  message,
  content,
  running,
  onToggleCollapsed,
  onToggleCompact,
}: {
  message: EditorAiChatMessage;
  content?: string;
  running?: boolean;
  onToggleCollapsed: (messageId: string) => void;
  onToggleCompact: (messageId: string) => void;
}) {
  const rawReasoningContent = content ?? message.reasoningContent ?? "";
  const reasoningContent = rawReasoningContent.trim() ? rawReasoningContent : "";
  const blockRunning = running ?? (message.status === "waiting" || message.status === "streaming");
  const contentViewportRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (message.reasoningCollapsed) return;
    const viewport = contentViewportRef.current;
    if (!viewport) return;
    viewport.scrollTop = viewport.scrollHeight;
  }, [message.reasoningCollapsed, reasoningContent]);

  if (!reasoningContent) return null;

  const collapsed = message.reasoningCollapsed ?? false;
  const compact = message.reasoningCompact ?? false;
  const maxLines = compact
    ? EDITOR_AI_CHAT_PANEL_LIMITS.reasoningCompactMaxLines
    : EDITOR_AI_CHAT_PANEL_LIMITS.reasoningPreviewMaxLines;
  const maxHeight = `${maxLines * EDITOR_AI_CHAT_PANEL_LIMITS.reasoningLineHeightRem + EDITOR_AI_CHAT_PANEL_LIMITS.reasoningViewportVerticalPaddingRem}rem`;

  return (
    <div className={cn(
      "overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-50/45 text-xs text-slate-600 shadow-[0_8px_20px_rgba(16,185,129,0.08)] transition-all duration-200 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-muted-foreground",
      compact ? "max-w-[78%]" : "max-w-full",
    )}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300">
          {blockRunning ? <Loader2 className="size-3.5 shrink-0 animate-spin" /> : null}
          <span className="truncate">
            {blockRunning
              ? EDITOR_AI_CHAT_PANEL_TEXT.reasoningRunningTitle
              : EDITOR_AI_CHAT_PANEL_TEXT.reasoningCompletedTitle}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={compact
              ? EDITOR_AI_CHAT_PANEL_TEXT.reasoningRestoreAction
              : EDITOR_AI_CHAT_PANEL_TEXT.reasoningCompactAction}
            className="rounded-full px-2 py-0.5 text-[11px] text-slate-500 transition-all duration-200 hover:bg-white/80 hover:text-emerald-700 active:scale-[0.97] dark:hover:bg-white/10 dark:hover:text-emerald-300"
            onClick={() => onToggleCompact(message.id)}
          >
            {compact
              ? EDITOR_AI_CHAT_PANEL_TEXT.reasoningRestoreAction
              : EDITOR_AI_CHAT_PANEL_TEXT.reasoningCompactAction}
          </button>
          <button
            type="button"
            aria-label={collapsed
              ? EDITOR_AI_CHAT_PANEL_TEXT.reasoningExpandAction
              : EDITOR_AI_CHAT_PANEL_TEXT.reasoningCollapseAction}
            className="rounded-full px-2 py-0.5 text-[11px] text-slate-500 transition-all duration-200 hover:bg-white/80 hover:text-emerald-700 active:scale-[0.97] dark:hover:bg-white/10 dark:hover:text-emerald-300"
            onClick={() => onToggleCollapsed(message.id)}
          >
            {collapsed
              ? EDITOR_AI_CHAT_PANEL_TEXT.reasoningExpandAction
              : EDITOR_AI_CHAT_PANEL_TEXT.reasoningCollapseAction}
          </button>
        </div>
      </div>

      {!collapsed ? (
        <div
          ref={contentViewportRef}
          aria-label={EDITOR_AI_CHAT_PANEL_TEXT.reasoningContentAriaLabel}
          className="overflow-y-auto border-t border-emerald-100/80 px-3 py-2 [scrollbar-color:rgba(16,185,129,0.25)_transparent] [scrollbar-width:thin] dark:border-emerald-500/20"
          style={{ maxHeight }}
        >
          <p className="whitespace-pre-wrap break-words font-mono text-[11px] leading-5 text-slate-500 dark:text-muted-foreground">
            {reasoningContent}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function ChatAssistantDiffProposalCard({
  message,
  onApply,
  onReveal,
  onDismiss,
}: {
  message: EditorAiChatMessage;
  onApply?: (messageId: string, proposal: AiEditorDiffProposal) => void;
  onReveal?: EditorAiChatDiffProposalRevealHandler;
  onDismiss?: (messageId: string, proposal: AiEditorDiffProposal) => void;
}) {
  const proposal = message.diffProposal;
  if (!proposal) return null;

  const status = message.diffProposalStatus ?? "pending";
  if (status === "dismissed") return null;

  const isApplying = status === "applying";
  const isApplied = status === "applied";
  const canApply = Boolean(onApply) && status === "pending";
  const canDismiss = Boolean(onDismiss) && !isApplying && !isApplied;
  const targetLabel = getDiffProposalTargetLabel(proposal);
  const operations = proposal.operations;
  const statusLabel = isApplying
    ? EDITOR_AI_CHAT_PANEL_TEXT.diffProposalApplyingAction
    : status === "applied"
      ? EDITOR_AI_CHAT_PANEL_TEXT.diffProposalAppliedAction
      : EDITOR_AI_CHAT_PANEL_TEXT.diffProposalApplyAction;

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-emerald-100 bg-white/95 text-xs leading-5 text-slate-600 shadow-[0_10px_24px_rgba(16,185,129,0.08)] dark:border-emerald-500/20 dark:bg-white/[0.04] dark:text-muted-foreground">
      <div className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50/70 px-3 py-2 dark:border-emerald-500/20 dark:bg-emerald-500/10">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            {targetLabel}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {canDismiss ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={EDITOR_AI_CHAT_PANEL_TEXT.diffProposalDismissAriaLabel}
              onClick={() => onDismiss?.(message.id, proposal)}
              className="h-7 rounded-full border-slate-200 bg-white px-3 text-[11px] text-slate-600 transition-all duration-200 hover:bg-slate-50 active:scale-[0.97] dark:border-white/10 dark:bg-white/[0.04] dark:text-muted-foreground dark:hover:bg-white/[0.08]"
            >
              {EDITOR_AI_CHAT_PANEL_TEXT.diffProposalDismissAction}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            disabled={!canApply || isApplying}
            onClick={() => onApply?.(message.id, proposal)}
            className="h-7 rounded-full bg-emerald-600 px-3 text-[11px] text-white transition-all duration-200 hover:bg-emerald-700 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {statusLabel}
          </Button>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto font-mono text-[11px] leading-5 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin]">
        {operations.map((operation, index) => (
          <button
            key={operation.id}
            type="button"
            className="block w-full border-b border-slate-100 text-left transition-all duration-200 last:border-b-0 hover:bg-emerald-50/60 active:scale-[0.995] dark:border-white/10 dark:hover:bg-emerald-500/10"
            onClick={() => onReveal?.(proposal, operation.id, { showPreview: !isApplied })}
          >
            <div className="flex items-center justify-between gap-2 bg-slate-50/80 px-2.5 py-1 font-sans text-[11px] text-slate-500 dark:bg-white/[0.03] dark:text-muted-foreground">
              <span className="min-w-0 truncate">
                {EDITOR_AI_CHAT_PANEL_TEXT.diffProposalOperationTitle(index + 1)} · {getDiffProposalOperationLabel(operation)}
              </span>
              <span className="shrink-0 text-emerald-600 dark:text-emerald-300">
                {EDITOR_AI_CHAT_PANEL_TEXT.diffProposalJumpAction} {EDITOR_AI_CHAT_PANEL_TEXT.diffProposalRangeLabel(operation.range.start, operation.range.end)}
              </span>
            </div>
            <div className="grid bg-white dark:bg-transparent">
              {operation.oldText || !operation.newText
                ? renderDiffPreviewBlock("old", operation.oldText)
                : null}
              {operation.newText ? renderDiffPreviewBlock("new", operation.newText) : null}
            </div>
          </button>
        ))}
      </div>

    </div>
  );
}

function renderAssistantMessageBody(
  message: EditorAiChatMessage,
  expandedToolCallId: string | null,
  onToggleToolDetail: (toolCallId: string) => void,
  onToggleReasoningCollapsed: (messageId: string) => void,
  onToggleReasoningCompact: (messageId: string) => void,
  onApplyDiffProposal?: (messageId: string, proposal: AiEditorDiffProposal) => void,
  onRevealDiffProposal?: EditorAiChatDiffProposalRevealHandler,
  onDismissDiffProposal?: (messageId: string, proposal: AiEditorDiffProposal) => void,
) {
  const hasToolEvents = (message.toolEvents?.length ?? 0) > 0;
  const hasRunningToolEvent = message.toolEvents?.some((toolEvent) => toolEvent.status === "running") ?? false;
  const trimmedContent = message.content.trim();
  const hasReasoningContent = Boolean(message.reasoningContent?.trim());
  const toolEventById = new Map((message.toolEvents ?? []).map((toolEvent) => [toolEvent.toolCallId, toolEvent]));
  const streamParts = message.streamParts?.filter((part) => {
    if (part.kind === "content") return part.content.trim().length > 0;
    if (part.kind === "reasoning") return part.content.trim().length > 0;
    return toolEventById.has(part.toolCallId);
  }) ?? createStreamPartsFromContentAndTools(message.content, message.toolEvents);

  if (streamParts?.length) {
    const latestStreamPart = streamParts[streamParts.length - 1];
    const activeReasoningPartId = (message.status === "waiting" || message.status === "streaming") && latestStreamPart?.kind === "reasoning"
      ? latestStreamPart.id
      : null;
    const hasContentPart = streamParts.some((part) => part.kind === "content" && part.content.trim().length > 0);
    const shouldShowThinking = !hasReasoningContent && (message.status === "waiting" || (hasRunningToolEvent && !hasContentPart));

    return (
      <div className="space-y-3">
        {streamParts.map((part) => {
          if (part.kind === "content") {
            return (
              <AiMarkdownContent
                key={part.id}
                content={part.content}
                className="text-sm leading-6"
              />
            );
          }

          if (part.kind === "reasoning") {
            return (
              <ChatAssistantReasoningBlock
                key={part.id}
                message={message}
                content={part.content}
                running={part.id === activeReasoningPartId}
                onToggleCollapsed={onToggleReasoningCollapsed}
                onToggleCompact={onToggleReasoningCompact}
              />
            );
          }

          const toolEvent = toolEventById.get(part.toolCallId);
          return toolEvent ? (
            <div key={part.id}>
              {renderAssistantToolEvents([toolEvent], expandedToolCallId, onToggleToolDetail, "space-y-2 text-xs leading-5 text-slate-600 dark:text-muted-foreground")}
            </div>
          ) : null;
        })}
        <ChatAssistantDiffProposalCard message={message} onApply={onApplyDiffProposal} onReveal={onRevealDiffProposal} onDismiss={onDismissDiffProposal} />
        {shouldShowThinking ? (
          <div className="flex items-center gap-2 text-[#64748b] dark:text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            <span>{EDITOR_AI_CHAT_PANEL_TEXT.thinkingMessage}</span>
          </div>
        ) : null}
      </div>
    );
  }

  const shouldShowThinking = !hasReasoningContent && (message.status === "waiting" || (hasRunningToolEvent && !trimmedContent));
  const shouldHideToolPlaceholder = hasRunningToolEvent && (
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage ||
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.thinkingMessage ||
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage
  );

  if (shouldShowThinking || shouldHideToolPlaceholder) {
    return (
      <div className="space-y-3">
        <ChatAssistantReasoningBlock
          message={message}
          onToggleCollapsed={onToggleReasoningCollapsed}
          onToggleCompact={onToggleReasoningCompact}
        />
        <div className={cn(
          "flex items-center gap-2 text-[#64748b] dark:text-muted-foreground",
          hasToolEvents && "mt-2",
        )}
        >
          <Loader2 className="size-3.5 animate-spin" />
          <span>{EDITOR_AI_CHAT_PANEL_TEXT.thinkingMessage}</span>
        </div>
      </div>
    );
  }

  if (hasReasoningContent && isAssistantPlaceholderContent(trimmedContent)) {
    return (
      <>
        <ChatAssistantReasoningBlock
          message={message}
          onToggleCollapsed={onToggleReasoningCollapsed}
          onToggleCompact={onToggleReasoningCompact}
        />
        <ChatAssistantDiffProposalCard message={message} onApply={onApplyDiffProposal} onReveal={onRevealDiffProposal} onDismiss={onDismissDiffProposal} />
      </>
    );
  }

  return trimmedContent ? (
    <>
      <ChatAssistantReasoningBlock
        message={message}
        onToggleCollapsed={onToggleReasoningCollapsed}
        onToggleCompact={onToggleReasoningCompact}
      />
      <AiMarkdownContent
        content={message.content}
        className={cn("text-sm leading-6", (hasToolEvents || message.reasoningContent?.trim()) && "mt-2")}
      />
      <ChatAssistantDiffProposalCard message={message} onApply={onApplyDiffProposal} onReveal={onRevealDiffProposal} onDismiss={onDismissDiffProposal} />
    </>
  ) : (
    <>
      <ChatAssistantReasoningBlock
        message={message}
        onToggleCollapsed={onToggleReasoningCollapsed}
        onToggleCompact={onToggleReasoningCompact}
      />
      <ChatAssistantDiffProposalCard message={message} onApply={onApplyDiffProposal} onReveal={onRevealDiffProposal} />
    </>
  );
}

function getAssistantMessageActionContent(message: EditorAiChatMessage) {
  const content = message.content.trim();
  if (!content || message.status === "waiting" || message.status === "failed") return "";

  if (
    content === EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage ||
    content === EDITOR_AI_CHAT_PANEL_TEXT.thinkingMessage ||
    content === EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage ||
    content === EDITOR_AI_CHAT_PANEL_TEXT.generationCanceledMessage
  ) {
    return "";
  }

  return content;
}

export function EditorAiChatPanel({
  context,
  contextLibraryRefreshKey = 0,
  selectedConversation = null,
  onManageContextLibrary,
  onInsertMessageToEnd,
  onPushMessageToMemo,
  onCaptureDiffSnapshot,
  onApplyDiffProposal,
  onRevealDiffProposal,
  onDismissDiffProposal,
}: EditorAiChatPanelProps) {
  const [models, setModels] = useState<AiModelPublicItem[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [selectedModelTemperature, setSelectedModelTemperature] = useState<number | null>(null);
  const [conversationMode, setConversationMode] = useState<AiConversationMode>(EDITOR_AI_CHAT_PANEL_DEFAULTS.mode);
  const [conversationModeOpen, setConversationModeOpen] = useState(false);
  const [modelSettingOpen, setModelSettingOpen] = useState(false);
  const [promptCategories, setPromptCategories] = useState<PromptCategory[]>([]);
  const [promptCategoriesLoading, setPromptCategoriesLoading] = useState(false);
  const [promptDialogOpen, setPromptDialogOpen] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState<PromptTemplateListItem | null>(null);
  const [contextOptions, setContextOptions] = useState<Record<AiContextAssociationSourceKey, AiContextAssociationOption[]>>(() => createEmptyContextOptionRecord());
  const [selectedContextIds, setSelectedContextIds] = useState<Record<AiContextAssociationSourceKey, number[]>>(() => createEmptyContextAssociationRecord());
  const [contextItemsLoading, setContextItemsLoading] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [currentChapterAutoContextEnabled, setCurrentChapterAutoContextEnabled] = useState(true);
  const [messages, setMessages] = useState<EditorAiChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [generating, setGenerating] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [autoFollowMessages, setAutoFollowMessages] = useState(true);
  const [showBackToBottom, setShowBackToBottom] = useState(false);
  const [expandedToolCallId, setExpandedToolCallId] = useState<string | null>(null);
  const restoredContextSelectionRef = useRef(false);
  const pendingGenerationInputRestoreRef = useRef<StartAiGenerationStreamRequest | null>(null);
  const restoredGenerationInputRef = useRef<StartAiGenerationStreamRequest | null>(null);
  const generationAbortControllerRef = useRef<AbortController | null>(null);
  const generationAbortRef = useRef<(() => void) | null>(null);
  const generationJobIdRef = useRef<number | null>(null);
  const generationRunIdRef = useRef(0);
  const appliedSelectedConversationRef = useRef<number | null>(null);
  const skipNextConversationHistoryLoadRef = useRef<number | null>(null);
  const conversationIdRef = useRef<number | null>(null);
  const generatingRef = useRef(false);
  const messagesViewportRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const selectedModel = models.find((model) => model.id === selectedModelId) ?? null;
  const selectedPromptId = selectedPrompt?.id ?? null;
  const hasAvailableModels = models.some((model) => model.status !== "OUTAGE");
  const selectedAssociations = useMemo(() => splitSelectedAiContextAssociations(selectedContextIds), [selectedContextIds]);
  const selectedAssociationOptions = useMemo(
    () => AI_CONTEXT_ASSOCIATION_STORAGE_GROUP_ORDER.flatMap((sourceKey) => {
      const optionById = new Map(contextOptions[sourceKey].map((option) => [option.id, option]));
      return selectedContextIds[sourceKey].flatMap((id) => {
        const option = optionById.get(id);
        return option ? [{ ...option, sourceKey }] : [];
      });
    }),
    [contextOptions, selectedContextIds],
  );
  const selectedAssociationCount = AI_CONTEXT_ASSOCIATION_STORAGE_GROUP_ORDER.reduce(
    (total, sourceKey) => total + selectedContextIds[sourceKey].length,
    0,
  );
  const selectedAssociationWordCount = selectedAssociationOptions.reduce((total, option) => total + option.words, 0);
  const activeChapter = context.activeChapter;
  const hasPendingAssistantHistoryState = useMemo(() => hasPendingAssistantState(messages), [messages]);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    generatingRef.current = generating;
  }, [generating]);

  const loadContextOptions = useCallback(async () => {
    const normalizedWorkId = Number(context.workId);
    if (!Number.isFinite(normalizedWorkId)) return;

    setContextItemsLoading(true);
    try {
      const [characterItemsResponse, glossaryItemsResponse, chapterItemsResponse, chapterSummaryItemsResponse, characterFoldersResponse, glossaryFoldersResponse, novelMemoFoldersResponse, globalMemoFoldersResponse, novelMemoResponse, globalMemoResponse] = await Promise.all([
        fetchAiContextItems({
          novelId: normalizedWorkId,
          sourceKey: AI_CONTEXT_SOURCE_KEYS.character,
          page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
          pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
        }),
        fetchAiContextItems({
          novelId: normalizedWorkId,
          sourceKey: AI_CONTEXT_SOURCE_KEYS.glossary,
          page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
          pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
        }),
        fetchAiContextItems({
          novelId: normalizedWorkId,
          sourceKey: AI_CONTEXT_SOURCE_KEYS.chapter,
          page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
          pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
        }),
        fetchAiContextItems({
          novelId: normalizedWorkId,
          sourceKey: AI_CONTEXT_SOURCE_KEYS.chapterSummary,
          page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
          pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
        }),
        fetchContextLibraryFolders({ novelId: normalizedWorkId, sourceKey: "character" }).catch(() => ({ data: [] as ContextLibraryFolder[] })),
        fetchContextLibraryFolders({ novelId: normalizedWorkId, sourceKey: "glossary" }).catch(() => ({ data: [] as ContextLibraryFolder[] })),
        fetchMemoFolders({ scope: "NOVEL", novelId: normalizedWorkId }).catch(() => ({ data: [] as MemoFolder[] })),
        fetchMemoFolders({ scope: "GLOBAL" }).catch(() => ({ data: [] as MemoFolder[] })),
        fetchMemos({
          scope: "NOVEL",
          novelId: normalizedWorkId,
          page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
          pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
        }).catch(() => ({ data: { items: [], total: 0, page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage, pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize } })),
        fetchMemos({
          scope: "GLOBAL",
          page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
          pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
        }).catch(() => ({ data: { items: [], total: 0, page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage, pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize } })),
      ]);

      const novelMemoFolderNameById = new Map(flattenMemoFolders(novelMemoFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name]));
      const globalMemoFolderNameById = new Map(flattenMemoFolders(globalMemoFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name]));
      const folderNameBySource: Record<Exclude<AiContextAssociationSourceKey, "memo">, Map<number, string>> = {
        character: new Map(flattenContextLibraryFolders(characterFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name])),
        glossary: new Map(flattenContextLibraryFolders(glossaryFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name])),
        chapter: new Map(),
        chapterSummary: new Map(),
      };
      const nextOptions = createEmptyContextOptionRecord();
      const workItemsBySource: Record<Exclude<AiContextAssociationSourceKey, "memo">, AiContextItem[]> = {
        character: characterItemsResponse.data.items ?? [],
        glossary: glossaryItemsResponse.data.items ?? [],
        chapter: chapterItemsResponse.data.items ?? [],
        chapterSummary: chapterSummaryItemsResponse.data.items ?? [],
      };

      for (const sourceKey of Object.keys(workItemsBySource) as Array<Exclude<AiContextAssociationSourceKey, "memo">>) {
        for (const item of workItemsBySource[sourceKey]) {
          nextOptions[sourceKey].push(
            toAssociationOption(
              item,
              folderNameBySource[sourceKey],
              AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources[sourceKey].allFolder,
            ),
          );
        }
      }

      nextOptions.memo = [
        ...(globalMemoResponse.data.items ?? []).map((item) =>
          toMemoAssociationOption(
            item,
            globalMemoFolderNameById,
            AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources.memo.allFolder,
          ),
        ),
        ...(novelMemoResponse.data.items ?? []).map((item) =>
          toMemoAssociationOption(
            item,
            novelMemoFolderNameById,
            AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources.memo.allFolder,
          ),
        ),
      ];

      setContextOptions(nextOptions);
      const nextOptionIds: Record<AiContextAssociationSourceKey, Set<number>> = {
        character: new Set(nextOptions.character.map((option) => option.id)),
        glossary: new Set(nextOptions.glossary.map((option) => option.id)),
        memo: new Set(nextOptions.memo.map((option) => option.id)),
        chapter: new Set(nextOptions.chapter.map((option) => option.id)),
        chapterSummary: new Set(nextOptions.chapterSummary.filter(isAiChapterSummaryAvailable).map((option) => option.id)),
      };

      if (!restoredContextSelectionRef.current) {
        const selectionStateResponse = await fetchAiContextItemSelectionState({ novelId: normalizedWorkId }).catch(() => null);
        const restoredIds = (selectionStateResponse?.data.groups ?? []).reduce<Record<AiContextAssociationSourceKey, number[]>>((result, group) => {
          const sourceKey = getContextAssociationSourceKey({
            id: 0,
            source: group.source,
            title: "",
            summary: "",
          });
          if (sourceKey) {
            result[sourceKey] = group.selectedContextItemIds.filter((id) => nextOptionIds[sourceKey].has(id));
          }
          return result;
        }, createEmptyContextAssociationRecord());

        const pendingGenerationInput = pendingGenerationInputRestoreRef.current ?? restoredGenerationInputRef.current;
        if (pendingGenerationInput) {
          pendingGenerationInputRestoreRef.current = null;
          setSelectedContextIds(buildContextSelectionFromGenerationInput(pendingGenerationInput, nextOptions));
        } else {
          setSelectedContextIds(restoredIds);
        }
        restoredContextSelectionRef.current = true;
        return;
      }

      setSelectedContextIds((current) => ({
        character: current.character.filter((id) => nextOptionIds.character.has(id)),
        glossary: current.glossary.filter((id) => nextOptionIds.glossary.has(id)),
        memo: current.memo.filter((id) => nextOptionIds.memo.has(id)),
        chapter: current.chapter.filter((id) => nextOptionIds.chapter.has(id)),
        chapterSummary: current.chapterSummary.filter((id) => nextOptionIds.chapterSummary.has(id)),
      }));

      const pendingGenerationInput = pendingGenerationInputRestoreRef.current ?? restoredGenerationInputRef.current;
      if (pendingGenerationInput) {
        pendingGenerationInputRestoreRef.current = null;
        setSelectedContextIds(buildContextSelectionFromGenerationInput(pendingGenerationInput, nextOptions));
      }
    } catch {
      appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.loadFailed);
    } finally {
      setContextItemsLoading(false);
    }
  }, [context.workId]);

  const saveContextSelectionState = useCallback((sourceKey: AiContextAssociationSourceKey, contextItemIds: number[]) => {
    const normalizedWorkId = Number(context.workId);
    if (!Number.isFinite(normalizedWorkId)) return;

    void updateAiContextItemSelectionState({
      novelId: normalizedWorkId,
      sourceKey,
      contextItemIds,
    }).catch(() => {
      appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.saveFailed);
    });
  }, [context.workId]);

  const restoreGenerationInputState = useCallback((generationInput: StartAiGenerationStreamRequest | null) => {
    if (!generationInput) return;

    setConversationMode(generationInput.mode);
    setSelectedModelId(generationInput.modelId);
    pendingGenerationInputRestoreRef.current = generationInput;
    restoredGenerationInputRef.current = generationInput;
    const inputTemperature = typeof generationInput.temperature === "number" && Number.isFinite(generationInput.temperature)
      ? generationInput.temperature
      : null;
    const modelTemperature = models.find((model) => model.id === generationInput.modelId)?.temperature ?? null;
    setSelectedModelTemperature(inputTemperature ?? modelTemperature ?? AI_MODEL_SETTING_DIALOG_LIMITS.defaultTemperature);
    setSelectedContextIds(buildContextSelectionFromGenerationInput(generationInput, contextOptions));

    const promptTemplateId = generationInput.promptTemplateIds?.find((id) => Number.isFinite(id)) ?? null;
    if (promptTemplateId === null) {
      setSelectedPrompt(null);
    } else {
      void fetchPromptDetail(promptTemplateId)
        .then((response) => setSelectedPrompt(response.data))
        .catch(() => setSelectedPrompt((current) => current?.id === promptTemplateId ? current : null));
    }

    setCurrentChapterAutoContextEnabled(
      typeof generationInput.metadata?.chapterId === "number"
        && generationInput.metadata.chapterId === context.activeChapter?.id,
    );
  }, [context.activeChapter?.id, contextOptions, models]);

  const loadConversationMessages = useCallback(async (targetConversationId: number) => {
    try {
      const response = await fetchAiMessages(targetConversationId, {
        limit: EDITOR_AI_CHAT_PANEL_LIMITS.historyMessageLimit,
      });
      const historyItems = response.data.items ?? [];
      const generationInput = getLatestAiGenerationInput(historyItems);
      restoreGenerationInputState(generationInput);
      const nextMessages = toEditorAiChatMessagesFromHistory(historyItems);

      setMessages((current) => mergeConversationMessages(
        nextMessages,
        current,
        targetConversationId,
        conversationIdRef.current,
        generatingRef.current,
      ));
    } catch {
      appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.historyLoadFailedMessage);
    }
  }, [restoreGenerationInputState]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setModelsLoading(true);
      fetchAiModels()
        .then((response) => {
          if (cancelled) return;
          const availableModels = response.data.items ?? [];
          const selection = resolveModelSelection(availableModels, response.data.lastSelected);
          setModels(availableModels);
          setSelectedModelId((current) => current ?? selection.modelId);
          setSelectedModelTemperature((current) => current ?? selection.temperature);
        })
        .catch(() => {
          if (cancelled) return;
          setModels([]);
          appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.modelLoadFailedMessage);
        })
        .finally(() => {
          if (!cancelled) setModelsLoading(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setPromptCategoriesLoading(true);
      fetchPromptCategories()
        .then((response) => {
          if (cancelled) return;
          setPromptCategories(response.data ?? []);
        })
        .catch(() => {
          if (cancelled) return;
          setPromptCategories([]);
          appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.promptLoadFailedMessage);
        })
        .finally(() => {
          if (!cancelled) setPromptCategoriesLoading(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadContextOptions();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [contextLibraryRefreshKey, loadContextOptions]);

  useEffect(() => {
    if (!conversationId || generating || hasPendingAssistantHistoryState) return;
    if (skipNextConversationHistoryLoadRef.current === conversationId) {
      skipNextConversationHistoryLoadRef.current = null;
      return;
    }

    const timer = window.setTimeout(() => {
      void loadConversationMessages(conversationId);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [conversationId, generating, hasPendingAssistantHistoryState, loadConversationMessages]);

  useEffect(() => {
    const viewport = messagesViewportRef.current;
    if (!viewport) return;
    if (!autoFollowMessages) return;

    scrollMessagesToBottom(viewport, generating ? "smooth" : "auto");
  }, [autoFollowMessages, generating, messages]);

  const handleMessagesScroll = () => {
    const viewport = messagesViewportRef.current;
    if (!viewport) return;

    const nearBottom = isNearScrollBottom(viewport);
    setAutoFollowMessages(nearBottom);
    setShowBackToBottom(!nearBottom);
  };

  const handleBackToBottom = () => {
    const viewport = messagesViewportRef.current;
    setAutoFollowMessages(true);
    setShowBackToBottom(false);
    scrollMessagesToBottom(viewport);
  };

  const handleToggleToolDetail = (toolCallId: string) => {
    setExpandedToolCallId((current) => current === toolCallId ? null : toolCallId);
  };

  const handleToggleReasoningCollapsed = useCallback((messageId: string) => {
    setMessages((current) => updateAssistantMessage(current, messageId, {
      reasoningCollapsed: !current.find((message) => message.id === messageId)?.reasoningCollapsed,
    }));
  }, []);

  const handleToggleReasoningCompact = useCallback((messageId: string) => {
    setMessages((current) => updateAssistantMessage(current, messageId, {
      reasoningCompact: !current.find((message) => message.id === messageId)?.reasoningCompact,
    }));
  }, []);

  const handleApplyDiffProposal = useCallback((messageId: string, proposal: AiEditorDiffProposal) => {
    if (!onApplyDiffProposal) return;

    setMessages((current) => updateAssistantMessage(current, messageId, {
      diffProposalStatus: "applying",
      diffProposalMessage: null,
    }));

    void onApplyDiffProposal(proposal)
      .then((result) => {
        setMessages((current) => updateAssistantMessage(current, messageId, {
          diffProposalStatus: result.status,
          diffProposalMessage: result.message,
        }));
        if (result.status === "applied") {
          appMessage.success(result.message || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalApplySuccessMessage);
          return;
        }
        appMessage.info(result.message || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalStaleMessage);
      })
      .catch(() => {
        setMessages((current) => updateAssistantMessage(current, messageId, {
          diffProposalStatus: "invalid",
          diffProposalMessage: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalApplyFailedMessage,
        }));
        appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.diffProposalApplyFailedMessage);
      });
  }, [onApplyDiffProposal]);

  const handleDismissDiffProposal = useCallback((messageId: string, proposal: AiEditorDiffProposal) => {
    setMessages((current) => updateAssistantMessage(current, messageId, {
      diffProposalStatus: "dismissed",
      diffProposalMessage: null,
    }));
    onDismissDiffProposal?.(proposal);
  }, [onDismissDiffProposal]);

  const handleCopyAssistantMessage = useCallback(async (content: string) => {
    const text = content.trim();
    if (!text) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.messageActionEmptyMessage);
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      appMessage.success(EDITOR_AI_CHAT_PANEL_TEXT.messageCopySuccessMessage);
    } catch {
      appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.messageCopyFailedMessage);
    }
  }, []);

  useEffect(() => () => {
    generationAbortControllerRef.current?.abort();
    generationAbortRef.current?.();
    const jobId = generationJobIdRef.current;
    if (jobId !== null) {
      void cancelAiGenerationJob(jobId).catch(() => undefined);
    }
  }, []);

  const handleApplyModel = async ({ modelId, temperature }: AiModelSelectionValue) => {
    const model = models.find((item) => item.id === modelId);
    if (!model || model.status === "OUTAGE") {
      appMessage.error(AI_MODEL_SETTING_DIALOG_TEXT.applyFailed);
      throw new Error("Model not found");
    }

    try {
      await updateModelState({
        modelId,
        temperature,
      });
      setSelectedModelId(modelId);
      setSelectedModelTemperature(temperature);
      appMessage.success(AI_MODEL_SETTING_DIALOG_TEXT.applySuccess);
    } catch (error) {
      appMessage.error(AI_MODEL_SETTING_DIALOG_TEXT.applyFailed);
      throw error;
    }
  };

  const handlePromptSelect = (prompt: PromptTemplateListItem) => {
    setSelectedPrompt(prompt);
    setPromptDialogOpen(false);
    if (prompt.categoryId !== null) {
      void updatePromptState({
        categoryId: prompt.categoryId,
        promptTemplateId: prompt.id,
      }).catch(() => appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.promptSaveFailedMessage));
    }
  };

  const handleClearPrompt = () => {
    const categoryId = selectedPrompt?.categoryId;
    setConversationModeOpen(false);
    setSelectedPrompt(null);
    if (categoryId !== null && categoryId !== undefined) {
      void updatePromptState({
        categoryId,
        promptTemplateId: null,
      }).catch(() => appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.promptSaveFailedMessage));
    }
    setPromptDialogOpen(false);
  };

  const stopGeneration = useCallback(() => {
    generationRunIdRef.current += 1;
    generationAbortControllerRef.current?.abort();
    generationAbortRef.current?.();
    const jobId = generationJobIdRef.current;
    if (jobId !== null) {
      void cancelAiGenerationJob(jobId).catch(() => undefined);
    }
    generationAbortControllerRef.current = null;
    generationAbortRef.current = null;
    generationJobIdRef.current = null;
    setGenerating(false);
    setMessages((current) => current.map((message) => {
      if (message.role !== "assistant" || message.status !== "waiting" && message.status !== "streaming") return message;
      const settledMessages = settleAssistantRunningToolEvents([message], message.id, "interrupted");
      return {
        ...(settledMessages[0] ?? message),
        content: message.content.trim() ? message.content : EDITOR_AI_CHAT_PANEL_TEXT.generationCanceledMessage,
        status: "canceled",
      };
    }));
    appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.generationCanceledMessage);
  }, []);

  const handleNewChat = () => {
    if (generating) stopGeneration();
    restoredGenerationInputRef.current = null;
    pendingGenerationInputRestoreRef.current = null;
    setConversationId(null);
    setMessages([]);
  };

  const handleSelectConversationMode = (mode: AiConversationMode) => {
    if (generating) return;
    setConversationModeOpen(false);
    if (mode === conversationMode) return;
    restoredGenerationInputRef.current = null;
    pendingGenerationInputRestoreRef.current = null;
    setConversationMode(mode);
    setConversationId(null);
    setMessages([]);
  };

  const handleSend = async () => {
    const question = draft.trim();
    if (!question) {
      appMessage.info(EDITOR_AI_CHAT_PANEL_TEXT.noInputMessage);
      return;
    }
    if (!selectedModel || selectedModel.status === "OUTAGE") {
      appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.noModelMessage);
      return;
    }
    if (generating) return;

    setConversationModeOpen(false);
    const runId = generationRunIdRef.current + 1;
    generationRunIdRef.current = runId;
    const assistantMessageId = createMessageId("assistant");
    const userMessage: EditorAiChatMessage = {
      id: createMessageId("user"),
      role: "user",
      content: question,
      status: "completed",
    };
    const assistantMessage: EditorAiChatMessage = {
      id: assistantMessageId,
      role: "assistant",
      content: EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage,
      status: "waiting",
    };
    let rawContent = "";
    let reasoningContent = "";
    let currentStreamContentStartIndex = 0;
    const streamToolCallIds = new Set<string>();
    let failedMessage: string | null = null;
    let canceled = false;
    let terminalReceived = false;
    let receivedEditProposal = false;
    const controller = new AbortController();

    setDraft("");
    setGenerating(true);
    setAutoFollowMessages(true);
    setShowBackToBottom(false);
    setExpandedToolCallId(null);
    generationAbortControllerRef.current = controller;
    generationAbortRef.current = null;
    generationJobIdRef.current = null;
    setMessages((current) => [...current, userMessage, assistantMessage]);

    try {
      const promptTemplateIds = selectedPromptId === null ? undefined : [selectedPromptId];
      const requestChapter = currentChapterAutoContextEnabled ? activeChapter : null;
      const editorDiffMode = resolveEditorDiffModeFromUserMessage(question);
      const diffSnapshot = editorDiffMode === "novel_multi_diff"
        ? onCaptureDiffSnapshot?.() ?? context.activeDiffSnapshot ?? null
        : null;
      const editorDiff = await buildEditorDiffRequestFromSnapshot(editorDiffMode, diffSnapshot);
      const streamController = await startAiGenerationStream({
        modelId: selectedModel.id,
        mode: conversationMode,
        ...(conversationId ? { conversationId } : {}),
        ...(promptTemplateIds ? { promptTemplateIds } : {}),
        contextItemIds: selectedAssociations.contextItemIds,
        chapterIds: selectedAssociations.chapterIds,
        chapterSummaryIds: selectedAssociations.chapterSummaryIds,
        userMessage: buildChatUserMessage(question, context, currentChapterAutoContextEnabled),
        metadata: {
          novelId: context.workId,
          chapterId: requestChapter?.id,
          scene: EDITOR_AI_CHAT_PANEL_TEXT.conversationScene,
        },
        ...(editorDiff ? { editorDiff } : {}),
      }, controller.signal);

      generationAbortRef.current = streamController.abort;

      await consumeAiGenerationStream(streamController.stream, (event) => {
        if (generationRunIdRef.current !== runId) return;

        if (event.event === "job.created") {
          generationJobIdRef.current = event.data.jobId;
          setConversationId(event.data.conversationId);
          return;
        }

        if (event.event === "message.delta") {
          rawContent += event.data.delta;
          const visibleContent = stripAiReasoningContent(rawContent);
          const currentPartContent = stripAiReasoningContent(rawContent.slice(currentStreamContentStartIndex));
          setMessages((current) => current.map((message) => {
            if (message.id !== assistantMessageId) return message;

            return {
              ...message,
              remoteMessageId: event.data.messageId,
              jobId: event.data.jobId,
              content: visibleContent || EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage,
              status: visibleContent ? "streaming" : "waiting",
              streamParts: normalizeStreamContentParts(message.streamParts, currentPartContent),
            };
          }));
          return;
        }

        if (event.event === "message.reasoning_delta") {
          const currentJobId = generationJobIdRef.current;
          if (currentJobId !== null && event.data.jobId !== currentJobId) return;

          reasoningContent += event.data.delta;
          currentStreamContentStartIndex = rawContent.length;
          setMessages((current) => current.map((message) => {
            if (message.id !== assistantMessageId) return message;

            return {
              ...message,
              remoteMessageId: event.data.messageId,
              jobId: event.data.jobId,
              reasoningContent,
              streamParts: appendReasoningStreamDelta(message.streamParts, event.data.delta),
              content: stripAiReasoningContent(rawContent) || EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage,
              status: "streaming",
            };
          }));
          return;
        }

        if (event.event === "message.completed") {
          terminalReceived = true;
          rawContent = event.data.content || rawContent;
          const visibleContent = stripAiReasoningContent(rawContent);
          const currentPartContent = stripAiReasoningContent(rawContent.slice(currentStreamContentStartIndex));
          setMessages((current) => current.map((message) => {
            if (message.id !== assistantMessageId) return message;
            if (message.diffProposal && !visibleContent) {
              return {
                ...message,
                remoteMessageId: event.data.messageId,
                jobId: event.data.jobId,
                status: "completed",
              };
            }

            return {
              ...message,
              remoteMessageId: event.data.messageId,
              jobId: event.data.jobId,
              content: visibleContent || EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage,
              status: "completed",
              streamParts: normalizeStreamContentParts(message.streamParts, currentPartContent),
            };
          }));
          return;
        }

        if (event.event === "tool.call") {
          const toolEvent = createToolCallEvent(event.data);
          const isNewToolCall = !streamToolCallIds.has(toolEvent.toolCallId);
          streamToolCallIds.add(toolEvent.toolCallId);
          if (isNewToolCall) {
            currentStreamContentStartIndex = rawContent.length;
          }
          setMessages((current) => upsertAssistantToolEvent(
            current.map((message) => {
              if (message.id !== assistantMessageId) return message;

              const visibleContent = stripAiReasoningContent(rawContent);
              return {
                ...message,
                content: visibleContent || EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage,
                status: visibleContent ? "streaming" : "waiting",
                streamParts: isNewToolCall ? appendToolStreamPart(message.streamParts, toolEvent.toolCallId) : message.streamParts,
              };
            }),
            assistantMessageId,
            toolEvent,
          ));
          return;
        }

        if (event.event === "tool.result") {
          const toolEvent = createToolResultEvent(event.data);
          const isNewToolCall = !streamToolCallIds.has(toolEvent.toolCallId);
          streamToolCallIds.add(toolEvent.toolCallId);
          if (isNewToolCall) {
            currentStreamContentStartIndex = rawContent.length;
          }
          setMessages((current) => upsertAssistantToolEvent(
            current.map((message) => {
              if (message.id !== assistantMessageId) return message;

              const visibleContent = stripAiReasoningContent(rawContent);
              return {
                ...message,
                content: visibleContent || EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage,
                status: visibleContent ? "streaming" : "waiting",
                streamParts: appendToolStreamPart(message.streamParts, toolEvent.toolCallId),
              };
            }),
            assistantMessageId,
            toolEvent,
          ));
          return;
        }

        if (event.event === "edit.proposal") {
          terminalReceived = true;
          receivedEditProposal = true;
          const summary = event.data.summary?.trim() || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalSummaryFallback;
          setMessages((current) => updateAssistantMessage(current, assistantMessageId, {
            remoteMessageId: event.data.messageId,
            jobId: event.data.jobId,
            content: stripAiReasoningContent(rawContent) || summary,
            status: "completed",
            diffProposal: event.data,
            diffProposalStatus: "pending",
            diffProposalMessage: null,
          }));
          return;
        }

        if (event.event === "job.succeeded") {
          return;
        }

        if (event.event === "job.failed") {
          terminalReceived = true;
          failedMessage = resolveAiGenerationFailureMessage(event.data.errorCode, event.data.message);
          setMessages((current) => updateAssistantMessage(
            settleAssistantRunningToolEvents(current, assistantMessageId, "failed"),
            assistantMessageId,
            {
              content: failedMessage ?? EDITOR_AI_CHAT_PANEL_TEXT.generationFailedMessage,
              status: "failed",
            },
          ));
          return;
        }

        if (event.event === "job.canceled") {
          terminalReceived = true;
          canceled = true;
          setMessages((current) => updateAssistantMessage(
            settleAssistantRunningToolEvents(current, assistantMessageId, "interrupted"),
            assistantMessageId,
            {
              content: rawContent.trim() ? stripAiReasoningContent(rawContent) : EDITOR_AI_CHAT_PANEL_TEXT.generationCanceledMessage,
              status: "canceled",
            },
          ));
        }
      });

      if (generationRunIdRef.current !== runId) return;
      if (canceled) return;
      if (failedMessage) throw new Error(failedMessage);
      if (!terminalReceived) throw new Error(EDITOR_AI_CHAT_PANEL_TEXT.generationDisconnectedMessage);

      const finalContent = stripAiReasoningContent(rawContent);
      const finalPartContent = stripAiReasoningContent(rawContent.slice(currentStreamContentStartIndex));
      if (!finalContent && !receivedEditProposal) {
        throw new Error(EDITOR_AI_CHAT_PANEL_TEXT.generationDisconnectedMessage);
      }

      setMessages((current) => current.map((message) => {
        if (message.id !== assistantMessageId) return message;
        if (message.diffProposal && !finalContent) {
          return {
            ...message,
            status: "completed",
          };
        }

        return {
          ...message,
          content: finalContent || EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage,
          status: "completed",
          streamParts: normalizeStreamContentParts(message.streamParts, finalPartContent),
        };
      }));
    } catch (error) {
      if (generationRunIdRef.current !== runId) return;
      if (isAbortGenerationError(error)) {
        setMessages((current) => updateAssistantMessage(
          settleAssistantRunningToolEvents(current, assistantMessageId, "interrupted"),
          assistantMessageId,
          {
            content: rawContent.trim() ? stripAiReasoningContent(rawContent) : EDITOR_AI_CHAT_PANEL_TEXT.generationCanceledMessage,
            status: "canceled",
          },
        ));
        return;
      }

      const message = error instanceof Error ? error.message : EDITOR_AI_CHAT_PANEL_TEXT.generationFailedMessage;
      setMessages((current) => updateAssistantMessage(
        settleAssistantRunningToolEvents(current, assistantMessageId, "failed"),
        assistantMessageId,
        {
          content: message || EDITOR_AI_CHAT_PANEL_TEXT.generationFailedMessage,
          status: "failed",
        },
      ));
      appMessage.error(EDITOR_AI_CHAT_PANEL_TEXT.generationFailedMessage);
    } finally {
      if (generationRunIdRef.current === runId) {
        setGenerating(false);
        generationAbortControllerRef.current = null;
        generationAbortRef.current = null;
        generationJobIdRef.current = null;
      }
    }
  };

  useEffect(() => {
    if (!selectedConversation) return;
    if (appliedSelectedConversationRef.current === selectedConversation.selectedAt) return;

    appliedSelectedConversationRef.current = selectedConversation.selectedAt;
    if (generatingRef.current) stopGeneration();

    const nextConversation = selectedConversation.conversation;
    const previousConversationId = conversationIdRef.current;
    skipNextConversationHistoryLoadRef.current = previousConversationId !== nextConversation.id
      ? nextConversation.id
      : null;
    conversationIdRef.current = nextConversation.id;
    setConversationMode(nextConversation.mode);
    setConversationId(nextConversation.id);
    setMessages([]);
    setDraft("");
    setContextOpen(false);
    setConversationModeOpen(false);
    setExpandedToolCallId(null);
    setAutoFollowMessages(true);
    setShowBackToBottom(false);
    void loadConversationMessages(nextConversation.id);
  }, [loadConversationMessages, selectedConversation, stopGeneration]);

  const handleDraftKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    void handleSend();
  };

  const modelSelectorLabel = modelsLoading
    ? EDITOR_AI_CHAT_PANEL_TEXT.modelSelectorLoading
    : selectedModel
      ? selectedModel.name
      : hasAvailableModels
        ? EDITOR_AI_CHAT_PANEL_TEXT.modelSelectorPlaceholder
        : EDITOR_AI_CHAT_PANEL_TEXT.noModelAvailable;

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-l-[24px] border border-r-0 border-[#e5e7eb] bg-[#fbfbfc] text-[#1f2937] shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:text-foreground dark:shadow-none">
      <div className="flex min-h-9 items-center justify-between border-b border-[#eef1f5] px-3 py-1.5 dark:border-white/10">
        <h2 className="min-w-0 truncate text-[13px] font-semibold text-[#111827] dark:text-foreground">
          {EDITOR_AI_CHAT_PANEL_TEXT.title}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={handleNewChat}
          className="size-7 shrink-0 rounded-full text-[#64748b] transition-all duration-200 hover:bg-[#f1f5f9] hover:text-[#2563eb] active:scale-[0.97]"
          aria-label={EDITOR_AI_CHAT_PANEL_TEXT.newChatAction}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>

      <div
        ref={messagesViewportRef}
        onScroll={handleMessagesScroll}
        className="relative min-h-0 flex-1 overflow-y-auto px-4 py-3 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent"
      >
        {messages.length === 0 ? (
          <div className="relative flex h-full min-h-[220px] flex-col items-center justify-center overflow-hidden text-center">
            <div className="pointer-events-none absolute left-1/2 top-[28%] size-44 -translate-x-1/2 rounded-full bg-emerald-300/15 blur-3xl animate-pulse" />
            <div className="pointer-events-none absolute bottom-[22%] right-[16%] size-24 rounded-full bg-blue-300/10 blur-2xl animate-in fade-in-0 zoom-in-95 duration-1000" />
            <div className="relative flex flex-col items-center px-4 animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
              <div className="relative flex size-14 items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-emerald-200/70 bg-emerald-100/40 animate-ping dark:border-emerald-500/20 dark:bg-emerald-500/10" />
                <span className="absolute inset-1 rounded-full bg-[linear-gradient(135deg,#ecfdf5_0%,#eff6ff_100%)] shadow-[0_10px_26px_rgba(16,185,129,0.16)] animate-pulse dark:bg-emerald-500/10" />
                <MessageCircleMore className="relative size-6 text-emerald-600 animate-bounce dark:text-emerald-300" />
              </div>
              <h3 className="mt-5 text-sm font-semibold text-[#1f2937] dark:text-foreground">
                {EDITOR_AI_CHAT_PANEL_TEXT.emptyTitle}
              </h3>
              <p className="mt-2 max-w-[270px] text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                {EDITOR_AI_CHAT_PANEL_TEXT.emptyDescription}
              </p>
              <div className="mt-6 flex items-center gap-2 text-emerald-500/70 dark:text-emerald-300/70">
                <span className="size-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.24s]" />
                <span className="size-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.12s]" />
                <span className="size-1.5 rounded-full bg-current animate-bounce" />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4 pb-2">
            {messages.map((message) => {
              const isUser = message.role === "user";
              const assistantActionContent = isUser ? "" : getAssistantMessageActionContent(message);
              return (
                <article key={message.id} className={cn("flex", isUser ? "justify-end" : "justify-start")}>
                  {isUser ? (
                    <div className="max-w-[82%] rounded-[18px] bg-[#2563eb] px-3 py-2 text-sm leading-6 text-white shadow-sm">
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
                  ) : (
                    <div className="group/ai-chat-message relative max-w-[94%] pt-2 text-sm leading-6 text-[#334155] dark:text-foreground">
                      <ChatAssistantMessageActions
                        content={assistantActionContent}
                        onCopy={handleCopyAssistantMessage}
                        onInsertEnd={onInsertMessageToEnd}
                        onPushMemo={onPushMessageToMemo}
                      />
                      {renderAssistantMessageBody(
                        message,
                        expandedToolCallId,
                        handleToggleToolDetail,
                        handleToggleReasoningCollapsed,
                        handleToggleReasoningCompact,
                        handleApplyDiffProposal,
                        onRevealDiffProposal,
                        handleDismissDiffProposal,
                      )}
                    </div>
                  )}
                </article>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="relative bg-transparent px-4 pb-4 pt-1">
        {showBackToBottom ? (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={handleBackToBottom}
            className="absolute bottom-full right-5 z-20 mb-2 size-9 rounded-full border-emerald-100 bg-white text-emerald-600 shadow-[0_10px_24px_rgba(16,185,129,0.18)] transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/20 dark:bg-card dark:text-emerald-300"
            aria-label={EDITOR_AI_CHAT_PANEL_TEXT.backToBottomAction}
          >
            <ArrowDown className="size-4" />
          </Button>
        ) : null}
        <div className="rounded-[24px] border border-[#dbe7f3] bg-white/80 p-2.5 shadow-none transition-all duration-200 dark:border-white/10 dark:bg-white/[0.04]">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleDraftKeyDown}
            placeholder={EDITOR_AI_CHAT_PANEL_TEXT.inputPlaceholder}
            className="max-h-36 min-h-24 resize-none border-0 bg-transparent px-2 py-1 text-sm leading-6 shadow-none transition-all duration-200 placeholder:text-[#94a3b8] focus-visible:ring-0"
          />

          {selectedPrompt ? (
            <p className="mb-2 line-clamp-2 px-2 text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
              {selectedPrompt.usageGuide || selectedPrompt.description}
            </p>
          ) : null}

          <div className="relative flex min-w-0 items-end gap-1.5 border-t border-[#edf2f7] px-1 pt-2 dark:border-white/10">
            {contextOpen ? (
              <div className="absolute inset-x-0 bottom-full z-20 mb-2 max-h-[min(360px,55vh)] overflow-y-auto rounded-2xl border border-[#e7edf5] bg-white p-2.5 shadow-[0_14px_36px_rgba(148,163,184,0.22)] [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:border-white/10 dark:bg-card">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      aria-pressed={currentChapterAutoContextEnabled}
                      className={cn(
                        "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.97]",
                        currentChapterAutoContextEnabled
                          ? "border-emerald-100 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-white/5 dark:text-emerald-300"
                          : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.03] dark:text-muted-foreground",
                      )}
                      onClick={() => setCurrentChapterAutoContextEnabled((current) => !current)}
                    >
                      {currentChapterAutoContextEnabled
                        ? EDITOR_AI_CHAT_PANEL_TEXT.currentChapterAutoEnabledAction
                        : EDITOR_AI_CHAT_PANEL_TEXT.currentChapterAutoDisabledAction}
                    </button>
                    {currentChapterAutoContextEnabled ? (
                      <Badge variant="outline" className="max-w-full border-slate-200 bg-white text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
                        <span className="truncate">
                          {activeChapter
                            ? EDITOR_AI_CHAT_PANEL_TEXT.currentChapterMeta(activeChapter.title, activeChapter.words)
                            : EDITOR_AI_CHAT_PANEL_TEXT.currentChapterEmpty}
                        </span>
                      </Badge>
                    ) : null}
                    <Badge variant="outline" className="border-slate-200 bg-white text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
                      {EDITOR_AI_CHAT_PANEL_TEXT.estimatedContextCostLabel}：{selectedAssociationWordCount}
                    </Badge>
                  </div>
                  <p className="text-[11px] leading-5 text-[#64748b] dark:text-muted-foreground">
                    {EDITOR_AI_CHAT_PANEL_TEXT.currentChapterAutoDescription}
                  </p>

                  <div className="grid gap-2">
                    {AI_CONTEXT_ASSOCIATION_GROUP_ORDER.map((sourceKey) => (
                      <AiContextAssociationSelector
                        key={sourceKey}
                        sourceKey={sourceKey}
                        options={contextOptions[sourceKey]}
                        selectedIds={selectedContextIds[sourceKey]}
                        loading={contextItemsLoading}
                        chapterSummaryOptions={sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter ? contextOptions.chapterSummary : undefined}
                        selectedChapterSummaryIds={sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter ? selectedContextIds.chapterSummary : undefined}
                        onSelectionChange={(ids) => {
                          restoredGenerationInputRef.current = null;
                          pendingGenerationInputRestoreRef.current = null;
                          setSelectedContextIds((current) => ({ ...current, [sourceKey]: ids }));
                          saveContextSelectionState(sourceKey, ids);
                        }}
                        onChapterSummarySelectionChange={sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter
                          ? (ids) => {
                              restoredGenerationInputRef.current = null;
                              pendingGenerationInputRestoreRef.current = null;
                              setSelectedContextIds((current) => ({ ...current, chapterSummary: ids }));
                              saveContextSelectionState(AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary, ids);
                            }
                          : undefined}
                        onOpen={() => void loadContextOptions()}
                        onManage={onManageContextLibrary}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {conversationModeOpen ? (
              <div className="absolute bottom-full left-1 z-30 mb-2 w-36 overflow-hidden rounded-2xl border border-[#e7edf5] bg-white p-1.5 shadow-[0_14px_36px_rgba(148,163,184,0.22)] dark:border-white/10 dark:bg-card">
                {([
                  { mode: "STANDARD" as const, label: EDITOR_AI_CHAT_PANEL_TEXT.modeAskAction },
                  { mode: "AGENT" as const, label: EDITOR_AI_CHAT_PANEL_TEXT.modeAgentAction },
                ]).map((option) => {
                  const active = option.mode === conversationMode;
                  return (
                    <button
                      key={option.mode}
                      type="button"
                      className={cn(
                        "flex h-8 w-full items-center justify-between rounded-xl px-2.5 text-xs font-medium text-[#475569] transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300",
                        active && "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
                      )}
                      onClick={() => handleSelectConversationMode(option.mode)}
                    >
                      <span>{option.label}</span>
                      {active ? <span className="size-1.5 rounded-full bg-emerald-500" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 pb-0.5">
              <div className="relative shrink-0">
                <button
                  type="button"
                  disabled={generating}
                  aria-label={EDITOR_AI_CHAT_PANEL_TEXT.modeSelectAction}
                  className="inline-flex h-8 max-w-[6.5rem] shrink items-center gap-1.5 rounded-full border border-[#dbe7f3] bg-[#f8fbff] px-2.5 text-xs font-medium text-[#475569] transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 dark:border-white/10 dark:bg-white/[0.04]"
                  onClick={() => setConversationModeOpen((current) => !current)}
                >
                  <Sparkles className="size-3.5 shrink-0 text-emerald-500" />
                  <span className="min-w-0 truncate">
                    {conversationMode === "AGENT" ? EDITOR_AI_CHAT_PANEL_TEXT.modeAgentAction : EDITOR_AI_CHAT_PANEL_TEXT.modeAskAction}
                  </span>
                  <ChevronDown className={cn("size-3.5 shrink-0 text-[#94a3b8] transition-transform duration-200", conversationModeOpen && "rotate-180")} />
                </button>
              </div>

              <button
                type="button"
                disabled={modelsLoading}
                className="inline-flex h-8 max-w-[7.5rem] shrink items-center gap-1.5 rounded-full border border-[#dbe7f3] bg-[#f8fbff] px-2.5 text-xs font-medium text-[#475569] transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 dark:border-white/10 dark:bg-white/[0.04]"
                onClick={() => {
                  setConversationModeOpen(false);
                  setModelSettingOpen(true);
                }}
              >
                <Cpu className="size-3.5 shrink-0 text-emerald-500" />
                <span className="min-w-0 truncate">{modelSelectorLabel}</span>
                <ChevronDown className="size-3.5 shrink-0 text-[#94a3b8]" />
              </button>

              <button
                type="button"
                disabled={promptCategoriesLoading}
                className="inline-flex h-8 max-w-[8.5rem] shrink items-center gap-1.5 rounded-full border border-[#dbe7f3] bg-[#f8fbff] px-2.5 text-xs font-medium text-[#475569] transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 dark:border-white/10 dark:bg-white/[0.04]"
                onClick={() => {
                  setConversationModeOpen(false);
                  setPromptDialogOpen(true);
                }}
              >
                <Sparkles className="size-3.5 shrink-0 text-emerald-500" />
                <span className="min-w-0 truncate">
                  {selectedPrompt?.name ?? EDITOR_AI_CHAT_PANEL_TEXT.promptDialogAction}
                </span>
                <ChevronDown className="size-3.5 shrink-0 text-[#94a3b8]" />
              </button>

              <button
                type="button"
                className={cn(
                  "inline-flex h-8 max-w-[9.5rem] shrink items-center gap-1.5 rounded-full border border-[#dbe7f3] bg-[#f8fbff] px-2.5 text-xs font-medium text-[#475569] transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/50 active:scale-[0.97] dark:border-white/10 dark:bg-white/[0.04]",
                  contextOpen && "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
                )}
                onClick={() => {
                  setConversationModeOpen(false);
                  setContextOpen((current) => !current);
                }}
              >
                <Sparkles className="size-3.5 shrink-0 text-emerald-500" />
                <span className="min-w-0 truncate whitespace-nowrap">{EDITOR_AI_CHAT_PANEL_TEXT.contextTitle}</span>
                <span className="rounded-full bg-white/80 px-1.5 text-[10px] text-[#64748b] dark:bg-white/10 dark:text-muted-foreground">
                  {selectedAssociationCount}
                </span>
                <ChevronDown className={cn("size-3.5 transition-transform duration-200", contextOpen && "rotate-180")} />
              </button>

              {selectedPrompt ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearPrompt}
                  className="h-8 shrink-0 rounded-full px-2.5 text-xs text-[#64748b] shadow-none transition-all duration-200 hover:bg-[#f1f5f9] active:scale-[0.97]"
                >
                  {EDITOR_AI_CHAT_PANEL_TEXT.promptTemplateNone}
                </Button>
              ) : null}
            </div>

            {generating ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={stopGeneration}
                className="h-9 shrink-0 rounded-full border-rose-200 bg-white px-4 text-xs font-semibold text-rose-600 transition-all duration-200 hover:bg-rose-50 active:scale-[0.97]"
              >
                <Square className="size-3.5" />
                {EDITOR_AI_CHAT_PANEL_TEXT.stopAction}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => void handleSend()}
                disabled={!draft.trim() || !selectedModel}
                className="h-9 w-11 shrink-0 rounded-full bg-[#2563eb] px-0 text-white shadow-[0_8px_18px_rgba(37,99,235,0.24)] transition-all duration-200 hover:bg-[#1d4ed8] active:scale-[0.97] disabled:active:scale-100"
                aria-label={EDITOR_AI_CHAT_PANEL_TEXT.sendAction}
              >
                <Send className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <AiModelSettingDialog
        open={modelSettingOpen}
        onOpenChange={setModelSettingOpen}
        models={models}
        selectedModelId={selectedModelId}
        temperature={selectedModelTemperature}
        loading={modelsLoading}
        onApply={handleApplyModel}
      />

      <EditorAiChatPromptDialog
        open={promptDialogOpen}
        categories={promptCategories}
        categoriesLoading={promptCategoriesLoading}
        selectedPrompt={selectedPrompt}
        onOpenChange={setPromptDialogOpen}
        onConfirmPrompt={handlePromptSelect}
      />
    </div>
  );
}