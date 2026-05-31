"use client";

import { Bookmark, ChevronDown, Info, Loader2, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { PromptPreviewDialog } from "@/components/home/prompts/promptPreviewDialog";
import { Input } from "@/components/ui/input";
import { fetchAllPromptFavorites, fetchPromptDetail, unfavoritePrompt } from "@/lib/api/prompt";
import { FAVORITE_PROMPT_SELECTOR_TEXT, MORE_PROMPT_DIALOG_LIMITS } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { PromptAuthor, PromptFavoriteItem, PromptTemplate, PromptTemplateListItem } from "@/types/prompt";

interface FavoritePromptSelectorProps {
  categoryId: number | null;
  selectedPromptId: number | null;
  selectedPrompt?: PromptTemplateListItem | null;
  triggerClassName?: string;
  onSelectPrompt: (prompt: PromptTemplateListItem) => void;
  onFavoritesLoaded?: (favorites: PromptFavoriteItem[]) => void;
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

function resolvePromptAuthorName(source?: PromptAuthorSource | null) {
  if (!source) return FAVORITE_PROMPT_SELECTOR_TEXT.authorFallbackPrefix;

  return (
    firstNonEmpty(source.authorName, source.nickname, source.username, source.userName) ??
    getPromptAuthorValueName(source.author) ??
    getPromptAuthorValueName(source.user) ??
    `${FAVORITE_PROMPT_SELECTOR_TEXT.authorFallbackPrefix}${source.userId ?? ""}`
  );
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

export function FavoritePromptSelector({
  categoryId,
  selectedPromptId,
  selectedPrompt,
  triggerClassName,
  onSelectPrompt,
  onFavoritesLoaded,
}: FavoritePromptSelectorProps) {
  const [favorites, setFavorites] = useState<PromptFavoriteItem[]>([]);
  const favoritesRef = useRef<PromptFavoriteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectingId, setSelectingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDetail, setPreviewDetail] = useState<PromptTemplate | null>(null);
  const [previewFavorite, setPreviewFavorite] = useState<PromptFavoriteItem | null>(null);
  const [favoritePendingId, setFavoritePendingId] = useState<number | null>(null);
  const [favoriteDetails, setFavoriteDetails] = useState<Record<number, PromptTemplate>>({});
  const onFavoritesLoadedRef = useRef(onFavoritesLoaded);

  useEffect(() => {
    onFavoritesLoadedRef.current = onFavoritesLoaded;
  }, [onFavoritesLoaded]);

  useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;

      setLoading(true);
      setError(null);
      fetchAllPromptFavorites({ pageSize: MORE_PROMPT_DIALOG_LIMITS.favoritePageSize })
        .then((response) => {
          if (cancelled) return;

          const items = response.data.items ?? [];
          const categoryItems = categoryId === null ? items : items.filter((item) => item.categoryId === categoryId);
          favoritesRef.current = categoryItems;
          setFavorites(categoryItems);
          onFavoritesLoadedRef.current?.(categoryItems);
        })
        .catch(() => {
          if (cancelled) return;

          setFavorites([]);
          favoritesRef.current = [];
          setError(FAVORITE_PROMPT_SELECTOR_TEXT.loadFailed);
          appMessage.error(FAVORITE_PROMPT_SELECTOR_TEXT.loadFailed);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  const selectedPromptFavorite = useMemo<PromptFavoriteItem | null>(() => {
    if (!selectedPrompt || selectedPrompt.id !== selectedPromptId) return null;
    if (categoryId !== null && selectedPrompt.categoryId !== categoryId) return null;

    return {
      id: selectedPrompt.id,
      name: selectedPrompt.name,
      categoryId: selectedPrompt.categoryId,
      categoryName: selectedPrompt.category,
      userId: selectedPrompt.userId,
      author: selectedPrompt.author,
      user: selectedPrompt.user,
      username: selectedPrompt.username,
      userName: selectedPrompt.userName,
      nickname: selectedPrompt.nickname,
      authorName: selectedPrompt.authorName,
      favoritedAt: selectedPrompt.updatedAt || selectedPrompt.createdAt,
    };
  }, [categoryId, selectedPrompt, selectedPromptId]);

  const visibleFavorites = useMemo(() => {
    if (!selectedPromptFavorite || favorites.some((favorite) => favorite.id === selectedPromptFavorite.id)) {
      return favorites;
    }

    return [selectedPromptFavorite, ...favorites];
  }, [favorites, selectedPromptFavorite]);

  const selectedFavorite = useMemo(
    () => visibleFavorites.find((favorite) => favorite.id === selectedPromptId),
    [visibleFavorites, selectedPromptId],
  );

  const filteredFavorites = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    if (!normalizedKeyword) return visibleFavorites;

    return visibleFavorites.filter((favorite) => favorite.name.toLowerCase().includes(normalizedKeyword));
  }, [visibleFavorites, keyword]);

  useEffect(() => {
    if (!dialogOpen || loading || error) return;

    const missingDetailFavorites = visibleFavorites.filter((favorite) => !favoriteDetails[favorite.id]);
    if (missingDetailFavorites.length === 0) return;

    let cancelled = false;

    Promise.allSettled(missingDetailFavorites.map((favorite) => fetchPromptDetail(favorite.id))).then((results) => {
      if (cancelled) return;

      const nextDetails: Record<number, PromptTemplate> = {};
      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          nextDetails[missingDetailFavorites[index].id] = result.value.data;
        }
      });

      if (Object.keys(nextDetails).length > 0) {
        setFavoriteDetails((current) => ({ ...current, ...nextDetails }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [dialogOpen, error, favoriteDetails, loading, visibleFavorites]);

  const handleSelect = async (promptTemplateId: number) => {
    if (!Number.isFinite(promptTemplateId)) return;

    const favorite = visibleFavorites.find((item) => item.id === promptTemplateId);
    if (!favorite) return;

    setSelectingId(promptTemplateId);
    try {
      const detailResponse = await fetchPromptDetail(promptTemplateId);
      setFavoriteDetails((current) => ({ ...current, [promptTemplateId]: detailResponse.data }));
      onSelectPrompt(toPromptListItem(favorite, detailResponse.data));
      setDialogOpen(false);
      setKeyword("");
    } catch {
      appMessage.error(FAVORITE_PROMPT_SELECTOR_TEXT.detailLoadFailed);
    } finally {
      setSelectingId(null);
    }
  };

  const handleOpenPreview = async (favorite: PromptFavoriteItem) => {
    setPreviewFavorite(favorite);
    setPreviewDetail(null);
    setPreviewOpen(true);

    try {
      const detailResponse = await fetchPromptDetail(favorite.id);
      setPreviewDetail(detailResponse.data);
      setFavoriteDetails((current) => ({ ...current, [favorite.id]: detailResponse.data }));
    } catch {
      appMessage.error(FAVORITE_PROMPT_SELECTOR_TEXT.detailLoadFailed);
    }
  };

  const handleFavoriteChange = (promptId: number, favorited: boolean) => {
    if (favorited) return;

    const nextFavorites = favoritesRef.current.filter((favorite) => favorite.id !== promptId);
    favoritesRef.current = nextFavorites;
    setFavorites(nextFavorites);
    setPreviewOpen(false);
    setPreviewFavorite(null);
    setPreviewDetail(null);
    setFavoriteDetails((current) => {
      const nextDetails = { ...current };
      delete nextDetails[promptId];
      return nextDetails;
    });
    onFavoritesLoadedRef.current?.(nextFavorites);
  };

  const handleUnfavorite = async (promptTemplateId: number) => {
    setFavoritePendingId(promptTemplateId);
    try {
      await unfavoritePrompt(promptTemplateId);
      handleFavoriteChange(promptTemplateId, false);
      appMessage.success(FAVORITE_PROMPT_SELECTOR_TEXT.unfavoriteSuccess);
    } catch {
      appMessage.error(FAVORITE_PROMPT_SELECTOR_TEXT.favoriteFailed);
    } finally {
      setFavoritePendingId(null);
    }
  };

  const placeholder = loading
    ? FAVORITE_PROMPT_SELECTOR_TEXT.loading
    : error ?? FAVORITE_PROMPT_SELECTOR_TEXT.placeholder;
  const triggerLabel = selectedFavorite?.name
    ?? (selectedPrompt?.id === selectedPromptId ? selectedPrompt.name : null)
    ?? (visibleFavorites.length === 0 && !loading ? FAVORITE_PROMPT_SELECTOR_TEXT.empty : placeholder);

  return (
    <>
      <button
        type="button"
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-white px-3 py-2 text-left text-sm text-slate-700 transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/40 focus-visible:border-emerald-300 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-emerald-500/10",
          triggerClassName,
        )}
        disabled={selectingId !== null}
        onClick={() => setDialogOpen(true)}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Bookmark className="size-4 shrink-0 text-emerald-500" />
          <span className={cn("min-w-0 truncate", !selectedFavorite && !(selectedPrompt?.id === selectedPromptId) && "text-muted-foreground")}>
            {triggerLabel}
          </span>
        </span>
        {selectingId !== null || loading ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-slate-400" />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-slate-400" />
        )}
      </button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="grid h-[76dvh] max-h-[76dvh] w-[calc(100vw-1.5rem)] grid-rows-[auto_auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-[22px] border border-emerald-100/80 bg-[#f6fffb] p-0 shadow-[0_24px_70px_rgba(45,120,98,0.22)] dark:border-white/10 dark:bg-card sm:!max-w-[620px]">
          <div className="border-b border-emerald-100/80 bg-white/90 px-5 py-4 dark:border-white/10 dark:bg-card/80">
            <DialogTitle className="text-base font-semibold text-slate-900 dark:text-foreground">
              {FAVORITE_PROMPT_SELECTOR_TEXT.dialogTitle}
            </DialogTitle>
            <p className="mt-1 text-xs text-slate-500 dark:text-muted-foreground">
              {FAVORITE_PROMPT_SELECTOR_TEXT.dialogDescription}
            </p>
          </div>

          <div className="border-b border-emerald-100/70 bg-[#f6fffb] px-5 py-3 dark:border-white/10 dark:bg-background/20">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder={FAVORITE_PROMPT_SELECTOR_TEXT.searchPlaceholder}
                className="h-10 rounded-xl border-emerald-100 bg-white pl-9 text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
              />
            </div>
          </div>

          <div className="min-h-0 overflow-y-auto p-5 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
            {loading ? (
              <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed border-emerald-100 bg-white/70 text-sm text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
                <Loader2 className="mr-2 size-4 animate-spin" />
                {FAVORITE_PROMPT_SELECTOR_TEXT.loading}
              </div>
            ) : null}

            {!loading && error ? (
              <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed border-rose-100 bg-white/70 text-sm text-rose-500 dark:border-rose-500/20 dark:bg-white/5 dark:text-rose-300">
                {error}
              </div>
            ) : null}

            {!loading && !error && filteredFavorites.length === 0 ? (
              <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed border-emerald-100 bg-white/70 text-sm text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
                {keyword.trim() ? FAVORITE_PROMPT_SELECTOR_TEXT.searchEmpty : FAVORITE_PROMPT_SELECTOR_TEXT.empty}
              </div>
            ) : null}

            {!loading && !error && filteredFavorites.length > 0 ? (
              <div className="grid gap-3">
                {filteredFavorites.map((favorite) => {
                  const selected = favorite.id === selectedPromptId;
                  const pending = selectingId === favorite.id;
                  const favoriteDetail = favoriteDetails[favorite.id];
                  const authorName = resolvePromptAuthorName(favoriteDetail ?? favorite);

                  return (
                    <div
                      key={favorite.id}
                      className={cn(
                        "group grid min-h-16 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-white px-3 py-3 text-left shadow-[0_6px_18px_rgba(45,120,98,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_12px_28px_rgba(45,120,98,0.12)] dark:bg-card/80",
                        selected
                          ? "border-emerald-300 ring-2 ring-emerald-500/15 dark:border-emerald-500/50"
                          : "border-emerald-100/80 dark:border-white/10",
                      )}
                    >
                      <button
                        type="button"
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-3 text-xs font-medium text-emerald-700 transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-100 active:scale-[0.97] dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                        onClick={() => void handleOpenPreview(favorite)}
                      >
                        <Info className="size-3.5" />
                        {FAVORITE_PROMPT_SELECTOR_TEXT.detailAction}
                      </button>
                      <button
                        type="button"
                        className="min-w-0 rounded-xl px-1 py-1 text-left transition-all duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={pending || selectingId !== null || favoritePendingId !== null}
                        onClick={() => void handleSelect(favorite.id)}
                      >
                        <span className="block truncate text-sm font-semibold text-slate-800 dark:text-foreground">
                          {favorite.name}
                        </span>
                        <span className="mt-1 block truncate text-xs text-slate-500 dark:text-muted-foreground">
                          {FAVORITE_PROMPT_SELECTOR_TEXT.authorLabel}：{authorName}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 text-xs font-medium text-amber-700 transition-all duration-200 hover:bg-amber-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                        disabled={favoritePendingId === favorite.id || selectingId !== null}
                        onClick={() => void handleUnfavorite(favorite.id)}
                      >
                        {favoritePendingId === favorite.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Bookmark className="size-3.5 fill-current" />
                        )}
                        {FAVORITE_PROMPT_SELECTOR_TEXT.unfavoriteAction}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <PromptPreviewDialog
        open={previewOpen}
        promptId={previewFavorite?.id ?? null}
        onOpenChange={setPreviewOpen}
        title={previewDetail?.name ?? previewFavorite?.name ?? ""}
        type={previewDetail?.category ?? ""}
        author={previewDetail?.authorName ?? previewDetail?.nickname ?? previewDetail?.username ?? previewDetail?.userName ?? ""}
        updatedAt={previewDetail?.updatedAt ?? ""}
        description={previewDetail?.description ?? ""}
        onFavoriteChange={handleFavoriteChange}
      />
    </>
  );
}