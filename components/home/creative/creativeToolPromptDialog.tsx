"use client";

import {
  BookOpen,
  Bookmark,
  ChevronRight,
  Cpu,
  Search,
  Sparkles,
  Wand,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AiContextAssociationSelector } from "@/components/ai/aiContextAssociationSelector";
import {
  AiGenerationResultPushDialog,
  type AiGenerationResultPushTarget,
} from "@/components/ai/aiGenerationResultPushDialog";
import {
  AiGenerationResultDialog,
  isActiveAiGenerationStatus as isActiveGenerationStatus,
  type AiGenerationResultTab as GenerationResultTab,
  type AiGenerationStatus as GenerationStatus,
} from "@/components/ai/aiGenerationResultDialog";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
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
import { fetchNovelBooks } from "@/lib/api/novel";
import { fetchAllPromptFavorites, fetchPromptDetail } from "@/lib/api/prompt";
import { AiModelSettingDialog } from "@/components/ai/aiModelSettingDialog";
import { PromptPreviewDialog } from "@/components/home/prompts/promptPreviewDialog";
import { MorePromptDialog } from "@/components/home/prompts/morePromptDialog";
import { FavoritePromptSelector } from "@/components/home/prompts/favoritePromptSelector";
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
  CREATIVE_TOOL_PROMPT_DIALOG_LIMITS,
  CREATIVE_TOOL_PROMPT_DIALOG_TEXT,
  MORE_PROMPT_DIALOG_LIMITS,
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
import type { Book } from "@/types/api";
import type { ContextLibraryFolder } from "@/types/contextLibrary";
import type { MemoFolder, MemoItem } from "@/types/memo";
import type { PresetOption, PromptAuthor, PromptFavoriteItem, PromptTemplate, PromptTemplateListItem } from "@/types/prompt";

interface CreativeToolPromptDialogProps {
  toolName: string;
  categoryId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type CreativeToolPromptMode = "quick" | "custom";

type CreativeGenerationStoredStatus = Exclude<GenerationStatus, "idle" | "waiting" | "streaming">;

type CreativeGenerationResultSnapshot = {
  title: string;
  content: string;
  status: CreativeGenerationStoredStatus;
  error: string | null;
  promptMode: CreativeToolPromptMode;
};

function isCreativeGenerationStoredStatus(status: GenerationStatus): status is CreativeGenerationStoredStatus {
  return status === "completed" || status === "failed" || status === "canceled";
}

interface FormFieldState {
  [key: string]: string;
}

type CreativeContextSourceKey = AiContextAssociationSourceKey;

type CreativeContextOptionsBySource = Record<CreativeContextSourceKey, AiContextAssociationOption[]>;
type CreativeSelectedContextIdsBySource = Record<CreativeContextSourceKey, number[]>;
type CreativeWorkContextSourceKey = Exclude<CreativeContextSourceKey, "memo">;

const CREATIVE_CONTEXT_SOURCE_ORDER: CreativeContextSourceKey[] = [...AI_CONTEXT_ASSOCIATION_GROUP_ORDER];

function isCreativeWorkContextSourceKey(sourceKey: CreativeContextSourceKey | null): sourceKey is CreativeWorkContextSourceKey {
  return sourceKey === "character" || sourceKey === "glossary" || sourceKey === "chapter" || sourceKey === "chapterSummary";
}

function createEmptyCreativeContextOptions(): CreativeContextOptionsBySource {
  return {
    character: [],
    glossary: [],
    memo: [],
    chapter: [],
    chapterSummary: [],
  };
}

function createEmptyCreativeSelectedContextIds(): CreativeSelectedContextIdsBySource {
  return {
    character: [],
    glossary: [],
    memo: [],
    chapter: [],
    chapterSummary: [],
  };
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

function firstNonEmpty(...values: Array<string | null | undefined>) {
  return values.map((value) => value?.trim()).find(Boolean) ?? null;
}

function getPromptAuthorValueName(author?: PromptAuthor | string | null) {
  if (!author) return null;
  if (typeof author === "string") return author.trim() || null;

  return firstNonEmpty(
    author.authorName,
    author.nickname,
    author.name,
    author.username,
    author.userName,
  );
}

function getPromptExplicitAuthorName(source?: PromptAuthorSource | null) {
  if (!source) return null;

  return (
    firstNonEmpty(source.authorName, source.nickname, source.username, source.userName) ??
    getPromptAuthorValueName(source.author) ??
    getPromptAuthorValueName(source.user)
  );
}

function resolvePromptAuthorName(source?: PromptAuthorSource | null, fallbackName?: string | null) {
  if (!source) return firstNonEmpty(fallbackName) ?? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptAuthorFallbackPrefix;

  return (
    getPromptExplicitAuthorName(source) ??
    firstNonEmpty(fallbackName) ??
    `${CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptAuthorFallbackPrefix}${source.userId ?? ""}`
  );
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

function getCreativeContextSourceKey(item: AiContextItem): CreativeContextSourceKey | null {
  const key = item.source.key;
  if (key === AI_CONTEXT_SOURCE_KEYS.character) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.character;
  if (key === AI_CONTEXT_SOURCE_KEYS.glossary) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.glossary;
  if (key === AI_CONTEXT_SOURCE_KEYS.memo) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.memo;
  if (key === AI_CONTEXT_SOURCE_KEYS.chapter) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter;
  if (key === AI_CONTEXT_SOURCE_KEYS.chapterSummary) return AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary;
  return null;
}

function toCreativeContextOption(
  item: AiContextItem,
  folderNameById: Map<number, string>,
  fallbackFolderName: string,
): AiContextAssociationOption {
  const sourceKey = getCreativeContextSourceKey(item);
  const sourceText = item.renderedText || item.summary || item.title;
  const summaryText = item.renderedText || item.summary || "";
  const folderId = item.folderId ?? null;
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
    words: countTextWords(sourceText),
    order: item.order,
    summaryId: item.summaryId,
    chapterSummaryId,
    hasContent,
    hasSummary,
  };
}

function toCreativeMemoContextOption(
  item: MemoItem,
  folderNameById: Map<number, string>,
  fallbackFolderName: string,
): AiContextAssociationOption {
  const folderId = item.folderId ?? null;
  const sourceText = item.renderedText || item.summary || item.content || item.title;

  return {
    id: item.id,
    label: item.title,
    description: item.summary ?? "",
    folderId,
    folderName: folderId === null ? fallbackFolderName : folderNameById.get(folderId) ?? fallbackFolderName,
    words: countTextWords(sourceText),
  };
}

function CreativeWorkSelector({
  works,
  selectedWorkId,
  loading,
  onSelectionChange,
}: {
  works: Book[];
  selectedWorkId: number | null;
  loading: boolean;
  onSelectionChange: (workId: number | null) => void;
}) {
  return (
    <Select value={selectedWorkId === null ? "" : String(selectedWorkId)} onValueChange={(value) => onSelectionChange(value ? Number(value) : null)}>
      <SelectTrigger className="h-11 w-full rounded-xl border-emerald-100 bg-white text-sm transition-colors duration-200 hover:border-emerald-200 focus:border-emerald-300 dark:border-white/10 dark:bg-white/5">
        <SelectValue placeholder={loading ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.workSelectorLoading : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.workSelectorPlaceholder} />
      </SelectTrigger>
      <SelectContent>
        {works.map((work) => (
          <SelectItem key={work.id} value={String(work.id)}>
            {work.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function PresetOptionField({
  option,
  value,
  error,
  onChange,
}: {
  option: PresetOption;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  if (option.type === "select" && option.options?.length) {
    return (
      <div className="space-y-2">
        <Label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-foreground">
          {option.label}
          {option.required && <span className="text-rose-500">*</span>}
        </Label>
        {option.placeholder && (
          <p className="text-xs text-amber-500 dark:text-amber-300">
            {option.placeholder}
          </p>
        )}
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger
            aria-invalid={Boolean(error)}
            className={cn(
              "h-11 w-full rounded-xl bg-white text-sm transition-colors duration-200 dark:bg-white/5",
              error
                ? "border-rose-300 hover:border-rose-300 focus:border-rose-300 dark:border-rose-500/50"
                : "border-emerald-100 hover:border-emerald-200 focus:border-emerald-300 dark:border-white/10",
            )}
          >
            <SelectValue placeholder={option.placeholder || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.presetOptionSelectPlaceholder(option.label)} />
          </SelectTrigger>
          <SelectContent>
            {option.options.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {error ? (
          <p className="text-xs text-rose-500 dark:text-rose-300">{error}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-foreground">
        {option.label}
        {option.required && <span className="text-rose-500">*</span>}
      </Label>
      {option.placeholder && (
        <p className="text-xs text-amber-500 dark:text-amber-300">
          {option.placeholder}
        </p>
      )}
      <Textarea
        placeholder={option.placeholder || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.presetOptionTextareaPlaceholder(option.label)}
        rows={3}
        maxLength={CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.presetOptionMaxLength}
        aria-invalid={Boolean(error)}
        className={cn(
          "max-h-32 min-h-16 resize-y overflow-y-auto rounded-xl bg-white text-sm leading-6 transition-colors duration-200 placeholder:text-slate-400 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:bg-white/5",
          error
            ? "border-rose-300 hover:border-rose-300 focus-visible:border-rose-300 focus-visible:ring-rose-100 dark:border-rose-500/50"
            : "border-emerald-100 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10",
        )}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? (
        <p className="text-xs text-rose-500 dark:text-rose-300">{error}</p>
      ) : null}
      <p className="text-right text-[11px] text-slate-400">
        {value.length} / {CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.presetOptionMaxLength}
      </p>
    </div>
  );
}

function resolveRequiredPresetOptionErrors(options: PresetOption[], values: FormFieldState) {
  return options.reduce<FormFieldState>((errors, option) => {
    if (!option.required) return errors;

    const value = values[option.key];
    if (typeof value !== "string" || !value.trim()) {
      errors[option.key] = CREATIVE_TOOL_PROMPT_DIALOG_TEXT.formParamsRequiredFieldMessage;
    }

    return errors;
  }, {});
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

type PromptTemplateWithApiAliases = PromptTemplate & {
  usage_guide?: string | null;
};

function resolvePromptUsageGuide(prompt?: PromptTemplateWithApiAliases | null) {
  const usageGuide = prompt?.usageGuide ?? prompt?.usage_guide;
  return usageGuide?.trim() || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptUsageGuideEmpty;
}

function toFavoritePromptListItem(favorite: PromptFavoriteItem, detail: PromptTemplate): PromptTemplateListItem {
  return {
    id: detail.id,
    userId: detail.userId,
    name: detail.name || favorite.name,
    description: detail.description,
    privacy: detail.privacy,
    usageGuide: detail.usageGuide,
    isApproved: detail.isApproved,
    versionCount: detail.versionCount,
    categoryId: detail.categoryId ?? favorite.categoryId,
    category: detail.category ?? favorite.categoryName,
    author: detail.author,
    user: detail.user,
    username: detail.username,
    userName: detail.userName,
    nickname: detail.nickname,
    authorName: detail.authorName,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  };
}

export function CreativeToolPromptDialog({
  toolName,
  categoryId,
  open,
  onOpenChange,
}: CreativeToolPromptDialogProps) {
  const [prompts, setPrompts] = useState<PromptTemplateListItem[]>([]);
  const [promptsLoading, setPromptsLoading] = useState(false);
  const [promptsError, setPromptsError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");

  const [selectedPromptId, setSelectedPromptId] = useState<number | null>(null);
  const [activePromptCategoryId, setActivePromptCategoryId] = useState<number | null>(categoryId);
  const [promptDetail, setPromptDetail] = useState<PromptTemplate | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [models, setModels] = useState<AiModelPublicItem[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [selectedModelTemperature, setSelectedModelTemperature] = useState<number | null>(null);
  const [modelSettingOpen, setModelSettingOpen] = useState(false);
  const [morePromptOpen, setMorePromptOpen] = useState(false);

  const [formValues, setFormValues] = useState<FormFieldState>({});
  const [formErrors, setFormErrors] = useState<FormFieldState>({});
  const [promptMode, setPromptMode] = useState<CreativeToolPromptMode>("quick");
  const [customPrompt, setCustomPrompt] = useState("");
  const [customPromptAdditional, setCustomPromptAdditional] = useState("");
  const [works, setWorks] = useState<Book[]>([]);
  const [worksLoading, setWorksLoading] = useState(false);
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null);
  const [contextOptions, setContextOptions] = useState<CreativeContextOptionsBySource>(() => createEmptyCreativeContextOptions());
  const [selectedContextIds, setSelectedContextIds] = useState<CreativeSelectedContextIdsBySource>(() => createEmptyCreativeSelectedContextIds());
  const [contextLoading, setContextLoading] = useState(false);
  const [memoLoading, setMemoLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generationResultOpen, setGenerationResultOpen] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>("idle");
  const [generationContent, setGenerationContent] = useState("");
  const [generationResultTitle, setGenerationResultTitle] = useState(toolName);
  const [lastGenerationResult, setLastGenerationResult] = useState<CreativeGenerationResultSnapshot | null>(null);
  const generationRawContentRef = useRef("");
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationStartError, setGenerationStartError] = useState<string | null>(null);
  const [generationResultTab, setGenerationResultTab] = useState<GenerationResultTab>("preview");
  const [generationPushTarget, setGenerationPushTarget] = useState<AiGenerationResultPushTarget | null>(null);
  const [introOpen, setIntroOpen] = useState(false);
  const introTargetPromptIdRef = useRef<number | null>(null);
  const lastGenerationPromptModeRef = useRef<CreativeToolPromptMode>("quick");
  const generationAbortControllerRef = useRef<AbortController | null>(null);
  const generationAbortRef = useRef<(() => void) | null>(null);
  const generationJobIdRef = useRef<number | null>(null);
  const generationStopRequestedRef = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const memoLoadRequestIdRef = useRef(0);

  // 打开弹窗时加载提示词偏好和当前分类下的收藏提示词列表。
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    void Promise.resolve().then(async () => {
      if (cancelled) return;

      memoLoadRequestIdRef.current += 1;
      setPromptsLoading(true);
      setPromptsError(null);
      setPrompts([]);
      setKeyword("");
      setSelectedPromptId(null);
      setActivePromptCategoryId(categoryId);
      setPromptDetail(null);
      setMorePromptOpen(false);
      setIntroOpen(false);
      introTargetPromptIdRef.current = null;
      setFormValues({});
      setFormErrors({});
      setPromptMode("quick");
      setCustomPrompt("");
      setCustomPromptAdditional("");
      setSelectedWorkId(null);
      setWorks([]);
      setContextOptions(createEmptyCreativeContextOptions());
      setSelectedContextIds(createEmptyCreativeSelectedContextIds());
      setMemoLoading(false);
      setGenerationResultOpen(false);
      setGenerationStatus("idle");
      setGenerationContent("");
      setGenerationResultTitle(toolName);
      setLastGenerationResult(null);
      generationRawContentRef.current = "";
      setGenerationError(null);
      setGenerationStartError(null);
      setGenerationResultTab("preview");
      setGenerationPushTarget(null);

      try {
        let preferredPromptId: number | null = null;

        try {
          const promptStateRes = await fetchPromptStateLatest();
          const latestPromptState = promptStateRes.data.find((state) => state.categoryId === categoryId);
          preferredPromptId = latestPromptState?.promptTemplate?.id ?? null;
        } catch {
          preferredPromptId = null;
        }

        if (cancelled) return;
        setActivePromptCategoryId(categoryId);

        if (categoryId === null) {
          setPrompts([]);
          setSelectedPromptId(null);
          return;
        }

        const favoritesRes = await fetchAllPromptFavorites({
          pageSize: MORE_PROMPT_DIALOG_LIMITS.favoritePageSize,
        });
        if (cancelled) return;

        const favoriteItems = (favoritesRes.data.items ?? []).filter((favorite) => favorite.categoryId === categoryId);
        const favoriteDetails = await Promise.allSettled(
          favoriteItems.map(async (favorite) => {
            const detailResponse = await fetchPromptDetail(favorite.id);
            return toFavoritePromptListItem(favorite, detailResponse.data);
          }),
        );
        if (cancelled) return;

        const promptItems = favoriteDetails.flatMap((result) => (
          result.status === "fulfilled" ? [result.value] : []
        ));
        const preferredPromptExists = preferredPromptId !== null
          && promptItems.some((prompt) => prompt.id === preferredPromptId);

        setPrompts(promptItems);
        setSelectedPromptId(preferredPromptExists ? preferredPromptId : null);
      } catch {
        if (!cancelled) {
          setPromptsError(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListFetchFailed);
          appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListFetchFailed);
        }
      } finally {
        if (!cancelled) setPromptsLoading(false);
      }
    });

    return () => { cancelled = true; };
  }, [open, categoryId, toolName]);

  // 打开弹窗时加载上次 AI 模型选择；没有历史选择时保持未选中状态。
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setSelectedModelId(null);
      setSelectedModelTemperature(null);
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
          }
        })
        .finally(() => {
          if (!cancelled) setModelsLoading(false);
        });
    });

    return () => { cancelled = true; };
  }, [open]);

  const loadMemoOptions = useCallback(async (workId: number | null = null) => {
    const requestId = memoLoadRequestIdRef.current + 1;
    memoLoadRequestIdRef.current = requestId;
    setMemoLoading(true);

    try {
      const normalizedWorkId = workId === null ? null : Number(workId);
      const shouldLoadNovelMemo = normalizedWorkId !== null && Number.isFinite(normalizedWorkId);
      const [globalMemoResponse, globalMemoFoldersResponse, novelMemoResponse, novelMemoFoldersResponse] = await Promise.all([
        fetchMemos({
          scope: "GLOBAL",
          page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
          pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
        }),
        fetchMemoFolders({ scope: "GLOBAL" }).catch(() => ({ data: [] as MemoFolder[] })),
        shouldLoadNovelMemo
          ? fetchMemos({
              scope: "NOVEL",
              novelId: normalizedWorkId,
              page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage,
              pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize,
            }).catch(() => ({ data: { items: [], total: 0, page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage, pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize } }))
          : Promise.resolve({ data: { items: [], total: 0, page: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.defaultPage, pageSize: AI_CONTEXT_ASSOCIATION_QUERY_CONFIG.pageSize } }),
        shouldLoadNovelMemo
          ? fetchMemoFolders({ scope: "NOVEL", novelId: normalizedWorkId }).catch(() => ({ data: [] as MemoFolder[] }))
          : Promise.resolve({ data: [] as MemoFolder[] }),
      ]);
      if (memoLoadRequestIdRef.current !== requestId) return;

      const globalFolderNameById = new Map(flattenMemoFolders(globalMemoFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name]));
      const novelFolderNameById = new Map(flattenMemoFolders(novelMemoFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name]));
      const memoOptions = [
        ...(globalMemoResponse.data.items ?? []).map((item) =>
          toCreativeMemoContextOption(
            item,
            globalFolderNameById,
            AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources.memo.allFolder,
          ),
        ),
        ...(novelMemoResponse.data.items ?? []).map((item) =>
          toCreativeMemoContextOption(
            item,
            novelFolderNameById,
            AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources.memo.allFolder,
          ),
        ),
      ];
      const memoOptionIds = new Set(memoOptions.map((option) => option.id));

      setContextOptions((current) => ({ ...current, memo: memoOptions }));

      if (shouldLoadNovelMemo) {
        const selectionStateResponse = await fetchAiContextItemSelectionState({ novelId: normalizedWorkId }).catch(() => null);
        if (memoLoadRequestIdRef.current !== requestId) return;

        const restoredMemoGroup = selectionStateResponse?.data.groups.find((group) => group.source.key === AI_CONTEXT_SOURCE_KEYS.memo);

        if (restoredMemoGroup) {
          const restoredMemoIds = restoredMemoGroup.selectedContextItemIds.filter((id) => memoOptionIds.has(id));

          setSelectedContextIds((current) => ({
            ...current,
            memo: restoredMemoIds,
          }));
          return;
        }
      }

      setSelectedContextIds((current) => ({
        ...current,
        memo: current.memo.filter((id) => memoOptionIds.has(id)),
      }));
    } catch {
      if (memoLoadRequestIdRef.current === requestId) {
        appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.loadFailed);
      }
    } finally {
      if (memoLoadRequestIdRef.current === requestId) setMemoLoading(false);
    }
  }, []);

  const loadContextOptions = useCallback(async (workId: number | null = selectedWorkId) => {
    if (workId === null) {
      setContextOptions((current) => ({
        ...current,
        character: [],
        glossary: [],
        chapter: [],
        chapterSummary: [],
      }));
      setSelectedContextIds((current) => ({
        ...current,
        character: [],
        glossary: [],
        chapter: [],
        chapterSummary: [],
      }));
      return;
    }

    const normalizedWorkId = Number(workId);
    if (!Number.isFinite(normalizedWorkId)) return;

    setContextLoading(true);

    try {
      const [characterItemsResponse, glossaryItemsResponse, chapterItemsResponse, chapterSummaryItemsResponse, characterFoldersResponse, glossaryFoldersResponse] = await Promise.all([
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
      ]);

      const folderNameBySource: Record<CreativeWorkContextSourceKey, Map<number, string>> = {
        character: new Map(flattenContextLibraryFolders(characterFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name])),
        glossary: new Map(flattenContextLibraryFolders(glossaryFoldersResponse.data ?? []).map((folder) => [folder.id, folder.name])),
        chapter: new Map(),
        chapterSummary: new Map(),
      };
      const nextWorkOptions: Record<CreativeWorkContextSourceKey, AiContextAssociationOption[]> = {
        character: [],
        glossary: [],
        chapter: [],
        chapterSummary: [],
      };
      const seenIdsBySource: Record<CreativeWorkContextSourceKey, Set<number>> = {
        character: new Set(),
        glossary: new Set(),
        chapter: new Set(),
        chapterSummary: new Set(),
      };

      const workItemsBySource: Record<CreativeWorkContextSourceKey, AiContextItem[]> = {
        character: characterItemsResponse.data.items ?? [],
        glossary: glossaryItemsResponse.data.items ?? [],
        chapter: chapterItemsResponse.data.items ?? [],
        chapterSummary: chapterSummaryItemsResponse.data.items ?? [],
      };

      for (const sourceKey of Object.keys(workItemsBySource) as CreativeWorkContextSourceKey[]) {
        for (const item of workItemsBySource[sourceKey]) {
          if (seenIdsBySource[sourceKey].has(item.id)) continue;

          seenIdsBySource[sourceKey].add(item.id);
          nextWorkOptions[sourceKey].push(
            toCreativeContextOption(
              item,
              folderNameBySource[sourceKey],
              AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources[sourceKey].allFolder,
            ),
          );
        }
      }

      setContextOptions((current) => ({
        ...current,
        ...nextWorkOptions,
      }));
      const nextOptionIds: Record<CreativeWorkContextSourceKey, Set<number>> = {
        character: new Set(nextWorkOptions.character.map((option) => option.id)),
        glossary: new Set(nextWorkOptions.glossary.map((option) => option.id)),
        chapter: new Set(nextWorkOptions.chapter.map((option) => option.id)),
        chapterSummary: new Set(nextWorkOptions.chapterSummary.filter(isAiChapterSummaryAvailable).map((option) => option.id)),
      };

      const selectionStateResponse = await fetchAiContextItemSelectionState({ novelId: normalizedWorkId }).catch(() => null);
      const restoredWorkSourceKeys = new Set<CreativeWorkContextSourceKey>();
      const restoredIds = (selectionStateResponse?.data.groups ?? []).reduce<CreativeSelectedContextIdsBySource>((result, group) => {
        const sourceKey = getCreativeContextSourceKey({
          id: 0,
          source: group.source,
          title: "",
          summary: "",
        });
        if (sourceKey && sourceKey !== "memo") {
          restoredWorkSourceKeys.add(sourceKey);
          result[sourceKey] = group.selectedContextItemIds.filter((id) => nextOptionIds[sourceKey].has(id));
        }
        return result;
      }, createEmptyCreativeSelectedContextIds());

      setSelectedContextIds((current) => ({
        ...current,
        character: restoredWorkSourceKeys.has("character") ? restoredIds.character : current.character.filter((id) => nextOptionIds.character.has(id)),
        glossary: restoredWorkSourceKeys.has("glossary") ? restoredIds.glossary : current.glossary.filter((id) => nextOptionIds.glossary.has(id)),
        chapter: restoredWorkSourceKeys.has("chapter") ? restoredIds.chapter : current.chapter.filter((id) => nextOptionIds.chapter.has(id)),
        chapterSummary: restoredWorkSourceKeys.has("chapterSummary") ? restoredIds.chapterSummary : current.chapterSummary.filter((id) => nextOptionIds.chapterSummary.has(id)),
      }));
    } catch {
      appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.loadFailed);
    } finally {
      setContextLoading(false);
    }
  }, [selectedWorkId]);

  // 打开弹窗时加载全局备忘录；全局来源不依赖作品选择。
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;
      void loadMemoOptions(null);
    });

    return () => { cancelled = true; };
  }, [open, categoryId, loadMemoOptions]);

  // 打开弹窗时加载作品列表；选中作品后再加载作品内上下文。
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setWorksLoading(true);
      fetchNovelBooks({ page: 1, pageSize: CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.workSelectorPageSize, archived: false, isTrash: 0 })
        .then((response) => {
          if (cancelled) return;
          const items = response.data.items ?? [];
          setWorks(items);
        })
        .catch(() => {
          if (!cancelled) {
            setWorks([]);
            appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.workListFetchFailed);
          }
        })
        .finally(() => {
          if (!cancelled) setWorksLoading(false);
        });
    });

    return () => { cancelled = true; };
  }, [open]);

  // 打开弹窗时加载上次 AI 模型选择；没有历史选择时保持未选中状态。
  useEffect(() => {
    if (!open || !modelSettingOpen) return;
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      const shouldShowLoading = models.length === 0;
      if (shouldShowLoading) {
        setModelsLoading(true);
      }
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
          if (!cancelled && shouldShowLoading) setModelsLoading(false);
        });
    });

    return () => { cancelled = true; };
  }, [open, modelSettingOpen, models.length]);

  // 选择提示词后加载详情
  useEffect(() => {
    if (selectedPromptId === null) return;
    let cancelled = false;
    const promptId = selectedPromptId;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setDetailLoading(true);
      setPromptDetail(null);
      setIntroOpen(false);
      setFormValues({});
      setFormErrors({});

      fetchPromptDetail(promptId)
        .then((res) => {
          if (!cancelled) {
            setPromptDetail(res.data);
            if (introTargetPromptIdRef.current === promptId) {
              setIntroOpen(true);
            }
            // 初始化表单字段默认值
            const initial: FormFieldState = {};
            (res.data.presetOptions ?? []).forEach((opt) => {
              initial[opt.key] = opt.defaultValue ?? "";
            });
            setFormValues(initial);
            setFormErrors({});
          }
        })
        .catch(() => {
          if (!cancelled) {
            appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.detailFetchFailed);
          }
        })
        .finally(() => {
          if (!cancelled) setDetailLoading(false);
        });
    });

    return () => { cancelled = true; };
  }, [selectedPromptId]);

  const filtered = useMemo(() => {
    if (!keyword.trim()) return prompts;
    const kw = keyword.trim().toLowerCase();
    return prompts.filter(
      (p) =>
        p.name.toLowerCase().includes(kw) ||
        (p.description ?? "").toLowerCase().includes(kw),
    );
  }, [prompts, keyword]);

  const hasAvailableModels = models.some((model) => model.status !== "OUTAGE");
  const selectedModel = models.find((m) => m.id === selectedModelId);
  const selectedModelAvailable = selectedModel !== undefined && selectedModel.status !== "OUTAGE";
  const modelSelectorLabel = modelsLoading
    ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.modelSelectorLoading
    : selectedModelAvailable
      ? selectedModel.name
      : hasAvailableModels
        ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.modelSelectorPlaceholder
        : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.noModelAvailable;
  const selectedPromptSummary = prompts.find((p) => p.id === selectedPromptId);
  const selectedPromptTitle = promptDetail?.name ?? selectedPromptSummary?.name;
  const resultDialogTitle = selectedPromptTitle ?? toolName;
  const hasPromptSelected = selectedPromptId !== null;
  const hasPromptDetail = hasPromptSelected && !detailLoading && promptDetail;
  const hasPresetOptions = Boolean(promptDetail?.presetOptions?.length);
  const customPromptLength = customPrompt.length;
  const customPromptAdditionalLength = customPromptAdditional.length;
  const selectedWork = works.find((work) => work.id === selectedWorkId) ?? null;
  const selectedGenerationAssociations = splitSelectedAiContextAssociations(selectedContextIds);
  const selectedContextItemIds = selectedGenerationAssociations.contextItemIds;
  const selectedChapterGenerationContext = {
    chapterIds: selectedGenerationAssociations.chapterIds,
    chapterSummaryIds: selectedGenerationAssociations.chapterSummaryIds,
  };
  const selectedContextOptions = AI_CONTEXT_ASSOCIATION_STORAGE_GROUP_ORDER.flatMap((sourceKey) => {
    const optionById = new Map(contextOptions[sourceKey].map((option) => [option.id, option]));
    return selectedContextIds[sourceKey].flatMap((id) => {
      const option = optionById.get(id);
      return option ? [{ ...option, sourceKey }] : [];
    });
  });
  const selectedContextWordCount = selectedContextOptions.reduce((total, option) => total + option.words, 0);
  const selectedContextLabels = selectedContextOptions.slice(0, 3).map((option) => option.label);
  const isCustomMode = promptMode === "custom";
  const generationBusy = generating;
  const hasLastGenerationResult = Boolean(lastGenerationResult?.content.trim());
  const activeGenerationResultContent = generationStatus === "idle" ? lastGenerationResult?.content ?? "" : generationContent;
  const activeGenerationResultTitle = generationStatus === "idle" ? lastGenerationResult?.title ?? resultDialogTitle : generationResultTitle;
  const activeGenerationResultStatus = generationStatus === "idle" && lastGenerationResult
    ? lastGenerationResult.status
    : generationStatus;
  const activeGenerationResultError = generationError ?? (generationStatus === "idle" ? lastGenerationResult?.error ?? null : null);
  const activeGenerationWordCount = countTextWords(activeGenerationResultContent);
  const generateBlockedMessage = isCustomMode
    ? null
    : !hasPromptDetail
      ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPromptRequiredMessage
      : modelsLoading
        ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelLoadingMessage
        : !selectedModelAvailable
          ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelRequiredMessage
          : null;

  const handleApplyModel = async ({ modelId, temperature }: { modelId: number; temperature: number }) => {
    const modelToApply = models.find((model) => model.id === modelId);
    if (!modelToApply || modelToApply.status === "OUTAGE") {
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

  useEffect(() => {
    return () => {
      generationAbortControllerRef.current?.abort();
      generationAbortRef.current?.();
    };
  }, []);

  const rememberGenerationResult = useCallback((snapshot: CreativeGenerationResultSnapshot) => {
    if (!snapshot.content.trim()) return;
    setLastGenerationResult(snapshot);
  }, []);

  useEffect(() => {
    if (!isCreativeGenerationStoredStatus(generationStatus)) return;

    const visibleContent = generationContent.trim()
      ? generationContent
      : stripAiReasoningContent(generationRawContentRef.current);

    rememberGenerationResult({
      title: generationResultTitle,
      content: visibleContent,
      status: generationStatus,
      error: generationError,
      promptMode: lastGenerationPromptModeRef.current,
    });
  }, [generationContent, generationError, generationResultTitle, generationStatus, rememberGenerationResult]);

  const handleStopGeneration = () => {
    if (!isActiveGenerationStatus(generationStatus)) return;

    const visibleContent = stripAiReasoningContent(generationRawContentRef.current) || generationContent;
    rememberGenerationResult({
      title: generationResultTitle,
      content: visibleContent,
      status: "canceled",
      error: null,
      promptMode: lastGenerationPromptModeRef.current,
    });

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
    setGenerationContent(visibleContent);
    setGenerationStatus("canceled");
    setGenerationError(null);
    appMessage.info(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCanceledMessage);
  };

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

  const handleGenerate = async () => {
    setGenerationStartError(null);

    if (modelsLoading) {
      setGenerationStartError(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelLoadingMessage);
      appMessage.info(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelLoadingMessage);
      setModelSettingOpen(true);
      return;
    }

    if (!selectedModel || selectedModel.status === "OUTAGE") {
      setGenerationStartError(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelRequiredMessage);
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationModelRequiredMessage);
      setModelSettingOpen(true);
      return;
    }

    if (!isCustomMode && !promptDetail) {
      setGenerationStartError(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPromptRequiredMessage);
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPromptRequiredMessage);
      return;
    }

    const trimmedCustomPrompt = customPrompt.trim();
    const trimmedCustomPromptAdditional = customPromptAdditional.trim();
    const customUserMessage = trimmedCustomPromptAdditional
      ? `${trimmedCustomPrompt}\n${CREATIVE_TOOL_PROMPT_DIALOG_TEXT.customPromptAdditionalLabel}：${trimmedCustomPromptAdditional}`
      : trimmedCustomPrompt;

    if (isCustomMode && !trimmedCustomPrompt) {
      setGenerationStartError(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.customPromptRequiredMessage);
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.customPromptRequiredMessage);
      return;
    }

    const promptTemplateIds = isCustomMode ? undefined : [promptDetail!.id];
    const contextItemIds = selectedContextItemIds;
    const { chapterIds, chapterSummaryIds } = selectedChapterGenerationContext;
    const promptInputs = isCustomMode
      ? {
          customPrompt: trimmedCustomPrompt,
          customPromptAdditional: trimmedCustomPromptAdditional || undefined,
        }
      : formValues;

    const nextFormErrors = isCustomMode ? {} : resolveRequiredPresetOptionErrors(promptDetail!.presetOptions ?? [], formValues);
    const missingRequiredLabels = isCustomMode ? [] : (promptDetail!.presetOptions ?? [])
      .filter((option) => nextFormErrors[option.key])
      .map((option) => option.label);

    if (missingRequiredLabels.length > 0) {
      const message = CREATIVE_TOOL_PROMPT_DIALOG_TEXT.formParamsRequiredMessage(missingRequiredLabels);
      setFormErrors(nextFormErrors);
      setGenerationStartError(message);
      appMessage.error(message);
      return;
    }

    setFormErrors({});

    generationAbortControllerRef.current?.abort();
    generationAbortRef.current?.();
    generationStopRequestedRef.current = false;
    generationJobIdRef.current = null;
    const controller = new AbortController();
    generationAbortControllerRef.current = controller;

    const generationTitle = resultDialogTitle;
    lastGenerationPromptModeRef.current = promptMode;
    setGenerationResultTitle(generationTitle);
    setGenerationResultOpen(true);
    setGenerationStatus("waiting");
    generationRawContentRef.current = "";
    setGenerationContent("");
    setGenerationError(null);
    setGenerationResultTab("preview");
    setGenerationPushTarget(null);
    setGenerating(true);

    try {
      const { stream, abort } = await startAiGenerationStream({
        modelId: selectedModel.id,
        mode: AI_GENERATION_DEFAULTS.mode,
        promptTemplateIds,
        promptInputs,
        contextItemIds,
        chapterIds,
        chapterSummaryIds,
        userMessage: isCustomMode ? customUserMessage : undefined,
        metadata: {
          novelId: selectedWorkId ?? undefined,
          scene: toolName,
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
    if (!activeGenerationResultContent.trim()) return;

    try {
      await navigator.clipboard.writeText(activeGenerationResultContent);
      appMessage.success(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCopySuccessMessage);
    } catch {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCopyFailedMessage);
    }
  };

  const handleGenerationResultContentChange = (content: string) => {
    generationRawContentRef.current = content;
    setGenerationContent(content);

    if (isCreativeGenerationStoredStatus(activeGenerationResultStatus)) {
      rememberGenerationResult({
        title: activeGenerationResultTitle,
        content,
        status: activeGenerationResultStatus,
        error: activeGenerationResultError,
        promptMode: lastGenerationPromptModeRef.current,
      });
    }
  };

  const handleViewLastGenerationResult = () => {
    if (!lastGenerationResult) return;

    generationRawContentRef.current = lastGenerationResult.content;
    setGenerationResultTitle(lastGenerationResult.title);
    setGenerationContent(lastGenerationResult.content);
    setGenerationStatus(lastGenerationResult.status);
    setGenerationError(lastGenerationResult.error);
    setGenerationResultTab("preview");
    setGenerationPushTarget(null);
    lastGenerationPromptModeRef.current = lastGenerationResult.promptMode;
    setGenerationResultOpen(true);
  };

  const handleCloseGenerationResult = () => {
    if (!isActiveGenerationStatus(generationStatus) && isCreativeGenerationStoredStatus(activeGenerationResultStatus)) {
      rememberGenerationResult({
        title: activeGenerationResultTitle,
        content: activeGenerationResultContent,
        status: activeGenerationResultStatus,
        error: activeGenerationResultError,
        promptMode: lastGenerationPromptModeRef.current,
      });
    }

    if (lastGenerationPromptModeRef.current === "custom") {
      setPromptMode("custom");
    }

    setGenerationResultOpen(false);
    setGenerationPushTarget(null);
  };

  const handleClose = () => {
    if (isActiveGenerationStatus(generationStatus)) {
      handleStopGeneration();
    }

    setIntroOpen(false);
    setModelSettingOpen(false);
    setMorePromptOpen(false);
    introTargetPromptIdRef.current = null;
    onOpenChange(false);
  };

  const handleSelectPrompt = useCallback((promptId: number | null, prompt?: PromptTemplateListItem | null) => {
    setGenerationStartError(null);
    setIntroOpen(false);
    introTargetPromptIdRef.current = null;
    setSelectedPromptId(promptId);

    const nextCategoryId = prompt?.categoryId ?? prompts.find((item) => item.id === promptId)?.categoryId ?? activePromptCategoryId;
    if (nextCategoryId === null) {
      return;
    }

    void updatePromptState({
      promptTemplateId: promptId,
      categoryId: nextCategoryId,
    }).catch(() => {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptStateSaveFailedMessage);
    });

    if (promptId === null) {
      setPromptDetail(null);
      setFormValues({});
      setFormErrors({});
    }
  }, [activePromptCategoryId, prompts]);

  const handleMorePromptSelect = (prompt: PromptTemplateListItem) => {
    setPrompts((prev) => {
      if (prev.some((item) => item.id === prompt.id)) return prev;
      return [prompt, ...prev];
    });
    setKeyword("");
    setPromptMode("quick");
    handleSelectPrompt(prompt.id, prompt);
  };

  const handleFavoritePromptSelect = (prompt: PromptTemplateListItem) => {
    handleMorePromptSelect(prompt);
  };

  const handleFavoritesLoaded = useCallback((favorites: PromptFavoriteItem[]) => {
    const favoriteIds = new Set(favorites.map((favorite) => favorite.id));

    setPrompts((current) => current.filter((prompt) => favoriteIds.has(prompt.id)));
    if (selectedPromptId !== null && !favoriteIds.has(selectedPromptId)) {
      handleSelectPrompt(null);
    }
  }, [handleSelectPrompt, selectedPromptId]);

  const handlePromptFavoriteChange = useCallback((promptId: number, favorited: boolean) => {
    if (favorited) return;

    setPrompts((current) => current.filter((prompt) => prompt.id !== promptId));
    if (selectedPromptId === promptId) {
      handleSelectPrompt(null);
    }
  }, [handleSelectPrompt, selectedPromptId]);

  const handleOpenPromptIntro = (promptId: number) => {
    if (selectedPromptId !== promptId) {
      handleSelectPrompt(promptId, prompts.find((prompt) => prompt.id === promptId) ?? null);
    }

    introTargetPromptIdRef.current = promptId;

    if (promptDetail?.id === promptId && !detailLoading) {
      setIntroOpen(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (!nextOpen) {
        setIntroOpen(false);
        setModelSettingOpen(false);
        setMorePromptOpen(false);
        introTargetPromptIdRef.current = null;
      }

      onOpenChange(nextOpen);
    }}>
      <DialogContent
        className="grid h-[96dvh] max-h-[98dvh] w-[calc(100vw-1.5rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-[24px] border border-emerald-100/80 bg-[#f6fffb] p-0 shadow-[0_20px_60px_rgba(45,120,98,0.18)] dark:border-white/10 dark:bg-card sm:!max-w-[1200px]"
        showCloseButton={false}
      >
        <div className="flex items-center justify-between gap-4 border-b border-emerald-100/80 bg-white/90 px-5 py-2 dark:border-white/10 dark:bg-card/80 sm:px-6">
          <DialogTitle className="min-w-0 truncate text-base font-semibold tracking-tight text-[#1f2937] dark:text-foreground">
            {toolName}
          </DialogTitle>
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-8 rounded-lg text-slate-400 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.97] dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
            onClick={handleClose}
          >
            <span className="sr-only">{CREATIVE_TOOL_PROMPT_DIALOG_TEXT.closeAction}</span>
            <svg className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Button>
        </div>

        <div className="grid min-h-0 overflow-y-auto bg-[#eef8f6] dark:bg-background/30 md:grid-cols-[360px_minmax(0,1fr)] md:overflow-hidden">
          <aside className="flex min-h-0 flex-col border-b border-emerald-100/70 bg-[#f6fffb] px-4 py-4 dark:border-white/10 dark:bg-background/20 md:border-b-0 md:border-r">
            <div className="mb-3 flex items-center justify-between gap-3">
              <Label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                <span className="h-4 w-0.5 rounded-full bg-emerald-500" />
                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListTitle}
              </Label>
              {prompts.length > 0 && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  {prompts.length} {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListCountUnit}
                </span>
              )}
            </div>

            {prompts.length > 3 && (
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder={CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListSearchPlaceholder}
                  className="h-9 rounded-xl border-emerald-100 bg-white pl-9 text-xs shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            )}

            <div className="min-h-[420px] flex-1 rounded-2xl border border-emerald-100/80 bg-white p-3 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-card/80">
              {promptsLoading && (
                <div className="space-y-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 rounded-xl" />
                  ))}
                </div>
              )}

              {promptsError && !promptsLoading && (
                <p className="py-4 text-center text-xs text-rose-500">{promptsError}</p>
              )}

              {!promptsLoading && !promptsError && filtered.length === 0 && (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 text-center">
                  <p className="text-sm text-slate-500 dark:text-muted-foreground">
                    {keyword.trim()
                      ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListSearchEmpty
                      : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListEmpty}
                  </p>
                  {!keyword.trim() && (
                    <p className="max-w-52 text-xs leading-relaxed text-slate-400 dark:text-muted-foreground">
                      {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListEmptyHint}
                    </p>
                  )}
                </div>
              )}

              {!promptsLoading && !promptsError && filtered.length > 0 && (
                <div ref={listRef} className="h-full max-h-[70dvh] space-y-1.5 overflow-y-auto pr-1 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25">
                  {filtered.map((prompt) => {
                    const isSelected = selectedPromptId === prompt.id;
                    return (
                      <div
                        key={prompt.id}
                        className={cn(
                          "group flex w-full items-stretch gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all duration-200",
                          isSelected
                            ? "border-emerald-200 bg-emerald-50/90 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-500/10"
                            : "border-transparent hover:border-emerald-100 hover:bg-emerald-50/50 dark:hover:border-emerald-500/20 dark:hover:bg-emerald-500/5",
                        )}
                      >
                        <button
                          type="button"
                          className="mt-0.5 shrink-0 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 transition-all duration-200 hover:bg-amber-100 hover:text-amber-700 active:scale-[0.97] dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                          onClick={() => handleOpenPromptIntro(prompt.id)}
                        >
                          {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListDetailTag}
                        </button>
                        <button
                          type="button"
                          className="flex min-w-0 flex-1 items-start rounded-lg text-left transition-all duration-200 active:scale-[0.98]"
                          onClick={() => handleSelectPrompt(isSelected ? null : prompt.id)}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {prompt.isApproved && (
                                <Sparkles className="size-3.5 shrink-0 text-rose-400" />
                              )}
                              <span
                                className={cn(
                                  "min-w-0 truncate text-sm font-medium",
                                  isSelected
                                    ? "text-emerald-800 dark:text-emerald-300"
                                    : "text-slate-700 dark:text-foreground",
                                )}
                              >
                                {prompt.name}
                              </span>
                            </div>
                          </div>
                          <ChevronRight
                            className={cn(
                              "mt-1 size-4 shrink-0 transition-transform duration-200",
                              isSelected
                                ? "rotate-90 text-emerald-600"
                                : "text-slate-300 group-hover:text-emerald-400",
                            )}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className="mt-3 flex h-10 w-full items-center justify-center rounded-xl border border-emerald-100 bg-white text-sm font-semibold text-emerald-700 shadow-sm transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-white/10 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              onClick={() => setMorePromptOpen(true)}
            >
              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptListMoreAction}
            </button>
          </aside>

          <section className="min-h-0 px-4 py-4 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent sm:px-5 md:h-full md:overflow-y-auto">
            <div className="space-y-3">
              <div className="rounded-2xl border border-emerald-100/80 bg-white shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-card/80">
                <div className="border-b border-emerald-100/70 px-4 py-2.5 dark:border-white/10">
                  <Label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                    <span className="h-4 w-0.5 rounded-full bg-emerald-500" />
                    {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.aiModelSectionTitle}
                  </Label>
                </div>
                <div className="p-4">
                  <button
                    type="button"
                    className="flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-white px-3 text-left text-sm shadow-sm transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/50 active:scale-[0.97] dark:border-white/10 dark:bg-white/5 dark:hover:bg-emerald-500/10"
                    onClick={() => {
                      setModelSettingOpen(true);
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Cpu className="size-4 shrink-0 text-emerald-500" />
                      <span className="min-w-0 truncate text-slate-700 dark:text-foreground">
                        {modelSelectorLabel}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 rotate-90 text-slate-300" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100/80 bg-white shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-card/80">
                <div className="border-b border-emerald-100/70 px-4 py-2.5 dark:border-white/10">
                  <Label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                    <span className="h-4 w-0.5 rounded-full bg-emerald-500" />
                    {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptSelectSectionTitle}
                  </Label>
                </div>
                <div className="p-4">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant={promptMode === "quick" ? "default" : "outline"}
                      className={cn(
                        "rounded-lg transition-all duration-200 active:scale-[0.97]",
                        promptMode === "quick"
                          ? "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                          : "border-emerald-100 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-white/10 dark:bg-white/5 dark:text-emerald-300",
                      )}
                      onClick={() => setPromptMode("quick")}
                    >
                      {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptShortcutAction}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant={promptMode === "custom" ? "default" : "outline"}
                      className={cn(
                        "rounded-lg transition-all duration-200 active:scale-[0.97]",
                        promptMode === "custom"
                          ? "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                          : "border-emerald-100 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-white/10 dark:bg-white/5 dark:text-emerald-300",
                      )}
                      onClick={() => setPromptMode("custom")}
                    >
                      {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptCustomAction}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      className="rounded-lg border-emerald-100 bg-white text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-white/10 dark:bg-white/5 dark:text-emerald-300"
                      onClick={() => setMorePromptOpen(true)}
                    >
                      {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptMoreAction}
                    </Button>
                  </div>
                  {isCustomMode ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <Textarea
                          value={customPrompt}
                          onChange={(event) => {
                            setCustomPrompt(event.target.value.slice(0, CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.customPromptMaxLength));
                            setGenerationStartError(null);
                          }}
                          placeholder={CREATIVE_TOOL_PROMPT_DIALOG_TEXT.customPromptPlaceholder}
                          maxLength={CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.customPromptMaxLength}
                          className="min-h-36 resize-y overflow-y-auto rounded-xl border-emerald-100 bg-white pb-7 text-sm leading-6 transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:border-white/10 dark:bg-white/5"
                        />
                        <span className="absolute bottom-2 right-3 text-[11px] text-slate-400">
                          {customPromptLength} / {CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.customPromptMaxLength}
                        </span>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-medium text-slate-600 dark:text-muted-foreground">
                          {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.customPromptAdditionalLabel}
                        </Label>
                        <div className="relative">
                          <Textarea
                            value={customPromptAdditional}
                            onChange={(event) => {
                              setCustomPromptAdditional(event.target.value.slice(0, CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.customPromptAdditionalMaxLength));
                            }}
                            placeholder={CREATIVE_TOOL_PROMPT_DIALOG_TEXT.customPromptAdditionalPlaceholder}
                            maxLength={CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.customPromptAdditionalMaxLength}
                            className="min-h-24 resize-y overflow-y-auto rounded-xl border-emerald-100 bg-white pb-7 text-sm leading-6 transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:border-white/10 dark:bg-white/5"
                          />
                          <span className="absolute bottom-2 right-3 text-[11px] text-slate-400">
                            {customPromptAdditionalLength} / {CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.customPromptAdditionalMaxLength}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <FavoritePromptSelector
                        categoryId={activePromptCategoryId}
                        selectedPromptId={selectedPromptId}
                        selectedPrompt={selectedPromptSummary ?? null}
                        triggerClassName="h-11 w-full rounded-xl border-emerald-100 bg-white text-sm transition-colors duration-200 hover:border-emerald-200 focus:border-emerald-300 dark:border-white/10 dark:bg-white/5"
                        onSelectPrompt={handleFavoritePromptSelect}
                        onFavoritesLoaded={handleFavoritesLoaded}
                      />
                      {hasPromptSelected && detailLoading && (
                        <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/40 px-3 py-2 dark:border-white/10 dark:bg-white/5">
                          <Skeleton className="h-4 w-1/2" />
                        </div>
                      )}
                      {hasPromptDetail && (
                        <>
                          <div className="mt-2 flex flex-col gap-2 px-0.5 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                            <p className="min-w-0 flex-1 truncate">
                              {resolvePromptUsageGuide(promptDetail)}
                            </p>
                            <Button
                              type="button"
                              size="xs"
                              variant="ghost"
                              className="shrink-0 rounded-lg px-2 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                              onClick={() => handleOpenPromptIntro(promptDetail.id)}
                            >
                              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptIntroAction}
                            </Button>
                          </div>

                          <div className="mt-4 border-t border-emerald-100/70 pt-4 dark:border-white/10">
                            {hasPresetOptions ? (
                              <div className="grid gap-4">
                                {promptDetail.presetOptions.map((opt) => (
                                  <PresetOptionField
                                    key={opt.key}
                                    option={opt}
                                    value={formValues[opt.key] ?? ""}
                                    error={formErrors[opt.key]}
                                    onChange={(v) => {
                                      setFormValues((prev) => ({ ...prev, [opt.key]: v }));
                                      setGenerationStartError(null);
                                      setFormErrors((prev) => {
                                        if (!prev[opt.key]) return prev;

                                        const nextErrors = { ...prev };
                                        delete nextErrors[opt.key];
                                        return nextErrors;
                                      });
                                    }}
                                  />
                                ))}
                              </div>
                            ) : (
                              <p className="rounded-xl border border-dashed border-emerald-100 bg-emerald-50/40 px-3 py-2 text-xs text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
                                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.formParamsEmpty}
                              </p>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              {!isCustomMode && !hasPromptSelected && (
                <div className="rounded-2xl border border-dashed border-emerald-100 bg-white/80 p-8 text-center shadow-[0_6px_18px_rgba(45,120,98,0.04)] dark:border-white/10 dark:bg-card/60">
                  <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <Bookmark className="size-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-800 dark:text-foreground">
                    {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptNotSelectedTitle}
                  </h4>
                  <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                    {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.promptNotSelectedDescription}
                  </p>
                </div>
              )}

              {(isCustomMode || hasPromptDetail) && (
                <>
                  <div className="rounded-2xl border border-emerald-100/80 bg-white shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-card/80">
                    <div className="border-b border-emerald-100/70 px-4 py-2.5 dark:border-white/10">
                      <Label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                        <span className="h-4 w-0.5 rounded-full bg-emerald-500" />
                        {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.contextSectionTitle}
                      </Label>
                    </div>
                    <div className="space-y-3 p-4">
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 dark:border-white/10 dark:bg-white/5">
                        <Label className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-muted-foreground">
                          <BookOpen className="size-3.5 text-emerald-500" />
                          {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.workSelectorLabel}
                        </Label>
                        <CreativeWorkSelector
                          works={works}
                          selectedWorkId={selectedWorkId}
                          loading={worksLoading}
                          onSelectionChange={(workId) => {
                            setSelectedWorkId(workId);
                            setContextOptions((current) => ({
                              ...current,
                              character: [],
                              glossary: [],
                              chapter: [],
                              chapterSummary: [],
                            }));
                            setSelectedContextIds((current) => ({
                              ...current,
                              character: [],
                              glossary: [],
                              chapter: [],
                              chapterSummary: [],
                            }));
                            void loadMemoOptions(workId);
                            if (workId !== null) {
                              void loadContextOptions(workId);
                            }
                          }}
                        />
                        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                          {selectedWork
                            ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.workSelectorSelectedHint(selectedWork.name)
                            : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.workSelectorEmptyHint}
                        </p>
                      </div>

                      <div className="grid gap-2">
                        {CREATIVE_CONTEXT_SOURCE_ORDER.map((sourceKey) => {
                          const isWorkSource = isCreativeWorkContextSourceKey(sourceKey);
                          const loading = sourceKey === "memo" ? memoLoading : contextLoading;
                          const disabled = isWorkSource && selectedWorkId === null;

                          return (
                            <AiContextAssociationSelector
                              key={sourceKey}
                              sourceKey={sourceKey}
                              options={contextOptions[sourceKey]}
                              selectedIds={selectedContextIds[sourceKey]}
                              loading={loading}
                              disabled={disabled}
                              chapterSummaryOptions={sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter ? contextOptions.chapterSummary : undefined}
                              selectedChapterSummaryIds={sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter ? selectedContextIds.chapterSummary : undefined}
                              onSelectionChange={(ids) => {
                                setSelectedContextIds((current) => ({ ...current, [sourceKey]: ids }));
                                const nextSelectedWorkId = selectedWorkId;
                                if (nextSelectedWorkId !== null) {
                                  void updateAiContextItemSelectionState({
                                    novelId: nextSelectedWorkId,
                                    sourceKey,
                                    contextItemIds: ids,
                                  }).catch(() => {
                                    appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.saveFailed);
                                  });
                                }
                              }}
                              onChapterSummarySelectionChange={sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter
                                ? (ids) => {
                                    setSelectedContextIds((current) => ({ ...current, chapterSummary: ids }));
                                    const nextSelectedWorkId = selectedWorkId;
                                    if (nextSelectedWorkId !== null) {
                                      void updateAiContextItemSelectionState({
                                        novelId: nextSelectedWorkId,
                                        sourceKey: AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary,
                                        contextItemIds: ids,
                                      }).catch(() => {
                                        appMessage.error(AI_CONTEXT_ASSOCIATION_PANEL_TEXT.saveFailed);
                                      });
                                    }
                                  }
                                : undefined}
                              onOpen={() => {
                                if (sourceKey === "memo") {
                                  void loadMemoOptions(selectedWorkId);
                                  return;
                                }

                                void loadContextOptions();
                              }}
                            />
                          );
                        })}
                      </div>

                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 px-3 py-2 text-xs leading-relaxed text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
                        <p className="text-sm font-medium text-slate-700 dark:text-foreground">
                          {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.contextSelectedSummaryLabel}（{CREATIVE_TOOL_PROMPT_DIALOG_TEXT.contextSelectedWordsLabel}：{selectedContextWordCount}，{CREATIVE_TOOL_PROMPT_DIALOG_TEXT.contextEstimatedCostLabel}：{selectedContextWordCount}）
                        </p>
                      <p className="mt-1">
                        {selectedContextOptions.length > 0
                          ? `${AI_CONTEXT_ASSOCIATION_PANEL_TEXT.selectedPreviewLabel}：${selectedContextLabels.join("、")}`
                          : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.contextEmptyHint}
                      </p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-emerald-100/80 bg-white/90 px-5 py-2 dark:border-white/10 dark:bg-card/80 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] leading-relaxed text-slate-400 dark:text-muted-foreground">
              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.disclaimer}
            </p>
            {(generationStartError || generateBlockedMessage) && !generationBusy && (
              <p className="mt-1 text-[11px] leading-relaxed text-amber-600 dark:text-amber-300">
                {generationStartError ?? generateBlockedMessage}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {hasLastGenerationResult && (
              <Button
                type="button"
                variant="outline"
                className="h-8 rounded-lg border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/30 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                onClick={handleViewLastGenerationResult}
                disabled={generationBusy}
              >
                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationViewResultAction}
              </Button>
            )}
            <Button
              className="h-8 min-w-24 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-emerald-700 hover:shadow-[0_8px_20px_rgba(16,185,129,0.28)] active:scale-[0.97] dark:bg-emerald-500 dark:hover:bg-emerald-600"
              onClick={handleGenerate}
              disabled={generationBusy}
            >
              {generationBusy ? (
                <>
                  <Sparkles className="mr-2 size-4 animate-pulse" />
                  {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generatingAction}
                </>
              ) : (
                <>
                  <Wand className="mr-2 size-4" />
                  {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generateAction}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>

      <AiModelSettingDialog
        open={modelSettingOpen}
        onOpenChange={setModelSettingOpen}
        models={models}
        selectedModelId={selectedModelId}
        temperature={selectedModelTemperature}
        loading={modelsLoading}
        onApply={handleApplyModel}
      />

      <AiGenerationResultDialog
        open={generationResultOpen}
        title={activeGenerationResultTitle}
        status={activeGenerationResultStatus}
        content={activeGenerationResultContent}
        error={activeGenerationResultError}
        resultTab={generationResultTab}
        wordCount={activeGenerationWordCount}
        generating={generationBusy}
        closeLabel={CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationResultBackAction}
        resultActions={activeGenerationResultContent.trim() ? (
          <>
            <Button
              type="button"
              variant="outline"
              className="h-8 rounded-full border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/30 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              onClick={() => setGenerationPushTarget("work")}
            >
              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushToWorkAction}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-8 rounded-full border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/30 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              onClick={() => setGenerationPushTarget("memo")}
            >
              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushToMemoAction}
            </Button>
          </>
        ) : null}
        onResultTabChange={setGenerationResultTab}
        onContentChange={handleGenerationResultContentChange}
        onStop={handleStopGeneration}
        onRegenerate={handleGenerate}
        onCopy={handleCopyGenerationContent}
        onClose={handleCloseGenerationResult}
      />

      {generationPushTarget !== null && (
        <AiGenerationResultPushDialog
          open={generationPushTarget !== null}
          target={generationPushTarget}
          content={activeGenerationResultContent}
          defaultTitle={activeGenerationResultTitle}
          works={works}
          worksLoading={worksLoading}
          initialWorkId={selectedWorkId}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setGenerationPushTarget(null);
          }}
          onPushed={() => {
            if (generationPushTarget === "memo") {
              void loadMemoOptions(selectedWorkId);
            }
          }}
        />
      )}

      <MorePromptDialog
        open={morePromptOpen}
        categoryId={activePromptCategoryId}
        selectedPromptId={selectedPromptId}
        onOpenChange={setMorePromptOpen}
        onSelectPrompt={handleMorePromptSelect}
        onFavoriteChange={handlePromptFavoriteChange}
      />

      <PromptPreviewDialog
        open={introOpen}
        promptId={promptDetail?.id ?? selectedPromptId}
        onOpenChange={setIntroOpen}
        title={promptDetail?.name ?? selectedPromptTitle ?? ""}
        type={promptDetail?.category ?? ""}
        author={resolvePromptAuthorName(promptDetail, resolvePromptAuthorName(selectedPromptSummary))}
        updatedAt={promptDetail?.updatedAt ?? ""}
        description={promptDetail?.description ?? ""}
        onFavoriteChange={handlePromptFavoriteChange}
      />
    </Dialog>
  );
}