"use client";

import { EDITOR_UI_TEXT } from "@/lib/config/constants";
import { Button } from "@/components/ui/button";

interface EditorCanvasEmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
}

export function EditorCanvasEmptyState({
  title = EDITOR_UI_TEXT.emptyEditorTitle,
  description,
  actionLabel,
}: EditorCanvasEmptyStateProps) {
  return (
    <div className="flex h-full min-h-[520px] flex-col items-center justify-center text-center">
      <div className="grid size-[68px] place-items-center rounded-full bg-[#f59e0b] text-white shadow-[0_20px_40px_rgba(245,158,11,0.28)]">
        <span className="text-[2.5rem] font-bold">!</span>
      </div>
      <h2 className="mt-8 text-[2.5rem] font-semibold text-[#1f2937] dark:text-foreground">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 max-w-[20rem] text-sm leading-6 text-[#94a3b8] dark:text-muted-foreground">
          {description}
        </p>
      ) : null}
      {actionLabel ? (
        <Button
          variant="outline"
          disabled
          className="mt-6 rounded-full px-6 transition-all duration-200 active:scale-[0.97]"
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}