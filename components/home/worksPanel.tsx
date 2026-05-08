"use client";

import { Grid3X3, LayoutList, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createWorks } from "@/lib/mock/works";
import { cn } from "@/lib/utils";
import type { WorkItem } from "@/types/api";

const TABS = ["作品", "已归档", "回收站"] as const;

function formatWords(words: number) {
  return words >= 10000 ? `${(words / 10000).toFixed(1)} 万字` : `${words} 字`;
}

interface WorkCardProps {
  work: WorkItem;
  onOpen: (workId: number) => void;
}

function WorkCard({ work, onOpen }: WorkCardProps) {
  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => onOpen(work.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(work.id);
        }
      }}
      className="flex h-full cursor-pointer flex-col border-[#e7edf5] bg-white/90 shadow-[0_12px_30px_rgba(181,198,220,0.22)] transition-all duration-200 hover:-translate-y-1.5 hover:border-[#cfd9e6] hover:bg-[#f4f8ff] hover:shadow-[0_34px_72px_rgba(181,198,220,0.52),0_12px_28px_rgba(154,173,199,0.26),0_0_0_1px_rgba(219,231,255,0.92)] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 dark:border-white/10 dark:bg-card/90 dark:shadow-none dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:shadow-[0_30px_60px_rgba(0,0,0,0.4),0_12px_24px_rgba(0,0,0,0.24),0_0_0_1px_rgba(255,255,255,0.08)]"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <Badge variant={work.status === "已完结" ? "secondary" : "default"}>{work.status}</Badge>
          <span className="text-xs text-muted-foreground transition-colors duration-200 group-hover/card:text-foreground/80">
            {formatWords(work.words)}
          </span>
        </div>
        <CardTitle className="text-base transition-colors duration-200 group-hover/card:text-[#111827] dark:group-hover/card:text-white">
          {work.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="text-sm text-muted-foreground transition-colors duration-200 group-hover/card:text-muted-foreground/90">
          {work.description}
        </p>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-xs text-muted-foreground transition-colors duration-200 group-hover/card:text-foreground/70">
          最近更新 {work.updatedAt}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 sm:flex-none"
          onClick={(event) => {
            event.stopPropagation();
            onOpen(work.id);
          }}
        >
          新建章节
        </Button>
        <Button
          size="sm"
          className="flex-1 sm:flex-none"
          onClick={(event) => {
            event.stopPropagation();
            onOpen(work.id);
          }}
        >
          继续创作
        </Button>
      </CardFooter>
    </Card>
  );
}

export function WorksPanel() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("作品");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const works = useMemo(() => createWorks(), []);

  const filteredWorks = useMemo(() => {
    return works.filter((work) => {
      if (activeTab !== "作品" && work.status === "连载中") {
        return false;
      }

      if (!search.trim()) {
        return true;
      }

      return work.title.includes(search.trim()) || work.description?.includes(search.trim()) === true;
    });
  }, [activeTab, search, works]);

  return (
    <div className="flex min-h-0 flex-1 flex-col py-4 md:py-6">
      <div className="mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col px-2 md:px-4">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] border border-[#e7edf5] bg-white/90 shadow-[0_12px_30px_rgba(181,198,220,0.22)] dark:border-white/10 dark:bg-card/90 dark:shadow-none">
          <div className="flex h-[52px] items-end gap-2 overflow-x-auto border-b border-[#edf2f7] px-3 md:gap-5 md:px-5 dark:border-white/10">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "flex h-[52px] items-center whitespace-nowrap border-b-2 bg-transparent px-4 text-[15px] transition-colors duration-200",
                  tab === activeTab
                    ? "border-[#10b981] font-bold text-[#10b981] dark:text-emerald-400"
                    : "border-transparent text-[#4b5563] hover:text-foreground dark:text-muted-foreground",
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf2f7] bg-[#f6f9fc] px-3 py-2.5 md:px-[18px] dark:border-white/10 dark:bg-muted/30">
            <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto">
              <Button variant="ghost" className="min-w-[8rem] flex-1 justify-center text-amber-500 hover:bg-amber-50 sm:flex-none dark:hover:bg-amber-950/30">
                <Plus className="size-4" />
                新建作品
              </Button>
              <Button variant="outline" className="min-w-[8rem] flex-1 sm:flex-none">
                导入作品
              </Button>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto lg:justify-end">
              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === "grid" ? "default" : "outline"}
                  size="icon-sm"
                  onClick={() => setViewMode("grid")}
                >
                  <Grid3X3 className="size-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "outline"}
                  size="icon-sm"
                  onClick={() => setViewMode("list")}
                >
                  <LayoutList className="size-4" />
                </Button>
              </div>

              <div className="relative min-w-0 flex-1 sm:flex-none">
                <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="搜索作品"
                  className="w-full pl-8 sm:w-[180px]"
                />
              </div>

              <Button variant="outline" className="min-w-[7rem] flex-1 sm:flex-none">
                批量管理
              </Button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-[18px]">
            {filteredWorks.length > 0 ? (
              <div
                className={cn(
                  "grid gap-[18px]",
                  viewMode === "grid"
                    ? "grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    : "grid-cols-1",
                )}
              >
                <Card className="flex min-h-[220px] flex-col items-center justify-center gap-4 border-2 border-dashed border-[#d6dde8] bg-transparent transition-all duration-200 hover:-translate-y-1.5 hover:border-[#b9c6d8] hover:bg-[#f1f7ff] hover:shadow-[0_30px_60px_rgba(181,198,220,0.34),0_10px_24px_rgba(154,173,199,0.2),0_0_0_1px_rgba(219,231,255,0.88)] dark:border-white/15 dark:hover:border-white/25 dark:hover:bg-white/[0.04] dark:hover:shadow-[0_26px_50px_rgba(0,0,0,0.34),0_10px_22px_rgba(0,0,0,0.2),0_0_0_1px_rgba(255,255,255,0.08)]">
                  <div className="grid size-[86px] place-items-center rounded-full border-[5px] border-[#6b7280] text-[54px] leading-none text-[#6b7280] transition-all duration-200 group-hover/card:scale-105 group-hover/card:border-[#4b5563] group-hover/card:text-[#4b5563] dark:border-muted-foreground/50 dark:text-muted-foreground/50 dark:group-hover/card:border-muted-foreground dark:group-hover/card:text-muted-foreground">
                    +
                  </div>
                  <h3 className="text-base font-semibold text-[#4b5563] transition-colors duration-200 group-hover/card:text-[#111827] dark:text-muted-foreground dark:group-hover/card:text-white">
                    新建作品
                  </h3>
                  <div className="flex w-full flex-wrap gap-2 px-4">
                    <Button className="flex-1">立即创建</Button>
                    <Button variant="outline" className="flex-1">
                      导入草稿
                    </Button>
                  </div>
                </Card>

                {filteredWorks.map((work) => (
                  <WorkCard key={work.id} work={work} onOpen={(workId) => router.push(`/works/${workId}`)} />
                ))}
              </div>
            ) : (
              <div className="flex min-h-[18rem] flex-col items-center justify-center text-center">
                <p className="text-sm text-muted-foreground">没有匹配的作品</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
