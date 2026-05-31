"use client";

import { Check, Loader2, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchPrompts } from "@/lib/api/prompt";
import {
  EDITOR_AI_CHAT_PANEL_LIMITS,
  EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT,
} from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { PromptCategory, PromptTemplateListItem } from "@/types/prompt";

const PROMPT_CATEGORY_VALUE_PREFIX = "prompt-category-";

interface EditorAiChatPromptDialogProps {
  open: boolean;
  categories: PromptCategory[];
  categoriesLoading?: boolean;
  selectedPrompt: PromptTemplateListItem | null;
  onOpenChange: (open: boolean) => void;
  onConfirmPrompt: (prompt: PromptTemplateListItem) => void;
}

function getCategoryValue(categoryId: number) {
  return `${PROMPT_CATEGORY_VALUE_PREFIX}${categoryId}`;
}

function getCategoryIdFromValue(value: string) {
  if (!value.startsWith(PROMPT_CATEGORY_VALUE_PREFIX)) return null;

  const categoryId = Number(value.slice(PROMPT_CATEGORY_VALUE_PREFIX.length));
  return Number.isFinite(categoryId) ? categoryId : null;
}

export function EditorAiChatPromptDialog({
  open,
  categories,
  categoriesLoading = false,
  selectedPrompt,
  onOpenChange,
  onConfirmPrompt,
}: EditorAiChatPromptDialogProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const [prompts, setPrompts] = useState<PromptTemplateListItem[]>([]);
  const [promptsLoading, setPromptsLoading] = useState(false);
  const [promptsError, setPromptsError] = useState<string | null>(null);
  const [draftPrompt, setDraftPrompt] = useState<PromptTemplateListItem | null>(null);

  const categoryValue = activeCategoryId === null ? "" : getCategoryValue(activeCategoryId);
  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === activeCategoryId) ?? null,
    [activeCategoryId, categories],
  );

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      const selectedCategoryId = selectedPrompt?.categoryId ?? null;
      const fallbackCategoryId = categories[0]?.id ?? null;
      const nextCategoryId = selectedCategoryId !== null && categories.some((category) => category.id === selectedCategoryId)
        ? selectedCategoryId
        : fallbackCategoryId;

      setActiveCategoryId(nextCategoryId);
      setDraftPrompt(selectedPrompt);
      setPrompts([]);
      setPromptsError(null);
    });

    return () => {
      cancelled = true;
    };
  }, [categories, open, selectedPrompt]);

  useEffect(() => {
    if (!open || activeCategoryId === null) return;

    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setPromptsLoading(true);
      setPromptsError(null);
      fetchPrompts({
        categoryId: activeCategoryId,
        page: 1,
        pageSize: EDITOR_AI_CHAT_PANEL_LIMITS.promptPageSize,
      })
        .then((response) => {
          if (cancelled) return;

          const items = (response.data.items ?? []).filter((prompt) => prompt.categoryId === activeCategoryId);
          setPrompts(items);
        })
        .catch(() => {
          if (cancelled) return;

          setPrompts([]);
          setPromptsError(EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.promptLoadFailed);
          appMessage.error(EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.promptLoadFailed);
        })
        .finally(() => {
          if (!cancelled) setPromptsLoading(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [activeCategoryId, open]);

  const handleCategoryChange = (value: string) => {
    setActiveCategoryId(getCategoryIdFromValue(value));
  };

  const handleConfirm = () => {
    if (!draftPrompt) {
      appMessage.info(EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.selectRequiredMessage);
      return;
    }

    onConfirmPrompt(draftPrompt);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="grid h-[78dvh] max-h-[680px] w-[min(860px,calc(100vw-1rem))] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-[22px] border border-emerald-100/80 bg-[#f6fffb] p-0 shadow-[0_24px_70px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-card sm:!max-w-none"
        showCloseButton={false}
      >
        <header className="flex min-w-0 items-start justify-between gap-4 border-b border-emerald-100/80 bg-white px-5 py-4 dark:border-white/10 dark:bg-card/90">
          <div className="min-w-0">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-foreground">
              <Sparkles className="size-4 text-emerald-500" />
              {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.title}
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs leading-5 text-slate-500 dark:text-muted-foreground">
              {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.description}
            </DialogDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-8 shrink-0 rounded-lg text-slate-400 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.97] dark:hover:bg-emerald-500/10"
            onClick={() => onOpenChange(false)}
          >
            <X className="size-4" />
            <span className="sr-only">{EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.closeAction}</span>
          </Button>
        </header>

        <div className="min-h-0 min-w-0 overflow-hidden bg-[#eef8f6] p-4 dark:bg-background/30">
          {categoriesLoading ? (
            <div className="flex h-full min-h-[320px] items-center justify-center gap-2 text-sm text-slate-500 dark:text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.loadingCategories}
            </div>
          ) : categories.length === 0 ? (
            <div className="flex h-full min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-emerald-100 bg-white text-sm text-slate-500 dark:border-white/10 dark:bg-card/80 dark:text-muted-foreground">
              {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.categoryEmpty}
            </div>
          ) : (
            <Tabs value={categoryValue} onValueChange={handleCategoryChange} className="h-full min-h-0 min-w-0 gap-3">
              <div className="min-w-0 rounded-2xl border border-emerald-100/80 bg-white p-2 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-card/80">
                <div className="mb-2 px-1 text-[11px] text-slate-400">
                  {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.categoryCount(categories.length)}
                </div>
                <TabsList variant="line" className="flex h-auto w-full min-w-0 justify-start gap-2 overflow-x-auto rounded-none p-0 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
                  {categories.map((category) => (
                    <TabsTrigger
                      key={category.id}
                      value={getCategoryValue(category.id)}
                      className="h-8 flex-none rounded-full border border-transparent px-3 text-xs data-active:border-emerald-200 data-active:bg-emerald-50 data-active:text-emerald-700 data-active:after:opacity-0 dark:data-active:border-emerald-500/30 dark:data-active:bg-emerald-500/10 dark:data-active:text-emerald-300"
                    >
                      {category.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              {categories.map((category) => (
                <TabsContent key={category.id} value={getCategoryValue(category.id)} className="min-h-0 min-w-0 overflow-hidden rounded-2xl border border-emerald-100/80 bg-white p-3 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-card/80">
                  {promptsLoading ? (
                    <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, index) => (
                        <Skeleton key={index} className="h-[132px] rounded-2xl bg-emerald-50/80 dark:bg-white/10" />
                      ))}
                    </div>
                  ) : promptsError ? (
                    <div className="flex h-full min-h-[260px] items-center justify-center text-sm text-rose-500">
                      {promptsError}
                    </div>
                  ) : prompts.length === 0 ? (
                    <div className="flex h-full min-h-[260px] items-center justify-center text-sm text-slate-500 dark:text-muted-foreground">
                      {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.promptEmpty}
                    </div>
                  ) : (
                    <div className="h-full min-h-0 min-w-0 overflow-y-auto overflow-x-hidden pr-1 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
                      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {prompts.map((prompt) => {
                          const selected = draftPrompt?.id === prompt.id;

                          return (
                            <button
                              key={prompt.id}
                              type="button"
                              aria-label={EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.cardAriaLabel(prompt.name)}
                              className={cn(
                                "group relative flex min-h-[132px] min-w-0 w-full flex-col overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/50 hover:shadow-sm active:scale-[0.98]",
                                selected
                                  ? "border-emerald-300 bg-emerald-50 shadow-sm ring-1 ring-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:ring-emerald-500/20"
                                  : "border-slate-100 bg-white dark:border-white/10 dark:bg-white/5",
                              )}
                              onClick={() => setDraftPrompt(prompt)}
                            >
                              <span className="flex min-w-0 items-start justify-between gap-3">
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-semibold text-slate-800 dark:text-foreground">
                                    {prompt.name}
                                  </span>
                                  <span className="mt-1 block truncate text-[11px] text-slate-400 dark:text-muted-foreground">
                                    {selectedCategory?.name ?? category.name}
                                  </span>
                                </span>
                                <span className={cn(
                                  "flex size-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200",
                                  selected
                                    ? "border-emerald-200 bg-emerald-500 text-white"
                                    : "border-slate-200 bg-white text-transparent group-hover:border-emerald-200 dark:border-white/10 dark:bg-white/5",
                                )}>
                                  <Check className="size-3" />
                                </span>
                              </span>
                              <span className="mt-3 line-clamp-3 text-xs leading-5 text-slate-500 dark:text-muted-foreground">
                                {prompt.description || prompt.usageGuide || EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.promptDescriptionEmpty}
                              </span>
                              <span className="mt-auto flex min-w-0 flex-wrap items-center gap-1.5 pt-3">
                                {prompt.isApproved ? (
                                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] text-rose-500 dark:bg-rose-500/10 dark:text-rose-300">
                                    {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.approvedTag}
                                  </span>
                                ) : null}
                                {prompt.usageGuide ? (
                                  <span className="max-w-full truncate rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                    {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.usageGuideLabel}
                                  </span>
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-emerald-100/80 bg-white px-5 py-3 dark:border-white/10 dark:bg-card/90">
          <p className="min-w-0 truncate text-xs text-slate-500 dark:text-muted-foreground">
            {draftPrompt
              ? EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.selectedLabel(draftPrompt.name)
              : EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.noSelection}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl border-emerald-100 bg-white text-slate-600 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground"
              onClick={() => onOpenChange(false)}
            >
              {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.cancelAction}
            </Button>
            <Button
              type="button"
              size="sm"
              className="rounded-xl bg-emerald-600 text-white transition-all duration-200 hover:bg-emerald-700 active:scale-[0.97] disabled:active:scale-100"
              disabled={!draftPrompt}
              onClick={handleConfirm}
            >
              {EDITOR_AI_CHAT_PROMPT_DIALOG_TEXT.confirmAction}
            </Button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  );
}