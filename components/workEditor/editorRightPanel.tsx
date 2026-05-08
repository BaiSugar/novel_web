"use client";

import { Bot, BookText, LayoutGrid, Sparkles } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EditorInfoItem, EditorInsightSection } from "@/types/workEditor";

interface EditorRightPanelProps {
  meta: EditorInfoItem[];
  insights: EditorInsightSection[];
}

export function EditorRightPanel({ meta, insights }: EditorRightPanelProps) {
  return (
    <aside className="hidden h-full flex-col gap-3 overflow-y-auto md:flex">
      <Card className="gap-4 border-[#e7edf5] bg-white/96 py-4 shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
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

      {insights.map((section) => (
        <Card
          key={section.id}
          className="gap-4 border-[#e7edf5] bg-white/96 py-4 shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:shadow-none"
        >
          <CardHeader className="pb-0">
            <div className="flex items-center gap-2 text-[#f59e0b]">
              {section.id === "memory" ? <Bot className="size-4" /> : <Sparkles className="size-4" />}
              <CardTitle className="text-sm">{section.title}</CardTitle>
            </div>
            <p className="text-xs text-muted-foreground">{section.description}</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {section.items.map((item) => (
              <div key={item} className="flex gap-2 rounded-2xl bg-[#f8fbff] p-3 text-sm text-[#475569] dark:bg-white/[0.03] dark:text-muted-foreground">
                <BookText className="mt-0.5 size-4 shrink-0 text-[#f59e0b]" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </aside>
  );
}
