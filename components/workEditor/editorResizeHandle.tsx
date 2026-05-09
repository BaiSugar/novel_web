"use client";

import type { PointerEvent } from "react";

import { cn } from "@/lib/utils";

interface EditorResizeHandleProps {
  side: "left" | "right" | "split";
  dragging: boolean;
  onPointerDown: (side: "left" | "right" | "split", event: PointerEvent<HTMLButtonElement>) => void;
}

export function EditorResizeHandle({
  side,
  dragging,
  onPointerDown,
}: EditorResizeHandleProps) {
  return (
    <div className="group relative z-20 hidden w-0 shrink-0 md:block">
      <button
        type="button"
        aria-label="拖拽调整宽度"
        className="absolute inset-y-0 left-1/2 flex w-3 -translate-x-1/2 cursor-col-resize items-center justify-center"
        onPointerDown={(event) => onPointerDown(side, event)}
      >
        <span
          className={cn(
            "h-full w-[2px] rounded-full bg-[#e2e8f0] transition-all duration-200 group-hover:bg-[#3b82f6]/70 dark:bg-white/10",
            dragging && "bg-[#3b82f6]",
          )}
        />
        <span
          className={cn(
            "pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-md bg-[#111827] px-2 py-1 text-xs text-white shadow-lg group-hover:block",
            dragging && "block",
          )}
        >
          拖拽调整宽度
        </span>
      </button>
    </div>
  );
}
