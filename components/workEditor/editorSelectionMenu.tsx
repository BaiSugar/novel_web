"use client";

import { CircleCheck, Eraser, Sparkles } from "lucide-react";
import type { Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";

import { cn } from "@/lib/utils";

function countNonWhitespaceText(value: string) {
  return value.replace(/\s/g, "").length;
}

const SELECTION_ACTIONS = [
  { id: "polish", label: "AI扩写润色", className: "bg-[linear-gradient(135deg,#4f8df7_0%,#3b82f6_100%)]" },
  { id: "review", label: "AI审稿", className: "bg-[linear-gradient(135deg,#a855f7_0%,#7c3aed_100%)]" },
  { id: "rewrite", label: "AI改写(追问)", className: "bg-[linear-gradient(135deg,#22c55e_0%,#10b981_100%)]" },
  { id: "fix", label: "AI纠错", className: "bg-[linear-gradient(135deg,#14b8a6_0%,#0f766e_100%)]" },
] as const;

interface EditorSelectionMenuProps {
  editor: Editor;
  selectionCount: number;
  onPolishSelection?: (selectedText: string) => void;
}

function getSelectedText(editor: Editor) {
  const { from, to, empty } = editor.state.selection;
  if (empty) return "";
  return editor.state.doc.textBetween(from, to, "\n").trim();
}

export function EditorSelectionMenu({ editor, selectionCount, onPolishSelection }: EditorSelectionMenuProps) {
  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: "top" }}
      shouldShow={({ editor: currentEditor }) => {
        const { empty } = currentEditor.state.selection;
        return (
          !empty &&
          countNonWhitespaceText(
            currentEditor.state.doc.textBetween(
              currentEditor.state.selection.from,
              currentEditor.state.selection.to,
              "",
            ),
          ) > 0
        );
      }}
      className="overflow-hidden rounded-3xl border border-[#e8edf5] bg-white shadow-[0_12px_28px_rgba(15,23,42,0.18)]"
    >
      <div className="w-[440px] max-w-[calc(100vw-2rem)]">
        <div className="flex items-center justify-between border-b border-[#eef2f7] px-3 py-1.5">
          <span className="text-xs font-medium text-[#64748b]">{selectionCount}字</span>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-xl px-1.5 py-0.5 text-[#f59e0b] transition-all duration-200 hover:bg-[#fef3c7] hover:text-[#d97706] active:scale-[0.97]"
            >
              <Sparkles className="size-3 fill-current" />
              高亮
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-xl px-1.5 py-0.5 text-[#475569] transition-all duration-200 hover:bg-[#f1f5f9] hover:text-[#1f2937] active:scale-[0.97]"
            >
              <Eraser className="size-3" />
              清除
            </button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2.5 p-2.5">
          {SELECTION_ACTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2.5 text-xs font-semibold text-white transition-all duration-200 hover:brightness-105 active:scale-[0.97]",
                item.className,
              )}
              onClick={() => {
                if (item.id === "polish") {
                  onPolishSelection?.(getSelectedText(editor));
                }
              }}
            >
              <CircleCheck className="size-3.5" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </BubbleMenu>
  );
}
