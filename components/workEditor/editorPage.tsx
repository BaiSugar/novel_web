"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";

import { fetchNovelBookInfo, fetchNovelChapters, createNovelChapter, fetchChapterOutline, fetchNovelChapter, updateNovelChapter } from "@/lib/api/novel";
import { AI_GENERATE_PANEL_CONFIG } from "@/lib/mock/workEditor";
import { EDITOR_AUTOSAVE, EDITOR_UI_TEXT } from "@/lib/config/constants";
import { countTextWords, parseEditorContent, serializeEditorContent } from "@/lib/utils";
import type { Book, Chapter, ChapterListItem, UpdateChapterRequest } from "@/types/api";
import type { EditorChapter, EditorInfoItem, EditorInsightSection, EditorQuickAction, EditorSaveStatus, EditorToolbarAction, WorkEditorDocument } from "@/types/workEditor";
import { EditorCanvas } from "@/components/workEditor/editorCanvas";
import { EditorLeftPanel } from "@/components/workEditor/editorLeftPanel";
import { EditorResizeHandle } from "@/components/workEditor/editorResizeHandle";
import {
  EditorRightPanel,
  type RightPanelTabId,
} from "@/components/workEditor/editorRightPanel";
import { EditorSecondaryPanel } from "@/components/workEditor/editorSecondaryPanel";
import { EditorTopbar } from "@/components/workEditor/editorTopbar";

const LEFT_PANEL_DEFAULT = 300;
const RIGHT_PANEL_DEFAULT = 320;
const SPLIT_CHAPTER_LIST_WIDTH = 240;
const AI_GENERATE_PANEL_DEFAULT = 568;
const LEFT_PANEL_MIN = 248;
const LEFT_PANEL_MAX = 420;
const RIGHT_PANEL_MIN = 260;
const SPLIT_PANEL_MIN = 280;

const EDITOR_TOOLBAR_ACTIONS: EditorToolbarAction[] = [
  { id: "aiWrite", label: "AI写作" },
  { id: "aiPolish", label: "AI扩写润色" },
  { id: "aiProof", label: "AI续写正文" },
  { id: "chapterCheck", label: "章校" },
  { id: "aiOutline", label: "AI拆书" },
  { id: "aiReview", label: "AI审稿" },
  { id: "aiFix", label: "AI纠错" },
  { id: "aiRemove", label: "AI去痕" },
  { id: "moreTools", label: "更多AI工具" },
  { id: "scriptEdit", label: "剧本改编" },
];

const EDITOR_CHAPTER_TOOLS: EditorQuickAction[] = [
  { id: "newChapter", label: "新建章节", icon: "square-plus" },
  { id: "importChapter", label: "导入", icon: "file-plus-2" },
  { id: "sortChapter", label: "排序", icon: "arrow-up-down" },
  { id: "more", label: "更多", icon: "ellipsis" },
];

function genreLabel(type: string): string {
  return type === "SCRIPT" ? "剧本" : "小说";
}

function formatSaveTime(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function mapChapterListItem(apiChapter: ChapterListItem): EditorChapter {
  return {
    id: apiChapter.id,
    title: apiChapter.title,
    words: apiChapter.wordCount,
    order: apiChapter.order,
    createdAt: apiChapter.createdAt,
    content: [],
    isBookmarked: false,
  };
}

function mapChapterDetail(apiChapter: Chapter): Pick<EditorChapter, "content" | "words" | "title" | "createdAt" | "order"> {
  return {
    title: apiChapter.title,
    words: apiChapter.wordCount,
    order: apiChapter.order,
    createdAt: apiChapter.createdAt,
    content: parseEditorContent(apiChapter.content),
  };
}

function buildMeta(book: Book, chapterCount: number): EditorInfoItem[] {
  const status = book.archived ? "已归档" : book.isTrash ? "已删除" : "连载中";
  return [
    { id: "status", label: "状态", value: status },
    { id: "chapterCount", label: "章节", value: String(chapterCount) },
    { id: "wordCount", label: "总字数", value: `${book.totalWords} 字` },
    { id: "updatedAt", label: "最近保存", value: formatSaveTime(book.updatedAt) },
  ];
}

function buildDefaultInsights(): EditorInsightSection[] {
  return [
    {
      id: "empty",
      title: "开始前建议",
      description: "先建立第一章，再用 AI 工具补完节奏和悬念。",
      items: [],
    },
  ];
}

function buildEditorDocument(book: Book, chapters: ChapterListItem[]): WorkEditorDocument {
  return {
    workId: book.id,
    title: book.name,
    genre: genreLabel(book.type),
    saveTime: formatSaveTime(book.updatedAt),
    totalPages: 0,
    activePage: 0,
    chapterLabel: "",
    chapterTools: EDITOR_CHAPTER_TOOLS,
    toolbarActions: EDITOR_TOOLBAR_ACTIONS,
    chapters: chapters
      .slice()
      .sort((a, b) => b.order - a.order)
      .map(mapChapterListItem),
    insights: buildDefaultInsights(),
    meta: buildMeta(book, chapters.length),
  };
}

interface EditorPageProps {
  workId: number;
}

type DragSide = "left" | "right" | "split" | null;
type SecondarySelectionState = {
  source: "default" | "manual";
  chapterId: number | null;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getActiveChapter(
  chapters: EditorChapter[],
  activeChapterId: number | null,
) {
  return chapters.find((chapter) => chapter.id === activeChapterId) ?? null;
}

export function EditorPage({ workId }: EditorPageProps) {
  const [document, setDocument] = useState<WorkEditorDocument | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const [chapters, setChapters] = useState<EditorChapter[]>([]);
  const [leftWidth, setLeftWidth] = useState(LEFT_PANEL_DEFAULT);
  const [rightWidth, setRightWidth] = useState(RIGHT_PANEL_DEFAULT);
  const [splitLeftRatio, setSplitLeftRatio] = useState(50);
  const [dragging, setDragging] = useState<DragSide>(null);
  const [activeChapterId, setActiveChapterId] = useState<number | null>(null);
  const [rightPanelMode, setRightPanelMode] =
    useState<RightPanelTabId | null>(null);
  const [secondarySelection, setSecondarySelection] =
    useState<SecondarySelectionState>({
      source: "default",
      chapterId: null,
    });

  const [chapterContentCache, setChapterContentCache] = useState<Map<number, string[]>>(new Map());
  const [chapterSaveStatus, setChapterSaveStatus] = useState<Map<number, EditorSaveStatus>>(new Map());
  const saveTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const latestSavePatchRef = useRef<Map<number, UpdateChapterRequest>>(new Map());
  const loadingChapterDetailRef = useRef<Set<number>>(new Set());

  const setChapterSaveState = useCallback((chapterId: number, status: EditorSaveStatus) => {
    startTransition(() => {
      setChapterSaveStatus((prev) => {
        const next = new Map(prev);
        next.set(chapterId, status);
        return next;
      });
    });
  }, []);

  const updateChapter = useCallback((
    chapterId: number,
    updater: (chapter: EditorChapter) => EditorChapter,
  ) => {
    setChapters((currentChapters) =>
      currentChapters.map((chapter) =>
        chapter.id === chapterId ? updater(chapter) : chapter,
      ),
    );
  }, []);

  const attemptChapterSave = useCallback((chapterId: number) => {
    const patchToSave = latestSavePatchRef.current.get(chapterId);
    if (!patchToSave || (patchToSave.title === undefined && patchToSave.content === undefined)) return;

    const requestPatch = { ...patchToSave };
    setChapterSaveState(chapterId, "saving");

    void updateNovelChapter({ chapterId, ...requestPatch })
      .then(() => {
        const latestPatch = latestSavePatchRef.current.get(chapterId);
        if (
          latestPatch &&
          latestPatch.title === requestPatch.title &&
          latestPatch.content === requestPatch.content
        ) {
          latestSavePatchRef.current.delete(chapterId);
          setChapterSaveState(chapterId, "saved");
        }
      })
      .catch(() => {
        const latestPatch = latestSavePatchRef.current.get(chapterId);
        if (
          latestPatch &&
          latestPatch.title === requestPatch.title &&
          latestPatch.content === requestPatch.content
        ) {
          setChapterSaveState(chapterId, "failed");
        }
      });
  }, [setChapterSaveState]);

  const scheduleChapterSave = useCallback((chapterId: number, patch: UpdateChapterRequest) => {
    if (chapterId <= 0 || (patch.title === undefined && patch.content === undefined)) return;

    const nextPatch = {
      ...(latestSavePatchRef.current.get(chapterId) ?? {}),
      ...patch,
    };
    latestSavePatchRef.current.set(chapterId, nextPatch);
    setChapterSaveState(chapterId, "saving");

    const existingTimer = saveTimersRef.current.get(chapterId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      saveTimersRef.current.delete(chapterId);
      attemptChapterSave(chapterId);
    }, EDITOR_AUTOSAVE.delayMs);

    saveTimersRef.current.set(chapterId, timer);
  }, [attemptChapterSave, setChapterSaveState]);

  const setChapterContent = useCallback((chapterId: number, content: string[]) => {
    setChapterContentCache((prev) => {
      const next = new Map(prev);
      next.set(chapterId, content);
      return next;
    });
    scheduleChapterSave(chapterId, { content: serializeEditorContent(content) });
  }, [scheduleChapterSave]);

  const setChapterTitle = useCallback((chapterId: number, title: string) => {
    updateChapter(chapterId, (chapter) => ({
      ...chapter,
      title,
    }));
    scheduleChapterSave(chapterId, { title });
  }, [scheduleChapterSave, updateChapter]);

  const handleCreateChapter = useCallback(async () => {
    const title = `第${chapters.length + 1}章`;
    try {
      const resp = await createNovelChapter({ bookId: workId, title });
      const newChapter = {
        ...mapChapterListItem(resp.data),
        ...mapChapterDetail(resp.data),
      };
      setChapters((prev) =>
        [...prev, newChapter].sort((a, b) => b.order - a.order),
      );
      setChapterContentCache((prev) => {
        const next = new Map(prev);
        next.set(newChapter.id, newChapter.content);
        return next;
      });
      setActiveChapterId(newChapter.id);
    } catch {
      // TODO: 接入 toast 提示
    }
  }, [workId, chapters.length]);

  const handleChapterAction = useCallback(async (chapterId: number, actionId: string) => {
    if (actionId !== "summary") return;
    try {
      const resp = await fetchChapterOutline(chapterId);
      const outlineContent = resp.data.content ?? [];
      const sourceChapter = chapters.find((c) => c.id === chapterId);
      const aiChapter: EditorChapter = {
        id: -chapterId,
        title: `AI大纲 - ${sourceChapter?.title ?? `第${chapterId}章`}`,
        words: countTextWords(outlineContent),
        order: 0,
        createdAt: new Date().toISOString(),
        content: outlineContent,
      };
      setChapters((prev) => [...prev.filter((c) => c.id > 0), aiChapter]);
      setRightPanelMode("split");
      setSecondarySelection({ source: "manual", chapterId: -chapterId });
    } catch {
      // TODO: 接入 toast 提示
    }
  }, [workId, chapters]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      try {
        const [bookResp, chaptersResp] = await Promise.all([
          fetchNovelBookInfo(workId),
          fetchNovelChapters(workId),
        ]);
        if (cancelled) return;

        const doc = buildEditorDocument(bookResp.data, chaptersResp.data);
        const defaultChapterId = doc.chapters[0]?.id ?? null;
        setDocument(doc);
        setChapters(doc.chapters);
        // TODO: 排序功能上线后，这里需要按用户排序规则调整打开时默认选中的章节。
        setActiveChapterId(defaultChapterId);
        setChapterContentCache(new Map());
        setChapterSaveStatus(new Map());
      } catch {
        if (!cancelled) {
          setDocument(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [workId]);

  useEffect(() => {
    const chapterIds = [activeChapterId, secondarySelection.chapterId].filter(
      (chapterId): chapterId is number => Boolean(chapterId && chapterId > 0),
    );
    const chapterId = chapterIds.find((id) => {
      if (chapterContentCache.has(id)) return false;
      if (latestSavePatchRef.current.has(id)) return false;
      return !loadingChapterDetailRef.current.has(id);
    });
    if (!chapterId) return;

    let cancelled = false;
    loadingChapterDetailRef.current.add(chapterId);

    fetchNovelChapter(chapterId)
      .then((resp) => {
        if (cancelled || latestSavePatchRef.current.has(chapterId)) return;
        const detail = mapChapterDetail(resp.data);
        setChapters((prev) =>
          prev.map((chapter) =>
            chapter.id === chapterId ? { ...chapter, ...detail } : chapter,
          ),
        );
        setChapterContentCache((prev) => {
          const next = new Map(prev);
          next.set(chapterId, detail.content);
          return next;
        });
      })
      .catch(() => undefined)
      .finally(() => {
        loadingChapterDetailRef.current.delete(chapterId);
      });

    return () => {
      cancelled = true;
    };
  }, [activeChapterId, secondarySelection.chapterId, chapterContentCache]);

  useEffect(() => {
    const handleOnline = () => {
      for (const chapterId of latestSavePatchRef.current.keys()) {
        if (!saveTimersRef.current.has(chapterId)) {
          attemptChapterSave(chapterId);
        }
      }
    };

    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, [attemptChapterSave]);

  useEffect(() => {
    return () => {
      for (const timer of saveTimersRef.current.values()) {
        clearTimeout(timer);
      }
      saveTimersRef.current.clear();
    };
  }, []);

  // 章节数变更时同步更新 document.meta
  useEffect(() => {
    setDocument((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        meta: prev.meta.map((item) =>
          item.id === "chapterCount" ? { ...item, value: String(chapters.length) } : item,
        ),
      };
    });
  }, [chapters.length]);

  if (isLoading) {
    return (
      <div className="grid h-dvh place-items-center bg-background">
        <p className="text-sm text-muted-foreground">加载中...</p>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="grid h-dvh place-items-center bg-background">
        <div className="rounded-3xl border border-dashed border-[#d6dde8] bg-white/90 px-8 py-10 text-center shadow-sm dark:border-white/10 dark:bg-card/90">
          <p className="text-base font-semibold text-[#1f2937] dark:text-foreground">
            {EDITOR_UI_TEXT.workNotFoundTitle}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {EDITOR_UI_TEXT.workNotFoundDescription}
          </p>
        </div>
      </div>
    );
  }

  const activeChapter = getActiveChapter(chapters, activeChapterId);
  const secondaryChapterId = secondarySelection.chapterId ?? activeChapterId;
  const secondaryChapter = getActiveChapter(chapters, secondaryChapterId);

  const handlePointerDown = (
    side: "left" | "right" | "split",
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    const container = side === "split" ? splitContainerRef.current : containerRef.current;
    if (!container) return;

    setDragging(side);
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = container.getBoundingClientRect();
    const startX = event.clientX;
    const startLeftWidth = leftWidth;
    const startRightWidth = rightWidth;
    const startSplitLeftRatio = splitLeftRatio;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const canvasMinWidth = Math.max(280, Math.round(rect.width * 0.25));
      if (side === "split") {
        const nextSplitLeftWidth = clamp(
          (rect.width * startSplitLeftRatio) / 100 + deltaX,
          SPLIT_PANEL_MIN,
          rect.width - SPLIT_PANEL_MIN,
        );
        setSplitLeftRatio((nextSplitLeftWidth / rect.width) * 100);
      } else if (side === "left") {
        const nextLeftWidth = clamp(
          startLeftWidth + deltaX,
          LEFT_PANEL_MIN,
          Math.min(LEFT_PANEL_MAX, rect.width - rightWidth - canvasMinWidth),
        );
        setLeftWidth(nextLeftWidth);
      } else {
        const nextRightWidth = clamp(
          startRightWidth - deltaX,
          RIGHT_PANEL_MIN,
          Math.min(rect.width - leftWidth - canvasMinWidth),
        );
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
      <EditorTopbar
        saveTime={document.saveTime}
        toolbarActions={document.toolbarActions}
        onToolbarAction={(actionId) => {
          if (actionId === "aiWrite") {
            setRightPanelMode((currentMode) => {
              if (currentMode === "aiWrite") return null;
              setRightWidth(AI_GENERATE_PANEL_DEFAULT);
              return "aiWrite";
            });
          }
        }}
      />

      <div
        ref={containerRef}
        className="flex min-h-0 flex-1 gap-0 pl-1 pr-0 pb-1 pt-1"
      >
        <div className="min-h-0 shrink-0" style={{ width: leftWidth }}>
          <EditorLeftPanel
            bookTitle={document.title}
            genre={document.genre}
            chapterCount={chapters.length}
            chapterTools={document.chapterTools}
            chapters={chapters}
            activeChapterId={activeChapterId}
            onSelectChapter={(chapterId) => {
              setActiveChapterId(chapterId);
            }}
            onCreateChapter={handleCreateChapter}
            onChapterAction={handleChapterAction}
          />
        </div>

        <EditorResizeHandle
          side="left"
          dragging={dragging === "left"}
          onPointerDown={handlePointerDown}
        />

        <div className="min-w-0 flex-1 pl-1">
          {rightPanelMode === "split" ? (
            <div ref={splitContainerRef} className="flex h-full min-h-0 gap-0">
              <div
                className="min-h-0 min-w-0 shrink-0"
                style={{ width: `${splitLeftRatio}%` }}
              >
                <EditorCanvas
                  chapter={activeChapter}
                  layout="split"
                  syncContent={
                    activeChapter
                      ? chapterContentCache.get(activeChapter.id) ?? null
                      : null
                  }
                  saveStatus={
                    activeChapter
                      ? chapterSaveStatus.get(activeChapter.id) ?? "idle"
                      : "idle"
                  }
                  onContentChange={(content) => {
                    if (!activeChapter) return;
                    setChapterContent(activeChapter.id, content);
                  }}
                  onTitleChange={(value) => {
                    if (!activeChapter) return;
                    setChapterTitle(activeChapter.id, value);
                  }}
                  onContentCountChange={(count) => {
                    if (!activeChapter) return;
                    updateChapter(activeChapter.id, (chapter) => ({
                      ...chapter,
                      words: count,
                    }));
                  }}
                />
              </div>

              <EditorResizeHandle
                side="split"
                dragging={dragging === "split"}
                onPointerDown={handlePointerDown}
              />

              <div className="min-h-0 min-w-0 flex-1 pl-1">
                <EditorSecondaryPanel
                  chapters={chapters}
                  activeChapterId={activeChapterId}
                  selectedChapterId={secondaryChapterId}
                  secondaryChapter={secondaryChapter}
                  syncContent={
                    secondaryChapter
                      ? chapterContentCache.get(secondaryChapter.id) ?? null
                      : null
                  }
                  saveStatus={
                    secondaryChapter
                      ? chapterSaveStatus.get(secondaryChapter.id) ?? "idle"
                      : "idle"
                  }
                  onContentChange={(content) => {
                    if (!secondaryChapter) return;
                    setChapterContent(secondaryChapter.id, content);
                  }}
                  onSelectionChange={(chapterId) => {
                    setSecondarySelection({
                      source: "manual",
                      chapterId,
                    });
                  }}
                  onTitleChange={(chapterId, value) => {
                    setChapterTitle(chapterId, value);
                  }}
                  onContentCountChange={(chapterId, count) => {
                    updateChapter(chapterId, (chapter) => ({
                      ...chapter,
                      words: count,
                    }));
                  }}
                />
              </div>
            </div>
          ) : (
            <EditorCanvas
              chapter={activeChapter}
              syncContent={
                activeChapter
                  ? chapterContentCache.get(activeChapter.id) ?? null
                  : null
              }
              saveStatus={
                activeChapter
                  ? chapterSaveStatus.get(activeChapter.id) ?? "idle"
                  : "idle"
              }
              onContentChange={(content) => {
                if (!activeChapter) return;
                setChapterContent(activeChapter.id, content);
              }}
              onTitleChange={(value) => {
                if (!activeChapter) return;
                setChapterTitle(activeChapter.id, value);
              }}
              onContentCountChange={(count) => {
                if (!activeChapter) return;
                updateChapter(activeChapter.id, (chapter) => ({
                  ...chapter,
                  words: count,
                }));
              }}
              onCanvasClick={() => setActiveChapterId(null)}
            />
          )}
        </div>

        {rightPanelMode !== "split" ? (
          <EditorResizeHandle
            side="right"
            dragging={dragging === "right"}
            onPointerDown={handlePointerDown}
          />
        ) : null}

        <div
          className="hidden min-h-0 shrink-0 md:block"
          style={{
            width:
              rightPanelMode === "split"
                ? SPLIT_CHAPTER_LIST_WIDTH
                : rightPanelMode
                  ? rightWidth
                  : 56,
          }}
        >
          <EditorRightPanel
            aiPanelConfig={AI_GENERATE_PANEL_CONFIG}
            meta={document.meta}
            insights={document.insights}
            chapters={chapters}
            activeChapterId={
              rightPanelMode === "split" ? secondaryChapterId : activeChapterId
            }
            activeMode={rightPanelMode}
            onModeChange={(mode) => {
              setRightPanelMode(mode);
              if (mode === "split") {
                setSecondarySelection({ source: "default", chapterId: activeChapterId });
              }
            }}
            onSelectChapter={(chapterId) => {
              if (rightPanelMode === "split") {
                setSecondarySelection({
                  source: "manual",
                  chapterId,
                });
              } else {
                setActiveChapterId(chapterId);
                setSecondarySelection({
                  source: "default",
                  chapterId: null,
                });
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
