"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EditorCanvas } from "@/components/workEditor/editorCanvas";
import type { EditorChapter, EditorSaveStatus } from "@/types/workEditor";

export const SECONDARY_PANEL_EMPTY_STATE = {
  title: "待创建下一章节",
  description: "当前章节后暂无下一章。这里先保留空位，后续可直接接入自动创建下一章。",
  actionLabel: "自动创建下一章",
} as const;

interface EditorSecondaryPanelProps {
  chapters: EditorChapter[];
  activeChapterId: number | null;
  selectedChapterId: number | null;
  secondaryChapter: EditorChapter | null;
  onSelectionChange: (chapterId: number | null) => void;
  onTitleChange: (chapterId: number, value: string) => void;
  onContentCountChange: (chapterId: number, count: number) => void;
  syncContent?: string[] | null;
  saveStatus?: EditorSaveStatus;
  onContentChange?: (content: string[]) => void;
}

export function EditorSecondaryPanel({
  chapters,
  activeChapterId,
  selectedChapterId,
  secondaryChapter,
  onSelectionChange,
  onTitleChange,
  onContentCountChange,
  syncContent,
  saveStatus,
  onContentChange,
}: EditorSecondaryPanelProps) {
  return (
    <EditorCanvas
      chapter={secondaryChapter}
      layout="split"
      headerContent={
        <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#1f2937] dark:text-foreground">
              对照章节
            </p>
            <p className="mt-0.5 text-xs text-[#94a3b8] dark:text-muted-foreground">
              默认显示下一章节，也可手动切换
            </p>
          </div>

          <Select
            value={selectedChapterId ? String(selectedChapterId) : "empty"}
            onValueChange={(value) => {
              onSelectionChange(value === "empty" ? null : Number(value));
            }}
          >
            <SelectTrigger className="h-9 w-[172px] rounded-xl border-[#e7edf5] bg-[#f8fbff] text-[#475569] transition-all duration-200 active:scale-[0.97] dark:border-white/10 dark:bg-white/[0.03] dark:text-muted-foreground">
              <SelectValue placeholder="选择章节" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="empty">空白占位</SelectItem>
              {chapters
                .filter((chapter) => chapter.id !== activeChapterId)
                .map((chapter) => (
                  <SelectItem key={chapter.id} value={String(chapter.id)}>
                    {chapter.title}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      }
      emptyStateTitle={SECONDARY_PANEL_EMPTY_STATE.title}
      emptyStateDescription={SECONDARY_PANEL_EMPTY_STATE.description}
      emptyStateActionLabel={SECONDARY_PANEL_EMPTY_STATE.actionLabel}
      onTitleChange={(value) => {
        if (!secondaryChapter) return;
        onTitleChange(secondaryChapter.id, value);
      }}
      onContentCountChange={(count) => {
        if (!secondaryChapter) return;
        onContentCountChange(secondaryChapter.id, count);
      }}
      syncContent={syncContent}
      saveStatus={saveStatus}
      onContentChange={(content) => {
        onContentChange?.(content);
      }}
    />
  );
}