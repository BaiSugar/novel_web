"use client";

import { Loader2, X } from "lucide-react";

import { AiMarkdownContent } from "@/components/ai/aiMarkdownContent";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  EDITOR_AI_QUICK_ACTION_LIMITS,
  EDITOR_AI_QUICK_ACTION_TEXT,
} from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { EditorAiQuickResultState } from "@/types/workEditor";

interface AiQuickResultPopoverProps {
  result: EditorAiQuickResultState | null;
  expandInstruction: string;
  onExpandInstructionChange: (value: string) => void;
  onInsert: () => void;
  onReplace: () => void;
  onClose: () => void;
  onStop: () => void;
  onRegenerate: () => void;
  onPushToMemo: () => void;
}

function isBusy(status: EditorAiQuickResultState["status"]) {
  return status === "waiting" || status === "streaming";
}

export function AiQuickResultPopover({
  result,
  expandInstruction,
  onExpandInstructionChange,
  onInsert,
  onReplace,
  onClose,
  onStop,
  onRegenerate,
  onPushToMemo,
}: AiQuickResultPopoverProps) {
  if (!result) return null;

  const busy = isBusy(result.status);
  const isExpand = result.actionId === "aiExpandSelection";
  const content = result.content.trim();
  const progressText = result.displayKind === "progress" ? result.displayText.trim() : "";

  const handleCopy = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      appMessage.success(EDITOR_AI_QUICK_ACTION_TEXT.resultCopiedMessage);
    } catch {
      appMessage.error(EDITOR_AI_QUICK_ACTION_TEXT.resultCopyFailedMessage);
    }
  };

  return (
    <div className="pointer-events-none absolute bottom-14 right-5 z-[70] flex w-[min(520px,calc(100%-2.5rem))] justify-end">
      <section className="pointer-events-auto flex max-h-[min(620px,calc(100dvh-8rem))] w-full flex-col overflow-hidden rounded-[26px] border border-emerald-100 bg-white/98 shadow-[0_24px_56px_rgba(15,118,110,0.16)] backdrop-blur dark:border-emerald-500/20 dark:bg-card/95">
        <header className="flex items-start justify-between gap-3 border-b border-emerald-50 px-5 py-4 dark:border-white/10">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[#1f2937] dark:text-foreground">{result.title}</h3>
            <p className="mt-1 text-xs text-[#64748b] dark:text-muted-foreground">
              {busy ? EDITOR_AI_QUICK_ACTION_TEXT.popoverGeneratingLabel : EDITOR_AI_QUICK_ACTION_TEXT.resultReadyHint}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onClose} className="rounded-full">
            <X className="size-4" />
            <span className="sr-only">{EDITOR_AI_QUICK_ACTION_TEXT.resultCloseAction}</span>
          </Button>
        </header>

        {isExpand ? (
          <div className="border-b border-emerald-50 px-5 py-4 dark:border-white/10">
            <label className="text-xs font-medium text-[#64748b] dark:text-muted-foreground">
              {EDITOR_AI_QUICK_ACTION_TEXT.expandInstructionLabel}
            </label>
            <Textarea
              value={expandInstruction}
              onChange={(event) => onExpandInstructionChange(event.target.value)}
              maxLength={EDITOR_AI_QUICK_ACTION_LIMITS.expandInstructionMaxLength}
              placeholder={EDITOR_AI_QUICK_ACTION_TEXT.expandInstructionPlaceholder}
              className="mt-2 min-h-20 bg-[#f8fbff] text-sm leading-6 dark:bg-background"
            />
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25">
          <div
            className={cn(
              "min-h-28 rounded-2xl border border-[#e5edf4] bg-[#f8fbff] p-4 text-sm leading-7 text-[#334155] dark:border-white/10 dark:bg-white/[0.03] dark:text-foreground/90",
              !content && !progressText && "grid place-items-center text-center text-[#94a3b8] dark:text-muted-foreground",
            )}
          >
            {content ? (
              <AiMarkdownContent content={content} />
            ) : result.error ? (
              result.error
            ) : progressText ? (
              <span className="flex items-start gap-2 whitespace-pre-wrap text-left text-[#64748b] dark:text-muted-foreground">
                {busy ? <Loader2 className="mt-1 size-4 shrink-0 animate-spin" /> : null}
                <span>{progressText}</span>
              </span>
            ) : busy ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                {EDITOR_AI_QUICK_ACTION_TEXT.popoverGeneratingLabel}
              </span>
            ) : result.error || EDITOR_AI_QUICK_ACTION_TEXT.popoverEmptyContent}
          </div>
        </div>

        <footer className="flex flex-wrap justify-end gap-2 border-t border-emerald-50 px-5 py-4 dark:border-white/10">
          {busy ? (
            <Button type="button" variant="outline" onClick={onStop}>
              {EDITOR_AI_QUICK_ACTION_TEXT.resultStopAction}
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={onRegenerate}>
              {EDITOR_AI_QUICK_ACTION_TEXT.resultRegenerateAction}
            </Button>
          )}
          <Button type="button" variant="outline" onClick={handleCopy} disabled={!content}>
            {EDITOR_AI_QUICK_ACTION_TEXT.resultCopyAction}
          </Button>
          <Button type="button" variant="outline" onClick={onPushToMemo} disabled={!content || busy}>
            {EDITOR_AI_QUICK_ACTION_TEXT.resultPushToMemoAction}
          </Button>
          {isExpand ? (
            <Button type="button" variant="outline" onClick={onReplace} disabled={!content || busy}>
              {EDITOR_AI_QUICK_ACTION_TEXT.resultReplaceAction}
            </Button>
          ) : null}
          <Button type="button" onClick={onInsert} disabled={!content || busy} className="bg-emerald-600 hover:bg-emerald-500">
            {isExpand
              ? EDITOR_AI_QUICK_ACTION_TEXT.resultInsertAfterSelectionAction
              : EDITOR_AI_QUICK_ACTION_TEXT.resultInsertAction}
          </Button>
        </footer>
      </section>
    </div>
  );
}