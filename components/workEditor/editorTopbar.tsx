"use client";

import {
  ArrowLeft,
  ClipboardList,
  Fullscreen,
  History,
  MoreHorizontal,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AI_HISTORY_DIALOG_TEXT, EDITOR_AI_QUICK_ACTION_TEXT } from "@/lib/config/constants";
import type { EditorToolbarAction } from "@/types/workEditor";

const CONTINUE_OUTLINE_TOOLBAR_ACTION_IDS = {
  continueWriting: "aiProof",
  chapterOutline: "chapterCheck",
} as const;

interface EditorTopbarProps {
  saveTime: string;
  toolbarActions: EditorToolbarAction[];
  memoLabel: string;
  memoPanelOpen: boolean;
  onMemoPanelToggle?: () => void;
  onToolbarAction?: (actionId: string, selectedText?: string) => void;
  onAiHistoryOpen?: () => void;
  onAiShortcutSettingsOpen?: () => void;
  onSaveNow?: () => void;
}

export function EditorTopbar({
  saveTime,
  toolbarActions,
  memoLabel,
  memoPanelOpen,
  onMemoPanelToggle,
  onToolbarAction,
  onAiHistoryOpen,
  onAiShortcutSettingsOpen,
  onSaveNow,
}: EditorTopbarProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const toolbarSelectionTextRef = useRef("");
  const dragStateRef = useRef<{ pointerId: number; startX: number; startScrollLeft: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const container = scrollRef.current;
    if (!container) return;

    const target = event.target as HTMLElement;
    if (target.closest("button,a,input,textarea,select,[role='button']")) {
      return;
    }

    event.preventDefault();
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: container.scrollLeft,
    };

    setIsDragging(true);
    container.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const container = scrollRef.current;
    const dragState = dragStateRef.current;
    if (!container || !dragState || dragState.pointerId !== event.pointerId) return;

    event.preventDefault();
    const deltaX = event.clientX - dragState.startX;
    container.scrollLeft = dragState.startScrollLeft - deltaX;
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
    setIsDragging(false);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const container = scrollRef.current;
    if (!container) return;

    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      container.scrollLeft += event.deltaY;
      event.preventDefault();
    }
  };

  const triggerToolbarAction = (actionId: string) => {
    const selectedText = actionId === "aiPolish" ? toolbarSelectionTextRef.current : undefined;
    toolbarSelectionTextRef.current = "";
    onToolbarAction?.(actionId, selectedText);
  };

  const captureToolbarSelection = () => {
    toolbarSelectionTextRef.current = window.getSelection()?.toString() ?? "";
  };

  const renderToolbarButton = (action: EditorToolbarAction) => {
    const groupedActionIds = Object.values(CONTINUE_OUTLINE_TOOLBAR_ACTION_IDS);
    if (groupedActionIds.some((actionId) => actionId === action.id)) return null;

    return (
      <Button
        key={action.id}
        type="button"
        variant="outline"
        size="sm"
        onPointerDown={captureToolbarSelection}
        onClick={() => triggerToolbarAction(action.id)}
        className="shrink-0 rounded-full border-[#f7b955] bg-white/95 px-4 text-[#f59e0b] shadow-sm hover:bg-[#fff7e7] dark:border-[#f7b955]/70 dark:bg-card/90 dark:text-[#f7b955] dark:hover:bg-[#f59e0b]/10"
      >
        {action.label}
      </Button>
    );
  };

  const continueAction = toolbarActions.find((action) => action.id === CONTINUE_OUTLINE_TOOLBAR_ACTION_IDS.continueWriting);
  const outlineAction = toolbarActions.find((action) => action.id === CONTINUE_OUTLINE_TOOLBAR_ACTION_IDS.chapterOutline);

  return (
    <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-[#e6ecf5] bg-[linear-gradient(180deg,#f8fbff_0%,#eef3fb_100%)] px-3 py-2 dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.04)_0%,rgba(255,255,255,0.02)_100%)]">
      <div className="flex min-w-0 items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button asChild variant="ghost" size="icon-sm" className="rounded-full">
              <Link href="/">
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">返回作品区</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-full">
              <Fullscreen className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">全屏</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className={cn(
                "rounded-full",
                memoPanelOpen && "border-[#93c5fd] bg-[#eff6ff] text-[#2563eb] hover:bg-[#dbeafe] hover:text-[#1d4ed8] dark:bg-blue-500/10 dark:text-blue-300",
              )}
              aria-pressed={memoPanelOpen}
              onClick={onMemoPanelToggle}
            >
              <ClipboardList className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{memoLabel}</TooltipContent>
        </Tooltip>
      </div>

      <div className="hidden min-w-0 flex-1 overflow-hidden px-2 md:block">
        <div
          ref={scrollRef}
          className={cn(
            "flex w-full overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
            "cursor-grab select-none touch-pan-x",
            isDragging && "cursor-grabbing",
          )}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
        >
          <div className={cn("flex min-w-max items-center gap-2 py-0.5", isDragging && "pointer-events-none")}>
            {toolbarActions.map((action) => {
              if (action.id === CONTINUE_OUTLINE_TOOLBAR_ACTION_IDS.continueWriting && continueAction && outlineAction) {
                return (
                  <div
                    key={`${continueAction.id}-${outlineAction.id}`}
                    className="inline-flex shrink-0 items-center overflow-hidden rounded-full border border-[#f7b955] bg-white/95 text-[#f59e0b] shadow-sm dark:border-[#f7b955]/70 dark:bg-card/90 dark:text-[#f7b955]"
                  >
                    <button
                      type="button"
                      onPointerDown={captureToolbarSelection}
                      onClick={() => triggerToolbarAction(continueAction.id)}
                      className="h-8 px-4 text-sm font-medium text-[#f59e0b] transition-all duration-200 hover:bg-[#fff7e7] hover:text-[#f59e0b] active:scale-[0.97] dark:text-[#f7b955] dark:hover:bg-[#f59e0b]/10 dark:hover:text-[#f7b955]"
                    >
                      {continueAction.label}
                    </button>
                    <span className="h-4 w-px bg-[#f7b955]/45 dark:bg-[#f7b955]/35" aria-hidden="true" />
                    <button
                      type="button"
                      onPointerDown={captureToolbarSelection}
                      onClick={() => triggerToolbarAction(outlineAction.id)}
                      className="h-8 px-4 text-sm font-medium text-[#f59e0b] transition-all duration-200 hover:bg-[#fff7e7] hover:text-[#f59e0b] active:scale-[0.97] dark:text-[#f7b955] dark:hover:bg-[#f59e0b]/10 dark:hover:text-[#f7b955]"
                    >
                      {outlineAction.label}
                    </button>
                  </div>
                );
              }

              return renderToolbarButton(action);
            })}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          className="hidden rounded-md px-2 py-1 text-xs text-[#6b7280] transition-all duration-200 hover:bg-white/80 hover:text-emerald-600 active:scale-[0.97] dark:hover:bg-white/10 lg:inline-flex"
          onClick={onSaveNow}
        >
          最后保存：{saveTime}
        </button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              onClick={onAiHistoryOpen}
            >
              <History className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{AI_HISTORY_DIALOG_TEXT.entryAction}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              onClick={onAiShortcutSettingsOpen}
            >
              <Settings className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{EDITOR_AI_QUICK_ACTION_TEXT.settingsAction}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-full">
              <MoreHorizontal className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">更多</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
