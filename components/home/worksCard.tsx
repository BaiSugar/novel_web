"use client";

import { Moon } from "lucide-react";

import type { WorkItem } from "@/types/api";

function formatWords(words: number): string {
  if (words >= 10000) {
    return `${(words / 10000).toFixed(1)}万字`;
  }
  return `${words}字`;
}

interface WorksCardProps {
  work: WorkItem;
}

export function WorksCard({ work }: WorksCardProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] border border-[#edf2f7] bg-white shadow-[0_8px_20px_rgba(206,216,230,0.22)] dark:border-white/10 dark:bg-card dark:shadow-none">
      {/* 上部：封面左 + 信息右 */}
      <div className="flex gap-3 p-3 pb-0">
        {/* 封面 */}
        <div className="relative h-[120px] w-[90px] shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-[#f8fafc] to-[#eef3f9] dark:from-muted/40 dark:to-muted/20">
          {/* 月亮图标 */}
          <div className="absolute right-1 top-0.5 text-[#f59e0b]">
            <Moon className="size-5" />
          </div>
          {/* Logo 水印 */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-[11px] font-bold leading-tight text-[#f59e0b]/70 dark:text-[#f59e0b]/50">
            星月<br />写作
          </div>
        </div>

        {/* 信息区 */}
        <div className="min-w-0 flex-1">
          <h3 className="mb-1 text-sm font-semibold leading-snug text-[#2d3748] dark:text-foreground line-clamp-2">
            {work.title}
          </h3>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-[22px] items-center rounded-full bg-[#e8f1ff] px-2.5 text-xs text-[#4f7fe8] dark:bg-primary/10 dark:text-primary">
              小说
            </span>
            <p className="text-[13px] text-[#6b7280] dark:text-muted-foreground">
              {formatWords(work.words)}
            </p>
          </div>
          <span className="mt-1 block text-[13px] text-[#6b7280] dark:text-muted-foreground">
            创建于:{work.updatedAt}
          </span>
        </div>
      </div>

      {/* 下部：操作按钮 */}
      <div className="flex gap-2 p-3 pt-2">
        <button className="flex-1 h-[34px] rounded-lg border border-input bg-background text-[13px] transition-all duration-200 hover:bg-muted active:scale-[0.97]">
          新建章节
        </button>
        <button className="flex-1 h-[34px] rounded-lg border border-input bg-background text-[13px] transition-all duration-200 hover:bg-muted active:scale-[0.97]">
          导入章节
        </button>
        <button className="flex-1 h-[34px] rounded-lg border border-input bg-background text-[13px] transition-all duration-200 hover:bg-muted active:scale-[0.97]">
          作品管理
        </button>
      </div>
    </article>
  );
}