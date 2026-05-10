"use client";

import { ArrowUpDown, Ellipsis, FilePlus2, SquarePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EditorChapterCard } from "@/components/workEditor/editorChapterCard";
import {
  EDITOR_UI_TEXT,
} from "@/lib/config/constants";
import type { EditorChapter, EditorQuickAction } from "@/types/workEditor";

const ICON_MAP = {
  "square-plus": SquarePlus,
  "file-plus-2": FilePlus2,
  "arrow-up-down": ArrowUpDown,
  ellipsis: Ellipsis,
} as const;

const CHAPTER_TOOL_TOOLTIPS = ["", "新建分卷", "切换排序", ""] as const;

interface EditorLeftPanelProps {
  bookTitle: string;
  genre: string;
  chapterCount: number;
  chapterTools: EditorQuickAction[];
  chapters: EditorChapter[];
  activeChapterId: number | null;
  onSelectChapter: (chapterId: number) => void;
  onCreateChapter?: () => void;
  onChapterAction?: (chapterId: number, actionId: string) => void;
}

export function EditorLeftPanel({
  bookTitle,
  genre,
  chapterCount,
  chapterTools,
  chapters,
  activeChapterId,
  onSelectChapter,
  onCreateChapter,
  onChapterAction,
}: EditorLeftPanelProps) {
  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[#e7edf5] bg-white/96 shadow-[0_10px_24px_rgba(188,201,220,0.14)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
      <div className="flex items-center gap-2 border-b border-[#edf2f7] px-4 py-3 dark:border-white/10">
        <span className="shrink-0 rounded-full bg-[#dbeafe] px-2 py-0.5 text-xs font-medium text-[#4f7fe8]">{genre}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="min-w-0 flex-1 truncate text-lg font-semibold text-[#1f2937] dark:text-foreground">{bookTitle}</span>
          </TooltipTrigger>
          <TooltipContent side="bottom">{bookTitle}</TooltipContent>
        </Tooltip>
      </div>

      <div className="flex border-b border-[#edf2f7] px-2 py-1.5 dark:border-white/10">
        {chapterTools[0] ? (
          <Button
            variant="ghost"
            className="h-10 flex-1 justify-start gap-2 rounded-none border-r border-[#edf2f7] px-3 text-sm text-[#475569] hover:bg-[#f8fbff] dark:border-white/10 dark:hover:bg-white/[0.03]"
            onClick={onCreateChapter}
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
          <div className="space-y-1.5 p-3">
            {chapters.map((chapter) => {
              const active = chapter.id === activeChapterId;
              return (
                <EditorChapterCard
                  key={chapter.id}
                  chapter={chapter}
                  active={active}
                  onSelect={() => onSelectChapter(chapter.id)}
                  onAction={(actionId) => onChapterAction?.(chapter.id, actionId)}
                />
              );
            })}
          </div>
        ) : (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center px-6 text-center">
            <div className="grid size-14 place-items-center rounded-full border border-[#e5e7eb] text-[#cbd5e1]">
              <FilePlus2 className="size-7" />
            </div>
            <p className="mt-5 text-base font-semibold text-[#cbd5e1]">{EDITOR_UI_TEXT.emptyEditorDescription}</p>
            <h3 className="mt-3 text-[15px] font-semibold text-[#9ca3af]">{EDITOR_UI_TEXT.emptyEditorTitle}</h3>
            <Button variant="outline" className="mt-6 rounded-full px-6" onClick={onCreateChapter}>
              {EDITOR_UI_TEXT.emptyEditorAction}
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}
