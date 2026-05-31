"use client";

import { Bookmark, CalendarClock, Loader2, UserRound } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  favoritePrompt,
  fetchAllPromptFavorites,
  unfavoritePrompt,
} from "@/lib/api/prompt";
import { MORE_PROMPT_DIALOG_LIMITS } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";

const PREVIEW_DIALOG_TEXT = {
  title: "提示词详情",
  typeLabel: "提示词类型",
  authorLabel: "作者",
  updatedAtLabel: "更新时间",
  descriptionLabel: "简介",
  emptyDescription: "暂未填写提示词介绍。",
  invalidUpdatedAt: "暂无更新时间",
  emptyType: "暂无类型",
  emptyAuthor: "暂无作者",
  favoriteAction: "收藏",
  favoritedAction: "已收藏",
  favoriteSuccess: "已收藏提示词",
  unfavoriteSuccess: "已取消收藏",
  favoriteFailed: "收藏操作失败，请稍后重试",
  favoriteStatusFailed: "加载收藏状态失败",
};

interface PromptPreviewDialogProps {
  open: boolean;
  promptId?: number | null;
  onOpenChange: (open: boolean) => void;
  onFavoriteChange?: (promptId: number, favorited: boolean) => void;
  title?: string | null;
  type?: string | null;
  author?: string | null;
  updatedAt?: string | null;
  description?: string | null;
}

function formatPreviewUpdatedAt(value?: string | null) {
  if (!value) return PREVIEW_DIALOG_TEXT.invalidUpdatedAt;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return PREVIEW_DIALOG_TEXT.invalidUpdatedAt;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)]\((https?:\/\/[^\s)]+)\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2]) {
      nodes.push(<strong key={match.index}>{match[2]}</strong>);
    } else if (match[3]) {
      nodes.push(<em key={match.index}>{match[3]}</em>);
    } else if (match[4]) {
      nodes.push(<code key={match.index} className="rounded bg-emerald-50 px-1 py-0.5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{match[4]}</code>);
    } else if (match[5] && match[6]) {
      nodes.push(
        <a key={match.index} href={match[6]} target="_blank" rel="noreferrer" className="text-emerald-600 underline underline-offset-4 dark:text-emerald-300">
          {match[5]}
        </a>,
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderMarkdown(markdown?: string | null) {
  const normalized = markdown?.trim() || PREVIEW_DIALOG_TEXT.emptyDescription;
  return normalized.split("\n").map((line, index) => {
    const trimmed = line.trim();

    if (!trimmed) {
      return <div key={index} className="h-3" />;
    }

    if (trimmed.startsWith("### ")) {
      return <h4 key={index} className="pt-2 text-sm font-bold text-slate-900 dark:text-foreground">{renderInlineMarkdown(trimmed.slice(4))}</h4>;
    }

    if (trimmed.startsWith("## ")) {
      return <h3 key={index} className="pt-3 text-base font-bold text-slate-900 dark:text-foreground">{renderInlineMarkdown(trimmed.slice(3))}</h3>;
    }

    if (trimmed.startsWith("# ")) {
      return <h2 key={index} className="pt-3 text-lg font-bold text-slate-900 dark:text-foreground">{renderInlineMarkdown(trimmed.slice(2))}</h2>;
    }

    if (trimmed.startsWith("> ")) {
      return <blockquote key={index} className="border-l-2 border-emerald-300 pl-3 text-slate-500 dark:border-emerald-500/50 dark:text-muted-foreground">{renderInlineMarkdown(trimmed.slice(2))}</blockquote>;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      return <p key={index} className="pl-4 before:mr-2 before:content-['•']">{renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ""))}</p>;
    }

    return <p key={index}>{renderInlineMarkdown(trimmed)}</p>;
  });
}

export function PromptPreviewDialog({
  open,
  promptId,
  onOpenChange,
  onFavoriteChange,
  title,
  type,
  author,
  updatedAt,
  description,
}: PromptPreviewDialogProps) {
  const [favorited, setFavorited] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [favoritePending, setFavoritePending] = useState(false);
  const formattedUpdatedAt = formatPreviewUpdatedAt(updatedAt);
  const displayTitle = title?.trim() || PREVIEW_DIALOG_TEXT.title;
  const displayType = type?.trim() || PREVIEW_DIALOG_TEXT.emptyType;
  const displayAuthor = author?.trim() || PREVIEW_DIALOG_TEXT.emptyAuthor;

  useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;

      if (!open || !promptId) {
        setFavorited(false);
        setFavoriteLoading(false);
        return;
      }

      setFavoriteLoading(true);
      fetchAllPromptFavorites({ pageSize: MORE_PROMPT_DIALOG_LIMITS.favoritePageSize })
        .then((response) => {
          if (cancelled) return;
          setFavorited((response.data.items ?? []).some((item) => item.id === promptId));
        })
        .catch(() => {
          if (cancelled) return;
          setFavorited(false);
          appMessage.error(PREVIEW_DIALOG_TEXT.favoriteStatusFailed);
        })
        .finally(() => {
          if (!cancelled) setFavoriteLoading(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [open, promptId]);

  const handleFavoriteToggle = async () => {
    if (!promptId || favoriteLoading || favoritePending) return;

    setFavoritePending(true);
    try {
      if (favorited) {
        await unfavoritePrompt(promptId);
        setFavorited(false);
        onFavoriteChange?.(promptId, false);
        appMessage.success(PREVIEW_DIALOG_TEXT.unfavoriteSuccess);
        return;
      }

      await favoritePrompt(promptId);
      setFavorited(true);
      onFavoriteChange?.(promptId, true);
      appMessage.success(PREVIEW_DIALOG_TEXT.favoriteSuccess);
    } catch {
      appMessage.error(PREVIEW_DIALOG_TEXT.favoriteFailed);
    } finally {
      setFavoritePending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[90dvh] w-[calc(100vw-1rem)] gap-0 overflow-hidden rounded-[18px] border border-emerald-100/80 bg-white p-0 shadow-[0_24px_70px_rgba(15,23,42,0.24)] dark:border-white/10 dark:bg-card sm:!max-w-[1180px] sm:rounded-[18px]">
        <div className="space-y-6 overflow-y-auto px-6 py-6 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] dark:bg-card sm:px-9 sm:py-8 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent">
          <div className="space-y-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-2">
                <DialogTitle className="line-clamp-2 text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-300">
                  {displayTitle}
                </DialogTitle>
                <p className="text-sm leading-relaxed text-slate-500 dark:text-muted-foreground">
                  {PREVIEW_DIALOG_TEXT.typeLabel}：{displayType}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-stretch gap-4">
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl bg-emerald-50/70 px-4 py-4 shadow-[0_8px_20px_rgba(45,120,98,0.08)] dark:bg-emerald-500/10">
              <div className="min-w-0">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                  <UserRound className="size-3.5" />
                  {PREVIEW_DIALOG_TEXT.authorLabel}
                </div>
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-foreground">{displayAuthor}</p>
              </div>
              {promptId ? (
                <Button
                  type="button"
                  variant={favorited ? "secondary" : "outline"}
                  size="sm"
                  className={cn(
                    "shrink-0 rounded-full px-4 text-sm transition-all duration-200 active:scale-[0.97]",
                    favorited
                      ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                      : "border-amber-200 bg-white text-amber-700 hover:border-amber-300 hover:bg-amber-50 dark:border-amber-500/30 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-amber-500/10",
                  )}
                  disabled={favoriteLoading || favoritePending}
                  onClick={handleFavoriteToggle}
                >
                  {favoriteLoading || favoritePending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Bookmark className={cn("size-4", favorited && "fill-current")} />
                  )}
                  {favorited ? PREVIEW_DIALOG_TEXT.favoritedAction : PREVIEW_DIALOG_TEXT.favoriteAction}
                </Button>
              ) : null}
            </div>
            {/*
            <div className="min-w-24 rounded-xl bg-amber-50/70 px-4 py-4 shadow-[0_8px_20px_rgba(180,132,45,0.08)] dark:bg-amber-500/10">
              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                <Tag className="size-3.5" />
                {PREVIEW_DIALOG_TEXT.typeLabel}
              </div>
              <p className="truncate text-sm font-semibold text-amber-600 dark:text-amber-300">{type}</p>
            </div>
            */}
          </div>

          <section className="space-y-4 border-t border-emerald-100/80 pt-5 dark:border-white/10">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-foreground">
              <span className="h-7 w-1 rounded-full bg-emerald-500" />
              {PREVIEW_DIALOG_TEXT.descriptionLabel}
            </h3>
            <div className="max-h-[40.25rem] min-h-24 overflow-y-auto rounded-xl bg-white px-4 py-3 text-sm leading-7 text-slate-600 shadow-[0_4px_16px_rgba(15,23,42,0.04)] [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] dark:bg-white/5 dark:text-muted-foreground [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent">
              <div className="space-y-1.5">
                {renderMarkdown(description)}
              </div>
            </div>
          </section>

          <div className="flex justify-center border-t border-emerald-100/70 pt-5 text-xs text-slate-400 dark:border-white/10 dark:text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarClock className="size-3.5" />
              {PREVIEW_DIALOG_TEXT.updatedAtLabel}：{formattedUpdatedAt}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}