 "use client";

import { CheckCircle2, List, LoaderCircle, RefreshCw, Wand2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  CHAPTER_SUMMARY_DIALOG_LIMITS,
  CHAPTER_SUMMARY_DIALOG_TEXT,
} from "@/lib/config/constants";
import { cn, countTextWords } from "@/lib/utils";
import type { EditorChapter } from "@/types/workEditor";

export type ChapterSummaryDialogBusyAction =
  | "refresh"
  | "quickGenerate"
  | "batchGenerate"
  | "save";

interface ChapterSummaryDialogProps {
  open: boolean;
  chapter: EditorChapter | null;
  value: string;
  dirty: boolean;
  busyAction: ChapterSummaryDialogBusyAction | null;
  onOpenChange: (open: boolean) => void;
  onValueChange: (value: string) => void;
  onRefresh: () => void;
  onQuickGenerate: () => void;
  onBatchGenerate: () => void;
  onOpenPromptGenerator: () => void;
  onSave: () => void;
}

export function ChapterSummaryDialog({
  open,
  chapter,
  value,
  dirty,
  busyAction,
  onOpenChange,
  onValueChange,
  onRefresh,
  onQuickGenerate,
  onBatchGenerate,
  onOpenPromptGenerator,
  onSave,
}: ChapterSummaryDialogProps) {
  const busy = busyAction !== null;
  const disabled = busy || !chapter || chapter.id <= 0;
  const wordCount = countTextWords(value);
  const statusText = dirty
    ? CHAPTER_SUMMARY_DIALOG_TEXT.dirtyStatus
    : CHAPTER_SUMMARY_DIALOG_TEXT.savedStatus;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[742px] gap-0 overflow-hidden rounded-[18px] border border-[#d8dee8] bg-white p-0 text-[#1f2937] shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-card sm:max-w-[742px]"
      >
        <div className="flex min-h-14 items-center justify-between gap-4 px-5 py-3">
          <DialogTitle className="min-w-0 truncate text-lg font-normal text-[#1f2937] dark:text-foreground">
            {CHAPTER_SUMMARY_DIALOG_TEXT.title}
          </DialogTitle>

          <div className="flex shrink-0 items-center gap-4">
            <button
              type="button"
              onClick={onRefresh}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1677ff] transition-colors duration-200 hover:text-[#0958d9] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busyAction === "refresh" ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              <span>
                {busyAction === "refresh"
                  ? CHAPTER_SUMMARY_DIALOG_TEXT.refreshingAction
                  : CHAPTER_SUMMARY_DIALOG_TEXT.refreshAction}
              </span>
            </button>

            <button
              type="button"
              onClick={onSave}
              disabled={disabled || !dirty}
              aria-label={CHAPTER_SUMMARY_DIALOG_TEXT.saveAction}
              className={cn(
                "grid size-8 place-items-center rounded-full border-2 transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
                dirty
                  ? "border-[#34d399] bg-emerald-50 text-[#10b981] hover:bg-emerald-100"
                  : "border-[#6ee7b7] bg-white text-[#5ee0af]",
              )}
            >
              {busyAction === "save" ? (
                <LoaderCircle className="size-5 animate-spin" />
              ) : (
                <CheckCircle2 className="size-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={CHAPTER_SUMMARY_DIALOG_TEXT.closeAction}
              className="grid size-8 place-items-center rounded-full text-[#52525b] transition-all duration-200 hover:bg-[#f4f7fb] hover:text-[#18181b] active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-white/10"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="px-5 pb-0">
          <div className="relative">
            <Textarea
              value={value}
              maxLength={CHAPTER_SUMMARY_DIALOG_LIMITS.maxLength}
              placeholder={CHAPTER_SUMMARY_DIALOG_TEXT.placeholder}
              aria-label={CHAPTER_SUMMARY_DIALOG_TEXT.title}
              onChange={(event) => onValueChange(event.target.value)}
              disabled={!chapter}
              className="h-[296px] max-h-[52vh] min-h-[240px] resize-none overflow-y-auto rounded-[4px] border-[#d8dee8] bg-white px-3 pb-8 pt-3 text-base leading-6 text-[#1f2937] shadow-none placeholder:text-[#b6bcc7] focus-visible:border-[#3b82f6] focus-visible:ring-0 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:bg-background"
            />
            <span className="pointer-events-none absolute bottom-2.5 right-3 text-sm text-[#6b7280]">
              {wordCount}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 px-5 pb-3 pt-1 sm:flex-row sm:items-end sm:justify-between">
          <p className="text-base leading-6 text-[#6b7280] dark:text-muted-foreground">
            {CHAPTER_SUMMARY_DIALOG_TEXT.helper}
          </p>
          <span className="sr-only" aria-live="polite">
            {statusText}
          </span>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-4">
            <Button
              type="button"
              onClick={onQuickGenerate}
              disabled={disabled}
              className="h-[43px] rounded-[4px] bg-[#1677ff] px-5 text-base text-white shadow-none hover:bg-[#0958d9]"
            >
              {busyAction === "quickGenerate" ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Wand2 className="size-4" />
              )}
              {busyAction === "quickGenerate"
                ? CHAPTER_SUMMARY_DIALOG_TEXT.quickGeneratingAction
                : CHAPTER_SUMMARY_DIALOG_TEXT.quickGenerateAction}
            </Button>

            <Button
              type="button"
              onClick={onBatchGenerate}
              disabled={disabled}
              className="h-[43px] rounded-[4px] bg-[#16a365] px-5 text-base text-white shadow-none hover:bg-[#138f59]"
            >
              {busyAction === "batchGenerate" ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <List className="size-4" />
              )}
              {busyAction === "batchGenerate"
                ? CHAPTER_SUMMARY_DIALOG_TEXT.batchGeneratingAction
                : CHAPTER_SUMMARY_DIALOG_TEXT.batchGenerateAction}
            </Button>

            <Button
              type="button"
              onClick={onOpenPromptGenerator}
              disabled={disabled}
              className="h-[43px] rounded-[4px] bg-[#f59e0b] px-5 text-base text-white shadow-none hover:bg-[#d97706]"
            >
              {CHAPTER_SUMMARY_DIALOG_TEXT.generateAction}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}