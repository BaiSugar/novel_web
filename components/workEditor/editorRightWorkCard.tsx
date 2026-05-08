"use client";

import { LayoutGrid } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EditorInfoItem } from "@/types/workEditor";

interface EditorRightWorkCardProps {
  meta: EditorInfoItem[];
}

export function EditorRightWorkCard({ meta }: EditorRightWorkCardProps) {
  return (
    <Card className="gap-4 border-[#e7edf5] bg-white/96 py-4 shadow-none dark:border-white/10 dark:bg-card/95">
      <CardHeader className="pb-0">
        <div className="flex items-center gap-2 text-[#f59e0b]">
          <LayoutGrid className="size-4" />
          <CardTitle className="text-sm">作品面板</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3">
        {meta.map((item) => (
          <div key={item.id} className="rounded-2xl bg-[#f8fbff] p-3 dark:bg-white/[0.03]">
            <p className="text-xs text-[#94a3b8]">{item.label}</p>
            <p className="mt-1 text-sm font-semibold text-[#1f2937] dark:text-foreground">{item.value}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}