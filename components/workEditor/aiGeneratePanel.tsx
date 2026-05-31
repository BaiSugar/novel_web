"use client";

import {
  ChevronDown,
  Cpu,
  HelpCircle,
  Leaf,
  Loader2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AiContextAssociationSelector } from "@/components/ai/aiContextAssociationSelector";
import {
  AiGenerationResultPanel,
  isActiveAiGenerationStatus,
  type AiGenerationResultTab,
  type AiGenerationStatus,
} from "@/components/ai/aiGenerationResultDialog";
import { AiModelSettingDialog } from "@/components/ai/aiModelSettingDialog";
import { FavoritePromptSelector } from "@/components/home/prompts/favoritePromptSelector";
import { MorePromptDialog } from "@/components/home/prompts/morePromptDialog";
import { PromptPreviewDialog } from "@/components/home/prompts/promptPreviewDialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  cancelAiGenerationJob,
  consumeAiGenerationStream,
  fetchAiContextItems,
  fetchAiContextItemSelectionState,
  fetchAiModels,
  fetchPromptStateLatest,
  startAiGenerationStream,
  updateAiContextItemSelectionState,
  updateModelState,
  updatePromptState,
} from "@/lib/api/ai";
import { fetchContextLibraryFolders } from "@/lib/api/contextLibrary";
import { fetchMemos, fetchMemoFolders } from "@/lib/api/memo";
import { fetchPromptDetail, fetchPrompts } from "@/lib/api/prompt";
import {
  AI_CONTEXT_ASSOCIATION_GROUP_KEYS,
  AI_CONTEXT_ASSOCIATION_GROUP_ORDER,
  AI_CONTEXT_ASSOCIATION_STORAGE_GROUP_ORDER,
  AI_CONTEXT_ASSOCIATION_PANEL_TEXT,
  AI_CONTEXT_ASSOCIATION_QUERY_CONFIG,
  AI_CONTEXT_SOURCE_KEYS,
  AI_GENERATION_DEFAULTS,
  AI_MODEL_SETTING_DIALOG_LIMITS,
  AI_MODEL_SETTING_DIALOG_TEXT,
  AI_WORK_GENERATE_PANEL_TEXT,
  CREATIVE_TOOL_PROMPT_DIALOG_TEXT,
} from "@/lib/config/constants";
import {
  cn,
  countTextWords,
  isAiChapterSummaryAvailable,
  splitSelectedAiContextAssociations,
} from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type {
  AiContextAssociationOption,
  AiContextAssociationSourceKey,
  AiContextItem,
  AiModelPublicItem,
} from "@/types/ai";
import type { ApiPrimitiveId } from "@/types/api";
import type { ContextLibraryFolder, ContextLibrarySourceKey } from "@/types/contextLibrary";
import type { MemoFolder, MemoItem } from "@/types/memo";
import type { PromptAuthor, PromptFavoriteItem, PromptTemplate, PromptTemplateListItem } from "@/types/prompt";
import type { AiGeneratePanelConfig, AiGenerateSection } from "@/types/workEditor";

interface AiGeneratePanelProps {
  config: AiGeneratePanelConfig;
  workId: ApiPrimitiveId;
  initialPlot?: string;
  contextLibraryRefreshKey?: number;
  onManageContextLibrary?: (sourceKey: ContextLibrarySourceKey) => void;
  onInsertResultToChapter?: (content: string) => void;
  onClose: () => void;
}

type PromptAuthorSource = {
  userId?: number;
  author?: PromptAuthor | string | null;
  user?: PromptAuthor | null;
  username?: string | null;
  userName?: string | null;
  nickname?: string | null;
  authorName?: string | null;
};


type PromptOption = {
  id: string;
  promptId: number;
  label: string;
  description: string;
  usageGuide: string;
  category: string | null;
  author: PromptAuthorSource | null;
  updatedAt: string;
};

type AiGenerateMode = "quick" | "custom" | "more";

const DEFAULT_MODE: AiGenerateMode = "quick";

type AiGenerateSectionSelection = {
  sectionId: AiGenerateSection["id"];
  title: string;
  mode: AiGenerateMode;
  promptId: number | null;
  promptLabel: string | null;
  promptContent: string | null;
  customPrompt: string;
};

function resolvePromptAuthorName(source?: PromptAuthorSource | null, fallbackSource?: PromptAuthorSource | null) {
  const candidates = [source, fallbackSource];

  for (const candidate of candidates) {
    if (!candidate) continue;

    if (typeof candidate.author === "string" && candidate.author.trim()) {
      return candidate.author.trim();
    }

    const authorProfile = typeof candidate.author === "object" && candidate.author ? candidate.author : candidate.user;
    const authorNameCandidates = [
      candidate.authorName,
      candidate.nickname,
      candidate.username,
      candidate.userName,
      authorProfile?.authorName,
      authorProfile?.nickname,
      authorProfile?.name,
      authorProfile?.username,
      authorProfile?.userName,
    ];
    const authorName = authorNameCandidates.find((value): value is string => Boolean(value?.trim()));

    if (authorName) return authorName;
  }

  return `${CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptAuthorFallbackPrefix}${source?.userId ?? fallbackSource?.userId ?? ""}`;
}

function resolveModelSelection(availableModels: AiModelPublicItem[], lastSelected?: { modelId: number; temperature: number } | null) {
  const latestModel = Number.isFinite(lastSelected?.modelId)
    ? availableModels.find((model) => model.id === lastSelected?.modelId && model.status !== "OUTAGE")
    : undefined;

  return {
    modelId: latestModel?.id ?? null,
    temperature: latestModel
      ? lastSelected?.temperature ?? latestModel.temperature ?? AI_MODEL_SETTING_DIALOG_LIMITS.defaultTemperature
      : null,
  };
}

function toPromptOption(prompt: PromptTemplateListItem): PromptOption {
  return {
    id: String(prompt.id),
    promptId: prompt.id,
    label: prompt.name,
    description: prompt.description,
    usageGuide: prompt.usageGuide || prompt.description,
    category: prompt.category,
    author: prompt,
    updatedAt: prompt.updatedAt,
  };
}

function isAbortGenerationError(error: unknown) {
  return (
    (typeof DOMException !== "undefined" && error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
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

function buildWorkGeneratePrompt({
  plot,
  plotLabel,
  selections,
}: {
  plot: string;
  plotLabel: string;
  selections: AiGenerateSectionSelection[];
}) {
  const customPromptText = selections
    .filter((selection) => selection.mode === "custom")
    .map((selection) => {
      const promptText = selection.customPrompt.trim() || AI_WORK_GENERATE_PANEL_TEXT.missingCustomPromptValue;
      return `${selection.title}：${promptText}`;
    });

  return [
    `${plotLabel}：${plot}`,
    ...customPromptText,
  ].join("\n");
}

function resolvePromptTemplateIds(selections: AiGenerateSectionSelection[]) {
  return selections.flatMap((selection) => (selection.promptId === null ? [] : [selection.promptId]));
}

function resolveCategoryContexts(plot: string, categoryId: number) {
  const content = plot.trim();
  if (!content) return [];

  return [
    {
      categoryId,
      content,
    },
  ];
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

function getContextItemFolderId(item: AiContextItem) {
  return item.folderId ?? null;
}

function getMemoItemFolderId(item: MemoItem) {
  return item.folderId ?? null;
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

function toAssociationOption(
  item: AiContextItem,
  folderNameById: Map<number, string>,
  fallbackFolderName: string,
): AiContextAssociationOption {
  const folderId = getContextItemFolderId(item);
  const sourceKey = getContextAssociationSourceKey(item);
  const textForCount = item.renderedText || item.summary || item.title;
  const summaryText = item.renderedText || item.summary || "";
  const hasContent = item.hasContent ?? item.contentAvailable;
  const hasSummary = sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary
    ? (item.hasSummary ?? item.summaryAvailable ?? true) && summaryText.trim().length > 0
    : item.hasSummary ?? item.summaryAvailable;
  const chapterSummaryId = item.chapterSummaryId ?? item.summaryId;

  return {
    id: item.id,
    label: item.title,
    description: item.summary ?? "",
    folderId,
    folderName: folderId === null ? fallbackFolderName : folderNameById.get(folderId) ?? fallbackFolderName,
    words: countTextWords(textForCount),
    order: item.order,
    summaryId: item.summaryId,
    chapterSummaryId,
    hasContent,
    hasSummary,
  };
}

function toMemoAssociationOption(
  item: MemoItem,
  folderNameById: Map<number, string>,
  fallbackFolderName: string,
): AiContextAssociationOption {
  const folderId = getMemoItemFolderId(item);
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

function AiGenerateOptionTabs({
  section,
  maxPromptLength,
  customPromptMaxRows,
  onSelectionChange,
}: {
  section: AiGenerateSection;
  maxPromptLength: number;
  customPromptMaxRows: number;
  onSelectionChange: (selection: AiGenerateSectionSelection) => void;
}) {
  const [activeMode, setActiveMode] = useState<AiGenerateMode>(DEFAULT_MODE);
  const [customPrompt, setCustomPrompt] = useState("");
  const [prompts, setPrompts] = useState<PromptTemplateListItem[]>([]);
  const [promptsLoading, setPromptsLoading] = useState(false);
  const [promptsError, setPromptsError] = useState<string | null>(null);
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [promptDetail, setPromptDetail] = useState<PromptTemplate | null>(null);
  const [introOpen, setIntroOpen] = useState(false);
  const [morePromptOpen, setMorePromptOpen] = useState(false);
  const introTargetPromptIdRef = useRef<number | null>(null);

  const modes = useMemo<Array<{ id: AiGenerateMode; label: string }>>(
    () => [
      { id: "quick", label: section.modeLabels.quick },
      { id: "custom", label: section.modeLabels.custom },
      { id: "more", label: section.modeLabels.more },
    ],
    [section.modeLabels],
  );

  const promptOptions = useMemo(() => prompts.map(toPromptOption), [prompts]);

  const activeTemplate = promptOptions.find((template) => template.id === selectedPromptId) ?? null;
  const activeTemplatePromptId = activeTemplate?.promptId ?? null;
  const activePromptSummary = prompts.find((prompt) => prompt.id === activeTemplatePromptId) ?? null;
  const activeUsageGuide = promptDetail?.usageGuide || activeTemplate?.usageGuide || activeTemplate?.description || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptUsageGuideEmpty;
  const customPromptLength = customPrompt.length;
  const customPromptMaxHeight = `calc(${customPromptMaxRows} * 1.25rem + 1rem)`;
  const isCustomMode = activeMode === "custom";

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (isCustomMode || activeTemplatePromptId === null) {
        setPromptDetail(null);
        return;
      }

      setPromptDetail(null);

      fetchPromptDetail(activeTemplatePromptId)
        .then((res) => {
          if (cancelled) return;
          setPromptDetail(res.data);
        })
        .catch(() => {
          if (cancelled) return;
          setPromptDetail(null);
        });
    });

    return () => { cancelled = true; };
  }, [activeTemplatePromptId, isCustomMode]);

  useEffect(() => {
    onSelectionChange({
      sectionId: section.id,
      title: section.title,
      mode: activeMode,
      promptId: isCustomMode ? null : activeTemplate?.promptId ?? null,
      promptLabel: isCustomMode ? null : activeTemplate?.label ?? null,
      promptContent: isCustomMode ? null : (promptDetail?.content ?? null),
      customPrompt,
    });
  }, [activeMode, activeTemplate?.label, activeTemplate?.promptId, customPrompt, isCustomMode, onSelectionChange, section.id, section.title, promptDetail?.content]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(async () => {
      if (cancelled) return;

      setPromptsLoading(true);
      setPromptsError(null);

      try {
        const [promptsRes, promptStateRes] = await Promise.all([
          fetchPrompts({ categoryId: section.categoryId, pageSize: 50 }),
          fetchPromptStateLatest().catch(() => null),
        ]);

        if (cancelled) return;

        const items = (promptsRes.data.items ?? []).filter((prompt) => prompt.categoryId === section.categoryId);
        const latestPromptState = promptStateRes?.data.find((state) => state.categoryId === section.categoryId);
        const preferredPromptId = latestPromptState?.promptTemplate?.id ?? null;
        const preferredPromptExists = preferredPromptId !== null
          && items.some((prompt) => prompt.id === preferredPromptId);

        setPrompts(items);
        setPromptsError(null);
        setSelectedPromptId(preferredPromptExists ? String(preferredPromptId) : "");
      } catch {
        if (!cancelled) {
          setPrompts([]);
          setPromptsError(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListFetchFailed);
          setSelectedPromptId("");
          appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListFetchFailed);
        }
      } finally {
        if (!cancelled) setPromptsLoading(false);
      }
    });

    return () => { cancelled = true; };
  }, [section.categoryId]);

  const handleSelectPrompt = useCallback((promptId: string, promptTemplateId?: number | null) => {
    setSelectedPromptId(promptId);
    setIntroOpen(false);
    introTargetPromptIdRef.current = null;

    const nextPrompt = promptOptions.find((prompt) => prompt.id === promptId);
    void updatePromptState({
      promptTemplateId: promptTemplateId ?? nextPrompt?.promptId ?? null,
      categoryId: section.categoryId,
    }).catch(() => {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptStateSaveFailedMessage);
    });
  }, [promptOptions, section.categoryId]);

  const handleMorePromptSelect = (prompt: PromptTemplateListItem) => {
    setPrompts((prev) => {
      if (prev.some((item) => item.id === prompt.id)) return prev;
      return [prompt, ...prev];
    });
    setActiveMode("quick");
    handleSelectPrompt(String(prompt.id), prompt.id);
  };

  const handleFavoritePromptSelect = (prompt: PromptTemplateListItem) => {
    handleMorePromptSelect(prompt);
  };

  const handleFavoritesLoaded = useCallback((favorites: PromptFavoriteItem[]) => {
    const favoriteIds = new Set(favorites.map((favorite) => favorite.id));

    setPrompts((current) => current.filter((prompt) => favoriteIds.has(prompt.id)));
    if (activeTemplatePromptId !== null && !favoriteIds.has(activeTemplatePromptId)) {
      handleSelectPrompt("", null);
    }
  }, [activeTemplatePromptId, handleSelectPrompt]);

  const handlePromptFavoriteChange = useCallback((promptId: number, favorited: boolean) => {
    if (favorited) return;

    setPrompts((current) => current.filter((prompt) => prompt.id !== promptId));
    if (activeTemplatePromptId === promptId) {
      handleSelectPrompt("", null);
    }
  }, [activeTemplatePromptId, handleSelectPrompt]);

  const handleOpenPromptIntro = () => {
    if (!activeTemplate) return;

    introTargetPromptIdRef.current = activeTemplate.promptId;
    fetchPromptDetail(activeTemplate.promptId)
      .then((res) => {
        if (introTargetPromptIdRef.current !== activeTemplate.promptId) return;
        setPromptDetail(res.data);
        setIntroOpen(true);
      })
      .catch(() => {
        appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.detailFetchFailed);
      });
  };

  return (
    <div className="space-y-1.5">
      <div className="inline-flex rounded-none border border-[#b9ded5] text-[13px] text-[#475569]">
        {modes.map((mode) => {
          const active = activeMode === mode.id;

          return (
            <Button
              key={mode.id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (mode.id === "more") {
                  setMorePromptOpen(true);
                  return;
                }

                setActiveMode(mode.id);
              }}
              className={cn(
                "h-7 rounded-none border-r border-[#b9ded5] px-3 text-[13px] font-normal text-[#475569] hover:bg-[#eefaf6] hover:text-[#10a37f] last:border-r-0",
                active && "bg-[#d9f3ec] text-[#07866c] shadow-[0_0_0_1px_rgba(16,163,127,0.18),0_6px_16px_rgba(16,163,127,0.22)] hover:bg-[#d9f3ec] hover:text-[#07866c]",
              )}
            >
              {mode.label}
            </Button>
          );
        })}
      </div>

      {isCustomMode ? (
        <div className="relative">
          <Textarea
            value={customPrompt}
            onChange={(event) => {
              const nextValue = event.target.value.slice(0, maxPromptLength);
              setCustomPrompt(nextValue);
            }}
            placeholder={section.customPromptPlaceholder}
            aria-label={section.customPromptPlaceholder}
            data-prompt-source={section.customPromptSource}
            style={{ maxHeight: customPromptMaxHeight }}
            className="min-h-11 overflow-y-auto rounded-[2px] border-[#e5e7eb] bg-white px-3 py-2 pr-20 text-[13px] leading-5 text-[#374151] shadow-none transition-all duration-200 placeholder:text-[#c7cbd1] focus-visible:border-[#10a37f] focus-visible:ring-[#10a37f]/20 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:border-white/10 dark:bg-card [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent"
          />
          <span className="absolute bottom-2 right-3 text-[12px] text-[#6b7280]">
            {customPromptLength}/{maxPromptLength}
          </span>
        </div>
      ) : (
        <>
          <FavoritePromptSelector
            categoryId={section.categoryId}
            selectedPromptId={activeTemplatePromptId}
            selectedPrompt={activePromptSummary}
            triggerClassName="h-8 w-full rounded-[2px] border-[#e5e7eb] bg-white px-3 py-1 text-[13px] text-[#4b5563] shadow-none transition-all duration-200 active:scale-[0.97] disabled:active:scale-100 dark:border-white/10 dark:bg-card"
            onSelectPrompt={handleFavoritePromptSelect}
            onFavoritesLoaded={handleFavoritesLoaded}
          />

          {!activeTemplate && !promptsLoading ? (
            <p className="text-[13px] leading-5 text-[#9ca3af]">
              {promptsError ?? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListEmpty}
            </p>
          ) : null}

          {activeTemplate ? (
            <div className="mt-2 flex flex-col gap-2 px-0.5 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p className="min-w-0 flex-1 truncate">
                {activeUsageGuide}
              </p>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                className="shrink-0 rounded-lg px-2 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                onClick={handleOpenPromptIntro}
              >
                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptIntroAction}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <MorePromptDialog
        open={morePromptOpen}
        categoryId={section.categoryId}
        selectedPromptId={activeTemplatePromptId}
        onOpenChange={setMorePromptOpen}
        onSelectPrompt={handleMorePromptSelect}
        onFavoriteChange={handlePromptFavoriteChange}
      />

      {activeTemplate ? (
        <PromptPreviewDialog
          open={introOpen}
          promptId={activeTemplate.promptId}
          onOpenChange={setIntroOpen}
          title={promptDetail?.name ?? activeTemplate.label}
          type={promptDetail?.category ?? activeTemplate.category ?? section.title}
          author={resolvePromptAuthorName(promptDetail, activeTemplate.author)}
          updatedAt={promptDetail?.updatedAt ?? activeTemplate.updatedAt}
          description={promptDetail?.description ?? activeTemplate.description}
          onFavoriteChange={handlePromptFavoriteChange}
        />
      ) : null}
    </div>
  );
}

export function AiGeneratePanel({
  config,
  workId,
  initialPlot,
  contextLibraryRefreshKey = 0,
  onManageContextLibrary,
  onInsertResultToChapter,
  onClose,
}: AiGeneratePanelProps) {
  const [advancedEnabled, setAdvancedEnabled] = useState(false);
  const [plot, setPlot] = useState(() => (initialPlot ?? "").slice(0, config.maxPlotLength));
  const [models, setModels] = useState<AiModelPublicItem[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [selectedModelTemperature, setSelectedModelTemperature] = useState<number | null>(null);
  const [contextOptions, setContextOptions] = useState<Record<AiContextAssociationSourceKey, AiContextAssociationOption[]>>(() => createEmptyContextOptionRecord());
  const [selectedContextIds, setSelectedContextIds] = useState<Record<AiContextAssociationSourceKey, number[]>>(() => createEmptyContextAssociationRecord());
  const [contextItemsLoading, setContextItemsLoading] = useState(false);
  const [modelSettingOpen, setModelSettingOpen] = useState(false);
  const [sectionSelections, setSectionSelections] = useState<Partial<Record<AiGenerateSection["id"], AiGenerateSectionSelection>>>({});
  const [generating, setGenerating] = useState(false);
  const [generationResultOpen, setGenerationResultOpen] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<AiGenerationStatus>("idle");
  const [generationContent, setGenerationContent] = useState("");
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationResultTab, setGenerationResultTab] = useState<AiGenerationResultTab>("preview");
  const generationRawContentRef = useRef("");
  const generationAbortControllerRef = useRef<AbortController | null>(null);
  const generationAbortRef = useRef<(() => void) | null>(null);
  const generationJobIdRef = useRef<number | null>(null);
  const generationStopRequestedRef = useRef(false);
  const restoredContextSelectionRef = useRef(false);
  const autoAdvancedEnabledRef = useRef(false);
  const plotLength = plot.length;
  const trimmedPlotLength = plot.trim().length;
  const plotRequiredInvalid = config.plotRequired && trimmedPlotLength === 0;
  const hasAvailableModels = models.some((model) => model.status !== "OUTAGE");
  const selectedModel = models.find((model) => model.id === selectedModelId);
  const selectedModelAvailable = selectedModel !== undefined && selectedModel.status !== "OUTAGE";
  const modelSelectorLabel = modelsLoading
    ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.modelSelectorLoading
    : selectedModelAvailable
      ? selectedModel.name
      : hasAvailableModels
        ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.modelSelectorPlaceholder
        : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.noModelAvailable;
  const resolvedSectionSelections = useMemo(
    () => config.sections.map((section) => sectionSelections[section.id] ?? {
      sectionId: section.id,
      title: section.title,
      mode: DEFAULT_MODE,
      promptId: null,
      promptLabel: null,
      promptContent: null,
      customPrompt: "",
    }),
    [config.sections, sectionSelections],
  );
  const generationWordCount = countTextWords(generationContent);
  const generationBusy = generating;
  const showTutorialAction = Boolean(config.tutorialLabel.trim());
  const showPlotShortcut = Boolean(config.plotShortcutHint.trim() || config.quickInputLabel.trim());
  const selectedGenerationAssociations = useMemo(
    () => advancedEnabled
      ? splitSelectedAiContextAssociations(selectedContextIds)
      : { contextItemIds: [], chapterIds: [], chapterSummaryIds: [] },
    [advancedEnabled, selectedContextIds],
  );
  const selectedContextItemIds = selectedGenerationAssociations.contextItemIds;
  const selectedChapterGenerationContext = {
    chapterIds: selectedGenerationAssociations.chapterIds,
    chapterSummaryIds: selectedGenerationAssociations.chapterSummaryIds,
  };
  const selectedAssociationOptions = useMemo(
    () => advancedEnabled
      ? AI_CONTEXT_ASSOCIATION_STORAGE_GROUP_ORDER.flatMap((sourceKey) => {
          const optionById = new Map(contextOptions[sourceKey].map((option) => [option.id, option]));
          return selectedContextIds[sourceKey].flatMap((id) => {
            const option = optionById.get(id);
            return option ? [{ ...option, sourceKey }] : [];
          });
        })
      : [],
    [advancedEnabled, contextOptions, selectedContextIds],
  );
  const selectedAssociationWordCount = selectedAssociationOptions.reduce((total, option) => total + option.words, 0);

  const loadContextOptions = useCallback(async () => {
    const normalizedWorkId = Number(workId);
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
        fetchContextLibraryFolders({
          novelId: normalizedWorkId,
          sourceKey: "character",
        }).catch(() => ({ data: [] as ContextLibraryFolder[] })),
        fetchContextLibraryFolders({
          novelId: normalizedWorkId,
          sourceKey: "glossary",
        }).catch(() => ({ data: [] as ContextLibraryFolder[] })),
        fetchMemoFolders({
          scope: "NOVEL",
          novelId: normalizedWorkId,
        }).catch(() => ({ data: [] as MemoFolder[] })),
        fetchMemoFolders({
          scope: "GLOBAL",
        }).catch(() => ({ data: [] as MemoFolder[] })),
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
      const folderNameBySource: Record<AiContextAssociationSourceKey, Map<number, string>> = {
        character: new Map(flattenContextLibraryFolders(characterFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name])),
        glossary: new Map(flattenContextLibraryFolders(glossaryFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name])),
        memo: new Map(),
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
      const hasContextOptions = Object.values(nextOptions).some((options) => options.length > 0);
      if (hasContextOptions && !autoAdvancedEnabledRef.current) {
        setAdvancedEnabled(true);
        autoAdvancedEnabledRef.current = true;
      }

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

        setSelectedContextIds(restoredIds);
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
    } catch {
      appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.loadFailed);
    } finally {
      setContextItemsLoading(false);
    }
  }, [workId]);

  const saveContextSelectionState = useCallback((sourceKey: AiContextAssociationSourceKey, contextItemIds: number[]) => {
    const normalizedWorkId = Number(workId);
    if (!advancedEnabled || !Number.isFinite(normalizedWorkId)) return;

    void updateAiContextItemSelectionState({
      novelId: normalizedWorkId,
      sourceKey,
      contextItemIds,
    }).catch(() => {
      appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.saveFailed);
    });
  }, [advancedEnabled, workId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadContextOptions();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [contextLibraryRefreshKey, loadContextOptions]);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setModelsLoading(true);
      fetchAiModels()
        .then((modelsRes) => {
          if (cancelled) return;

          const availableModels = modelsRes.data.items ?? [];
          const modelSelection = resolveModelSelection(availableModels, modelsRes.data.lastSelected);

          setModels(availableModels);
          setSelectedModelId(modelSelection.modelId);
          setSelectedModelTemperature(modelSelection.temperature);
        })
        .catch(() => {
          if (!cancelled) {
            setModels([]);
            setSelectedModelId(null);
            setSelectedModelTemperature(null);
            appMessage.error(AI_MODEL_SETTING_DIALOG_TEXT.fetchFailed);
          }
        })
        .finally(() => {
          if (!cancelled) setModelsLoading(false);
        });
    });

    return () => { cancelled = true; };
  }, []);

  const handleApplyModel = async ({ modelId, temperature }: { modelId: number; temperature: number }) => {
    const modelToApply = models.find((modelItem) => modelItem.id === modelId);
    if (!modelToApply || modelToApply.status === "OUTAGE") {
      appMessage.error(AI_MODEL_SETTING_DIALOG_TEXT.applyFailed);
      throw new Error("Model not found");
    }

    try {
      await updateModelState({ modelId, temperature });
      setSelectedModelId(modelId);
      setSelectedModelTemperature(temperature);
      appMessage.success(AI_MODEL_SETTING_DIALOG_TEXT.applySuccess);
    } catch (error) {
      appMessage.error(AI_MODEL_SETTING_DIALOG_TEXT.applyFailed);
      throw error;
    }
  };

  const handleSectionSelectionChange = useCallback((selection: AiGenerateSectionSelection) => {
    setSectionSelections((prev) => {
      const current = prev[selection.sectionId];
      if (
        current?.mode === selection.mode
        && current.promptId === selection.promptId
        && current.promptLabel === selection.promptLabel
        && current.customPrompt === selection.customPrompt
      ) {
        return prev;
      }

      return {
        ...prev,
        [selection.sectionId]: selection,
      };
    });
  }, []);

  const appendGenerationDelta = (delta: string) => {
    const nextRawContent = `${generationRawContentRef.current}${delta}`;
    generationRawContentRef.current = nextRawContent;
    const visibleContent = stripAiReasoningContent(nextRawContent);
    setGenerationContent(visibleContent);
    if (visibleContent) {
      setGenerationStatus("streaming");
    }
    return visibleContent;
  };

  const handleStopGeneration = () => {
    if (!isActiveAiGenerationStatus(generationStatus)) return;

    generationStopRequestedRef.current = true;
    generationAbortControllerRef.current?.abort();
    generationAbortRef.current?.();

    const jobId = generationJobIdRef.current;
    if (jobId !== null) {
      void cancelAiGenerationJob(jobId).catch(() => {
        appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCancelFailedMessage);
      });
    }

    setGenerating(false);
    setGenerationStatus("canceled");
    setGenerationError(null);
    appMessage.info(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCanceledMessage);
  };

  const handleGenerate = async () => {
    if (modelsLoading) {
      appMessage.info(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelLoadingMessage);
      setModelSettingOpen(true);
      return;
    }

    if (!selectedModel || selectedModel.status === "OUTAGE") {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelRequiredMessage);
      setModelSettingOpen(true);
      return;
    }

    const trimmedPlot = plot.trim();
    if (config.plotRequired && !trimmedPlot) {
      appMessage.error(config.plotRequiredMessage);
      return;
    }

    const promptTemplateIds = resolvePromptTemplateIds(resolvedSectionSelections);
    const normalizedWorkId = Number(workId);
    const generationContextItemIds = advancedEnabled ? selectedContextItemIds : [];
    const { chapterIds, chapterSummaryIds } = advancedEnabled
      ? selectedChapterGenerationContext
      : { chapterIds: [], chapterSummaryIds: [] };
    const categoryContexts = resolveCategoryContexts(trimmedPlot, config.plotContextCategoryId);

    generationAbortControllerRef.current?.abort();
    generationAbortRef.current?.();
    generationStopRequestedRef.current = false;
    generationJobIdRef.current = null;
    const controller = new AbortController();
    generationAbortControllerRef.current = controller;

    setGenerationResultOpen(true);
    setGenerationStatus("waiting");
    generationRawContentRef.current = "";
    setGenerationContent("");
    setGenerationError(null);
    setGenerationResultTab("preview");
    setGenerating(true);

    try {
      const { stream, abort } = await startAiGenerationStream({
        modelId: selectedModel.id,
        mode: AI_GENERATION_DEFAULTS.mode,
        promptTemplateIds,
        contextItemIds: generationContextItemIds,
        chapterIds,
        chapterSummaryIds,
        categoryContexts,
        userMessage: buildWorkGeneratePrompt({
          plot: trimmedPlot,
          plotLabel: config.plotLabel,
          selections: resolvedSectionSelections,
        }),
        promptInputs: {
          plot: trimmedPlot,
          advancedEnabled,
        },
        metadata: {
          novelId: normalizedWorkId,
          scene: config.title,
        },
      }, controller.signal);
      generationAbortRef.current = abort;
      let failedMessage: string | null = null;
      let canceled = false;

      await consumeAiGenerationStream(stream, (event) => {
        if (event.event === "job.created") {
          generationJobIdRef.current = event.data.jobId;
          return;
        }

        if (event.event === "message.delta") {
          const visibleContent = appendGenerationDelta(event.data.delta);
          if (visibleContent) {
            setGenerationStatus("streaming");
          }
          return;
        }

        if (event.event === "message.completed") {
          const fullRaw = event.data.content || generationRawContentRef.current;
          const fullVisible = stripAiReasoningContent(fullRaw);
          setGenerationContent(fullVisible);
          setGenerationStatus("completed");
          return;
        }

        if (event.event === "job.failed") {
          failedMessage = event.data.message;
          setGenerationError(event.data.message);
          setGenerationStatus("failed");
          return;
        }

        if (event.event === "job.canceled") {
          canceled = true;
          setGenerationStatus("canceled");
        }
      });

      if (generationStopRequestedRef.current || canceled) {
        setGenerationStatus("canceled");
        return;
      }

      if (failedMessage) {
        throw new Error(failedMessage);
      }

      // deltas 已全部直显完成，直接确认为 completed
      setGenerationStatus("completed");
      appMessage.success(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationSuccessMessage);
    } catch (error) {
      if (generationStopRequestedRef.current || isAbortGenerationError(error)) {
        setGenerationStatus("canceled");
        return;
      }

      const message = error instanceof Error ? error.message : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationFailedMessage;
      setGenerationError(message || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationFailedMessage);
      setGenerationStatus("failed");
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationFailedMessage);
    } finally {
      setGenerating(false);
      generationAbortControllerRef.current = null;
      generationAbortRef.current = null;
    }
  };

  const handleCopyGenerationContent = async () => {
    if (!generationContent.trim()) return;

    try {
      await navigator.clipboard.writeText(generationContent);
      appMessage.success(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCopySuccessMessage);
    } catch {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCopyFailedMessage);
    }
  };

  const handleCloseGenerationResult = () => {
    setGenerationResultOpen(false);
  };

  const handleStopGenerationAndReturn = () => {
    handleStopGeneration();
    setGenerationResultOpen(false);
  };

  const handleClosePanel = () => {
    if (isActiveAiGenerationStatus(generationStatus)) {
      handleStopGeneration();
    }

    onClose();
  };

  useEffect(() => {
    return () => {
      generationAbortControllerRef.current?.abort();
      generationAbortRef.current?.();
    };
  }, []);

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-l-[18px] border border-r-0 border-[#e5e7eb] bg-[#fbfbfc] text-[#374151] shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
      {generationResultOpen ? (
        <AiGenerationResultPanel
          className="bg-[#fbfbfc] dark:bg-card/95"
          showTabs={false}
          title={config.title}
          status={generationStatus}
          content={generationContent}
          error={generationError}
          resultTab={generationResultTab}
          wordCount={generationWordCount}
          generating={generationBusy}
          closeLabel={AI_WORK_GENERATE_PANEL_TEXT.generationResultBackAction}
          stopLabel={AI_WORK_GENERATE_PANEL_TEXT.generationResultStopBackAction}
          waitingAction="stop"
          resultActions={onInsertResultToChapter && generationContent.trim() ? (
            <Button
              type="button"
              variant="outline"
              className="h-8 rounded-full border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/30 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              onClick={() => onInsertResultToChapter(generationContent)}
            >
              {AI_WORK_GENERATE_PANEL_TEXT.generationInsertToChapterAction}
            </Button>
          ) : null}
          onResultTabChange={setGenerationResultTab}
          onContentChange={(content) => {
            generationRawContentRef.current = content;
            setGenerationContent(content);
          }}
          onStop={handleStopGenerationAndReturn}
          onRegenerate={handleGenerate}
          onCopy={handleCopyGenerationContent}
          onClose={handleCloseGenerationResult}
        />
      ) : (
        <>
      <div className="flex min-h-12 items-center justify-between border-b border-[#eef1f5] px-4 py-2.5">
        <h2 className="text-[16px] font-medium text-[#111827] dark:text-foreground">
          {config.title}
          {showTutorialAction ? (
            <button
              type="button"
              className="ml-1 text-[13px] font-normal text-[#16a085] transition-colors duration-200 hover:text-[#0f8f74]"
            >
              {config.tutorialLabel}
            </button>
          ) : null}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={handleClosePanel}
          className="rounded-full text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#374151]"
          aria-label={AI_WORK_GENERATE_PANEL_TEXT.closePanelAction}
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="space-y-4">
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#374151]">
                {config.advancedLabel}
              </span>
              <Switch
                checked={advancedEnabled}
                onCheckedChange={setAdvancedEnabled}
                aria-label={config.advancedLabel}
                className="data-checked:bg-[#10a37f]"
              />
            </div>
            <p className="text-[13px] leading-5 text-[#9ca3af]">
              {config.advancedDescription}
            </p>
          </section>

          <section className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[#374151]">
              {config.modelLabel}
            </label>
            <button
              type="button"
              className="flex h-8 w-full items-center justify-between gap-2 rounded-[2px] border border-[#e5e7eb] bg-white px-3 py-1 text-left text-[13px] text-[#4b5563] shadow-none transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/40 active:scale-[0.97] dark:border-white/10 dark:bg-card"
              onClick={() => setModelSettingOpen(true)}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Cpu className="size-3.5 shrink-0 text-emerald-500" />
                <span className="min-w-0 truncate">
                  {modelSelectorLabel}
                </span>
              </span>
              {modelsLoading ? (
                <Loader2 className="size-3.5 shrink-0 animate-spin text-slate-400" />
              ) : (
                <ChevronDown className="size-3.5 shrink-0 text-slate-400" />
              )}
            </button>
          </section>

          {advancedEnabled ? (
            <section className="rounded-2xl border border-emerald-100/80 bg-white p-3 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-card/80">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 text-[13px] font-semibold text-[#1f2937] dark:text-foreground">
                    <span className="h-4 w-0.5 rounded-full bg-emerald-500" />
                    {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.title}
                  </h3>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 text-[11px] text-[#64748b]">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                    {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.selectedWordsLabel}：{selectedAssociationWordCount}
                  </span>
                  <span className="rounded-full bg-slate-50 px-2.5 py-1 text-slate-600">
                    {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.estimatedCostLabel}：{selectedAssociationWordCount}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2">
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
                      setSelectedContextIds((current) => ({ ...current, [sourceKey]: ids }));
                      saveContextSelectionState(sourceKey, ids);
                    }}
                    onChapterSummarySelectionChange={sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter
                      ? (ids) => {
                          setSelectedContextIds((current) => ({ ...current, chapterSummary: ids }));
                          saveContextSelectionState(AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary, ids);
                        }
                      : undefined}
                    onOpen={() => void loadContextOptions()}
                    onManage={onManageContextLibrary}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1 text-[13px] font-medium text-[#374151]">
              <span>{config.plotLabel}</span>
              {config.plotHint ? (
                <span className="font-normal text-[#6b7280]">（{config.plotHint}）</span>
              ) : null}
              {showPlotShortcut ? (
                <>
                  <span>({config.plotShortcutHint}</span>
                  {config.quickInputLabel ? (
                    <button
                      type="button"
                      className="text-[#16a085] underline underline-offset-2 transition-colors duration-200 hover:text-[#0f8f74]"
                    >
                      {config.quickInputLabel}
                    </button>
                  ) : null}
                  <span>{config.plotShortcutSuffix})</span>
                  <HelpCircle className="ml-1 size-4 text-[#6b7280]" />
                </>
              ) : null}
              {config.plotRequired ? <span className="text-[#e11d48]">*</span> : null}
            </div>

            <div className="relative">
              <Textarea
                value={plot}
                onChange={(event) => {
                  const nextValue = event.target.value.slice(0, config.maxPlotLength);
                  setPlot(nextValue);
                }}
                placeholder={config.plotPlaceholder}
                aria-invalid={plotRequiredInvalid}
                className={cn(
                  "min-h-24 rounded-[2px] bg-white px-3 py-2 text-[13px] leading-5 text-[#374151] shadow-none transition-all duration-200 placeholder:text-[#c7cbd1] dark:bg-card",
                  plotRequiredInvalid
                    ? "border-[#d46a92] focus-visible:border-[#d46a92] focus-visible:ring-[#d46a92]/20"
                    : "border-[#e5e7eb] focus-visible:border-[#10a37f] focus-visible:ring-[#10a37f]/20",
                )}
              />
              <span className="absolute bottom-2 right-3 text-[12px] text-[#6b7280]">
                {plotLength}/{config.maxPlotLength}
              </span>
            </div>
            {plotRequiredInvalid ? (
              <p className="text-[13px] leading-5 text-[#d94676]">
                {config.plotRequiredMessage}
              </p>
            ) : null}
          </section>

          {config.sections.map((section) => (
            <section key={section.id} className="space-y-1.5">
              <h3 className="text-[13px] font-medium text-[#374151]">
                {section.title}
                {section.required ? <span className="ml-1 text-[#e11d48]">*</span> : null}
              </h3>
              <AiGenerateOptionTabs
                section={section}
                maxPromptLength={config.maxPlotLength}
                customPromptMaxRows={config.customPromptMaxRows}
                onSelectionChange={handleSectionSelectionChange}
              />
            </section>
          ))}
        </div>
      </div>

      <div className="flex min-h-14 items-center justify-between border-t border-[#eef1f5] px-4 py-2.5">
        <p className="text-[12px] text-[#6b7280]">{config.disclaimer}</p>
        <Button
          type="button"
          className="h-8 rounded-full bg-[#1d8fe8] px-5 text-[13px] text-white shadow-sm hover:bg-[#167bd0]"
          onClick={handleGenerate}
          disabled={generationBusy}
        >
          <Leaf className="size-4" />
          {config.generateLabel}
        </Button>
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
        </>
      )}
    </div>
  );
}
