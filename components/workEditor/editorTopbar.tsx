"use client";

import {
  ArrowLeft,
  Clock3,
  FileText,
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
import type { EditorToolbarAction } from "@/types/workEditor";

interface EditorTopbarProps {
  saveTime: string;
  toolbarActions: EditorToolbarAction[];
  onToolbarAction?: (actionId: string) => void;
}

export function EditorTopbar({
  saveTime,
  toolbarActions,
  onToolbarAction,
}: EditorTopbarProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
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
            <Button variant="ghost" size="icon-sm" className="rounded-full">
              <FileText className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">文档</TooltipContent>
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
            {toolbarActions.map((action) => (
              <Button
                key={action.id}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onToolbarAction?.(action.id)}
                className="shrink-0 rounded-full border-[#f7b955] bg-white/95 px-4 text-[#f59e0b] shadow-sm hover:bg-[#fff7e7] dark:border-[#f7b955]/70 dark:bg-card/90 dark:text-[#f7b955] dark:hover:bg-[#f59e0b]/10"
              >
                {action.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <span className="hidden text-xs text-[#6b7280] lg:inline-flex">最后保存：{saveTime}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-full">
              <Clock3 className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">历史消耗</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-full">
              <History className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">历史记录</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="rounded-full">
              <Settings className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">设置</TooltipContent>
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
