"use client";

import { Copy, LoaderCircle, RotateCcw, Square } from "lucide-react";
import {
  useEffect,
  useRef,
  type ReactNode,
  type TouchEvent,
  type UIEvent,
  type WheelEvent,
} from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CREATIVE_TOOL_PROMPT_DIALOG_LIMITS,
  CREATIVE_TOOL_PROMPT_DIALOG_TEXT,
} from "@/lib/config/constants";
import { cn } from "@/lib/utils";

export type AiGenerationStatus = "idle" | "waiting" | "streaming" | "completed" | "failed" | "canceled";
export type AiGenerationResultTab = "edit" | "preview";

type AiGenerationResultWaitingAction = "status" | "stop";

type AiGenerationResultTitleMode = "dialog" | "heading";

interface AiGenerationResultViewProps {
  title: string;
  status: AiGenerationStatus;
  content: string;
  error: string | null;
  resultTab: AiGenerationResultTab;
  wordCount: number;
  generating: boolean;
  closeLabel?: string;
  stopLabel?: string;
  waitingAction?: AiGenerationResultWaitingAction;
  titleMode?: AiGenerationResultTitleMode;
  resultActions?: ReactNode;
  onResultTabChange: (tab: AiGenerationResultTab) => void;
  onContentChange: (content: string) => void;
  onStop: () => void;
  onRegenerate: () => void;
  onCopy: () => void;
  onClose: () => void;
}

interface AiGenerationResultDialogProps extends AiGenerationResultViewProps {
  open: boolean;
}

interface AiGenerationResultPanelProps extends AiGenerationResultViewProps {
  className?: string;
  showTabs?: boolean;
}

export function isActiveAiGenerationStatus(status: AiGenerationStatus) {
  return status === "waiting" || status === "streaming";
}

function renderGenerationInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)]\((https?:\/\/[^\s)]+)\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      nodes.push(text.slice(lastIndex, matchIndex));
    }

    if (match[2]) {
      nodes.push(<strong key={`strong-${matchIndex}`}>{match[2]}</strong>);
    } else if (match[3]) {
      nodes.push(<em key={`em-${matchIndex}`}>{match[3]}</em>);
    } else if (match[4]) {
      nodes.push(
        <code key={`code-${matchIndex}`} className="rounded bg-emerald-50 px-1 py-0.5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          {match[4]}
        </code>,
      );
    } else if (match[5] && match[6]) {
      nodes.push(
        <a key={`link-${matchIndex}`} href={match[6]} target="_blank" rel="noreferrer" className="text-emerald-600 underline underline-offset-4 dark:text-emerald-300">
          {match[5]}
        </a>,
      );
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderGenerationMarkdown(markdown: string) {
  const normalized = markdown.trim() || CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationResultEmpty;
  const lines = normalized.replace(/\r\n/g, "\n").split("\n");
  const nodes: ReactNode[] = [];
  let codeLines: string[] | null = null;
  let codeStartIndex = 0;

  const pushCodeBlock = (key: string) => {
    nodes.push(
      <pre key={key} className="my-3 overflow-x-auto rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs leading-6 text-slate-700 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
        <code>{codeLines?.join("\n")}</code>
      </pre>,
    );
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      if (codeLines) {
        pushCodeBlock(`code-${codeStartIndex}`);
        codeLines = null;
        return;
      }

      codeLines = [];
      codeStartIndex = index;
      return;
    }

    if (codeLines) {
      codeLines.push(line);
      return;
    }

    if (!trimmed) {
      nodes.push(<div key={`space-${index}`} className="h-3" />);
      return;
    }

    if (trimmed.startsWith("### ")) {
      nodes.push(<h4 key={index} className="pt-3 text-sm font-bold text-slate-900 dark:text-foreground">{renderGenerationInlineMarkdown(trimmed.slice(4))}</h4>);
      return;
    }

    if (trimmed.startsWith("## ")) {
      nodes.push(<h3 key={index} className="pt-4 text-base font-bold text-slate-900 dark:text-foreground">{renderGenerationInlineMarkdown(trimmed.slice(3))}</h3>);
      return;
    }

    if (trimmed.startsWith("# ")) {
      nodes.push(<h2 key={index} className="pt-4 text-lg font-bold text-slate-900 dark:text-foreground">{renderGenerationInlineMarkdown(trimmed.slice(2))}</h2>);
      return;
    }

    if (trimmed.startsWith("> ")) {
      nodes.push(
        <blockquote key={index} className="border-l-2 border-emerald-300 pl-3 text-slate-500 dark:border-emerald-500/50 dark:text-muted-foreground">
          {renderGenerationInlineMarkdown(trimmed.slice(2))}
        </blockquote>,
      );
      return;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      nodes.push(<p key={index} className="pl-4 before:mr-2 before:text-emerald-500 before:content-['•']">{renderGenerationInlineMarkdown(trimmed.replace(/^[-*]\s+/, ""))}</p>);
      return;
    }

    const orderedMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
    if (orderedMatch) {
      nodes.push(
        <p key={index} className="pl-4">
          <span className="mr-2 text-emerald-600 dark:text-emerald-300">{orderedMatch[1]}.</span>
          {renderGenerationInlineMarkdown(orderedMatch[2])}
        </p>,
      );
      return;
    }

    nodes.push(<p key={index}>{renderGenerationInlineMarkdown(trimmed)}</p>);
  });

  if (codeLines) {
    pushCodeBlock(`code-${codeStartIndex}`);
  }

  return nodes;
}

function getGenerationResultTitle(status: AiGenerationStatus) {
  if (status === "waiting") return CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationWaitingTitle;
  if (status === "streaming") return CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationStreamingTitle;
  if (status === "failed") return CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationFailedTitle;
  if (status === "canceled") return CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCanceledTitle;
  return CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCompletedTitle;
}

function isNearGenerationResultBottom(element: HTMLElement) {
  return element.scrollHeight - element.scrollTop - element.clientHeight <= CREATIVE_TOOL_PROMPT_DIALOG_LIMITS.resultFollowBottomThresholdPx;
}

function isAtGenerationResultBottom(element: HTMLElement) {
  return element.scrollHeight - element.scrollTop - element.clientHeight <= 1;
}

function scrollGenerationResultToBottom(element: HTMLElement) {
  element.scrollTop = element.scrollHeight;
}

function GenerationWaitingState({ status, error }: { status: AiGenerationStatus; error: string | null }) {
  const failed = status === "failed" || status === "canceled";

  return (
    <div className="flex h-full min-h-[420px] flex-col items-center justify-center px-6 text-center">
      <div className={cn(
        "relative flex size-16 items-center justify-center rounded-full shadow-[0_16px_36px_rgba(59,130,246,0.16)]",
        failed ? "bg-rose-50 text-rose-500 dark:bg-rose-500/10" : "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
      )}>
        {failed ? <Square className="size-7" /> : <LoaderCircle className="size-8 animate-spin" />}
        {!failed && (
          <>
            <span className="absolute -left-16 top-8 size-1.5 rounded-full bg-sky-300/70" />
            <span className="absolute -right-14 top-2 size-1.5 rounded-full bg-sky-300/70" />
            <span className="absolute -bottom-12 left-2 size-1.5 rounded-full bg-sky-300/70" />
            <span className="absolute -bottom-8 right-0 size-1.5 rounded-full bg-sky-300/70" />
          </>
        )}
      </div>
      <div className="mt-6 w-full max-w-md rounded-2xl bg-white px-6 py-5 shadow-[0_18px_45px_rgba(15,23,42,0.08)] dark:bg-card/80">
        <h3 className="text-base font-semibold text-slate-800 dark:text-foreground">
          {getGenerationResultTitle(status)}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-muted-foreground">
          {error ?? CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationWaitingDescription}
        </p>
      </div>
    </div>
  );
}

export function AiGenerationResultPanel({
  className,
  showTabs = true,
  title,
  status,
  content,
  error,
  resultTab,
  wordCount,
  generating,
  closeLabel = CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCloseResultAction,
  stopLabel = CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationStopAction,
  waitingAction = "status",
  titleMode = "heading",
  resultActions,
  onResultTabChange,
  onContentChange,
  onStop,
  onRegenerate,
  onCopy,
  onClose,
}: AiGenerationResultPanelProps) {
  const active = isActiveAiGenerationStatus(status) || generating;
  const hasContent = content.trim().length > 0;
  const shouldShowContent = hasContent || status === "streaming" || status === "completed";
  const TitleTag = titleMode === "dialog" ? DialogTitle : "h2";
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const editScrollRef = useRef<HTMLTextAreaElement>(null);
  const touchStartYRef = useRef<number | null>(null);
  const lastScrollTopRef = useRef(0);
  const shouldFollowOutputRef = useRef(true);
  const userPausedFollowRef = useRef(false);

  useEffect(() => {
    if (status === "waiting" || status === "streaming") {
      userPausedFollowRef.current = false;
      shouldFollowOutputRef.current = true;
    }
  }, [status]);

  useEffect(() => {
    if (!shouldFollowOutputRef.current || !shouldShowContent) return;

    const scrollElement = showTabs && resultTab === "edit"
      ? editScrollRef.current
      : previewScrollRef.current;

    if (!scrollElement) return;
    scrollGenerationResultToBottom(scrollElement);
    lastScrollTopRef.current = scrollElement.scrollTop;
  }, [content, resultTab, shouldShowContent, showTabs]);

  const handleResultContentScroll = (event: UIEvent<HTMLElement>) => {
    const scrollElement = event.currentTarget;
    const previousScrollTop = lastScrollTopRef.current;
    const nextScrollTop = scrollElement.scrollTop;
    const scrolledUp = nextScrollTop < previousScrollTop;
    lastScrollTopRef.current = nextScrollTop;

    if (scrolledUp) {
      userPausedFollowRef.current = true;
      shouldFollowOutputRef.current = false;
      return;
    }

    if (isAtGenerationResultBottom(scrollElement) || isNearGenerationResultBottom(scrollElement)) {
      userPausedFollowRef.current = false;
      shouldFollowOutputRef.current = true;
      return;
    }

    if (userPausedFollowRef.current || !isNearGenerationResultBottom(scrollElement)) {
      shouldFollowOutputRef.current = false;
    }
  };

  const handleResultContentWheel = (event: WheelEvent<HTMLElement>) => {
    if (event.deltaY < 0) {
      userPausedFollowRef.current = true;
      shouldFollowOutputRef.current = false;
      return;
    }

    if (event.deltaY > 0 && isAtGenerationResultBottom(event.currentTarget)) {
      userPausedFollowRef.current = false;
      shouldFollowOutputRef.current = true;
    }
  };

  const handleResultContentTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleResultContentTouchMove = (event: TouchEvent<HTMLElement>) => {
    const nextY = event.touches[0]?.clientY;
    const previousY = touchStartYRef.current;

    if (nextY === undefined || previousY === null) return;

    if (nextY > previousY) {
      userPausedFollowRef.current = true;
      shouldFollowOutputRef.current = false;
    }

    if (nextY < previousY && isAtGenerationResultBottom(event.currentTarget)) {
      userPausedFollowRef.current = false;
      shouldFollowOutputRef.current = true;
    }

    touchStartYRef.current = nextY;
  };

  return (
    <div className={cn(
      "grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden bg-white dark:bg-card",
      className,
    )}>
      <div className="flex items-center justify-between gap-4 border-b border-emerald-100/70 bg-white px-4 py-2 dark:border-white/10 dark:bg-card/90 sm:px-5">
        <TitleTag className="min-w-0 truncate text-base font-semibold text-slate-800 dark:text-foreground">
          {title}
        </TitleTag>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-300">
            {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationResultTutorialAction}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-8 rounded-lg text-slate-400 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-600 active:scale-[0.97] dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
            onClick={() => {
              if (active) onStop();
              onClose();
            }}
          >
            <span className="sr-only">{closeLabel}</span>
            <svg className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Button>
        </div>
      </div>

      <div className="min-h-0 bg-white px-4 py-3 dark:bg-card sm:px-5">
        <div className="h-full min-h-0 overflow-hidden rounded-md border border-emerald-600/70 bg-white dark:border-emerald-500/50 dark:bg-card/80">
          {shouldShowContent ? (
            <div className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)]">
              {showTabs ? (
                <div className="flex items-center justify-between border-b border-emerald-100/80 px-3 py-2 dark:border-white/10">
                  <div className="inline-flex rounded-md border border-emerald-100 bg-white text-xs text-slate-500 shadow-sm dark:border-white/10 dark:bg-white/5">
                    <button
                      type="button"
                      className={cn(
                        "rounded-l-md px-3 py-1 transition-colors duration-200 hover:text-emerald-700 active:scale-[0.97] dark:hover:text-emerald-300",
                        resultTab === "edit" && "bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
                      )}
                      onClick={() => onResultTabChange("edit")}
                    >
                      {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationResultEditTab}
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "rounded-r-md px-3 py-1 transition-colors duration-200 hover:text-emerald-700 active:scale-[0.97] dark:hover:text-emerald-300",
                        resultTab === "preview" && "bg-emerald-600 font-semibold text-white hover:text-white dark:bg-emerald-500",
                      )}
                      onClick={() => onResultTabChange("preview")}
                    >
                      {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationResultPreviewTab}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-b border-emerald-100/80 dark:border-white/10" />
              )}

              <div className="relative min-h-0">
                {showTabs && resultTab === "edit" ? (
                  <textarea
                    ref={editScrollRef}
                    value={content}
                    onChange={(event) => onContentChange(event.target.value)}
                    onScroll={handleResultContentScroll}
                    onWheel={handleResultContentWheel}
                    onTouchStart={handleResultContentTouchStart}
                    onTouchMove={handleResultContentTouchMove}
                    className="h-full w-full min-h-0 resize-none rounded-none border-0 bg-white p-4 text-sm leading-7 text-slate-700 shadow-none outline-none [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] focus-visible:ring-0 hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] dark:bg-card dark:text-muted-foreground [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent"
                  />
                ) : (
                  <div
                    ref={previewScrollRef}
                    onScroll={handleResultContentScroll}
                    onWheel={handleResultContentWheel}
                    onTouchStart={handleResultContentTouchStart}
                    onTouchMove={handleResultContentTouchMove}
                    className="h-full min-h-0 overflow-y-auto px-4 py-4 text-[20px] leading-[1.45] text-slate-700 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] dark:text-muted-foreground [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent"
                  >
                    <div className="space-y-1.5">
                      {renderGenerationMarkdown(content)}
                      {status === "streaming" && (
                        <span className="inline-block h-4 w-1 animate-pulse rounded-full bg-emerald-500 align-middle" />
                      )}
                    </div>
                  </div>
                )}
                <div className="pointer-events-none absolute bottom-2 right-3 z-50 flex items-center gap-2 text-sm text-[rgb(51,54,57)] dark:text-[rgba(255,255,255,0.82)]">
                  <span>{wordCount}</span>
                </div>
              </div>
            </div>
          ) : (
            <GenerationWaitingState status={status} error={error} />
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-emerald-100/80 bg-white px-4 py-3 dark:border-white/10 dark:bg-card/90 sm:px-5">
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-muted-foreground">
          {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.disclaimer}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {status === "waiting" && waitingAction === "status" && (
            <Button
              type="button"
              className="h-8 rounded-full bg-amber-500 px-4 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-amber-500 active:scale-[0.97]"
              disabled
            >
              <LoaderCircle className="mr-2 size-3.5 animate-spin" />
              {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationWaitingTitle}
            </Button>
          )}
          {active && (status !== "waiting" || waitingAction === "stop") && (
            <Button
              type="button"
              className="h-8 rounded-full bg-rose-500 px-4 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-rose-600 active:scale-[0.97]"
              onClick={onStop}
            >
              <Square className="mr-2 size-3.5" />
              {stopLabel}
            </Button>
          )}
          {!active && (
            <>
              {resultActions}
              <Button
                type="button"
                variant="outline"
                className="h-8 rounded-full border-rose-200 bg-white px-4 text-xs font-semibold text-rose-600 transition-all duration-200 hover:bg-rose-50 active:scale-[0.97] dark:border-rose-500/30 dark:bg-white/5 dark:text-rose-300 dark:hover:bg-rose-500/10"
                onClick={onRegenerate}
                disabled={generating}
              >
                <RotateCcw className="mr-2 size-3.5" />
                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationRegenerateAction}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-8 rounded-full border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/30 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                onClick={onCopy}
                disabled={!hasContent}
              >
                <Copy className="mr-2 size-3.5" />
                {CREATIVE_TOOL_PROMPT_DIALOG_TEXT.generationCopyAction}
              </Button>
              <Button
                type="button"
                className="h-8 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-emerald-700 active:scale-[0.97] dark:bg-emerald-500 dark:hover:bg-emerald-600"
                onClick={onClose}
              >
                {closeLabel}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function AiGenerationResultDialog({
  open,
  ...props
}: AiGenerationResultDialogProps) {
  const active = isActiveAiGenerationStatus(props.status) || props.generating;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) return;
    if (active) props.onStop();
    props.onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="h-[96dvh] max-h-[98dvh] w-[calc(100vw-1.5rem)] overflow-hidden rounded-[22px] border border-emerald-100/80 bg-white p-0 shadow-[0_20px_60px_rgba(45,120,98,0.18)] dark:border-white/10 dark:bg-card sm:!max-w-[1200px]"
        showCloseButton={false}
      >
        <AiGenerationResultPanel {...props} titleMode="dialog" />
      </DialogContent>
    </Dialog>
  );
}