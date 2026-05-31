"use client";

import { Bookmark, Check, Loader2, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  favoritePrompt,
  fetchAllPromptFavorites,
  fetchPromptDetail,
  fetchPrompts,
  unfavoritePrompt,
} from "@/lib/api/prompt";
import { MORE_PROMPT_DIALOG_LIMITS, MORE_PROMPT_DIALOG_TEXT } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { PromptFavoriteItem, PromptTemplate, PromptTemplateListItem } from "@/types/prompt";

type MorePromptDialogTab = "all" | "favorites";

interface MorePromptDialogProps {
  open: boolean;
  categoryId: number | null;
  selectedPromptId: number | null;
  onOpenChange: (open: boolean) => void;
  onSelectPrompt: (prompt: PromptTemplateListItem) => void;
  onFavoriteChange?: (promptId: number, favorited: boolean) => void;
}

function toPromptListItem(favorite: PromptFavoriteItem, detail: PromptTemplate): PromptTemplateListItem {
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

export function MorePromptDialog({
  open,
  categoryId,
  selectedPromptId,
  onOpenChange,
  onSelectPrompt,
  onFavoriteChange,
}: MorePromptDialogProps) {
  const [prompts, setPrompts] = useState<PromptTemplateListItem[]>([]);
  const [favoriteItems, setFavoriteItems] = useState<PromptFavoriteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [activeTab, setActiveTab] = useState<MorePromptDialogTab>("all");
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(() => new Set());
  const [favoritePendingId, setFavoritePendingId] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;

      fetchAllPromptFavorites({ pageSize: MORE_PROMPT_DIALOG_LIMITS.favoritePageSize })
        .then((response) => {
          if (cancelled) return;
          setFavoriteIds(new Set((response.data.items ?? []).map((item) => item.id)));
        })
        .catch(() => {
          if (!cancelled) setFavoriteIds(new Set());
        });
    });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;

      setKeyword("");
      setError(null);
      setPage(1);
      setActiveTab("all");
    });

    return () => {
      cancelled = true;
    };
  }, [open, categoryId]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;

      setError(null);

      if (categoryId === null) {
        setPrompts([]);
        setFavoriteItems([]);
        setTotal(0);
        return;
      }

      setLoading(true);
      if (activeTab === "favorites") {
        fetchAllPromptFavorites({ pageSize: MORE_PROMPT_DIALOG_LIMITS.favoritePageSize })
          .then((response) => {
            if (cancelled) return;

            const categoryItems = (response.data.items ?? []).filter((prompt) => prompt.categoryId === categoryId);
            const pageStart = (page - 1) * MORE_PROMPT_DIALOG_LIMITS.pageSize;
            const items = categoryItems.slice(pageStart, pageStart + MORE_PROMPT_DIALOG_LIMITS.pageSize);
            setFavoriteItems(items);
            setPrompts([]);
            setFavoriteIds((current) => {
              const nextIds = new Set(current);
              response.data.items.forEach((item) => nextIds.add(item.id));
              return nextIds;
            });
            setTotal(categoryItems.length);
          })
          .catch(() => {
            if (cancelled) return;

            setPrompts([]);
            setFavoriteItems([]);
            setTotal(0);
            setError(MORE_PROMPT_DIALOG_TEXT.favoriteLoadFailed);
            appMessage.error(MORE_PROMPT_DIALOG_TEXT.favoriteLoadFailed);
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
        return;
      }

      fetchPrompts({
        categoryId,
        page,
        pageSize: MORE_PROMPT_DIALOG_LIMITS.pageSize,
      })
        .then((response) => {
          if (cancelled) return;

          const items = (response.data.items ?? []).filter((prompt) => prompt.categoryId === categoryId);
          setPrompts(items);
          setFavoriteItems([]);
          setTotal(response.data.total ?? items.length);
        })
        .catch(() => {
          if (cancelled) return;

          setPrompts([]);
          setFavoriteItems([]);
          setTotal(0);
          setError(MORE_PROMPT_DIALOG_TEXT.loadFailed);
          appMessage.error(MORE_PROMPT_DIALOG_TEXT.loadFailed);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [activeTab, categoryId, open, page]);

  const filteredPromptCards = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    const sourceItems = activeTab === "favorites" ? favoriteItems : prompts;
    if (!normalizedKeyword) return sourceItems;

    return sourceItems.filter((prompt) => {
      const promptDescription = "description" in prompt ? prompt.description : "";
      const promptUsageGuide = "usageGuide" in prompt ? prompt.usageGuide : "";
      return (
        prompt.name.toLowerCase().includes(normalizedKeyword) ||
        (promptDescription ?? "").toLowerCase().includes(normalizedKeyword) ||
        (promptUsageGuide ?? "").toLowerCase().includes(normalizedKeyword)
      );
    });
  }, [activeTab, favoriteItems, keyword, prompts]);

  const totalPages = Math.max(1, Math.ceil(total / MORE_PROMPT_DIALOG_LIMITS.pageSize));
  const canGoPrevious = page > 1 && !loading;
  const canGoNext = page < totalPages && !loading;

  const handleSelect = async (prompt: PromptTemplateListItem | PromptFavoriteItem) => {
    if (activeTab === "favorites") {
      try {
        const detailResponse = await fetchPromptDetail(prompt.id);
        onSelectPrompt(toPromptListItem(prompt as PromptFavoriteItem, detailResponse.data));
        onOpenChange(false);
      } catch {
        appMessage.error(MORE_PROMPT_DIALOG_TEXT.favoriteLoadFailed);
      }
      return;
    }

    onSelectPrompt(prompt as PromptTemplateListItem);
    onOpenChange(false);
  };

  const handleFavoriteToggle = async (promptTemplateId: number, favorited: boolean) => {
    setFavoritePendingId(promptTemplateId);
    try {
      if (favorited) {
        await unfavoritePrompt(promptTemplateId);
        setFavoriteIds((current) => {
          const nextIds = new Set(current);
          nextIds.delete(promptTemplateId);
          return nextIds;
        });
        onFavoriteChange?.(promptTemplateId, false);
        if (activeTab === "favorites") {
          setFavoriteItems((current) => current.filter((item) => item.id !== promptTemplateId));
          setTotal((current) => Math.max(0, current - 1));
          appMessage.success(MORE_PROMPT_DIALOG_TEXT.favoriteRemovedHint);
        } else {
          appMessage.success(MORE_PROMPT_DIALOG_TEXT.unfavoriteSuccess);
        }
        return;
      }

      const response = await favoritePrompt(promptTemplateId);
      setFavoriteIds((current) => {
        const nextIds = new Set(current);
        nextIds.add(promptTemplateId);
        return nextIds;
      });
      if (activeTab === "favorites") {
        setFavoriteItems((current) => {
          if (current.some((item) => item.id === response.data.id)) return current;
          return [response.data, ...current];
        });
      }
      onFavoriteChange?.(promptTemplateId, true);
      appMessage.success(MORE_PROMPT_DIALOG_TEXT.favoriteSuccess);
    } catch {
      appMessage.error(MORE_PROMPT_DIALOG_TEXT.favoriteFailed);
    } finally {
      setFavoritePendingId(null);
    }
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value as MorePromptDialogTab);
    setKeyword("");
    setError(null);
    setPage(1);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid h-[86dvh] max-h-[86dvh] w-[calc(100vw-1.5rem)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-[22px] border border-emerald-100/80 bg-[#f6fffb] p-0 shadow-[0_24px_70px_rgba(45,120,98,0.22)] dark:border-white/10 dark:bg-card sm:!max-w-[860px]">
        <div className="border-b border-emerald-100/80 bg-white/90 px-5 py-4 dark:border-white/10 dark:bg-card/80">
          <DialogTitle className="text-base font-semibold text-slate-900 dark:text-foreground">
            {MORE_PROMPT_DIALOG_TEXT.title}
          </DialogTitle>
          <p className="mt-1 text-xs text-slate-500 dark:text-muted-foreground">
            {MORE_PROMPT_DIALOG_TEXT.description}
          </p>
        </div>

        <div className="border-b border-emerald-100/70 bg-[#f6fffb] px-5 py-3 dark:border-white/10 dark:bg-background/20">
          <Tabs value={activeTab} onValueChange={handleTabChange} className="mb-3 gap-0">
            <TabsList className="h-9 rounded-xl bg-white p-1 shadow-sm dark:bg-white/5">
              <TabsTrigger value="all" className="rounded-lg px-4 text-xs data-active:bg-emerald-50 data-active:text-emerald-700 dark:data-active:bg-emerald-500/10 dark:data-active:text-emerald-300">
                {MORE_PROMPT_DIALOG_TEXT.tabs.all}
              </TabsTrigger>
              <TabsTrigger value="favorites" className="rounded-lg px-4 text-xs data-active:bg-emerald-50 data-active:text-emerald-700 dark:data-active:bg-emerald-500/10 dark:data-active:text-emerald-300">
                {MORE_PROMPT_DIALOG_TEXT.tabs.favorites}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={MORE_PROMPT_DIALOG_TEXT.searchPlaceholder}
              className="h-10 rounded-xl border-emerald-100 bg-white pl-9 text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
            />
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto p-5 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-32 rounded-2xl" />
              ))}
            </div>
          ) : null}

          {!loading && error ? (
            <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed border-rose-100 bg-white/70 text-sm text-rose-500 dark:border-rose-500/20 dark:bg-white/5 dark:text-rose-300">
              {error}
            </div>
          ) : null}

          {!loading && !error && filteredPromptCards.length === 0 ? (
            <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed border-emerald-100 bg-white/70 text-sm text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
              {keyword.trim()
                ? MORE_PROMPT_DIALOG_TEXT.searchEmpty
                : activeTab === "favorites"
                  ? MORE_PROMPT_DIALOG_TEXT.favoriteEmpty
                  : MORE_PROMPT_DIALOG_TEXT.empty}
            </div>
          ) : null}

          {!loading && !error && filteredPromptCards.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredPromptCards.map((prompt) => {
                const selected = selectedPromptId === prompt.id;
                const favorited = activeTab === "favorites" || favoriteIds.has(prompt.id);
                const pendingFavorite = favoritePendingId === prompt.id;
                const categoryName = "category" in prompt
                  ? prompt.category
                  : prompt.categoryName;
                const usageGuide = "usageGuide" in prompt
                  ? prompt.usageGuide?.trim() || prompt.description?.trim() || MORE_PROMPT_DIALOG_TEXT.noUsageGuide
                  : MORE_PROMPT_DIALOG_TEXT.noUsageGuide;

                return (
                  <div
                    key={prompt.id}
                    className={cn(
                      "group relative flex min-h-32 flex-col rounded-2xl border bg-white p-4 text-left shadow-[0_6px_18px_rgba(45,120,98,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_12px_28px_rgba(45,120,98,0.12)] dark:bg-card/80",
                      selected
                        ? "border-emerald-300 ring-2 ring-emerald-500/15 dark:border-emerald-500/50"
                        : "border-emerald-100/80 dark:border-white/10",
                    )}
                  >
                    <button
                      type="button"
                      className="flex flex-1 flex-col text-left active:scale-[0.99]"
                      onClick={() => void handleSelect(prompt)}
                    >
                      <span className="flex items-start justify-between gap-3 pr-8">
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            {"isApproved" in prompt && prompt.isApproved ? <Sparkles className="size-3.5 shrink-0 text-rose-400" /> : null}
                            <span className="line-clamp-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                              {prompt.name}
                            </span>
                          </span>
                          <span className="mt-1 block text-xs text-slate-400 dark:text-muted-foreground">
                            {categoryName ?? MORE_PROMPT_DIALOG_TEXT.emptyCategory}
                          </span>
                        </span>
                        {selected ? <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : null}
                      </span>
                      <span className="mt-3 line-clamp-3 flex-1 text-xs leading-5 text-slate-500 dark:text-muted-foreground">
                        {usageGuide}
                      </span>
                      <span className="mt-3 text-xs font-medium text-emerald-600 opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:text-emerald-300">
                        {MORE_PROMPT_DIALOG_TEXT.selectAction}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "absolute right-3 top-3 inline-flex size-8 items-center justify-center rounded-full border transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60",
                        favorited
                          ? "border-emerald-100 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "border-emerald-100 bg-white text-slate-300 hover:border-emerald-200 hover:text-emerald-500 dark:border-white/10 dark:bg-card dark:hover:text-emerald-300",
                      )}
                      disabled={pendingFavorite}
                      aria-label={favorited ? MORE_PROMPT_DIALOG_TEXT.favoriteActiveAction : MORE_PROMPT_DIALOG_TEXT.favoriteAction}
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleFavoriteToggle(prompt.id, favorited);
                      }}
                    >
                      {pendingFavorite ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Bookmark className={cn("size-4", favorited && "fill-current")} />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-emerald-100/70 bg-white/90 px-5 py-3 dark:border-white/10 dark:bg-card/80">
          <span className="text-xs text-slate-500 dark:text-muted-foreground">
            {MORE_PROMPT_DIALOG_TEXT.pageInfo(page, totalPages, total)}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-lg border-emerald-100 bg-white px-3 text-xs text-emerald-700 hover:bg-emerald-50 disabled:text-slate-400 dark:border-white/10 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              disabled={!canGoPrevious}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              {MORE_PROMPT_DIALOG_TEXT.previousPageAction}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-lg border-emerald-100 bg-white px-3 text-xs text-emerald-700 hover:bg-emerald-50 disabled:text-slate-400 dark:border-white/10 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              disabled={!canGoNext}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              {MORE_PROMPT_DIALOG_TEXT.nextPageAction}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}