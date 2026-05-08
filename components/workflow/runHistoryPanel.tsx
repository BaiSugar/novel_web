"use client";

import { useState } from "react";

import type { WorkflowRunRecord } from "@/types/workflow";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

interface RunHistoryPanelProps {
  workflowId: number | null;
  open: boolean;
  onClose: () => void;
}

export function RunHistoryPanel({ workflowId, open, onClose }: RunHistoryPanelProps) {
  const [records, setRecords] = useState<WorkflowRunRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = async () => {
    if (!workflowId) return;
    setLoading(true);
    try {
      setRecords([]);
    } catch (err) {
      console.error("加载运行历史失败:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-80 border-l bg-card shadow-lg">
      <div className="flex h-14 items-center justify-between border-b px-4">
        <h3 className="font-semibold">运行历史</h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 hover:bg-muted transition-colors"
        >
          <span className="sr-only">关闭</span>
          <svg className="size-4" viewBox="0 0 15 15" fill="none">
            <path d="M11.78 3.22a.75.75 0 0 1 0 1.06L8.06 8l3.72 3.72a.75.75 0 1 1-1.06 1.06L7 9.06l-3.72 3.72a.75.75 0 0 1-1.06-1.06L5.94 8 2.22 4.28a.75.75 0 0 1 1.06-1.06L7 6.94l3.72-3.72a.75.75 0 0 1 1.06 0Z" fill="currentColor"/>
          </svg>
        </button>
      </div>

      <ScrollArea className="h-[calc(100%-3.5rem)]">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : records.length > 0 ? (
          <div className="divide-y">
            {records.map((record) => (
              <div key={record.id} className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {record.workflow_id}
                  </span>
                  <span
                    className={`text-xs ${
                      record.status === "success"
                        ? "text-green-600"
                        : record.status === "failed"
                          ? "text-red-600"
                          : "text-yellow-600"
                    }`}
                  >
                    {record.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  开始于 {record.created_at}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-40 items-center justify-center">
            <p className="text-sm text-muted-foreground">暂无运行记录</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}