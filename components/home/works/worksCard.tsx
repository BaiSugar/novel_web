"use client";

import { Moon } from "lucide-react";

import type { WorkItem } from "@/types/api";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return iso;
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}年${month}月${day}日 ${hours}时${minutes}分`;
}

function formatWords(words: number): string {
  if (words >= 10000) {
    return `${(words / 10000).toFixed(1)}万字`;
  }
  return `${words}字`;
}

interface WorksCardProps {
  work: WorkItem;
  onOpen?: (workId: number) => void;
}

export function WorksCard({ work, onOpen }: WorksCardProps) {
  const handleOpen = () => onOpen?.(work.id);

  return (
    <article
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={handleOpen}
      onKeyDown={(event) => {
        if (!onOpen) return;

        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleOpen();
        }
      }}
      className="flex h-full cursor-pointer flex-col overflow-hidden rounded-[18px] border border-[#edf2f7] bg-white shadow-[0_8px_20px_rgba(206,216,230,0.22)] transition-all duration-200 hover:-translate-y-1 hover:border-[#cfd9e6] hover:bg-[#f7fbff] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 dark:border-white/10 dark:bg-card dark:shadow-none"
    >
      <div className="flex gap-3 p-3 pb-0">
        <div className="relative h-[120px] w-[90px] shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-[#f8fafc] to-[#eef3f9] dark:from-muted/40 dark:to-muted/20">
          <div className="absolute right-1 top-0.5 text-[#f59e0b]">
            <Moon className="size-5" />
          </div>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-[11px] font-bold leading-tight text-[#f59e0b]/70 dark:text-[#f59e0b]/50">
            灵感<br />写作
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="mb-1 text-[13px] font-semibold leading-snug text-[#2d3748] dark:text-foreground line-clamp-2">
            {work.title}
          </h3>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-[22px] items-center rounded-full bg-[#e8f1ff] px-2.5 text-xs text-[#4f7fe8] dark:bg-primary/10 dark:text-primary">
              小说
            </span>
            <p className="text-xs text-[#6b7280] dark:text-muted-foreground">
              {formatWords(work.words)}
            </p>
          </div>
          <span className="mt-1 block text-xs text-[#6b7280] dark:text-muted-foreground">
            创建于:<br />{formatDate(work.updatedAt)}
          </span>
        </div>
      </div>

      <div className="mt-auto flex gap-2 p-3 pt-2">
        <button
          className="flex-1 h-[34px] rounded-lg border border-input bg-background text-xs transition-all duration-200 hover:bg-muted active:scale-[0.97]"
          onClick={(event) => event.stopPropagation()}
        >
          新建章节
        </button>
        <button
          className="flex-1 h-[34px] rounded-lg border border-input bg-background text-xs transition-all duration-200 hover:bg-muted active:scale-[0.97]"
          onClick={(event) => event.stopPropagation()}
        >
          导入章节
        </button>
        <button
          className="flex-1 h-[34px] rounded-lg border border-input bg-background text-xs transition-all duration-200 hover:bg-muted active:scale-[0.97]"
          onClick={(event) => {
            event.stopPropagation();
            handleOpen();
          }}
        >
          作品管理
        </button>
      </div>
    </article>
  );
}