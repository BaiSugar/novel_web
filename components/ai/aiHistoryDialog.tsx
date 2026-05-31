"use client";

import {
  Archive,
  Bot,
  ChevronLeft,
  ChevronRight,
  History,
  Inbox,
  Loader2,
  MessageCircleMore,
  PanelRightOpen,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { AiMarkdownContent } from "@/components/ai/aiMarkdownContent";
import { AiToolCallList } from "@/components/ai/aiToolCallList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { fetchAiConversations, fetchAiMessages, fetchAiModels } from "@/lib/api/ai";
import { fetchPromptDetail } from "@/lib/api/prompt";
import {
  AI_HISTORY_DIALOG_LIMITS,
  AI_HISTORY_DIALOG_TEXT,
  EDITOR_AI_CHAT_PANEL_TEXT,
} from "@/lib/config/constants";
import {
  getAiMessageGenerationInput,
  getLatestAiGenerationInput,
  toEditorAiChatMessagesFromHistory,
} from "@/lib/utils/aiConversationMessages";
import { cn } from "@/lib/utils";
import type {
  AiConversationHistorySelection,
  AiConversationItem,
  AiEditorDiffProposal,
  AiHistoryDialogScopeFilter,
  AiHistoryDialogStatusFilter,
  AiMessageItem,
  AiModelPublicItem,
  StartAiGenerationStreamRequest,
} from "@/types/ai";
import type { PromptTemplate } from "@/types/prompt";
import type { EditorAiChatMessage, EditorAiChatToolEvent } from "@/types/workEditor";

interface AiHistoryDialogProps {
  open: boolean;
  workId?: number | null;
  workTitle?: string | null;
  activeConversationId?: number | null;
  closeOnSelect?: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectConversation?: (selection: AiConversationHistorySelection) => void;
}

type AiHistoryPromptSummary = Pick<PromptTemplate, "id" | "name">;

type AiHistoryGenerationInputSummary = {
  generationInput: StartAiGenerationStreamRequest | null;
  modelLabel: string | null;
  promptSummaries: AiHistoryPromptSummary[];
};

const STATUS_FILTER_OPTIONS: Array<{ value: AiHistoryDialogStatusFilter; label: string }> = [
  { value: "ALL", label: AI_HISTORY_DIALOG_TEXT.statusFilters.all },
  { value: "ACTIVE", label: AI_HISTORY_DIALOG_TEXT.statusFilters.active },
  { value: "ARCHIVED", label: AI_HISTORY_DIALOG_TEXT.statusFilters.archived },
];

function getScopeFilterOptions(hasWorkScope: boolean): Array<{ value: AiHistoryDialogScopeFilter; label: string }> {
  return hasWorkScope
    ? [
        { value: "CURRENT_WORK", label: AI_HISTORY_DIALOG_TEXT.scopeFilters.currentWork },
        { value: "ALL", label: AI_HISTORY_DIALOG_TEXT.scopeFilters.all },
      ]
    : [{ value: "ALL", label: AI_HISTORY_DIALOG_TEXT.scopeFilters.all }];
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return AI_HISTORY_DIALOG_TEXT.unknownTime;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return AI_HISTORY_DIALOG_TEXT.unknownTime;

  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${month}-${day} ${hours}:${minutes}`;
}

function getConversationTitle(conversation: AiConversationItem) {
  return conversation.title.trim() || AI_HISTORY_DIALOG_TEXT.untitledConversation;
}

function getConversationTime(conversation: AiConversationItem) {
  return conversation.lastMessageAt ?? conversation.updatedAt ?? conversation.createdAt;
}

function getConversationModelLabel(conversation: AiConversationItem, models: AiModelPublicItem[] = []) {
  const apiModelName = conversation.modelSlot?.name?.trim();
  if (apiModelName) return apiModelName;

  const model = models.find((item) => item.id === conversation.modelId);
  if (model) return model.name;

  return AI_HISTORY_DIALOG_TEXT.modelIdLabel(conversation.modelId);
}

function getConversationStatusClass(status: AiConversationItem["status"]) {
  if (status === "ARCHIVED") {
    return "border-amber-100 bg-amber-50 text-amber-600 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
  }

  if (status === "DELETED") {
    return "border-rose-100 bg-rose-50 text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300";
  }

  return "border-emerald-100 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
}

function getMessageGenerationInputSummary(
  message: AiMessageItem,
  models: AiModelPublicItem[],
  promptById: Map<number, AiHistoryPromptSummary>,
): AiHistoryGenerationInputSummary {
  const generationInput = getAiMessageGenerationInput(message);
  const modelLabel = generationInput?.modelId
    ? models.find((model) => model.id === generationInput.modelId)?.name ?? AI_HISTORY_DIALOG_TEXT.modelIdLabel(generationInput.modelId)
    : null;

  const promptSummaries = generationInput?.promptTemplateIds?.flatMap((id) => {
    const prompt = promptById.get(id);
    return prompt ? [prompt] : [];
  }) ?? [];

  return {
    generationInput,
    modelLabel,
    promptSummaries,
  };
}

function getGenerationInputContextSummary(generationInput: StartAiGenerationStreamRequest | null) {
  if (!generationInput) return null;

  return {
    contextItemIds: generationInput.contextItemIds ?? [],
    chapterIds: generationInput.chapterIds ?? [],
    chapterSummaryIds: generationInput.chapterSummaryIds ?? [],
    categoryContexts: generationInput.categoryContexts ?? [],
    promptInputs: generationInput.promptInputs ?? null,
    metadata: generationInput.metadata ?? null,
    temperature: generationInput.temperature ?? null,
  };
}

function truncateMetadataValue(value: string) {
  if (value.length <= AI_HISTORY_DIALOG_LIMITS.generationInputValueMaxLength) return value;
  return `${value.slice(0, AI_HISTORY_DIALOG_LIMITS.generationInputValueMaxLength)}…`;
}

function getJsonSummary(value: unknown) {
  try {
    return truncateMetadataValue(JSON.stringify(value));
  } catch {
    return null;
  }
}

function renderHistoryGenerationInputMeta({
  generationInput,
  modelLabel,
  promptSummaries,
}: AiHistoryGenerationInputSummary) {
  const summary = getGenerationInputContextSummary(generationInput);
  if (!generationInput || !summary) return null;

  const badges: string[] = [
    `${AI_HISTORY_DIALOG_TEXT.modeLabel}: ${AI_HISTORY_DIALOG_TEXT.modeLabels[generationInput.mode]}`,
    modelLabel ? `${AI_HISTORY_DIALOG_TEXT.modelLabel}: ${modelLabel}` : null,
    summary.temperature !== null ? `${AI_HISTORY_DIALOG_TEXT.temperatureLabel}: ${summary.temperature}` : null,
    generationInput.promptTemplateIds?.length
      ? `${AI_HISTORY_DIALOG_TEXT.promptIdsLabel}: ${promptSummaries.length > 0
        ? promptSummaries.map((prompt) => prompt.name).join("、")
        : generationInput.promptTemplateIds.map(AI_HISTORY_DIALOG_TEXT.promptIdLabel).join("、")}`
      : null,
    summary.contextItemIds.length > 0 ? `${AI_HISTORY_DIALOG_TEXT.contextItemsLabel}: ${AI_HISTORY_DIALOG_TEXT.contextCountLabel(summary.contextItemIds.length)}` : null,
    summary.chapterIds.length > 0 ? `${AI_HISTORY_DIALOG_TEXT.chapterIdsLabel}: ${AI_HISTORY_DIALOG_TEXT.contextCountLabel(summary.chapterIds.length)}` : null,
    summary.chapterSummaryIds.length > 0 ? `${AI_HISTORY_DIALOG_TEXT.chapterSummaryIdsLabel}: ${AI_HISTORY_DIALOG_TEXT.contextCountLabel(summary.chapterSummaryIds.length)}` : null,
    summary.categoryContexts.length > 0 ? `${AI_HISTORY_DIALOG_TEXT.categoryContextsLabel}: ${AI_HISTORY_DIALOG_TEXT.contextCountLabel(summary.categoryContexts.length)}` : null,
    summary.promptInputs ? `${AI_HISTORY_DIALOG_TEXT.promptInputsLabel}: ${getJsonSummary(summary.promptInputs) ?? AI_HISTORY_DIALOG_TEXT.contextCountLabel(1)}` : null,
    summary.metadata ? `${AI_HISTORY_DIALOG_TEXT.metadataLabel}: ${getJsonSummary(summary.metadata) ?? AI_HISTORY_DIALOG_TEXT.contextCountLabel(1)}` : null,
  ].filter((item): item is string => Boolean(item));

  if (badges.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {badges.map((badge) => (
        <span
          key={badge}
          className="max-w-full truncate rounded-full border border-emerald-100 bg-white/75 px-2 py-0.5 text-[11px] leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-muted-foreground"
          title={badge}
        >
          {badge}
        </span>
      ))}
    </div>
  );
}

function isHistoryAssistantPlaceholder(content: string) {
  const trimmedContent = content.trim();
  return (
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.waitingMessage ||
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.thinkingMessage ||
    trimmedContent === EDITOR_AI_CHAT_PANEL_TEXT.toolProgressMessage
  );
}

function getHistoryMessageContent(message: EditorAiChatMessage) {
  const content = message.content.trim();
  return content || AI_HISTORY_DIALOG_TEXT.contentEmpty;
}

function renderHistoryReasoningBlock(content: string) {
  if (!content.trim()) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-50/45 text-xs text-slate-600 shadow-[0_8px_20px_rgba(16,185,129,0.08)] dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-muted-foreground">
      <div className="flex items-center justify-between gap-2 px-3 py-2 font-medium text-emerald-700 dark:text-emerald-300">
        <span className="truncate">{EDITOR_AI_CHAT_PANEL_TEXT.reasoningCompletedTitle}</span>
      </div>
      <div className="max-h-[6.25rem] overflow-y-auto border-t border-emerald-100/80 px-3 py-2 [scrollbar-color:rgba(16,185,129,0.25)_transparent] [scrollbar-width:thin] dark:border-emerald-500/20">
        <p className="whitespace-pre-wrap break-words font-mono text-[11px] leading-5 text-slate-500 dark:text-muted-foreground">
          {content}
        </p>
      </div>
    </div>
  );
}

function renderHistoryToolEvents(
  toolEvents: EditorAiChatToolEvent[],
  expandedToolCallId: string | null,
  onToggleExpand: (toolCallId: string) => void,
) {
  return (
    <AiToolCallList
      toolEvents={toolEvents}
      expandedToolCallId={expandedToolCallId}
      onToggleExpand={onToggleExpand}
    />
  );
}

function renderHistoryAssistantStream(
  message: EditorAiChatMessage,
  hidePlaceholder: boolean,
  expandedToolCallId: string | null,
  onToggleToolExpand: (toolCallId: string) => void,
) {
  const toolEventById = new Map((message.toolEvents ?? []).map((toolEvent) => [toolEvent.toolCallId, toolEvent]));
  const streamParts = message.streamParts?.filter((part) => {
    if (part.kind === "content") return part.content.trim().length > 0 && !hidePlaceholder;
    if (part.kind === "reasoning") return part.content.trim().length > 0;
    return toolEventById.has(part.toolCallId);
  });

  if (streamParts?.length) {
    return (
      <div className="space-y-3">
        {streamParts.map((part) => {
          if (part.kind === "reasoning") return <div key={part.id}>{renderHistoryReasoningBlock(part.content)}</div>;
          if (part.kind === "content") {
            return (
              <AiMarkdownContent
                key={part.id}
                content={part.content}
                className="text-sm leading-6 text-slate-700 dark:text-foreground"
              />
            );
          }

          const toolEvent = toolEventById.get(part.toolCallId);
          return toolEvent ? (
            <div key={part.id}>
              {renderHistoryToolEvents([toolEvent], expandedToolCallId, onToggleToolExpand)}
            </div>
          ) : null;
        })}
        {renderHistoryDiffProposalCard(message)}
      </div>
    );
  }

  return (
    <>
      {message.reasoningContent ? renderHistoryReasoningBlock(message.reasoningContent) : null}
      {renderHistoryMessageContent(message, false, hidePlaceholder)}
      {message.toolEvents?.length ? renderHistoryToolEvents(message.toolEvents, expandedToolCallId, onToggleToolExpand) : null}
      {renderHistoryDiffProposalCard(message)}
    </>
  );
}

function renderHistoryMessageContent(message: EditorAiChatMessage, isUser: boolean, hidePlaceholder: boolean) {
  if (hidePlaceholder) return null;

  const content = getHistoryMessageContent(message);
  return isUser ? (
    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 dark:text-foreground">
      {content}
    </p>
  ) : (
    <AiMarkdownContent
      content={content}
      className="text-sm leading-6 text-slate-700 dark:text-foreground"
    />
  );
}

function getHistoryDiffProposalTargetLabel(proposal: AiEditorDiffProposal) {
  return proposal.target?.chapterTitle?.trim() || proposal.documentId || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalTargetFallback;
}

function getHistoryDiffProposalOperationLabel(operation: AiEditorDiffProposal["operations"][number]) {
  if (operation.oldText && operation.newText) return EDITOR_AI_CHAT_PANEL_TEXT.diffProposalReplacedLabel;
  if (operation.newText) return EDITOR_AI_CHAT_PANEL_TEXT.diffProposalInsertedLabel;
  return EDITOR_AI_CHAT_PANEL_TEXT.diffProposalDeletedLabel;
}

function formatHistoryDiffPreviewText(prefix: "+" | "-", text: string) {
  return text.split("\n").map((line) => `${prefix} ${line}`).join("\n");
}

function renderHistoryDiffPreviewBlock(kind: "old" | "new", text: string) {
  const prefix = kind === "old" ? "-" : "+";
  const content = text || EDITOR_AI_CHAT_PANEL_TEXT.diffProposalUnchangedPlaceholder;
  const toneClass = kind === "old"
    ? "border-rose-200 bg-rose-50/70 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
    : "border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200";

  return (
    <pre className={cn("max-h-32 overflow-hidden whitespace-pre-wrap break-words border-l-2 px-2.5 py-1", toneClass)}>
      {formatHistoryDiffPreviewText(prefix, content)}
    </pre>
  );
}

function renderHistoryDiffProposalCard(message: EditorAiChatMessage) {
  const proposal = message.diffProposal;
  if (!proposal) return null;

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-emerald-100 bg-white/95 text-xs leading-5 text-slate-600 shadow-[0_10px_24px_rgba(16,185,129,0.08)] dark:border-emerald-500/20 dark:bg-white/[0.04] dark:text-muted-foreground">
      <div className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50/70 px-3 py-2 dark:border-emerald-500/20 dark:bg-emerald-500/10">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            {getHistoryDiffProposalTargetLabel(proposal)}
          </p>
          {proposal.summary ? (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-emerald-700/75 dark:text-emerald-200/75">
              {proposal.summary}
            </p>
          ) : null}
        </div>
        <span className="shrink-0 rounded-full border border-emerald-100 bg-white/80 px-2 py-0.5 text-[11px] text-emerald-600 dark:border-emerald-500/20 dark:bg-white/[0.04] dark:text-emerald-300">
          {EDITOR_AI_CHAT_PANEL_TEXT.diffProposalOperationCount(proposal.operations.length)}
        </span>
      </div>

      <div className="max-h-80 overflow-y-auto font-mono text-[11px] leading-5 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin]">
        {proposal.operations.map((operation, index) => (
          <div key={operation.id} className="border-b border-slate-100 last:border-b-0 dark:border-white/10">
            <div className="flex items-center justify-between gap-2 bg-slate-50/80 px-2.5 py-1 font-sans text-[11px] text-slate-500 dark:bg-white/[0.03] dark:text-muted-foreground">
              <span className="min-w-0 truncate">
                {EDITOR_AI_CHAT_PANEL_TEXT.diffProposalOperationTitle(index + 1)} · {getHistoryDiffProposalOperationLabel(operation)}
              </span>
              <span className="shrink-0 text-emerald-600 dark:text-emerald-300">
                {EDITOR_AI_CHAT_PANEL_TEXT.diffProposalRangeLabel(operation.range.start, operation.range.end)}
              </span>
            </div>
            <div className="grid bg-white dark:bg-transparent">
              {operation.oldText || !operation.newText
                ? renderHistoryDiffPreviewBlock("old", operation.oldText)
                : null}
              {operation.newText ? renderHistoryDiffPreviewBlock("new", operation.newText) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function getTotalPages(total: number) {
  return Math.max(1, Math.ceil(total / AI_HISTORY_DIALOG_LIMITS.pageSize));
}

export function AiHistoryDialog({
  open,
  workId,
  workTitle,
  activeConversationId,
  closeOnSelect = true,
  onOpenChange,
  onSelectConversation,
}: AiHistoryDialogProps) {
  const hasWorkScope = typeof workId === "number" && Number.isFinite(workId);
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [scopeFilter, setScopeFilter] = useState<AiHistoryDialogScopeFilter>(() => (hasWorkScope ? "CURRENT_WORK" : "ALL"));
  const [statusFilter, setStatusFilter] = useState<AiHistoryDialogStatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [conversations, setConversations] = useState<AiConversationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(activeConversationId ?? null);
  const [models, setModels] = useState<AiModelPublicItem[]>([]);
  const [previewRawMessages, setPreviewRawMessages] = useState<AiMessageItem[]>([]);
  const [previewMessages, setPreviewMessages] = useState<EditorAiChatMessage[]>([]);
  const [promptById, setPromptById] = useState<Map<number, AiHistoryPromptSummary>>(() => new Map());
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [expandedToolCallId, setExpandedToolCallId] = useState<string | null>(null);
  const selectionTokenRef = useRef(0);

  const scopeOptions = useMemo(() => getScopeFilterOptions(hasWorkScope), [hasWorkScope]);
  const selectedConversation = conversations.find((conversation) => conversation.id === selectedConversationId) ?? null;
  const totalPages = getTotalPages(total);
  const trimmedKeyword = keyword.trim();
  const currentWorkHint = hasWorkScope && workTitle?.trim()
    ? AI_HISTORY_DIALOG_TEXT.currentWorkHint(workTitle.trim())
    : null;
  const generationInputByMessageId = useMemo(() => {
    const next = new Map<string, AiHistoryGenerationInputSummary>();

    for (const message of previewRawMessages) {
      const generationInput = getAiMessageGenerationInput(message);
      if (message.role !== "USER" || !generationInput) continue;
      next.set(`remote-${message.id}`, getMessageGenerationInputSummary(message, models, promptById));
    }

    return next;
  }, [models, previewRawMessages, promptById]);
  const rawMessageByEditorId = useMemo<Map<string, AiMessageItem>>(() => new Map(
    previewRawMessages.flatMap((message) => [
      [`remote-${message.id}`, message] as const,
      [`remote-tool-${message.id}`, message] as const,
    ]),
  ), [previewRawMessages]);
  const latestGenerationInput = getLatestAiGenerationInput(previewRawMessages);
  const latestGenerationModelLabel = latestGenerationInput?.modelId
    ? models.find((model) => model.id === latestGenerationInput.modelId)?.name ?? AI_HISTORY_DIALOG_TEXT.modelIdLabel(latestGenerationInput.modelId)
    : null;

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetchAiModels()
        .then((response) => {
          if (cancelled) return;
          setModels(response.data.items ?? []);
        })
        .catch(() => {
          if (!cancelled) setModels([]);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!hasWorkScope && scopeFilter === "CURRENT_WORK") {
      const timer = window.setTimeout(() => setScopeFilter("ALL"), 0);
      return () => window.clearTimeout(timer);
    }
  }, [hasWorkScope, open, scopeFilter]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setSelectedConversationId(activeConversationId ?? null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeConversationId, open]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(trimmedKeyword);
      setPage(1);
    }, AI_HISTORY_DIALOG_LIMITS.keywordDebounceMs);

    return () => window.clearTimeout(timer);
  }, [trimmedKeyword]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const normalizedWorkId = hasWorkScope ? workId! : undefined;
    const scopedWorkId = scopeFilter === "CURRENT_WORK" ? normalizedWorkId : undefined;
    const status = statusFilter === "ALL" ? undefined : statusFilter;

    const loadTimer = window.setTimeout(() => {
      if (cancelled) return;
      setLoading(true);
      setLoadError(null);

      fetchAiConversations({
        page,
        pageSize: AI_HISTORY_DIALOG_LIMITS.pageSize,
        ...(status ? { status } : {}),
        ...(scopedWorkId ? { novelId: scopedWorkId } : {}),
        ...(debouncedKeyword ? { keyword: debouncedKeyword } : {}),
      })
        .then((response) => {
          if (cancelled) return;
          const items = response.data.items ?? [];
          setConversations(items);
          setTotal(response.data.total ?? items.length);
          setSelectedConversationId((current) => {
            if (current && items.some((conversation) => conversation.id === current)) return current;
            return items[0]?.id ?? null;
          });
        })
        .catch(() => {
          if (cancelled) return;
          setConversations([]);
          setTotal(0);
          setSelectedConversationId(null);
          setLoadError(AI_HISTORY_DIALOG_TEXT.loadFailed);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(loadTimer);
    };
  }, [debouncedKeyword, hasWorkScope, open, page, scopeFilter, statusFilter, workId]);

  useEffect(() => {
    if (!open || !selectedConversationId) {
      const timer = window.setTimeout(() => {
        setPreviewRawMessages([]);
        setPreviewMessages([]);
        setPreviewError(null);
        setExpandedToolCallId(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;
    const loadTimer = window.setTimeout(() => {
      if (cancelled) return;
      setPreviewLoading(true);
      setPreviewError(null);
      setPreviewRawMessages([]);
      setPreviewMessages([]);
      setExpandedToolCallId(null);

      fetchAiMessages(selectedConversationId, {
        limit: AI_HISTORY_DIALOG_LIMITS.messagePreviewLimit,
      })
        .then(async (response) => {
          if (cancelled) return;
          const rawMessages = (response.data.items ?? []).slice().sort((a, b) => a.seq - b.seq);
          const promptIds = Array.from(new Set(rawMessages.flatMap((message) => (
            message.role === "USER" ? getAiMessageGenerationInput(message)?.promptTemplateIds ?? [] : []
          ))));

          const promptEntries = await Promise.all(promptIds.map(async (id) => {
            try {
              const promptResponse = await fetchPromptDetail(id);
              return [id, { id: promptResponse.data.id, name: promptResponse.data.name }] as const;
            } catch {
              return [id, { id, name: AI_HISTORY_DIALOG_TEXT.promptIdLabel(id) }] as const;
            }
          }));

          if (cancelled) return;
          setPromptById(new Map(promptEntries));
          setPreviewRawMessages(rawMessages);
          setPreviewMessages(toEditorAiChatMessagesFromHistory(rawMessages));
          setExpandedToolCallId(null);
        })
        .catch(() => {
          if (cancelled) return;
          setPreviewRawMessages([]);
          setPreviewMessages([]);
          setPreviewError(AI_HISTORY_DIALOG_TEXT.messageLoadFailed);
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(loadTimer);
    };
  }, [open, selectedConversationId]);

  const handleScopeChange = (value: AiHistoryDialogScopeFilter) => {
    setScopeFilter(value);
    setPage(1);
  };

  const handleStatusChange = (value: AiHistoryDialogStatusFilter) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleSelectConversation = () => {
    if (!selectedConversation || !onSelectConversation) return;

    selectionTokenRef.current += 1;
    onSelectConversation({
      conversation: selectedConversation,
      selectedAt: selectionTokenRef.current,
    });

    if (closeOnSelect) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-[2dvh] grid h-[96dvh] max-h-[96dvh] w-[calc(100vw-1rem)] translate-y-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-[26px] border border-emerald-100/80 bg-white p-0 shadow-[0_24px_72px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-card sm:!max-w-[1280px] 2xl:!max-w-[1440px] lg:grid-cols-[400px_minmax(0,1fr)] lg:grid-rows-1"
        showCloseButton={false}
      >
        <aside className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] border-b border-emerald-100/80 bg-[#f6fffb] dark:border-white/10 dark:bg-background/20 lg:border-b-0 lg:border-r">
          <div className="border-b border-emerald-100/70 px-4 py-3 dark:border-white/10">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-foreground">
                  <History className="size-5 text-emerald-500" />
                  {AI_HISTORY_DIALOG_TEXT.title}
                </DialogTitle>
                <DialogDescription className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                  {AI_HISTORY_DIALOG_TEXT.description}
                </DialogDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8 shrink-0 rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/10"
                onClick={() => onOpenChange(false)}
              >
                <X className="size-4" />
                <span className="sr-only">{AI_HISTORY_DIALOG_TEXT.closeAction}</span>
              </Button>
            </div>

            {currentWorkHint ? (
              <p className="mt-2 truncate text-[11px] text-emerald-600 dark:text-emerald-300">
                {currentWorkHint}
              </p>
            ) : null}

            <div className="mt-3 grid gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={keyword}
                  placeholder={AI_HISTORY_DIALOG_TEXT.searchPlaceholder}
                  className="h-10 rounded-2xl border-emerald-100 bg-white pl-9 text-sm shadow-none dark:border-white/10 dark:bg-white/5"
                  onChange={(event) => setKeyword(event.target.value)}
                />
              </div>

              <div className="grid gap-2 rounded-2xl border border-emerald-100/70 bg-white/80 p-2 dark:border-white/10 dark:bg-white/[0.04]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-1 text-[11px] text-slate-400">
                    {AI_HISTORY_DIALOG_TEXT.scopeLabel}
                  </span>
                  {scopeOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={cn(
                        "h-7 rounded-full px-2.5 text-xs font-medium transition-all duration-200 active:scale-[0.97]",
                        scopeFilter === option.value
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-muted-foreground dark:hover:bg-white/5",
                      )}
                      onClick={() => handleScopeChange(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-1 text-[11px] text-slate-400">
                    {AI_HISTORY_DIALOG_TEXT.statusLabel}
                  </span>
                  {STATUS_FILTER_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={cn(
                        "h-7 rounded-full px-2.5 text-xs font-medium transition-all duration-200 active:scale-[0.97]",
                        statusFilter === option.value
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-muted-foreground dark:hover:bg-white/5",
                      )}
                      onClick={() => handleStatusChange(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="min-h-0 overflow-y-auto px-3 py-3 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent">
            {loading ? (
              <div className="flex min-h-40 items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-100 bg-white/70 text-sm text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-emerald-500" />
                {AI_HISTORY_DIALOG_TEXT.loading}
              </div>
            ) : loadError ? (
              <div className="rounded-2xl border border-dashed border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-600 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                {loadError}
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-100 bg-white/70 px-5 text-center dark:border-white/10 dark:bg-white/[0.04]">
                <Inbox className="size-8 text-emerald-400" />
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-foreground">
                  {AI_HISTORY_DIALOG_TEXT.emptyTitle}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-muted-foreground">
                  {AI_HISTORY_DIALOG_TEXT.emptyDescription}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {conversations.map((conversation) => {
                  const active = conversation.id === selectedConversationId;
                  const current = conversation.id === activeConversationId;
                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      className={cn(
                        "block w-full rounded-2xl border bg-white/85 p-3 text-left shadow-none transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/45 active:scale-[0.995] dark:bg-white/[0.04] dark:hover:bg-emerald-500/10",
                        active
                          ? "border-emerald-200 ring-2 ring-emerald-100/70 dark:border-emerald-500/35 dark:ring-emerald-500/10"
                          : "border-emerald-100/70 dark:border-white/10",
                      )}
                      onClick={() => setSelectedConversationId(conversation.id)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold leading-5 text-slate-800 dark:text-foreground">
                            {getConversationTitle(conversation)}
                          </p>
                          <p className="mt-1 truncate text-xs text-slate-400">
                            {AI_HISTORY_DIALOG_TEXT.conversationIdLabel(conversation.id)} · {formatDateTime(getConversationTime(conversation))}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px]", getConversationStatusClass(conversation.status))}
                        >
                          {AI_HISTORY_DIALOG_TEXT.statusLabels[conversation.status]}
                        </Badge>
                      </div>

                      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-muted-foreground">
                        <span className="rounded-full bg-slate-50 px-2 py-0.5 dark:bg-white/5">
                          {AI_HISTORY_DIALOG_TEXT.modeLabels[conversation.mode]}
                        </span>
                        <span className="max-w-[9rem] truncate rounded-full bg-slate-50 px-2 py-0.5 dark:bg-white/5">
                          {getConversationModelLabel(conversation, models)}
                        </span>
                        <span className="rounded-full bg-slate-50 px-2 py-0.5 dark:bg-white/5">
                          {AI_HISTORY_DIALOG_TEXT.messageCountLabel(conversation.messageCount)}
                        </span>
                        {current ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                            {AI_HISTORY_DIALOG_TEXT.currentConversationTag}
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-emerald-100/70 px-4 py-3 text-xs text-slate-500 dark:border-white/10 dark:text-muted-foreground">
            <span>{AI_HISTORY_DIALOG_TEXT.totalCountLabel(total)}</span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={loading || page <= 1}
                className="size-8 rounded-full border-emerald-100 bg-white text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 dark:border-white/10 dark:bg-white/5"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                aria-label={AI_HISTORY_DIALOG_TEXT.previousPageAction}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="min-w-14 text-center">
                {AI_HISTORY_DIALOG_TEXT.pageLabel(page, totalPages)}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={loading || page >= totalPages}
                className="size-8 rounded-full border-emerald-100 bg-white text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 dark:border-white/10 dark:bg-white/5"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                aria-label={AI_HISTORY_DIALOG_TEXT.nextPageAction}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </aside>

        <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] bg-white dark:bg-card">
          <div className="flex min-h-[72px] items-center justify-between gap-4 border-b border-emerald-100/80 px-5 py-4 dark:border-white/10">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                <MessageCircleMore className="size-4" />
                {AI_HISTORY_DIALOG_TEXT.previewTitle}
              </p>
              <h3 className="mt-1 line-clamp-1 text-lg font-semibold text-slate-800 dark:text-foreground">
                {selectedConversation ? getConversationTitle(selectedConversation) : AI_HISTORY_DIALOG_TEXT.noSelectionTitle}
              </h3>
              <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-muted-foreground">
                {selectedConversation
                  ? `${formatDateTime(getConversationTime(selectedConversation))} · ${AI_HISTORY_DIALOG_TEXT.messageCountLabel(selectedConversation.messageCount)} · ${latestGenerationModelLabel ?? getConversationModelLabel(selectedConversation, models)}`
                  : AI_HISTORY_DIALOG_TEXT.noSelectionDescription}
              </p>
            </div>
            {selectedConversation ? (
              <div className="hidden shrink-0 flex-wrap items-center justify-end gap-1.5 sm:flex">
                <Badge variant="outline" className={cn("rounded-full px-2 py-0.5 text-[11px]", getConversationStatusClass(selectedConversation.status))}>
                  {AI_HISTORY_DIALOG_TEXT.statusLabels[selectedConversation.status]}
                </Badge>
                <Badge variant="outline" className="rounded-full border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
                  {AI_HISTORY_DIALOG_TEXT.modeLabels[selectedConversation.mode]}
                </Badge>
              </div>
            ) : null}
          </div>

          <div className="min-h-0 overflow-y-auto px-5 py-4 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent">
            {!selectedConversation ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-emerald-100 bg-emerald-50/35 px-8 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <Archive className="size-10 text-emerald-400" />
                <p className="mt-4 text-base font-semibold text-slate-700 dark:text-foreground">
                  {AI_HISTORY_DIALOG_TEXT.noSelectionTitle}
                </p>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-muted-foreground">
                  {AI_HISTORY_DIALOG_TEXT.noSelectionDescription}
                </p>
              </div>
            ) : previewLoading ? (
              <div className="flex h-full min-h-[280px] items-center justify-center gap-2 text-sm text-slate-500 dark:text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-emerald-500" />
                {AI_HISTORY_DIALOG_TEXT.messageLoading}
              </div>
            ) : previewError ? (
              <div className="rounded-3xl border border-dashed border-rose-200 bg-rose-50/70 p-5 text-sm text-rose-600 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                {previewError}
              </div>
            ) : previewMessages.length === 0 ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-emerald-100 bg-emerald-50/35 px-8 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <Inbox className="size-9 text-emerald-400" />
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-foreground">
                  {AI_HISTORY_DIALOG_TEXT.messageEmpty}
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-4xl space-y-4">
                {previewMessages.map((message) => {
                  const isUser = message.role === "user";
                  const rawMessage = rawMessageByEditorId.get(message.id);
                  const generationInputSummary = generationInputByMessageId.get(message.id);
                  const Icon = isUser ? UserRound : Bot;
                  const hidePlaceholder = !isUser
                    && Boolean(message.toolEvents?.length)
                    && isHistoryAssistantPlaceholder(message.content);

                  return (
                    <article key={message.id} className={cn("flex gap-3", isUser && "flex-row-reverse")}>
                      <span className={cn(
                        "mt-1 grid size-8 shrink-0 place-items-center rounded-full border",
                        isUser
                          ? "border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300"
                          : "border-emerald-100 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300",
                      )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className={cn(
                        "min-w-0 max-w-[86%] rounded-3xl border px-4 py-3",
                        isUser
                          ? "border-blue-100 bg-blue-50/70 dark:border-blue-500/20 dark:bg-blue-500/10"
                          : "border-emerald-100 bg-white dark:border-white/10 dark:bg-white/[0.04]",
                      )}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span>{isUser ? AI_HISTORY_DIALOG_TEXT.roleLabels.USER : AI_HISTORY_DIALOG_TEXT.roleLabels.ASSISTANT}</span>
                          <span>{formatDateTime(rawMessage?.createdAt)}</span>
                        </div>
                        {isUser
                          ? renderHistoryMessageContent(message, true, hidePlaceholder)
                          : renderHistoryAssistantStream(
                              message,
                              hidePlaceholder,
                              expandedToolCallId,
                              (toolCallId) => setExpandedToolCallId((current) => current === toolCallId ? null : toolCallId),
                            )}
                        {isUser && generationInputSummary ? renderHistoryGenerationInputMeta(generationInputSummary) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-emerald-100/80 px-5 py-4 dark:border-white/10">
            <p className="min-w-0 truncate text-xs text-slate-500 dark:text-muted-foreground">
              {selectedConversation
                ? `${AI_HISTORY_DIALOG_TEXT.conversationIdLabel(selectedConversation.id)} · ${AI_HISTORY_DIALOG_TEXT.modeLabels[selectedConversation.mode]}`
                : AI_HISTORY_DIALOG_TEXT.noSelectionDescription}
            </p>
            {onSelectConversation ? (
              <Button
                type="button"
                disabled={!selectedConversation}
                onClick={handleSelectConversation}
                className="h-10 shrink-0 rounded-full bg-emerald-600 px-4 text-sm text-white transition-all duration-200 hover:bg-emerald-700 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <PanelRightOpen className="size-4" />
                {AI_HISTORY_DIALOG_TEXT.openConversationAction}
              </Button>
            ) : null}
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}