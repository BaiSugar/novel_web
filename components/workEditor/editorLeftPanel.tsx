"use client";

import { ArrowUpDown, Bookmark, Ellipsis, FilePlus2, SquarePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  EMPTY_EDITOR_ACTION,
  EMPTY_EDITOR_DESCRIPTION,
  EMPTY_EDITOR_TITLE,
} from "@/lib/mock/workEditor";
import type { EditorChapter, EditorQuickAction } from "@/types/workEditor";

const ICON_MAP = {
  "square-plus": SquarePlus,
  "file-plus-2": FilePlus2,
  "arrow-up-down": ArrowUpDown,
  ellipsis: Ellipsis,
} as const;

const TAG_TONE_CLASS = {
  blue: "bg-[#dce9ff] text-[#4f7fe8]",
  green: "bg-[#dcfce7] text-[#16a34a]",
  red: "bg-[#fee2e2] text-[#dc2626]",
  neutral: "bg-[#eef2f7] text-[#94a3b8]",
} as const;

const CHAPTER_TOOL_TOOLTIPS = ["", "新建分卷", "切换排序", ""] as const;

interface EditorLeftPanelProps {
  genre: string;
  chapterCount: number;
  chapterTools: EditorQuickAction[];
  chapters: EditorChapter[];
  activeChapterId: number | null;
  onSelectChapter: (chapterId: number) => void;
}

export function EditorLeftPanel({
  genre,
  chapterCount,
  chapterTools,
  chapters,
  activeChapterId,
  onSelectChapter,
}: EditorLeftPanelProps) {
  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[#e7edf5] bg-white/96 shadow-[0_10px_24px_rgba(188,201,220,0.14)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
      <div className="flex items-center justify-center gap-2 border-b border-[#edf2f7] px-4 py-3 dark:border-white/10">
        <span className="rounded-full bg-[#dbeafe] px-2 py-0.5 text-xs font-medium text-[#4f7fe8]">{genre}</span>
        <span className="text-lg font-semibold text-[#475569] dark:text-foreground">{chapterCount}</span>
      </div>

      <div className="flex border-b border-[#edf2f7] px-2 py-1.5 dark:border-white/10">
        {chapterTools[0] ? (
          <Button
            variant="ghost"
            className="h-10 flex-1 justify-start gap-2 rounded-none border-r border-[#edf2f7] px-3 text-sm text-[#475569] hover:bg-[#f8fbff] dark:border-white/10 dark:hover:bg-white/[0.03]"
          >
            {(() => {
              const Icon = ICON_MAP[chapterTools[0].icon as keyof typeof ICON_MAP] ?? Ellipsis;
              return <Icon className="size-4" />;
            })()}
            <span>{chapterTools[0].label}</span>
          </Button>
        ) : null}

        <div className="ml-auto flex shrink-0">
          {chapterTools.slice(1).map((tool, offset) => {
            const index = offset + 1;
            const Icon = ICON_MAP[tool.icon as keyof typeof ICON_MAP] ?? Ellipsis;
            const button = (
              <Button
                key={tool.id}
                variant="ghost"
                className="h-10 w-12 shrink-0 justify-center rounded-none border-r border-[#edf2f7] px-0 text-[#475569] last:border-r-0 hover:bg-[#f8fbff] dark:border-white/10 dark:hover:bg-white/[0.03]"
              >
                <Icon className="size-4" />
                <span className="sr-only">{tool.label}</span>
              </Button>
            );

            if (CHAPTER_TOOL_TOOLTIPS[index]) {
              return (
                <Tooltip key={tool.id}>
                  <TooltipTrigger asChild>{button}</TooltipTrigger>
                  <TooltipContent side="bottom">{CHAPTER_TOOL_TOOLTIPS[index]}</TooltipContent>
                </Tooltip>
              );
            }

            return <div key={tool.id}>{button}</div>;
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {chapters.length > 0 ? (
          <div className="space-y-3 p-3">
            {chapters.map((chapter) => {
              const active = chapter.id === activeChapterId;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => onSelectChapter(chapter.id)}
                  className={cn(
                    "relative w-full rounded-xl border border-transparent px-3 py-2.5 text-left transition-all duration-200 hover:bg-[#f8fbff] dark:hover:bg-white/[0.03]",
                    active && "border-[#d9e4ff] bg-[#fbfdff]",
                  )}
                >
                  {active ? (
                    <span className="absolute inset-y-1 left-0 w-[4px] rounded-full bg-gradient-to-b from-[#3b82f6] to-[#9333ea]" />
                  ) : null}

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-semibold text-[#1f2937] dark:text-foreground">{chapter.title}</p>
                      <p className="mt-1 text-xs text-[#7b8794] dark:text-muted-foreground">创建于{chapter.createdAt}</p>
                    </div>
                    <div className="flex items-center gap-2 text-[#94a3b8]">
                      <span className="text-xs">{chapter.words} 字</span>
                      {chapter.isBookmarked && <Bookmark className="size-4 text-[#94a3b8]" />}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {chapter.tags.map((tag) => (
                      <button
                        type="button"
                        key={tag.id}
                        className={cn(
                          "inline-flex h-8 min-w-0 items-center justify-center rounded-md px-3 text-xs font-medium transition-all duration-200 active:scale-[0.97]",
                          tag.id === "more" ? "w-9 px-0" : "flex-1",
                          "hover:brightness-[0.97] hover:shadow-sm",
                          TAG_TONE_CLASS[tag.tone],
                        )}
                      >
                        {tag.label}
                      </button>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center px-6 text-center">
            <div className="grid size-14 place-items-center rounded-full border border-[#e5e7eb] text-[#cbd5e1]">
              <FilePlus2 className="size-7" />
            </div>
            <p className="mt-5 text-base font-semibold text-[#cbd5e1]">{EMPTY_EDITOR_DESCRIPTION}</p>
            <h3 className="mt-3 text-[15px] font-semibold text-[#9ca3af]">{EMPTY_EDITOR_TITLE}</h3>
            <Button variant="outline" className="mt-6 rounded-full px-6">
              {EMPTY_EDITOR_ACTION}
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}
