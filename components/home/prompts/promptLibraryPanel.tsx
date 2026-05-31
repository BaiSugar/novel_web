"use client";

import { Check, Filter, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { PromptTemplateCard } from "@/components/home/prompts/promptTemplateCard";
import { PromptPreviewDialog } from "@/components/home/prompts/promptPreviewDialog";
import { CreatePromptDialog } from "@/components/home/prompts/createPromptDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fetchCurrentUser } from "@/lib/api/auth";
import { fetchPromptCategories, fetchPromptDetail, fetchPromptForEdit, fetchPrompts } from "@/lib/api/prompt";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { PromptAuthor, PromptCategory, PromptTemplate, PromptTemplateListItem } from "@/types/prompt";
import type { PromptTemplatePreview } from "@/types/site";

interface PromptLibraryPanelProps {
  searchPlaceholder: string;
  primaryActionLabel: string;
  featuredLabel: string;
  templateActionLabel: string;
}

const PANEL_TEXT = {
  allCategoryName: "全部",
  emptyCategory: "暂无类型",
  editActionLabel: "修改",
  categoryLoadError: "加载分类失败",
  categoryLoadErrorMessage: "加载分类失败，请稍后重试",
  templateLoadError: "加载提示词失败",
  templateLoadErrorMessage: "加载提示词失败，请稍后重试",
  detailLoadErrorMessage: "加载提示词详情失败，请稍后重试",
  editPermissionErrorMessage: "只能修改自己的提示词",
  viewAllLabel: "全部",
  viewMineLabel: "我的",
  loadingText: "加载中...",
  emptyText: "暂无提示词",
} as const;

const ALL_CATEGORY: PromptCategory = { id: 0, name: PANEL_TEXT.allCategoryName };
const DEFAULT_PROMPT_FAVORITE_COUNT = "0";

type PromptAuthorValue = PromptAuthor | string | null | undefined;
type PromptAuthorSource = Pick<
  PromptTemplateListItem,
  "userId" | "author" | "user" | "username" | "userName" | "nickname" | "authorName"
>;

function firstNonEmpty(...values: Array<string | null | undefined>) {
  return values.map((value) => value?.trim()).find(Boolean) ?? null;
}

function getAuthorValueName(author: PromptAuthorValue) {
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

function getPromptExplicitAuthorName(item: PromptAuthorSource) {
  return (
    firstNonEmpty(item.authorName, item.nickname, item.username, item.userName) ??
    getAuthorValueName(item.author) ??
    getAuthorValueName(item.user)
  );
}

function getPromptAuthorName(item: PromptAuthorSource, fallbackName?: string | null) {
  return getPromptExplicitAuthorName(item) ?? firstNonEmpty(fallbackName) ?? `用户${item.userId}`;
}

function toTemplatePreview(item: PromptTemplateListItem): PromptTemplatePreview {
  return {
    id: item.id,
    userId: item.userId,
    title: item.name,
    summary: item.description ?? "",
    author: getPromptAuthorName(item),
    category: item.category ?? PANEL_TEXT.emptyCategory,
    categoryId: item.categoryId,
    favoriteCount: DEFAULT_PROMPT_FAVORITE_COUNT,
    updatedAt: item.updatedAt.slice(0, 10),
    tags: [],
  };
}

export function PromptLibraryPanel({
  searchPlaceholder,
  primaryActionLabel,
  featuredLabel,
  templateActionLabel,
}: PromptLibraryPanelProps) {
  const [categories, setCategories] = useState<PromptCategory[]>([]);
  const [templates, setTemplates] = useState<PromptTemplatePreview[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<PromptTemplatePreview | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<PromptTemplate | null>(null);
  const [editingPrompt, setEditingPrompt] = useState<PromptTemplate | null>(null);
  const tabBarRef = useRef<HTMLDivElement>(null);
  const detailRequestIdRef = useRef(0);

  const scrollActiveTabIntoView = useCallback(() => {
    const container = tabBarRef.current;
    if (!container || categories.length === 0) return;
    const activeBtn = container.querySelector(`[data-category-id="${activeCategoryId}"]`) as HTMLElement | null;
    if (!activeBtn) return;
    const containerRect = container.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const margin = 80;
    if (btnRect.right > containerRect.right - margin) {
      container.scrollBy({ left: btnRect.right - containerRect.right + margin, behavior: "smooth" });
    } else if (btnRect.left < containerRect.left + margin) {
      container.scrollBy({ left: btnRect.left - containerRect.left - margin, behavior: "smooth" });
    }
  }, [activeCategoryId, categories]);

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetchPromptCategories();
      setCategories([ALL_CATEGORY, ...response.data]);
    } catch {
      appMessage.error(PANEL_TEXT.categoryLoadErrorMessage);
      setError(PANEL_TEXT.categoryLoadError);
    }
  }, []);

  const loadTemplates = useCallback(async (categoryId: number, userId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchPrompts({
        categoryId: categoryId === 0 ? undefined : categoryId,
        userId,
      });
      const items = response.data.items ?? [];
      const visibleItems = userId === undefined ? items : items.filter((item) => item.userId === userId);
      setTemplates(visibleItems.map(toTemplatePreview));
    } catch {
      appMessage.error(PANEL_TEXT.templateLoadErrorMessage);
      setError(PANEL_TEXT.templateLoadError);
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleViewModeChange = useCallback((nextMineOnly: boolean) => {
    if (nextMineOnly === mineOnly) return;

    setMineOnly(nextMineOnly);
    setActiveCategoryId(0);
  }, [mineOnly]);

  const handleCategoryChange = useCallback((categoryId: number) => {
    setActiveCategoryId(categoryId);
  }, []);

  const handleOpenDetail = useCallback(async (template: PromptTemplatePreview) => {
    const requestId = detailRequestIdRef.current + 1;
    detailRequestIdRef.current = requestId;
    setSelectedTemplate(template);
    setSelectedPrompt(null);
    setPreviewOpen(true);

    try {
      const response = await fetchPromptDetail(template.id);
      if (detailRequestIdRef.current !== requestId) return;
      setSelectedPrompt(response.data);
    } catch {
      if (detailRequestIdRef.current !== requestId) return;
      appMessage.error(PANEL_TEXT.detailLoadErrorMessage);
    }
  }, []);

  const handleEditPrompt = useCallback(async (template: PromptTemplatePreview) => {
    if (currentUserId !== template.userId) {
      appMessage.error(PANEL_TEXT.editPermissionErrorMessage);
      return;
    }

    try {
      const response = await fetchPromptForEdit(template.id);
      if (response.data.userId !== currentUserId) {
        appMessage.error(PANEL_TEXT.editPermissionErrorMessage);
        return;
      }

      setPreviewOpen(false);
      setEditingPrompt(response.data);
      setCreateDialogOpen(true);
    } catch {
      appMessage.error(PANEL_TEXT.detailLoadErrorMessage);
    }
  }, [currentUserId]);

  const handleCreateDialogOpenChange = useCallback((open: boolean) => {
    setCreateDialogOpen(open);
    if (!open) {
      setEditingPrompt(null);
    }
  }, []);

  const handleOpenCreateDialog = useCallback(() => {
    setEditingPrompt(null);
    setCreateDialogOpen(true);
  }, []);

  const reloadCurrentTemplates = useCallback(() => {
    if (mineOnly && currentUserId === null) {
      setTemplates([]);
      setLoading(false);
      return;
    }

    loadTemplates(activeCategoryId, mineOnly ? currentUserId ?? undefined : undefined);
  }, [activeCategoryId, currentUserId, loadTemplates, mineOnly]);

  useEffect(() => {
    let ignore = false;

    fetchCurrentUser()
      .then((user) => {
        if (!ignore) {
          setCurrentUserId(user.id);
        }
      })
      .catch(() => {
        if (!ignore) {
          setCurrentUserId(null);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    reloadCurrentTemplates();
  }, [reloadCurrentTemplates]);

  useEffect(() => {
    scrollActiveTabIntoView();
  }, [scrollActiveTabIntoView]);

  const activeCategoryLabel = useMemo(
    () => categories.find((c) => c.id === activeCategoryId)?.name ?? PANEL_TEXT.allCategoryName,
    [categories, activeCategoryId],
  );

  return (
    <section className="min-h-full overflow-auto bg-[#eef8f6] dark:bg-[#07130f]">
      <div className="sticky top-0 z-20 border-b border-emerald-100/80 bg-[#f6fffb]/95 shadow-[0_6px_18px_rgba(45,120,98,0.08)] backdrop-blur dark:border-white/10 dark:bg-[#07130f]/95">
        <div className="w-full px-2 pt-2 md:px-3 xl:px-4">
          <div
            ref={tabBarRef}
            className="scrollbar-thin flex items-center gap-4 overflow-x-auto border-b border-emerald-100/80 text-sm scroll-smooth dark:border-white/10 [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/60 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/80"
          >
            {categories.map((category) => (
              <button
                key={category.id}
                data-category-id={category.id}
                className={cn(
                  "relative shrink-0 px-2 py-3 text-xs font-medium transition-all duration-200 active:scale-[0.97] md:text-sm",
                  category.id === activeCategoryId
                    ? "text-emerald-600 dark:text-emerald-300"
                    : "text-slate-600 hover:text-emerald-600 dark:text-muted-foreground dark:hover:text-emerald-300",
                )}
                onClick={() => handleCategoryChange(category.id)}
              >
                <span>{category.name}</span>
                {category.id === activeCategoryId && (
                  <span className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-emerald-500" />
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 py-2 md:flex-row md:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                className="h-8 rounded-md border-emerald-100 bg-white pl-8 text-xs shadow-none focus-visible:ring-emerald-500/25 dark:border-white/10 dark:bg-white/5 md:h-9"
                placeholder={searchPlaceholder}
              />
            </div>
            <div className="inline-flex h-8 shrink-0 overflow-hidden rounded-md border border-emerald-100 bg-white p-0.5 shadow-sm dark:border-white/10 dark:bg-white/5 md:h-9">
              <button
                type="button"
                className={cn(
                  "rounded px-3 text-xs font-medium transition-all duration-200 active:scale-[0.97]",
                  !mineOnly
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-muted-foreground dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300",
                )}
                onClick={() => handleViewModeChange(false)}
                aria-pressed={!mineOnly}
              >
                {PANEL_TEXT.viewAllLabel}
              </button>
              <button
                type="button"
                className={cn(
                  "rounded px-3 text-xs font-medium transition-all duration-200 active:scale-[0.97]",
                  mineOnly
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 dark:text-muted-foreground dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300",
                )}
                onClick={() => handleViewModeChange(true)}
                aria-pressed={mineOnly}
              >
                {PANEL_TEXT.viewMineLabel}
              </button>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Popover open={filterOpen} onOpenChange={setFilterOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 rounded-md bg-white px-3 text-xs dark:bg-white/5">
                    <Filter className="size-3.5" />
                    {activeCategoryLabel}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-64 p-1 grid grid-cols-2 gap-0.5">
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      className={cn(
                        "flex items-center gap-1.5 rounded px-2 py-1.5 text-xs text-left transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-500/10",
                        category.id === activeCategoryId
                          ? "font-medium text-emerald-600 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-500/10"
                          : "text-slate-600 dark:text-muted-foreground",
                      )}
                      onClick={() => {
                        handleCategoryChange(category.id);
                        setFilterOpen(false);
                      }}
                    >
                      <span className="flex-1 truncate">{category.name}</span>
                      {category.id === activeCategoryId && <Check className="size-3 shrink-0" />}
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
              <Button size="sm" className="h-8 rounded-md bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-700" onClick={handleOpenCreateDialog}>
                <Plus className="size-3.5" />
                {primaryActionLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid w-full gap-4 px-2 py-4 md:px-3 xl:px-4">
        <main className="min-w-0">

          {loading && (
            <p className="py-12 text-center text-xs text-slate-400">{PANEL_TEXT.loadingText}</p>
          )}
          {error && !loading && (
            <p className="py-12 text-center text-xs text-rose-500">{error}</p>
          )}
          {!loading && !error && templates.length === 0 && (
            <p className="py-12 text-center text-xs text-slate-400">{PANEL_TEXT.emptyText}</p>
          )}
          {!loading && !error && templates.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {templates.map((template) => (
                <PromptTemplateCard
                  key={template.id}
                  template={template}
                  actionLabel={templateActionLabel}
                  editLabel={PANEL_TEXT.editActionLabel}
                  featuredLabel={featuredLabel}
                  editable={currentUserId === template.userId}
                  onOpenDetail={handleOpenDetail}
                  onEdit={handleEditPrompt}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      <CreatePromptDialog
        categories={categories}
        activeCategoryId={activeCategoryId}
        open={createDialogOpen}
        onOpenChange={handleCreateDialogOpenChange}
        onCreated={reloadCurrentTemplates}
        editingPrompt={editingPrompt}
      />

      <PromptPreviewDialog
        open={previewOpen}
        promptId={selectedPrompt?.id ?? selectedTemplate?.id ?? null}
        onOpenChange={setPreviewOpen}
        title={selectedPrompt?.name ?? selectedTemplate?.title ?? ""}
        type={selectedPrompt?.category ?? selectedTemplate?.category ?? ""}
        author={selectedPrompt ? getPromptAuthorName(selectedPrompt, selectedTemplate?.author) : selectedTemplate?.author}
        updatedAt={selectedPrompt?.updatedAt ?? selectedTemplate?.updatedAt ?? ""}
        description={selectedPrompt?.description ?? selectedTemplate?.summary ?? ""}
      />
    </section>
  );
}