"use client";

import { Bookmark } from "lucide-react";

import { cn } from "@/lib/utils";
import type { EditorChapter } from "@/types/workEditor";

const CHAPTER_CARD_ACTIONS = [
  { id: "summary", label: "概要", className: "bg-[#dce9ff] text-[#4f7fe8] hover:bg-[#cddfff]" },
  { id: "edit", label: "编辑", className: "bg-[#dcfce7] text-[#16a34a] hover:bg-[#c3f5d5]" },
  { id: "delete", label: "删除", className: "bg-[#fee2e2] text-[#dc2626] hover:bg-[#fdd5d5]" },
  { id: "more", label: "...", className: "bg-[#eef2f7] text-[#94a3b8] hover:bg-[#e2e8f0]" },
] as const;

function formatChapterCreatedAt(value: string): string {
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

interface EditorChapterCardProps {
  chapter: EditorChapter;
  active: boolean;
  onSelect: () => void;
  hideActions?: boolean;
  onAction?: (actionId: string) => void;
}

export function EditorChapterCard({
  chapter,
  active,
  onSelect,
  hideActions = false,
  onAction,
}: EditorChapterCardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "relative w-full rounded-xl border border-transparent px-3 py-2.5 text-left transition-all duration-200 hover:bg-[#e4edfb] dark:hover:bg-white/[0.06]",
        active && "border-[#d9e4ff] bg-[#fbfdff]",
      )}
    >
      {active ? (
        <span className="absolute inset-y-1 left-0 w-[4px] rounded-full bg-gradient-to-b from-[#3b82f6] to-[#9333ea]" />
      ) : null}

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold text-[#1f2937] dark:text-foreground">{chapter.title}</p>
          {active && !hideActions ? (
            <p className="mt-1 whitespace-nowrap text-xs text-[#7b8794] dark:text-muted-foreground">创建于 {formatChapterCreatedAt(chapter.createdAt)}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2 text-[#94a3b8]">
          <span className="whitespace-nowrap text-xs">{chapter.words} 字</span>
          {!hideActions && active ? (
            <Bookmark
              className={cn(
                "size-4",
                chapter.isBookmarked
                  ? "fill-[#f59e0b] text-[#f59e0b]"
                  : "text-[#cbd5e1]",
              )}
            />
          ) : null}
        </div>
      </div>

      {!hideActions && active ? (
        <div className="mt-3 flex items-center gap-2">
          {CHAPTER_CARD_ACTIONS.map((action) => (
            <button
              type="button"
              key={action.id}
              onClick={(event) => { event.stopPropagation(); onAction?.(action.id); }}
              className={cn(
                "inline-flex h-6 min-w-0 items-center justify-center rounded-md px-2 text-[11px] font-medium transition-all duration-200 active:scale-[0.97]",
                action.id === "more" ? "w-7 px-0" : "flex-1",
                action.className,
              )}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}