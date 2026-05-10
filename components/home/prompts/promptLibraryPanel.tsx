"use client";

import { Check, Filter, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { PromptTemplateCard } from "@/components/home/prompts/promptTemplateCard";
import { CreatePromptDialog } from "@/components/home/prompts/createPromptDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fetchPromptCategories, fetchPrompts } from "@/lib/api/prompt";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { PromptCategory, PromptTemplateListItem } from "@/types/prompt";
import type { PromptTemplatePreview } from "@/types/site";

interface PromptLibraryPanelProps {
  searchPlaceholder: string;
  primaryActionLabel: string;
  featuredLabel: string;
  templateActionLabel: string;
}

const ALL_CATEGORY: PromptCategory = { id: 0, name: "全部" };

function toTemplatePreview(item: PromptTemplateListItem): PromptTemplatePreview {
  return {
    title: item.name,
    summary: item.description,
    author: `用户${item.userId}`,
    category: item.category ?? "",
    categoryId: item.categoryId,
    usageCount: String(item.versionCount),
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
  const tabBarRef = useRef<HTMLDivElement>(null);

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
      appMessage.error("加载分类失败，请稍后重试");
      setError("加载分类失败");
    }
  }, []);

  const loadTemplates = useCallback(async (categoryId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchPrompts({
        categoryId: categoryId === 0 ? undefined : categoryId,
      });
      const items = response.data.items ?? [];
      setTemplates(items.map(toTemplatePreview));
    } catch {
      appMessage.error("加载提示词失败，请稍后重试");
      setError("加载提示词失败");
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadTemplates(activeCategoryId);
  }, [activeCategoryId, loadTemplates]);

  useEffect(() => {
    scrollActiveTabIntoView();
  }, [scrollActiveTabIntoView]);

  const activeCategoryLabel = useMemo(
    () => categories.find((c) => c.id === activeCategoryId)?.name ?? "全部",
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
                onClick={() => setActiveCategoryId(category.id)}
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
                        setActiveCategoryId(category.id);
                        setFilterOpen(false);
                      }}
                    >
                      <span className="flex-1 truncate">{category.name}</span>
                      {category.id === activeCategoryId && <Check className="size-3 shrink-0" />}
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
              <Button size="sm" className="h-8 rounded-md bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-700" onClick={() => setCreateDialogOpen(true)}>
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
            <p className="py-12 text-center text-xs text-slate-400">加载中...</p>
          )}
          {error && !loading && (
            <p className="py-12 text-center text-xs text-rose-500">{error}</p>
          )}
          {!loading && !error && templates.length === 0 && (
            <p className="py-12 text-center text-xs text-slate-400">暂无提示词</p>
          )}
          {!loading && !error && templates.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {templates.map((template) => (
                <PromptTemplateCard
                  key={template.title}
                  template={template}
                  actionLabel={templateActionLabel}
                  featuredLabel={featuredLabel}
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
        onOpenChange={setCreateDialogOpen}
        onCreated={() => loadTemplates(activeCategoryId)}
      />
    </section>
  );
}