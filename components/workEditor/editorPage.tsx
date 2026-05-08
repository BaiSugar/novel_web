"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import { useMemo, useRef, useState } from "react";

import { createWorks } from "@/lib/mock/works";
import { getWorkEditorDocument } from "@/lib/mock/workEditor";
import type { WorkItem } from "@/types/api";
import type { EditorChapter } from "@/types/workEditor";
import { EditorCanvas } from "@/components/workEditor/editorCanvas";
import { EditorLeftPanel } from "@/components/workEditor/editorLeftPanel";
import { EditorResizeHandle } from "@/components/workEditor/editorResizeHandle";
import { EditorRightPanel } from "@/components/workEditor/editorRightPanel";
import { EditorTopbar } from "@/components/workEditor/editorTopbar";

const LEFT_PANEL_DEFAULT = 300;
const RIGHT_PANEL_DEFAULT = 320;
const LEFT_PANEL_MIN = 248;
const LEFT_PANEL_MAX = 420;
const RIGHT_PANEL_MIN = 260;
const RIGHT_PANEL_MAX = 420;

interface EditorPageProps {
  workId: number;
}

type DragSide = "left" | "right" | null;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getActiveChapter(chapters: EditorChapter[], activeChapterId: number | null) {
  return chapters.find((chapter) => chapter.id === activeChapterId) ?? null;
}

export function EditorPage({ workId }: EditorPageProps) {
  const document = useMemo(() => getWorkEditorDocument(workId), [workId]);
  const work = useMemo<WorkItem | null>(() => createWorks().find((item) => item.id === workId) ?? null, [workId]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [chapters, setChapters] = useState<EditorChapter[]>(document?.chapters ?? []);
  const [leftWidth, setLeftWidth] = useState(LEFT_PANEL_DEFAULT);
  const [rightWidth, setRightWidth] = useState(RIGHT_PANEL_DEFAULT);
  const [dragging, setDragging] = useState<DragSide>(null);
  const [activeChapterId, setActiveChapterId] = useState<number | null>(document?.chapters[0]?.id ?? null);

  if (!work || !document) {
    return (
      <div className="grid h-dvh place-items-center bg-background">
        <div className="rounded-3xl border border-dashed border-[#d6dde8] bg-white/90 px-8 py-10 text-center shadow-sm dark:border-white/10 dark:bg-card/90">
          <p className="text-base font-semibold text-[#1f2937] dark:text-foreground">没有找到对应作品</p>
          <p className="mt-2 text-sm text-muted-foreground">请返回作品区重新选择要进入的作品。</p>
        </div>
      </div>
    );
  }

  const activeChapter = getActiveChapter(chapters, activeChapterId);

  const updateActiveChapter = (updater: (chapter: EditorChapter) => EditorChapter) => {
    if (!activeChapterId) return;

    setChapters((currentChapters) =>
      currentChapters.map((chapter) => (chapter.id === activeChapterId ? updater(chapter) : chapter)),
    );
  };

  const handlePointerDown = (side: "left" | "right", event: ReactPointerEvent<HTMLButtonElement>) => {
    const container = containerRef.current;
    if (!container) return;

    setDragging(side);
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = container.getBoundingClientRect();
    const startX = event.clientX;
    const startLeftWidth = leftWidth;
    const startRightWidth = rightWidth;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      if (side === "left") {
        const nextLeftWidth = clamp(startLeftWidth + deltaX, LEFT_PANEL_MIN, Math.min(LEFT_PANEL_MAX, rect.width - rightWidth - 360));
        setLeftWidth(nextLeftWidth);
      } else {
        const nextRightWidth = clamp(startRightWidth - deltaX, RIGHT_PANEL_MIN, Math.min(RIGHT_PANEL_MAX, rect.width - leftWidth - 360));
        setRightWidth(nextRightWidth);
      }
    };

    const handlePointerUp = () => {
      setDragging(null);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f4f7fb] dark:bg-background">
      <EditorTopbar saveTime={document.saveTime} toolbarActions={document.toolbarActions} />

      <div ref={containerRef} className="flex min-h-0 flex-1 gap-0 px-1 pb-1 pt-1">
        <div className="min-h-0 shrink-0" style={{ width: leftWidth }}>
          <EditorLeftPanel
            genre={document.genre}
            chapterCount={chapters.length}
            chapterTools={document.chapterTools}
            chapters={chapters}
            activeChapterId={activeChapterId}
            onSelectChapter={setActiveChapterId}
          />
        </div>

        <EditorResizeHandle side="left" dragging={dragging === "left"} onPointerDown={handlePointerDown} />

        <div className="min-w-0 flex-1 pl-1">
          <EditorCanvas
            chapter={activeChapter}
            onTitleChange={(value) => {
              updateActiveChapter((chapter) => ({ ...chapter, title: value }));
            }}
            onContentCountChange={(count) => {
              updateActiveChapter((chapter) => ({ ...chapter, words: count }));
            }}
          />
        </div>

        <EditorResizeHandle side="right" dragging={dragging === "right"} onPointerDown={handlePointerDown} />

        <div className="hidden min-h-0 shrink-0 pl-1 md:block" style={{ width: rightWidth }}>
          <EditorRightPanel meta={document.meta} insights={document.insights} />
        </div>
      </div>
    </div>
  );
}
