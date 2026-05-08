"use client";

import {
  Copy,
  Eraser,
  Maximize2,
  MousePointer2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  ZoomIn,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor } from "@tiptap/react";

import { EditorSelectionMenu } from "@/components/workEditor/editorSelectionMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { EMPTY_EDITOR_TITLE } from "@/lib/mock/workEditor";
import type { EditorChapter } from "@/types/workEditor";

const EDITOR_TOOLBAR = [
  { id: "undo", icon: RotateCcw, label: "撤销" },
  { id: "redo", icon: RotateCw, label: "重做" },
  { id: "copy", icon: Copy, label: "复制" },
  { id: "focus", icon: Maximize2, label: "定位光标" },
  { id: "zoom", icon: ZoomIn, label: "缩放" },
  { id: "clear", icon: Eraser, label: "清理格式" },
  { id: "delete", icon: Trash2, label: "删除" },
  { id: "spark", icon: Sparkles, label: "AI辅助" },
  { id: "cursor", icon: MousePointer2, label: "选择模式" },
] as const;

function countContentWords(content: string[]) {
  return content.join("").replace(/\s/g, "").length;
}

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

interface EditorCanvasProps {
  chapter: EditorChapter | null;
  onTitleChange: (value: string) => void;
  onContentCountChange: (count: number) => void;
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

      <div className="min-w-0 flex-1">
        <Input
          value={titleValue}
          onChange={(event) => onTitleChange(event.target.value)}
          aria-label="章节标题"
          maxLength={35}
          className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-[1.75rem] font-semibold text-[#1f2937] shadow-none focus-visible:ring-0 dark:text-foreground"
        />
      </div>

      <span className="shrink-0 text-sm font-medium text-[#64748b]">
        {titleValue.length} / 35
      </span>
    </>
  );
}

export function EditorCanvas({ chapter, onTitleChange, onContentCountChange }: EditorCanvasProps) {
  const editorDocument = useMemo(() => createEditorDocument(chapter?.content ?? []), [chapter?.content]);
  const [contentCount, setContentCount] = useState(chapter ? countContentWords(chapter.content) : 0);
  const [selectionCount, setSelectionCount] = useState(0);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "开始输入正文内容",
      }),
    ],
    content: editorDocument,
    editorProps: {
      attributes: {
        class:
          "chapter-rich-editor min-h-full px-2 py-2 text-[2rem] leading-[2.15] text-[#374151] focus:outline-none dark:text-foreground/95 md:px-4 md:py-4",
      },
    },
    onCreate: ({ editor: currentEditor }) => {
      const count = currentEditor.getText().replace(/\s/g, "").length;
      setContentCount(count);
      onContentCountChange(count);
    },
    onUpdate: ({ editor: currentEditor }) => {
      const count = currentEditor.getText().replace(/\s/g, "").length;
      setContentCount(count);
      onContentCountChange(count);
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
    editor.commands.setContent(editorDocument);
  }, [chapter?.id, editor, editorDocument]);

  const handleToolbarAction = async (actionId: (typeof EDITOR_TOOLBAR)[number]["id"]) => {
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
    <section className="flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-[24px] border border-[#e7edf5] bg-white/98 shadow-[0_10px_24px_rgba(188,201,220,0.14)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
      <div className="flex items-center gap-1 border-b border-[#edf2f7] px-3 py-2 dark:border-white/10">
        {EDITOR_TOOLBAR.map((tool) => (
          <Tooltip key={tool.id}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="rounded-md text-[#475569] transition-all duration-200 hover:bg-[#f8fbff] active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-white/[0.03]"
                disabled={!chapter}
                onClick={() => void handleToolbarAction(tool.id)}
              >
                <tool.icon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{tool.label}</TooltipContent>
          </Tooltip>
        ))}
      </div>

      {chapter ? (
        <div className="flex items-center gap-2 border-b border-[#edf2f7] bg-white px-4 py-2 dark:border-white/10 dark:bg-card md:px-6">
          <ChapterTitleBar key={chapter.id} titleValue={chapter.title} onTitleChange={onTitleChange} />
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_center,rgba(241,245,249,0.8)_0%,rgba(244,247,252,0.62)_26%,rgba(248,250,252,0.2)_56%,rgba(255,255,255,0)_72%)] px-4 py-1 md:px-6">
        {chapter ? (
          <>
            {editor ? <EditorSelectionMenu editor={editor} selectionCount={selectionCount} /> : null}

            <EditorContent
              key={chapter.id}
              editor={editor}
              className={cn("min-h-full pt-0", !editor && "opacity-0")}
            />
          </>
        ) : (
          <div className="flex h-full min-h-[520px] flex-col items-center justify-center text-center">
            <div className="grid size-[68px] place-items-center rounded-full bg-[#f59e0b] text-white shadow-[0_20px_40px_rgba(245,158,11,0.28)]">
              <span className="text-[2.5rem] font-bold">!</span>
            </div>
            <h2 className="mt-8 text-[2.5rem] font-semibold text-[#1f2937] dark:text-foreground">
              {EMPTY_EDITOR_TITLE}
            </h2>
          </div>
        )}

        {chapter ? (
          <div className="absolute bottom-1 right-3 z-50 text-sm text-[rgb(51,54,57)] dark:text-[rgba(255,255,255,0.82)]">
            {contentCount}
          </div>
        ) : null}
      </div>
    </section>
  );
}
