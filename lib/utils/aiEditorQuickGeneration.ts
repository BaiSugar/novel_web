import {
  cancelAiGenerationJob,
  consumeAiGenerationStream,
  fetchAiModels,
  startAiGenerationStream,
} from "@/lib/api/ai";
import {
  AI_GENERATION_DEFAULTS,
  EDITOR_AI_QUICK_ACTION_DEFAULT_PROMPTS,
  EDITOR_AI_QUICK_ACTION_DEFAULT_SETTINGS,
  EDITOR_AI_QUICK_ACTION_LIMITS,
  EDITOR_AI_QUICK_ACTION_TEXT,
  EDITOR_AI_QUICK_GENERATION_DEFAULTS,
  resolveAiGenerationFailureMessage,
} from "@/lib/config/constants";
import type { AiGenerationStreamEvent, AiModelPublicItem, StartAiGenerationStreamRequest } from "@/types/ai";
import type {
  EditorAiActionRequest,
  EditorAiQuickActionId,
  EditorAiQuickActionSetting,
  EditorAiQuickDisplayKind,
} from "@/types/workEditor";

export type EditorAiQuickGenerationEvent = {
  status?: "waiting" | "streaming" | "completed" | "failed" | "canceled";
  content?: string;
  displayText?: string;
  displayKind?: EditorAiQuickDisplayKind;
  jobId?: number;
  error?: string | null;
};

interface RunEditorAiQuickGenerationOptions {
  request: EditorAiActionRequest;
  onEvent?: (event: EditorAiQuickGenerationEvent) => void;
}

export interface EditorAiQuickGenerationController {
  promise: Promise<string>;
  cancel: () => void;
}

function trimContext(text: string, maxLength: number, side: "start" | "end") {
  if (text.length <= maxLength) return text;
  return side === "start" ? text.slice(0, maxLength) : text.slice(-maxLength);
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

function normalizeInlineCompletionContent(content: string) {
  return stripAiReasoningContent(content)
    .replace(/^续写[:：]\s*/g, "")
    .trim()
    .slice(0, EDITOR_AI_QUICK_ACTION_LIMITS.inlineCompletionMaxLength);
}

function normalizeResultContent(content: string) {
  return stripAiReasoningContent(content).trim();
}

function buildLineList(lines: Array<string | null | undefined>) {
  return lines.filter((line): line is string => line !== null && line !== undefined).join("\n");
}

function formatEditorAiQuickDisplayText(text: string) {
  const normalized = text.trim();
  if (!normalized) return "";
  const indent = EDITOR_AI_QUICK_ACTION_TEXT.agentProgressLineIndent;
  return `\n${normalized
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => `${indent}${line}`)
    .join("\n")}`;
}

function resolveAgentToolProgressLabel(name: string) {
  const labels: Record<string, string> = EDITOR_AI_QUICK_ACTION_TEXT.agentToolLabels;
  return labels[name] ?? EDITOR_AI_QUICK_ACTION_TEXT.agentProgressToolFallback;
}

function getDefaultEditorAiQuickActionSetting(actionId: EditorAiQuickActionId): EditorAiQuickActionSetting {
  const fallback = EDITOR_AI_QUICK_ACTION_DEFAULT_SETTINGS.find((setting) => setting.actionId === actionId)
    ?? EDITOR_AI_QUICK_ACTION_DEFAULT_SETTINGS[0];

  return { ...fallback } as EditorAiQuickActionSetting;
}

function resolveEditorAiQuickActionSetting(request: EditorAiActionRequest) {
  return request.actionSettings ?? getDefaultEditorAiQuickActionSetting(request.actionId);
}

function resolveEditorAiQuickPrompt(actionId: EditorAiQuickActionId, setting: EditorAiQuickActionSetting) {
  const customPrompt = setting.promptMode === "custom" ? setting.customPrompt.trim() : "";
  if (customPrompt) return customPrompt;
  if (setting.promptMode === "default" && setting.promptCategoryId !== null && setting.promptTemplateId !== null) return "";
  return EDITOR_AI_QUICK_ACTION_DEFAULT_PROMPTS[actionId];
}

function resolveEditorAiQuickPromptTemplateIds(setting: EditorAiQuickActionSetting) {
  return setting.promptMode === "default"
    && setting.promptCategoryId !== null
    && setting.promptTemplateId !== null
    ? [setting.promptTemplateId]
    : [];
}

function resolveEditorAiQuickContext(request: EditorAiActionRequest) {
  const setting = resolveEditorAiQuickActionSetting(request);
  const { actionId, snapshot } = request;
  const beforeCursor = trimContext(snapshot.beforeCursor, setting.contextBeforeMaxLength, "end");
  const afterCursor = trimContext(snapshot.afterCursor, setting.contextAfterMaxLength, "start");
  const shouldUseFullChapter = setting.contextMode === "fullChapter"
    || (setting.contextMode === "auto" && actionId === "aiPlotAdvice");
  const chapterText = shouldUseFullChapter
    ? trimContext(snapshot.plainText, EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMax, "end")
    : [beforeCursor, afterCursor].filter(Boolean).join("\n");

  return {
    afterCursor,
    beforeCursor,
    chapterText,
    setting,
  };
}

function buildQuickActionUserMessage(request: EditorAiActionRequest) {
  const { actionId, expandInstruction, snapshot } = request;
  const { afterCursor, beforeCursor, chapterText, setting } = resolveEditorAiQuickContext(request);
  const prompt = resolveEditorAiQuickPrompt(actionId, setting);

  if (actionId === "aiContinueInline") {
    return buildLineList([
      prompt,
      "",
      "【输出要求】",
      "直接返回可接在光标处的正文，不要标题、解释、编号、引号或提示语。",
      "",
      "【光标前正文】",
      beforeCursor || "（空）",
      "",
      "【光标后正文】",
      afterCursor || "（空）",
      setting.contextMode === "fullChapter" ? "" : null,
      setting.contextMode === "fullChapter" ? "【当前章节全文】" : null,
      setting.contextMode === "fullChapter" ? chapterText || "（空）" : null,
    ]);
  }

  if (actionId === "aiPlotAdvice") {
    return buildLineList([
      prompt,
      "",
      "【当前章节内容】",
      chapterText || "（空）",
    ]);
  }

  return buildLineList([
    prompt,
    "",
    "【扩写要求】",
    (expandInstruction || EDITOR_AI_QUICK_ACTION_TEXT.expandInstructionDefault).slice(
      0,
      EDITOR_AI_QUICK_ACTION_LIMITS.expandInstructionMaxLength,
    ),
    "",
    "【选中句子】",
    snapshot.selectedText || "（空）",
    "",
    "【光标前上下文】",
    beforeCursor || "（空）",
    "",
    "【光标后上下文】",
    afterCursor || "（空）",
  ]);
}

function buildGenerationCategoryContexts() {
  return [];
}

function resolveEditorAiQuickGenerationMode(setting: EditorAiQuickActionSetting): StartAiGenerationStreamRequest["mode"] {
  return setting.contextMode === "fullChapter"
    ? AI_GENERATION_DEFAULTS.mode
    : EDITOR_AI_QUICK_GENERATION_DEFAULTS.mode;
}

async function buildGenerationRequest(request: EditorAiActionRequest, modelId: number): Promise<StartAiGenerationStreamRequest> {
  const setting = resolveEditorAiQuickActionSetting(request);

  const promptTemplateIds = resolveEditorAiQuickPromptTemplateIds(setting);
  const categoryContexts = buildGenerationCategoryContexts();

  return {
    mode: resolveEditorAiQuickGenerationMode(setting),
    modelId,
    ...(promptTemplateIds.length > 0 ? { promptTemplateIds } : {}),
    userMessage: buildQuickActionUserMessage(request),
    ...(categoryContexts.length > 0 ? { categoryContexts } : {}),
    metadata: {
      ...request.metadata,
      chapterId: request.snapshot.chapterId,
      scene: request.actionId,
      quickWriting: {
        ...request.metadata?.quickWriting,
        chapterFullTextCount: setting.chapterFullTextCount,
      },
    },
  };
}

function resolveModelSelection(models: AiModelPublicItem[], preferredModelId?: number | null) {
  if (Number.isFinite(preferredModelId)) {
    const preferred = models.find((model) => model.id === preferredModelId && model.status !== "OUTAGE");
    if (preferred) return preferred.id;
  }

  return models.find((model) => model.status !== "OUTAGE")?.id ?? null;
}

export async function resolveEditorAiQuickGenerationModelId(preferredModelId?: number | null) {
  const response = await fetchAiModels();
  const latestModelId = response.data.lastSelected?.modelId ?? preferredModelId ?? null;
  return resolveModelSelection(response.data.items ?? [], latestModelId);
}

function handleGenerationEvent(
  event: AiGenerationStreamEvent,
  onEvent: ((event: EditorAiQuickGenerationEvent) => void) | undefined,
  setContent: (content: string) => void,
) {
  if (event.event === "job.created") {
    onEvent?.({
      status: "waiting",
      jobId: event.data.jobId,
      displayKind: "progress",
      displayText: formatEditorAiQuickDisplayText(EDITOR_AI_QUICK_ACTION_TEXT.agentProgressInitial),
    });
    return;
  }

  if (event.event === "tool.call") {
    onEvent?.({
      status: "waiting",
      jobId: event.data.jobId,
      displayKind: "progress",
      displayText: formatEditorAiQuickDisplayText(resolveAgentToolProgressLabel(event.data.name)),
    });
    return;
  }

  if (event.event === "tool.result") {
    onEvent?.({
      status: "waiting",
      jobId: event.data.jobId,
      displayKind: "progress",
      displayText: formatEditorAiQuickDisplayText(EDITOR_AI_QUICK_ACTION_TEXT.agentProgressToolResult),
    });
    return;
  }

  if (event.event === "job.iteration") {
    onEvent?.({
      status: "waiting",
      jobId: event.data.jobId,
      displayKind: "progress",
      displayText: formatEditorAiQuickDisplayText(
        EDITOR_AI_QUICK_ACTION_TEXT.agentProgressIteration(event.data.iteration),
      ),
    });
    return;
  }

  if (event.event === "message.delta") {
    setContent(event.data.delta);
    return;
  }

  if (event.event === "edit.proposal") {
    const proposalContent = event.data.operations
      .map((operation) => operation.newText.trim())
      .filter(Boolean)
      .join("\n\n") || event.data.summary?.trim() || "";
    if (proposalContent) setContent(proposalContent);
    return;
  }

  if (event.event === "job.failed") {
    onEvent?.({
      status: "failed",
      error: resolveAiGenerationFailureMessage(event.data.errorCode, event.data.message),
    });
    return;
  }

  if (event.event === "job.canceled") {
    onEvent?.({ status: "canceled" });
  }
}

export function runEditorAiQuickGeneration({
  request,
  onEvent,
}: RunEditorAiQuickGenerationOptions): EditorAiQuickGenerationController {
  const abortController = new AbortController();
  let abortStream: (() => void) | null = null;
  let jobId: number | null = null;
  let rawContent = "";
  let streamFailureMessage: string | null = null;
  let stopped = false;

  const appendContent = (delta: string) => {
    rawContent += delta;
    const visibleContent = request.actionId === "aiContinueInline"
      ? normalizeInlineCompletionContent(rawContent)
      : normalizeResultContent(rawContent);
    onEvent?.({
      status: "streaming",
      content: visibleContent,
      displayKind: "content",
      displayText: visibleContent,
    });
  };

  const promise = resolveEditorAiQuickGenerationModelId(request.modelId)
    .then(async (modelId) => {
      if (!modelId) {
        throw new Error(EDITOR_AI_QUICK_ACTION_TEXT.noModelMessage);
      }

      onEvent?.({ status: "waiting", content: "", error: null });
      const streamController = await startAiGenerationStream(
        await buildGenerationRequest(request, modelId),
        abortController.signal,
      );
      abortStream = streamController.abort;

      await consumeAiGenerationStream(streamController.stream, (event) => {
        if (event.event === "job.created") {
          jobId = event.data.jobId;
        }
        if (event.event === "job.failed") {
          streamFailureMessage = resolveAiGenerationFailureMessage(event.data.errorCode, event.data.message);
        }
        if (event.event === "message.completed" && event.data.content) {
          rawContent = event.data.content;
          const visibleContent = request.actionId === "aiContinueInline"
            ? normalizeInlineCompletionContent(rawContent)
            : normalizeResultContent(rawContent);
          if (visibleContent) {
            onEvent?.({
              status: "streaming",
              content: visibleContent,
              displayKind: "content",
              displayText: visibleContent,
            });
          }
        }
        handleGenerationEvent(event, onEvent, appendContent);
      });

      if (streamFailureMessage) {
        throw new Error(streamFailureMessage);
      }

      const content = request.actionId === "aiContinueInline"
        ? normalizeInlineCompletionContent(rawContent)
        : normalizeResultContent(rawContent);
      onEvent?.({
        status: "completed",
        content,
        displayKind: "content",
        displayText: content,
      });
      return content;
    })
    .catch((error: unknown) => {
      if (stopped) {
        onEvent?.({ status: "canceled", error: null });
        return "";
      }
      const message = error instanceof Error ? error.message : EDITOR_AI_QUICK_ACTION_TEXT.generationFailedMessage;
      onEvent?.({ status: "failed", error: message });
      throw error;
    });

  return {
    promise,
    cancel: () => {
      stopped = true;
      abortController.abort();
      abortStream?.();
      if (jobId !== null) {
        void cancelAiGenerationJob(jobId).catch(() => undefined);
      }
      onEvent?.({ status: "canceled", error: null });
    },
  };
}

export function getEditorAiQuickResultTitle(actionId: EditorAiQuickActionId) {
  if (actionId === "aiPlotAdvice") return EDITOR_AI_QUICK_ACTION_TEXT.plotAdviceTitle;
  if (actionId === "aiExpandSelection") return EDITOR_AI_QUICK_ACTION_TEXT.expandSelectionTitle;
  return EDITOR_AI_QUICK_ACTIONS_TEXT_FALLBACK;
}

const EDITOR_AI_QUICK_ACTIONS_TEXT_FALLBACK = "AI 快捷写作";