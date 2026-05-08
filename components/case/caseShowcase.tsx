"use client";

import { ChevronRight, MessageSquareShare } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CaseItem } from "@/types/case";
import { CaseCard } from "./caseCard";
import { CaseDetailModal } from "./caseDetailModal";

interface CaseShowcaseProps {
  onMoreClick?: () => void;
}

export function CaseShowcase({ onMoreClick }: CaseShowcaseProps) {
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCases = async () => {
    setLoading(true);
    try {
      const { fetchCases } = await import("@/lib/api/case");
      const result = await fetchCases({ page: 1, per_page: 20 });
      setCases(result.data.data ?? []);
    } catch (err) {
      console.error("加载案例失败:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const runInitialLoad = async () => {
      await loadCases();
    };

    void runInitialLoad();
  }, []);

  const handleViewDetail = async (item: CaseItem) => {
    setSelectedCase(item);
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const { fetchCaseDetail } = await import("@/lib/api/case");
      const result = await fetchCaseDetail(item.id);
      setSelectedCase({ ...item, ...result.data });
    } catch (err) {
      console.error("加载案例详情失败:", err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleLike = async () => {
    if (!selectedCase) return;
    try {
      const { likeCase } = await import("@/lib/api/case");
      const result = await likeCase(selectedCase.id);
      setSelectedCase((prev) =>
        prev
          ? {
              ...prev,
              likes: result.data.likes_count,
              is_liked: result.data.is_liked,
            }
          : prev
      );
    } catch (err) {
      console.error("点赞失败:", err);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold">真实用户分享</h3>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadCases}>
            <MessageSquareShare className="mr-1 size-4" />
            我要分享
          </Button>
          <Button variant="ghost" size="sm" onClick={onMoreClick}>
            更多
            <ChevronRight className="ml-1 size-4" />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[3/2] w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : cases.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cases.map((item) => (
            <CaseCard
              key={item.id}
              caseItem={item}
              showViewDetail
              onReadMore={() => handleViewDetail(item)}
              onLike={handleLike}
            />
          ))}
        </div>
      ) : (
        <div className="flex h-40 items-center justify-center rounded-xl border border-dashed">
          <p className="text-sm text-muted-foreground">暂无用户案例</p>
        </div>
      )}

      <CaseDetailModal
        open={detailOpen}
        onOpenChange={setDetailOpen}
        caseData={selectedCase as CaseItem & { content: string }}
        loading={detailLoading}
        onLike={handleLike}
      />
    </div>
  );
}
