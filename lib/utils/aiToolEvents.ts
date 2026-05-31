import {
  EDITOR_AI_CHAT_PANEL_LIMITS,
  EDITOR_AI_CHAT_PANEL_TEXT,
} from "@/lib/config/constants";
import type { AiMessageItem } from "@/types/ai";
import type {
  EditorAiChatToolEvent,
  EditorAiChatToolResultItem,
} from "@/types/workEditor";

function isUnknownRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getStringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getNumberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseJsonLikeValue(value: unknown) {
  if (typeof value !== "string") return value;

  const trimmed = value.trim();
  if (!trimmed) return "";

  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return trimmed;
  }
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

  if (typeof result === "string" && result.trim()) {
    return [{
      title: EDITOR_AI_CHAT_PANEL_TEXT.toolPlainTextResultTitle,
      detail: trimToolItemDetail(result),
    }];
  }

  return [];
}

function getToolActionLabel(name: string) {
  const labels = EDITOR_AI_CHAT_PANEL_TEXT.toolActionLabels as Record<string, string>;
  return labels[name] ?? null;
}

function getNestedRecordValue(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return isUnknownRecord(value) ? value : null;
}

function getToolCallId(toolCall: unknown, fallbackId: string) {
  if (!isUnknownRecord(toolCall)) return fallbackId;
  return getStringValue(toolCall.id)
    ?? getStringValue(toolCall.toolCallId)
    ?? getStringValue(toolCall.tool_call_id)
    ?? fallbackId;
}

function getToolCallName(toolCall: unknown) {
  if (!isUnknownRecord(toolCall)) return "unknown_tool";

  const functionRecord = getNestedRecordValue(toolCall, "function");
  return getStringValue(toolCall.name)
    ?? getStringValue(toolCall.toolName)
    ?? getStringValue(toolCall.tool_name)
    ?? getStringValue(functionRecord?.name)
    ?? "unknown_tool";
}

function getToolCallArguments(toolCall: unknown) {
  if (!isUnknownRecord(toolCall)) return null;

  const functionRecord = getNestedRecordValue(toolCall, "function");
  return parseJsonLikeValue(
    toolCall.arguments
      ?? toolCall.args
      ?? toolCall.input
      ?? functionRecord?.arguments
      ?? null,
  );
}

export function createAiToolCallEvent(data: { toolCallId: string; name: string; arguments: unknown }): EditorAiChatToolEvent {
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

export function createAiToolResultEvent(data: { toolCallId: string; name: string; result: unknown }): EditorAiChatToolEvent {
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

export function createAiToolEventsFromToolCalls(toolCalls: unknown[] | null | undefined, seed: string | number) {
  if (!toolCalls?.length) return [];

  return toolCalls.map((toolCall, index) => createAiToolCallEvent({
    toolCallId: getToolCallId(toolCall, `tool-${seed}-${index}`),
    name: getToolCallName(toolCall),
    arguments: getToolCallArguments(toolCall),
  }));
}

export function createAiToolResultEventFromMessage(
  message: AiMessageItem,
  fallbackName?: string | null,
): EditorAiChatToolEvent | null {
  if (message.role !== "TOOL") return null;

  const toolCallId = message.toolCallId || `tool-message-${message.id}`;
  const name = message.toolName || fallbackName || "unknown_tool";
  const result = message.contentRedacted
    ? EDITOR_AI_CHAT_PANEL_TEXT.redactedMessage
    : parseJsonLikeValue(message.content);

  return createAiToolResultEvent({
    toolCallId,
    name,
    result,
  });
}

export function upsertAiToolEvent(
  toolEvents: EditorAiChatToolEvent[] | undefined,
  toolEvent: EditorAiChatToolEvent,
) {
  const currentEvents = toolEvents ?? [];
  const currentIndex = currentEvents.findIndex((item) => item.toolCallId === toolEvent.toolCallId);

  if (currentIndex < 0) return [...currentEvents, toolEvent];

  return currentEvents.map((item, index) => (
    index === currentIndex ? { ...item, ...toolEvent, input: toolEvent.input ?? item.input } : item
  ));
}