import {
  EDITOR_AI_CHAT_PANEL_TEXT,
} from "@/lib/config/constants";
import type { AiEditorDiffProposal, AiMessageItem, StartAiGenerationStreamRequest } from "@/types/ai";
import type {
  EditorAiChatMessage,
  EditorAiChatStreamPart,
  EditorAiChatToolEvent,
  EditorAiChatToolResultItem,
} from "@/types/workEditor";

import {
  createAiToolEventsFromToolCalls,
  createAiToolResultEventFromMessage,
  upsertAiToolEvent,
} from "./aiToolEvents";

export function stripAiReasoningContent(markdown: string) {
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

function extractFirstMatch(source: string, patterns: RegExp[]) {
  for (const pattern of patterns) {
    const match = pattern.exec(source);
    if (!match) continue;
    for (let index = match.length - 1; index > 0; index -= 1) {
      if (match[index]?.trim()) return match[index].trim();
    }
  }
  return null;
}

function extractAiReasoningContent(markdown: string) {
  return extractFirstMatch(markdown, [
    /<details>\s*<summary>[^<]*(?:思维链|思考过程|推理过程|reasoning|thinking)[^<]*<\/summary>([\s\S]*?)<\/details>/i,
    /<(?:think|thinking|reasoning|analysis)>([\s\S]*?)<\/(?:think|thinking|reasoning|analysis)>/i,
    /(^|\n)\s*(?:#{1,6}\s*)?(?:思维链|思考过程|推理过程|Chain of Thought|Reasoning|Thinking)\s*[:：]?\s*([\s\S]*?)(?=(?:\n\s*(?:#{1,6}\s*)?(?:正文|最终答案|生成结果|结果|Final Answer|Answer)\s*[:：]?)|$)/i,
  ]);
}

function getMessageReasoningContent(message: AiMessageItem) {
  if (message.contentRedacted || message.role !== "ASSISTANT") return null;
  const record = message as unknown as Record<string, unknown>;
  const explicitReasoning = getStringValue(
    message.reasoningContent
      ?? message.reasoning_content
      ?? message.reasoning
      ?? message.thinkingContent
      ?? message.thinking_content
      ?? record.reasoningText
      ?? record.reasoning_text
      ?? record.thinking
      ?? record.analysis,
  );

  return explicitReasoning ?? extractAiReasoningContent(message.content);
}

function createHistoryStreamParts(
  content: string,
  reasoningContent: string | null,
  toolEvents: EditorAiChatToolEvent[],
): EditorAiChatStreamPart[] | undefined {
  const parts: EditorAiChatStreamPart[] = [];

  if (reasoningContent) {
    parts.push({ id: "reasoning-0", kind: "reasoning", content: reasoningContent });
  }

  for (const toolEvent of toolEvents) {
    parts.push({ id: `tool-${toolEvent.toolCallId}`, kind: "tool", toolCallId: toolEvent.toolCallId });
  }

  if (content.trim()) {
    parts.push({ id: `content-${parts.length}`, kind: "content", content });
  }

  return parts.length > 0 ? parts : undefined;
}

function appendHistoryToolStreamPart(
  parts: EditorAiChatStreamPart[] | undefined,
  toolCallId: string,
): EditorAiChatStreamPart[] {
  const currentParts: EditorAiChatStreamPart[] = parts ?? [];
  if (currentParts.some((part) => part.kind === "tool" && part.toolCallId === toolCallId)) return currentParts;
  return [...currentParts, { id: `tool-${toolCallId}`, kind: "tool", toolCallId }];
}

export function getVisibleAiUserMessage(content: string) {
  const marker = EDITOR_AI_CHAT_PANEL_TEXT.userQuestionTitle;
  const markerIndex = content.lastIndexOf(marker);
  if (markerIndex < 0) return content.trim();

  return content.slice(markerIndex + marker.length).trim() || content.trim();
}

function getMessageStatus(message: AiMessageItem): EditorAiChatMessage["status"] {
  if (message.status === "FAILED") return "failed";
  if (message.status === "PENDING") return "waiting";
  return "completed";
}

function getSafeMessageContent(message: AiMessageItem) {
  if (message.contentRedacted) return EDITOR_AI_CHAT_PANEL_TEXT.redactedMessage;
  if (message.role === "ASSISTANT") return stripAiReasoningContent(message.content);
  if (message.role === "USER") return getVisibleAiUserMessage(message.content);
  return message.content.trim();
}

function isUnknownRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJsonRecord(value: unknown) {
  if (isUnknownRecord(value)) return value;
  if (typeof value !== "string") return null;

  try {
    const parsed = JSON.parse(value) as unknown;
    return isUnknownRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function getNumberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function getStringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getNumberArrayValue(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is number => Number.isFinite(item));
}

function normalizeEditorDiffRange(value: unknown) {
  const record = parseJsonRecord(value);
  if (!record) return null;
  const start = getNumberValue(record.start ?? record.from ?? record.startOffset ?? record.start_offset);
  const end = getNumberValue(record.end ?? record.to ?? record.endOffset ?? record.end_offset);
  if (start === null || end === null) return null;
  return { start, end };
}

type EditorDiffProposalFallback = {
  jobId?: number | null;
  messageId?: number | null;
};

function getNullableStringValue(value: unknown) {
  return typeof value === "string" ? value : null;
}

function getEditorDiffModeValue(value: unknown) {
  return value === "novel_multi_diff" || value === "chapter_auto_diff" ? value : null;
}

function normalizeEditorDiffProposalRecord(
  record: Record<string, unknown>,
  fallback?: EditorDiffProposalFallback,
): AiEditorDiffProposal | null {
  const jobId = getNumberValue(record.jobId ?? record.job_id) ?? fallback?.jobId ?? null;
  const messageId = getNumberValue(record.messageId ?? record.message_id) ?? fallback?.messageId ?? null;
  const mode = getEditorDiffModeValue(
    record.mode
      ?? record.diffMode
      ?? record.diff_mode
      ?? record.editorDiffMode
      ?? record.editor_diff_mode,
  );
  const baseHash = getStringValue(
    record.baseHash
      ?? record.base_hash
      ?? record.baseSha256
      ?? record.base_sha256
      ?? record.documentHash
      ?? record.document_hash
      ?? record.hash,
  );
  const baseLength = getNumberValue(
    record.baseLength
      ?? record.base_length
      ?? record.baseTextLength
      ?? record.base_text_length
      ?? record.documentLength
      ?? record.document_length,
  );
  const rawOperationsValue = record.operations ?? record.ops ?? record.diffs ?? record.changes;
  const rawOperations = Array.isArray(rawOperationsValue) ? rawOperationsValue : [];

  if (jobId === null || messageId === null || !mode || !baseHash || baseLength === null) {
    return null;
  }

  const operations = rawOperations.flatMap((item, index) => {
    const operation = parseJsonRecord(item);
    if (!operation) return [];
    const range = normalizeEditorDiffRange(operation.range) ?? normalizeEditorDiffRange(operation);
    const id = getStringValue(operation.id ?? operation.operationId ?? operation.operation_id)
      ?? (range ? `op-${index + 1}-${range.start}-${range.end}` : null);
    const oldText = getNullableStringValue(
      operation.oldText
        ?? operation.old_text
        ?? operation.originalText
        ?? operation.original_text
        ?? operation.before,
    );
    const newText = getNullableStringValue(
      operation.newText
        ?? operation.new_text
        ?? operation.replacementText
        ?? operation.replacement_text
        ?? operation.after,
    );
    if (!id || !range || oldText === null || newText === null) return [];
    const reason = getStringValue(operation.reason);
    return [{
      id,
      type: "replace" as const,
      range,
      oldText,
      newText,
      ...(reason ? { reason } : {}),
    }];
  });

  if (operations.length === 0) return null;

  const targetRecord = parseJsonRecord(record.target) ?? record;
  const targetNovelId = getNumberValue(targetRecord.novelId ?? targetRecord.novel_id);
  const targetChapterId = getNumberValue(targetRecord.chapterId ?? targetRecord.chapter_id);
  const targetChapterTitle = getStringValue(targetRecord.chapterTitle ?? targetRecord.chapter_title);
  const caretRecord = parseJsonRecord(record.caret);
  const cursorRecord = parseJsonRecord(record.cursor);
  const caretOffset = getNumberValue(record.caretOffset ?? record.caret_offset ?? caretRecord?.offset);
  const cursorOffset = getNumberValue(record.cursorOffset ?? record.cursor_offset ?? cursorRecord?.offset);
  const documentId = getStringValue(record.documentId ?? record.document_id);
  const docVersion = getStringValue(record.docVersion ?? record.doc_version);
  const summary = getStringValue(record.summary);

  return {
    jobId,
    messageId,
    mode,
    ...(targetNovelId !== null && targetChapterId !== null
      ? {
          target: {
            novelId: targetNovelId,
            chapterId: targetChapterId,
            ...(targetChapterTitle ? { chapterTitle: targetChapterTitle } : {}),
          },
        }
      : {}),
    ...(documentId ? { documentId } : {}),
    ...(docVersion ? { docVersion } : {}),
    baseHash,
    baseLength,
    operations,
    ...(caretOffset !== null ? { caret: { offset: caretOffset } } : {}),
    ...(cursorOffset !== null ? { cursor: { offset: cursorOffset } } : {}),
    ...(summary ? { summary } : {}),
  };
}

function getEditorDiffProposalFromValue(
  value: unknown,
  fallback?: EditorDiffProposalFallback,
  depth = 0,
): AiEditorDiffProposal | null {
  const record = parseJsonRecord(value);
  if (!record) return null;

  const directProposal = normalizeEditorDiffProposalRecord(record, fallback);
  if (directProposal) return directProposal;
  if (depth >= 2) return null;

  const nestedCandidates = [
    record.proposal,
    record.diffProposal,
    record.diff_proposal,
    record.editProposal,
    record.edit_proposal,
    record.editorDiffProposal,
    record.editor_diff_proposal,
    record.data,
    record.payload,
    record.value,
    record.result,
    record.metadata,
  ];

  for (const candidate of nestedCandidates) {
    const nestedProposal = getEditorDiffProposalFromValue(candidate, fallback, depth + 1);
    if (nestedProposal) return nestedProposal;
  }

  return null;
}

function getFirstEditorDiffProposalFromList(value: unknown, fallback?: EditorDiffProposalFallback) {
  if (!Array.isArray(value)) return null;

  for (const item of value) {
    const proposal = getEditorDiffProposalFromValue(item, fallback);
    if (proposal) return proposal;
  }

  return null;
}

function getMessageDiffProposal(message: AiMessageItem) {
  if (message.contentRedacted || message.role !== "ASSISTANT") return null;
  const record = message as unknown as Record<string, unknown>;
  const fallback: EditorDiffProposalFallback = {
    jobId: message.jobId,
    messageId: message.id,
  };

  return getEditorDiffProposalFromValue(record.diffProposal, fallback)
    ?? getEditorDiffProposalFromValue(record.diff_proposal, fallback)
    ?? getEditorDiffProposalFromValue(record.editProposal, fallback)
    ?? getEditorDiffProposalFromValue(record.edit_proposal, fallback)
    ?? getEditorDiffProposalFromValue(record.editorDiffProposal, fallback)
    ?? getEditorDiffProposalFromValue(record.editor_diff_proposal, fallback)
    ?? getEditorDiffProposalFromValue(record.metadata, fallback)
    ?? getFirstEditorDiffProposalFromList(record.streamParts, fallback)
    ?? getFirstEditorDiffProposalFromList(record.stream_parts, fallback)
    ?? getFirstEditorDiffProposalFromList(record.events, fallback)
    ?? getFirstEditorDiffProposalFromList(record.eventParts, fallback)
    ?? getFirstEditorDiffProposalFromList(record.event_parts, fallback);
}

function getAiConversationMode(value: unknown): StartAiGenerationStreamRequest["mode"] | null {
  return value === "STANDARD" || value === "AGENT" ? value : null;
}

function normalizeGenerationCategoryContexts(value: unknown): StartAiGenerationStreamRequest["categoryContexts"] {
  if (!Array.isArray(value)) return undefined;

  const contexts = value.flatMap((item) => {
    if (!isUnknownRecord(item)) return [];
    const categoryId = getNumberValue(item.categoryId ?? item.category_id);
    const content = getStringValue(item.content);
    return categoryId !== null && content ? [{ categoryId, content }] : [];
  });

  return contexts.length > 0 ? contexts : undefined;
}

function normalizeAiGenerationInput(value: unknown): StartAiGenerationStreamRequest | null {
  const record = parseJsonRecord(value);
  if (!record) return null;

  const mode = getAiConversationMode(record.mode);
  const modelId = getNumberValue(record.modelId ?? record.model_id);
  if (!mode || modelId === null) return null;

  const temperature = getNumberValue(record.temperature);
  const conversationId = getNumberValue(record.conversationId ?? record.conversation_id);
  const userMessage = getStringValue(record.userMessage ?? record.user_message);
  const promptInputs = parseJsonRecord(record.promptInputs ?? record.prompt_inputs);
  const metadata = parseJsonRecord(record.metadata);
  const editorDiff = parseJsonRecord(record.editorDiff ?? record.editor_diff);
  const categoryContexts = normalizeGenerationCategoryContexts(record.categoryContexts ?? record.category_contexts);

  return {
    mode,
    modelId,
    ...(temperature !== null ? { temperature } : {}),
    ...(conversationId !== null ? { conversationId } : {}),
    promptTemplateIds: getNumberArrayValue(record.promptTemplateIds ?? record.prompt_template_ids),
    ...(promptInputs ? { promptInputs } : {}),
    ...(userMessage ? { userMessage } : {}),
    contextItemIds: getNumberArrayValue(record.contextItemIds ?? record.context_item_ids),
    chapterIds: getNumberArrayValue(record.chapterIds ?? record.chapter_ids),
    chapterSummaryIds: getNumberArrayValue(record.chapterSummaryIds ?? record.chapter_summary_ids),
    ...(categoryContexts ? { categoryContexts } : {}),
    ...(metadata ? { metadata: metadata as StartAiGenerationStreamRequest["metadata"] } : {}),
    ...(editorDiff ? { editorDiff: editorDiff as unknown as StartAiGenerationStreamRequest["editorDiff"] } : {}),
  };
}

export function getAiMessageGenerationInput(message: AiMessageItem) {
  const record = message as unknown as Record<string, unknown>;
  return normalizeAiGenerationInput(
    message.generationInput
      ?? record.generation_input
      ?? record.generationInputJson
      ?? record.generation_input_json,
  );
}

function findAssistantMessageIndexForTool(
  messages: EditorAiChatMessage[],
  toolCallId: string,
) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== "assistant") continue;
    if (!message.toolEvents?.length) return index;
    if (message.toolEvents.some((toolEvent) => toolEvent.toolCallId === toolCallId)) return index;
  }

  return -1;
}

function getToolOnlyFallbackContent(messageStatus: EditorAiChatMessage["status"]) {
  return messageStatus === "completed" ? "" : EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage;
}

function appendToolResultMessage(
  messages: EditorAiChatMessage[],
  message: AiMessageItem,
): EditorAiChatMessage[] {
  const fallbackName = messages
    .slice()
    .reverse()
    .flatMap((item) => item.toolEvents ?? [])
    .find((toolEvent) => toolEvent.toolCallId === message.toolCallId)?.name;
  const toolEvent = createAiToolResultEventFromMessage(message, fallbackName);
  if (!toolEvent) return messages;

  const targetIndex = findAssistantMessageIndexForTool(messages, toolEvent.toolCallId);
  const messageStatus = getMessageStatus(message);
  if (targetIndex < 0) {
    return [
      ...messages,
      {
        id: `remote-tool-${message.id}`,
        role: "assistant",
        content: getToolOnlyFallbackContent(messageStatus),
        status: messageStatus,
        toolEvents: [toolEvent],
        streamParts: appendHistoryToolStreamPart(undefined, toolEvent.toolCallId),
      },
    ];
  }

  return messages.map((item, index) => {
    if (index !== targetIndex) return item;
    return {
      ...item,
      toolEvents: upsertAiToolEvent(item.toolEvents, toolEvent),
      streamParts: appendHistoryToolStreamPart(item.streamParts, toolEvent.toolCallId),
    };
  });
}

function settleRemoteRunningToolEvents(
  toolEvents: EditorAiChatToolEvent[] | undefined,
  messageStatus: EditorAiChatMessage["status"],
): EditorAiChatToolEvent[] | undefined {
  if (!toolEvents?.length) return toolEvents;
  if (messageStatus !== "failed" && messageStatus !== "canceled") return toolEvents;

  const interrupted = messageStatus === "canceled";
  const fallbackItem: EditorAiChatToolResultItem = {
    title: interrupted
      ? EDITOR_AI_CHAT_PANEL_TEXT.toolCallInterruptedTitle
      : EDITOR_AI_CHAT_PANEL_TEXT.toolCallFailedTitle,
    detail: interrupted
      ? EDITOR_AI_CHAT_PANEL_TEXT.toolCallInterruptedDetail
      : EDITOR_AI_CHAT_PANEL_TEXT.toolCallFailedDetail,
  };

  return toolEvents.map((toolEvent) => (
    toolEvent.status === "running"
      ? {
          ...toolEvent,
          title: fallbackItem.title,
          items: toolEvent.items.length > 0 ? toolEvent.items : [fallbackItem],
          status: interrupted ? "interrupted" : "failed",
        }
      : toolEvent
  ));
}

export function toEditorAiChatMessagesFromHistory(historyMessages: AiMessageItem[]): EditorAiChatMessage[] {
  const sortedMessages = historyMessages
    .slice()
    .filter((message) => message.status !== "SUPERSEDED")
    .sort((a, b) => a.seq - b.seq);

  return sortedMessages.reduce<EditorAiChatMessage[]>((result, message) => {
    if (message.role === "TOOL") return appendToolResultMessage(result, message);
    if (message.role !== "USER" && message.role !== "ASSISTANT") return result;

    const role: EditorAiChatMessage["role"] = message.role === "USER" ? "user" : "assistant";
    const content = getSafeMessageContent(message);
    const messageStatus = getMessageStatus(message);
    const reasoningContent = getMessageReasoningContent(message);
    const diffProposal = getMessageDiffProposal(message);
    const toolEvents = message.role === "ASSISTANT"
      ? settleRemoteRunningToolEvents(createAiToolEventsFromToolCalls(message.toolCalls, message.id), messageStatus) ?? []
      : [];
    const streamParts = message.role === "ASSISTANT"
      ? createHistoryStreamParts(content, reasoningContent, toolEvents)
      : undefined;

    if (!content && !reasoningContent && toolEvents.length === 0 && !diffProposal) return result;

    return [
      ...result,
      {
        id: `remote-${message.id}`,
        role,
        content: content || getToolOnlyFallbackContent(messageStatus),
        status: messageStatus,
        ...(reasoningContent ? { reasoningContent } : {}),
        ...(toolEvents.length > 0 ? { toolEvents } : {}),
        ...(streamParts ? { streamParts } : {}),
        ...(diffProposal
          ? {
              diffProposal,
              diffProposalStatus: "pending" as const,
              diffProposalMessage: null,
            }
          : {}),
      },
    ];
  }, []);
}

export function getLatestAiGenerationInput(historyMessages: AiMessageItem[]) {
  return historyMessages
    .slice()
    .sort((a, b) => b.seq - a.seq)
    .map(getAiMessageGenerationInput)
    .find((generationInput): generationInput is StartAiGenerationStreamRequest => generationInput !== null) ?? null;
}

export function hasAiGenerationInput(value: unknown): value is StartAiGenerationStreamRequest {
  return normalizeAiGenerationInput(value) !== null;
}
