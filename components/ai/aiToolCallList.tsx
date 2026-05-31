"use client";

import { CircleAlert, Loader2 } from "lucide-react";

import { EDITOR_AI_CHAT_PANEL_TEXT } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import type { EditorAiChatToolEvent } from "@/types/workEditor";

interface AiToolCallListProps {
  toolEvents: EditorAiChatToolEvent[] | undefined;
  expandedToolCallId: string | null;
  onToggleExpand: (toolCallId: string) => void;
  className?: string;
}

export function AiToolCallList({
  toolEvents,
  expandedToolCallId,
  onToggleExpand,
  className = "mt-3 space-y-2 text-xs leading-5 text-slate-600 dark:text-muted-foreground",
}: AiToolCallListProps) {
  if (!toolEvents?.length) return null;

  return (
    <div className={className}>
      {toolEvents.map((toolEvent) => {
        const expanded = expandedToolCallId === toolEvent.toolCallId;
        const failed = toolEvent.status === "failed";
        const interrupted = toolEvent.status === "interrupted";
        const alertTone = failed || interrupted;
        const detailEmptyText = alertTone
          ? (toolEvent.items[0]?.detail ?? EDITOR_AI_CHAT_PANEL_TEXT.toolCallFailedDetail)
          : EDITOR_AI_CHAT_PANEL_TEXT.toolResultEmpty;

        return (
          <button
            key={toolEvent.id}
            type="button"
            className={cn(
              "block w-full rounded-2xl border p-2 text-left transition-all duration-200 active:scale-[0.99]",
              alertTone
                ? "border-rose-100 bg-rose-50/70 hover:border-rose-200 hover:bg-rose-50 dark:border-rose-500/25 dark:bg-rose-500/10"
                : "border-emerald-100 bg-emerald-50/45 hover:border-emerald-200 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/10",
            )}
            onClick={() => onToggleExpand(toolEvent.toolCallId)}
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className={cn(
                "min-w-0 font-medium",
                alertTone ? "text-rose-700 dark:text-rose-200" : "text-slate-700 dark:text-foreground",
              )}
              >
                <span className="truncate">{toolEvent.title}</span>
              </div>
              {toolEvent.status === "running" ? (
                <Loader2 className="size-3.5 shrink-0 animate-spin text-blue-500 dark:text-blue-300" />
              ) : alertTone ? (
                <CircleAlert className="size-3.5 shrink-0 text-rose-500 dark:text-rose-300" />
              ) : null}
            </div>
            {expanded ? (
              <div className="mt-2 space-y-2 rounded-xl border border-white/80 bg-white/80 p-2 dark:border-white/10 dark:bg-white/[0.04]">
                {toolEvent.items.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-muted-foreground">
                      {EDITOR_AI_CHAT_PANEL_TEXT.toolResultItemsLabel}
                    </p>
                    {toolEvent.items.map((item, index) => (
                      <div
                        key={`${toolEvent.toolCallId}-${index}-${item.title}`}
                        className="rounded-xl border border-slate-100 bg-white/70 px-2.5 py-2 dark:border-white/10 dark:bg-white/[0.03]"
                      >
                        <p className="text-xs font-semibold text-slate-700 dark:text-foreground">
                          {item.title}
                        </p>
                        <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-muted-foreground">
                          {item.detail ?? EDITOR_AI_CHAT_PANEL_TEXT.toolDetailEmpty}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={cn(
                    "text-[11px]",
                    alertTone ? "text-rose-500 dark:text-rose-300" : "text-slate-400 dark:text-muted-foreground",
                  )}
                  >
                    {detailEmptyText}
                  </p>
                )}
              </div>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}