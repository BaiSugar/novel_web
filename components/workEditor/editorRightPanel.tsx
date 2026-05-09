"use client";

import { Bot, BookText, Columns2, MessageCircleMore, Sparkles } from "lucide-react";

import { AiGeneratePanel } from "@/components/workEditor/aiGeneratePanel";
import { EditorChapterCard } from "@/components/workEditor/editorChapterCard";
import { EditorRightWorkCard } from "@/components/workEditor/editorRightWorkCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  AiGeneratePanelConfig,
  EditorChapter,
  EditorInfoItem,
  EditorInsightSection,
} from "@/types/workEditor";

const RIGHT_PANEL_TABS = [
  { id: "dialog", label: "对话", icon: MessageCircleMore },
  { id: "split", label: "双栏", icon: Columns2 },
] as const;

export type RightPanelTabId = (typeof RIGHT_PANEL_TABS)[number]["id"] | "aiWrite";

interface EditorRightPanelProps {
  aiPanelConfig: AiGeneratePanelConfig;
  meta: EditorInfoItem[];
  insights: EditorInsightSection[];
  chapters?: EditorChapter[];
  activeChapterId?: number | null;
  onSelectChapter?: (chapterId: number) => void;
  activeMode: RightPanelTabId | null;
  onModeChange: (mode: RightPanelTabId | null) => void;
}

export function EditorRightPanel({
  aiPanelConfig,
  meta,
  insights,
  chapters,
  activeChapterId,
  onSelectChapter,
  activeMode,
  onModeChange,
}: EditorRightPanelProps) {
  const handleTabClick = (tabId: RightPanelTabId) => {
    onModeChange(activeMode === tabId ? null : tabId);
  };

  return (
    <aside className="hidden h-full md:flex">
      {activeMode ? (
        activeMode === "aiWrite" ? (
          <AiGeneratePanel
            config={aiPanelConfig}
            onClose={() => onModeChange(null)}
          />
        ) : (
          <div className="min-w-0 flex-1 overflow-y-auto rounded-l-[24px] border border-r-0 border-[#e7edf5] bg-white/96 p-3 shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
            {activeMode === "dialog" ? (
              <>
                <EditorRightWorkCard meta={meta} />

                <div className="mt-3 flex flex-col gap-3">
                  {insights.map((section) => (
                    <Card
                      key={section.id}
                      className="gap-4 border-[#e7edf5] bg-white/96 py-4 shadow-none dark:border-white/10 dark:bg-card/95"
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
                </div>
              </>
            ) : (
              <div className="min-h-0 flex-1 space-y-3">
                {chapters && chapters.length > 0 ? (
                  chapters.map((chapter) => {
                    const active = chapter.id === activeChapterId;
                    return (
                      <EditorChapterCard
                        key={chapter.id}
                        chapter={chapter}
                        active={active}
                        onSelect={() => onSelectChapter?.(chapter.id)}
                        hideActions
                      />
                    );
                  })
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[#94a3b8]">
                    暂无章节
                  </div>
                )}
              </div>
            )}
          </div>
        )
      ) : null}

      <div
        className={cn(
          "ml-auto flex w-[56px] shrink-0 flex-col items-center border border-[#e7edf5] bg-white/98 py-3 shadow-[0_14px_38px_rgba(188,201,220,0.16)] dark:border-white/10 dark:bg-card/95 dark:shadow-none",
          activeMode ? "rounded-r-[24px]" : "rounded-[24px]",
        )}
      >
        <div className="flex w-full flex-col items-center gap-1.5">
          {RIGHT_PANEL_TABS.map((tab) => {
            const active = tab.id === activeMode;

            return (
              <div key={tab.id} className="relative flex w-full justify-center">
                <span
                  className={cn(
                    "absolute left-0 top-1/2 h-10 w-[3px] -translate-y-1/2 rounded-r-full bg-transparent transition-all duration-200",
                    active && "bg-[#2563eb]",
                  )}
                />

                <Button
                  variant="ghost"
                  onClick={() => handleTabClick(tab.id)}
                  className={cn(
                    "flex h-auto w-[44px] flex-col items-center gap-1 rounded-lg px-1.5 py-2.5 text-[#94a3b8] transition-all duration-200 hover:bg-[#f8fbff] hover:text-[#64748b] active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-white/[0.03]",
                    active && "bg-[#eef4ff] text-[#2563eb] hover:bg-[#eef4ff] hover:text-[#2563eb]",
                  )}
                >
                  <tab.icon className="size-4" />
                  <span className="text-[11px] font-medium">{tab.label}</span>
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}