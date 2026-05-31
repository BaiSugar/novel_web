"use client";

import {
  AlignJustify,
  Copy,
  Eraser,
  Maximize2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  ZoomIn,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export const EDITOR_TOOLBAR_ITEMS = [
  { id: "undo", icon: RotateCcw, label: "撤销" },
  { id: "redo", icon: RotateCw, label: "重做" },
  { id: "copy", icon: Copy, label: "复制" },
  { id: "focus", icon: Maximize2, label: "定位光标" },
  { id: "zoom", icon: ZoomIn, label: "缩放" },
  { id: "clear", icon: Eraser, label: "清理格式" },
  { id: "delete", icon: Trash2, label: "删除" },
  { id: "spark", icon: Sparkles, label: "AI辅助" },
  { id: "smartFormat", icon: AlignJustify, label: "智能排版" },
] as const;

export type EditorToolbarActionId = (typeof EDITOR_TOOLBAR_ITEMS)[number]["id"];

interface EditorCanvasToolbarProps {
  disabled: boolean;
  onAction: (actionId: EditorToolbarActionId) => void;
}

export function EditorCanvasToolbar({ disabled, onAction }: EditorCanvasToolbarProps) {
  return (
    <>
      {EDITOR_TOOLBAR_ITEMS.map((tool) => (
        <Tooltip key={tool.id}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-md text-[#475569] transition-all duration-200 hover:bg-[#f8fbff] active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-white/[0.03]"
              disabled={disabled}
              onClick={() => void onAction(tool.id)}
            >
              <tool.icon className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{tool.label}</TooltipContent>
        </Tooltip>
      ))}
    </>
  );
}