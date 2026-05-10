"use client";

import type { CSSProperties, ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor } from "@tiptap/react";

import { EditorCanvasToolbar, type EditorToolbarActionId } from "@/components/workEditor/editorCanvasToolbar";
import { EditorCanvasEmptyState } from "@/components/workEditor/editorCanvasEmptyState";
import { EditorSelectionMenu } from "@/components/workEditor/editorSelectionMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EDITOR_LAYOUT, EDITOR_SAVE_STATUS_TEXT, type EditorLayoutSettings } from "@/lib/config/constants";
import { cn, countTextWords } from "@/lib/utils";
import type { EditorChapter, EditorSaveStatus } from "@/types/workEditor";

function createEditorDocument(content: string[]) {
  return {
    type: "doc",
    content:
      content.length > 0
        ? content.map((paragraph) => ({
            type: "paragraph",
            content: paragraph
              ? [
                  {
                    type: "text",
                    text: paragraph,
                  },
                ]
              : [],
          }))
        : [
            {
              type: "paragraph",
            },
          ],
  };
}

function extractParagraphsFromDoc(doc: unknown): string[] {
  if (!doc || typeof doc !== "object") return [];
  const d = doc as { content?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }> };
  if (!Array.isArray(d.content)) return [];
  return d.content
    .filter((node) => node.type === "paragraph")
    .map((node) => {
      if (!Array.isArray(node.content)) return "";
      return node.content
        .filter((child) => child.type === "text")
        .map((child) => child.text ?? "")
        .join("");
    });
}

function editorContentEqual(a: string[], b: string[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

interface EditorCanvasProps {
  chapter: EditorChapter | null;
  onTitleChange: (value: string) => void;
  onContentCountChange: (count: number) => void;
  layout?: "single" | "split";
  headerContent?: ReactNode;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  emptyStateActionLabel?: string;
  syncContent?: string[] | null;
  saveStatus?: EditorSaveStatus;
  onContentChange?: (content: string[]) => void;
  onCanvasClick?: () => void;
}

function getEditorLayoutStyles(settings: EditorLayoutSettings): CSSProperties {
  return {
    "--editor-title-font-size": `${settings.titleFontSizePx}px`,
    "--editor-title-line-height": `${settings.titleLineHeightPx}px`,
    "--editor-content-font-size": `${settings.contentFontSizePx}px`,
    "--editor-content-line-height": String(settings.contentLineHeight),
    "--editor-paragraph-spacing": `${settings.paragraphSpacingPx}px`,
  } as CSSProperties;
}

function ChapterTitleBar({
  titleValue,
  onTitleChange,
}: {
  titleValue: string;
  onTitleChange: (value: string) => void;
}) {
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        className="size-9 shrink-0 rounded-md border-0 bg-transparent text-[#64748b] shadow-none transition-all duration-200 hover:bg-[#f8fbff] hover:text-[#475569] active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-white/[0.03]"
      >
        <Sparkles className="size-4" />
      </Button>

      <div className="min-w-0 flex-1 self-stretch flex items-center">
        <Input
          value={titleValue}
          onChange={(event) => onTitleChange(event.target.value)}
          aria-label="章节标题"
          maxLength={35}
          className="h-full rounded-none border-0 bg-transparent px-0 py-0 text-[length:var(--editor-title-font-size)] leading-[var(--editor-title-line-height)] font-semibold text-[#1f2937] shadow-none focus-visible:ring-0 md:text-[length:var(--editor-title-font-size)] dark:text-foreground"
        />
      </div>

      <span className="shrink-0 text-sm font-medium text-[#64748b]">
        {titleValue.length} / 35
      </span>
    </>
  );
}

export function EditorCanvas({
  chapter,
  onTitleChange,
  onContentCountChange,
  layout = "single",
  headerContent,
  emptyStateTitle,
  emptyStateDescription,
  emptyStateActionLabel,
  syncContent,
  saveStatus = "idle",
  onContentChange,
  onCanvasClick,
}: EditorCanvasProps) {
  const editorDocument = useMemo(() => createEditorDocument(chapter?.content ?? []), [chapter?.content]);
  const [contentCount, setContentCount] = useState(chapter ? countTextWords(chapter.content) : 0);
  const [selectionCount, setSelectionCount] = useState(0);
  const isSplitLayout = layout === "split";
  const internalChangeRef = useRef(false);
  const programmaticUpdateRef = useRef(false);
  const editorLayoutStyles = useMemo(() => getEditorLayoutStyles(EDITOR_LAYOUT), []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        doc: {
          HTMLAttributes: {
            style:
              "font-size: var(--editor-content-font-size); line-height: var(--editor-content-line-height);",
          },
        },
      }),
      Placeholder.configure({
        placeholder: "开始输入正文内容",
      }),
    ],
    content: editorDocument,
    editorProps: {
      attributes: {
        class:
          "chapter-rich-editor px-1 py-2 text-[#374151] focus:outline-none dark:text-foreground/95 md:px-2 md:py-4",
        style:
          "font-size: var(--editor-content-font-size); line-height: var(--editor-content-line-height);",
      },
    },
    onCreate: ({ editor: currentEditor }) => {
      const count = countTextWords(currentEditor.getText());
      setContentCount(count);
      onContentCountChange(count);
    },
    onUpdate: ({ editor: currentEditor }) => {
      const count = countTextWords(currentEditor.getText());
      setContentCount(count);
      onContentCountChange(count);
      if (programmaticUpdateRef.current) {
        programmaticUpdateRef.current = false;
        return;
      }
      internalChangeRef.current = true;
      onContentChange?.(extractParagraphsFromDoc(currentEditor.getJSON()));
    },
    onSelectionUpdate: ({ editor: currentEditor }) => {
      setSelectionCount(
        currentEditor.state.doc
          .textBetween(currentEditor.state.selection.from, currentEditor.state.selection.to, "")
          .replace(/\s/g, "").length,
      );
    },
  });

  useEffect(() => {
    if (!editor) return;
    programmaticUpdateRef.current = true;
    editor.commands.setContent(editorDocument);
  }, [chapter?.id, editor, editorDocument]);

  useEffect(() => {
    if (!editor || !syncContent) return;
    if (internalChangeRef.current) {
      internalChangeRef.current = false;
      return;
    }
    const currentContent = extractParagraphsFromDoc(editor.getJSON());
    if (!editorContentEqual(currentContent, syncContent)) {
      programmaticUpdateRef.current = true;
      editor.commands.setContent(createEditorDocument(syncContent));
    }
  }, [syncContent, editor]);

  const handleToolbarAction = async (actionId: EditorToolbarActionId) => {
    if (!editor) return;

    switch (actionId) {
      case "undo":
        editor.chain().focus().undo().run();
        break;
      case "redo":
        editor.chain().focus().redo().run();
        break;
      case "copy":
        await navigator.clipboard.writeText(editor.getText());
        break;
      case "focus":
        editor.chain().focus("end").run();
        break;
      default:
        editor.chain().focus().run();
        break;
    }
  };

  return (
    <section
      style={editorLayoutStyles}
      className={cn(
        "relative flex h-full min-w-0 flex-1 flex-col overflow-hidden border border-[#e7edf5] bg-white/98 dark:border-white/10 dark:bg-card/95",
        isSplitLayout
          ? "rounded-none shadow-none"
          : "rounded-[24px] shadow-[0_10px_24px_rgba(188,201,220,0.14)] dark:shadow-none",
      )}
    >
      <div className={cn("flex items-center gap-1 border-b border-[#edf2f7] px-3 py-2 dark:border-white/10", isSplitLayout && "min-h-12")}>
        <EditorCanvasToolbar disabled={!chapter} onAction={handleToolbarAction} />
      </div>

      {chapter ? (
        <div
          className={cn(
            "flex items-center gap-2 border-b border-[#edf2f7] bg-white px-4 py-0 dark:border-white/10 dark:bg-card",
            isSplitLayout ? "md:px-4" : "md:px-6",
          )}
        >
          <ChapterTitleBar key={chapter.id} titleValue={chapter.title} onTitleChange={onTitleChange} />
        </div>
      ) : headerContent ? (
        <div
          className={cn(
            "flex items-center justify-between gap-3 border-b border-[#edf2f7] bg-white px-4 py-2 dark:border-white/10 dark:bg-card",
            isSplitLayout ? "md:px-4" : "md:px-6",
          )}
        >
          {headerContent}
        </div>
      ) : null}

      <div
        className="editor-canvas-scroll relative min-h-0 flex-1 overflow-y-auto bg-[radial-gradient(circle_at_center,rgba(241,245,249,0.8)_0%,rgba(244,247,252,0.62)_26%,rgba(248,250,252,0.2)_56%,rgba(255,255,255,0)_72%)] px-0"
        onClick={() => {
          if (chapter && editor) {
            editor.commands.focus();
          } else {
            onCanvasClick?.();
          }
        }}
      >
        {chapter ? (
          <>
            {editor ? <EditorSelectionMenu editor={editor} selectionCount={selectionCount} /> : null}

            <EditorContent
              key={chapter.id}
              editor={editor}
              className={cn("pt-0", !editor && "opacity-0")}
            />
          </>
        ) : (
          <EditorCanvasEmptyState
            title={emptyStateTitle}
            description={emptyStateDescription}
            actionLabel={emptyStateActionLabel}
          />
        )}
      </div>

      {chapter ? (
        <div className="pointer-events-none absolute bottom-2 right-3 z-50 flex items-center gap-2 text-sm text-[rgb(51,54,57)] dark:text-[rgba(255,255,255,0.82)]">
          {saveStatus !== "idle" ? (
            <span
              className={cn(
                "text-xs text-[#64748b] dark:text-muted-foreground",
                saveStatus === "failed" && "text-[#dc2626] dark:text-[#f87171]",
              )}
            >
              {EDITOR_SAVE_STATUS_TEXT[saveStatus]}
            </span>
          ) : null}
          <span>{contentCount}</span>
        </div>
      ) : null}
    </section>
  );
}
