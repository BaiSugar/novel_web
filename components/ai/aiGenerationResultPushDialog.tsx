"use client";

import { LoaderCircle } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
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
import { Textarea } from "@/components/ui/textarea";
import { createMemo } from "@/lib/api/memo";
import { createNovelChapter } from "@/lib/api/novel";
import {
  CREATIVE_TOOL_PROMPT_DIALOG_LIMITS,
  CREATIVE_TOOL_PROMPT_DIALOG_TEXT,
} from "@/lib/config/constants";
import { appMessage } from "@/lib/utils/message";
import type { Book } from "@/types/api";
import type { MemoScope } from "@/types/memo";

export type AiGenerationResultPushTarget = "work" | "memo";

interface AiGenerationResultPushDialogProps {
  open: boolean;
  target: AiGenerationResultPushTarget;
  content: string;
  defaultTitle?: string;
  works: Book[];
  worksLoading: boolean;
  initialWorkId: number | null;
  onOpenChange: (open: boolean) => void;
  onPushed?: () => void;
}

export function AiGenerationResultPushDialog({
  open,
  target,
  content,
  defaultTitle,
  works,
  worksLoading,
  initialWorkId,
  onOpenChange,
  onPushed,
}: AiGenerationResultPushDialogProps) {
  const [title, setTitle] = useState(() => (
    defaultTitle?.trim() || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushDefaultTitle
  ).slice(0, CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.resultPushTitleMaxLength));
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(() => initialWorkId);
  const [memoScope, setMemoScope] = useState<MemoScope>(() => (initialWorkId === null ? "GLOBAL" : "NOVEL"));
  const [submitting, setSubmitting] = useState(false);

  const trimmedContent = content.trim();
  const trimmedTitle = title.trim();
  const isMemoTarget = target === "memo";
  const shouldShowWorkSelector = target === "work" || memoScope === "NOVEL";
  const dialogTitle = isMemoTarget
    ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushMemoDialogTitle
    : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkDialogTitle;
  const dialogDescription = isMemoTarget
    ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushMemoDialogDescription
    : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkDialogDescription;
  const previewContent = useMemo(() => (
    trimmedContent.length > CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.resultPushPreviewMaxLength
      ? `${trimmedContent.slice(0, CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.resultPushPreviewMaxLength)}…`
      : trimmedContent
  ), [trimmedContent]);

  const handleSubmit = async () => {
    if (!trimmedContent) {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushNoContentMessage);
      return;
    }

    if (!trimmedTitle) {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushTitleRequiredMessage);
      return;
    }

    if (shouldShowWorkSelector && selectedWorkId === null) {
      appMessage.error(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkRequiredMessage);
      return;
    }

    setSubmitting(true);

    try {
      if (target === "work") {
        await createNovelChapter({
          bookId: selectedWorkId!,
          title: trimmedTitle,
          content: trimmedContent,
        });
        appMessage.success(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkSuccessMessage);
      } else {
        await createMemo({
          scope: memoScope,
          novelId: memoScope === "NOVEL" ? selectedWorkId! : undefined,
          folderId: null,
          title: trimmedTitle,
          content: trimmedContent,
        });
        appMessage.success(CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushMemoSuccessMessage);
      }

      onPushed?.();
      onOpenChange(false);
    } catch {
      appMessage.error(
        target === "work"
          ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkFailedMessage
          : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushMemoFailedMessage,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (submitting) return;
      onOpenChange(nextOpen);
    }}>
      <DialogContent className="max-h-[92dvh] overflow-hidden rounded-3xl border-emerald-100 bg-white p-0 dark:border-white/10 dark:bg-card sm:max-w-xl">
        <DialogHeader className="border-b border-emerald-100/80 px-5 py-4 dark:border-white/10">
          <DialogTitle className="text-base font-semibold text-slate-800 dark:text-foreground">
            {dialogTitle}
          </DialogTitle>
          <DialogDescription>
            {dialogDescription}
          </DialogDescription>
        </DialogHeader>

        <div className="grid max-h-[68dvh] gap-4 overflow-y-auto px-5 py-4 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25">
          <div className="grid gap-2">
            <Label htmlFor="ai-generation-result-push-title">
              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushTitleLabel}
            </Label>
            <Input
              id="ai-generation-result-push-title"
              value={title}
              maxLength={CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.resultPushTitleMaxLength}
              placeholder={CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushTitlePlaceholder}
              className="h-10 rounded-xl border-emerald-100 bg-white dark:border-white/10 dark:bg-white/5"
              disabled={submitting}
              onChange={(event) => setTitle(event.target.value.slice(0, CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.resultPushTitleMaxLength))}
            />
            <p className="text-right text-[11px] text-slate-400">
              {title.length} / {CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.resultPushTitleMaxLength}
            </p>
          </div>

          {isMemoTarget && (
            <div className="grid gap-2">
              <Label>
                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushMemoScopeLabel}
              </Label>
              <Select value={memoScope} onValueChange={(value) => setMemoScope(value as MemoScope)} disabled={submitting}>
                <SelectTrigger className="h-10 w-full rounded-xl border-emerald-100 bg-white dark:border-white/10 dark:bg-white/5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GLOBAL">
                    {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushMemoScopeGlobal}
                  </SelectItem>
                  <SelectItem value="NOVEL">
                    {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushMemoScopeNovel}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {shouldShowWorkSelector && (
            <div className="grid gap-2">
              <Label>
                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkLabel}
              </Label>
              <Select
                value={selectedWorkId === null ? undefined : String(selectedWorkId)}
                onValueChange={(value) => setSelectedWorkId(Number(value))}
                disabled={submitting || worksLoading || works.length === 0}
              >
                <SelectTrigger className="h-10 w-full rounded-xl border-emerald-100 bg-white dark:border-white/10 dark:bg-white/5">
                  <SelectValue placeholder={worksLoading ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkLoading : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {works.map((work) => (
                    <SelectItem key={work.id} value={String(work.id)}>
                      {work.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!worksLoading && works.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-muted-foreground">
                  {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushWorkEmpty}
                </p>
              )}
            </div>
          )}

          <div className="grid gap-2">
            <Label>
              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushContentPreviewLabel}
            </Label>
            <Textarea
              value={previewContent || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationResultEmpty}
              readOnly
              className="max-h-56 min-h-36 resize-none rounded-xl border-emerald-100 bg-emerald-50/40 text-sm leading-6 text-slate-600 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground"
            />
          </div>
        </div>

        <DialogFooter className="border-t border-emerald-100/80 px-5 py-4 dark:border-white/10">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl border-emerald-100 text-emerald-700 hover:bg-emerald-50 dark:border-white/10 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushCancelAction}
          </Button>
          <Button
            type="button"
            className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
            disabled={submitting || !trimmedContent}
            onClick={handleSubmit}
          >
            {submitting && <LoaderCircle className="mr-2 size-4 animate-spin" />}
            {submitting
              ? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushingAction
              : CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationPushSubmitAction}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}