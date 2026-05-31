"use client";

import {
  Columns2,
  MessageCircleMore,
  Tags,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";

import { AiGeneratePanel } from "@/components/workEditor/aiGeneratePanel";
import { ContextLibraryDialog } from "@/components/workEditor/contextLibraryDialog";
import { EditorAiChatPanel } from "@/components/workEditor/editorAiChatPanel";
import { EditorChapterCard } from "@/components/workEditor/editorChapterCard";
import { Button } from "@/components/ui/button";
import { fetchContextLibraryItems } from "@/lib/api/contextLibrary";
import { fetchNovelCharacters } from "@/lib/api/novel";
import { EDITOR_RIGHT_PANEL_TEXT, EDITOR_TERM_LIBRARY_LIMITS } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import type { AiConversationHistorySelection, AiEditorDiffProposal } from "@/types/ai";
import type { ApiPrimitiveId } from "@/types/api";
import type { ContextLibraryGlossaryItem, ContextLibraryItem } from "@/types/contextLibrary";
import type {
  AiGeneratePanelConfig,
  EditorAiChatDiffProposalApplyResult,
  EditorAiChatDiffProposalRevealHandler,
  EditorAiChatPanelContext,
  EditorCanvasDiffSnapshot,
  EditorChapter,
} from "@/types/workEditor";

const RIGHT_PANEL_TABS = [
  { id: "dialog", label: EDITOR_RIGHT_PANEL_TEXT.tabs.dialog, icon: MessageCircleMore },
  { id: "split", label: EDITOR_RIGHT_PANEL_TEXT.tabs.split, icon: Columns2 },
] as const;

const RIGHT_PANEL_KNOWLEDGE_TABS = [
  { id: "roleCard", label: EDITOR_RIGHT_PANEL_TEXT.tabs.roleCard, icon: UserRound },
  { id: "termCard", label: EDITOR_RIGHT_PANEL_TEXT.tabs.termCard, icon: Tags },
] as const;

export type RightPanelTabId =
  | (typeof RIGHT_PANEL_TABS)[number]["id"]
  | (typeof RIGHT_PANEL_KNOWLEDGE_TABS)[number]["id"]
  | "aiWrite"
  | "aiContinue"
  | "aiChapterOutline"
  | "aiPolish";

interface EditorRightPanelProps {
  workId: ApiPrimitiveId;
  aiPanelConfig: AiGeneratePanelConfig;
  chapters?: EditorChapter[];
  activeChapterId?: number | null;
  chatContext: EditorAiChatPanelContext;
  selectedChatConversation?: AiConversationHistorySelection | null;
  onSelectChapter?: (chapterId: number) => void;
  activeMode: RightPanelTabId | null;
  aiInitialPlot?: string;
  onInsertAiGenerationResult?: (content: string) => void;
  onInsertAiChatMessageToEnd?: (content: string) => void;
  onPushAiChatMessageToMemo?: (content: string) => void;
  onCaptureAiChatDiffSnapshot?: () => EditorCanvasDiffSnapshot | null;
  onApplyAiChatDiffProposal?: (proposal: AiEditorDiffProposal) => Promise<EditorAiChatDiffProposalApplyResult>;
  onRevealAiChatDiffProposal?: EditorAiChatDiffProposalRevealHandler;
  onDismissAiChatDiffProposal?: (proposal: AiEditorDiffProposal) => void;
  onModeChange: (mode: RightPanelTabId | null) => void;
}

type KnowledgePanelType = (typeof RIGHT_PANEL_KNOWLEDGE_TABS)[number]["id"];
type AiGenerationPanelMode = Extract<RightPanelTabId, "aiWrite" | "aiContinue" | "aiChapterOutline" | "aiPolish">;

type KnowledgePanelItem = {
  id: ApiPrimitiveId;
  name: string;
  explain: string;
  show: boolean | number;
};

function isKnowledgePanelMode(mode: RightPanelTabId | null): mode is KnowledgePanelType {
  return mode === "roleCard" || mode === "termCard";
}

function isAiGenerationPanelMode(mode: RightPanelTabId | null): mode is AiGenerationPanelMode {
  return mode === "aiWrite" || mode === "aiContinue" || mode === "aiChapterOutline" || mode === "aiPolish";
}

function isGlossaryContextItem(item: ContextLibraryItem): item is ContextLibraryGlossaryItem {
  return item.sourceKey === "glossary" || item.source_key === "glossary" || item.source?.key === "glossary";
}

function EditorKnowledgePanel({ workId, type }: { workId: ApiPrimitiveId; type: KnowledgePanelType }) {
  const [items, setItems] = useState<KnowledgePanelItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isRoleCard = type === "roleCard";
  const title = isRoleCard ? EDITOR_RIGHT_PANEL_TEXT.roleCardTitle : EDITOR_RIGHT_PANEL_TEXT.termCardTitle;
  const description = isRoleCard ? EDITOR_RIGHT_PANEL_TEXT.roleCardDescription : EDITOR_RIGHT_PANEL_TEXT.termCardDescription;
  const emptyText = isRoleCard ? EDITOR_RIGHT_PANEL_TEXT.roleCardEmpty : EDITOR_RIGHT_PANEL_TEXT.termCardEmpty;
  const Icon = isRoleCard ? UserRound : Tags;

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoading(true);
      setError(null);

      try {
        if (isRoleCard) {
          const response = await fetchNovelCharacters(workId);
          if (cancelled) return;
          setItems(response.data ?? []);
          return;
        }

        const response = await fetchContextLibraryItems({
          novelId: Number(workId),
          sourceKey: "glossary",
          page: 1,
          pageSize: EDITOR_TERM_LIBRARY_LIMITS.pageSize,
        });
        if (cancelled) return;
        setItems(
          (response.data.items ?? [])
            .filter(isGlossaryContextItem)
            .map((item) => ({
              id: item.id,
              name: item.data.name,
              explain: item.data.definition,
              show: true,
            })),
        );
      } catch {
        if (!cancelled) {
          setItems([]);
          setError(EDITOR_RIGHT_PANEL_TEXT.loadFailed);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isRoleCard, workId]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="rounded-2xl border border-[#e7edf5] bg-white/96 p-4 shadow-none dark:border-white/10 dark:bg-card/95">
        <div className="flex items-center gap-2 text-[#10a37f]">
          <Icon className="size-4" />
          <h3 className="text-sm font-semibold text-[#1f2937] dark:text-foreground">{title}</h3>
        </div>
        <p className="mt-1 text-xs leading-5 text-[#64748b] dark:text-muted-foreground">{description}</p>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
        {loading ? (
          <div className="rounded-2xl border border-dashed border-[#d8e8e1] bg-[#f6fbf8] p-4 text-sm text-[#64748b]">
            {EDITOR_RIGHT_PANEL_TEXT.loading}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-dashed border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-600">
            {error}
          </div>
        ) : items.length > 0 ? (
          items.map((item) => {
            const enabled = item.show === true || item.show === 1;

            return (
              <article key={String(item.id)} className="rounded-2xl border border-[#e7edf5] bg-white/96 p-3 shadow-none transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/30 dark:border-white/10 dark:bg-card/95">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="min-w-0 flex-1 truncate text-sm font-medium text-[#1f2937] dark:text-foreground">{item.name}</h4>
                  {isRoleCard ? (
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px]", enabled ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500")}>{enabled ? EDITOR_RIGHT_PANEL_TEXT.enabledStatus : EDITOR_RIGHT_PANEL_TEXT.disabledStatus}</span>
                  ) : null}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#64748b] dark:text-muted-foreground">{item.explain}</p>
              </article>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d8e8e1] bg-[#f6fbf8] p-4 text-sm text-[#64748b]">
            {emptyText}
          </div>
        )}
      </div>
    </div>
  );
}

export function EditorRightPanel({
  workId,
  aiPanelConfig,
  chapters,
  activeChapterId,
  chatContext,
  selectedChatConversation,
  onSelectChapter,
  activeMode,
  aiInitialPlot,
  onInsertAiGenerationResult,
  onInsertAiChatMessageToEnd,
  onPushAiChatMessageToMemo,
  onCaptureAiChatDiffSnapshot,
  onApplyAiChatDiffProposal,
  onRevealAiChatDiffProposal,
  onDismissAiChatDiffProposal,
  onModeChange,
}: EditorRightPanelProps) {
  const [termLibraryOpen, setTermLibraryOpen] = useState(false);
  const [characterLibraryOpen, setCharacterLibraryOpen] = useState(false);
  const [contextLibraryRefreshKey, setContextLibraryRefreshKey] = useState(0);
  const [chatPanelActivatedByUser, setChatPanelActivatedByUser] = useState(false);
  const chatPanelMounted = activeMode === "dialog" || chatPanelActivatedByUser || Boolean(selectedChatConversation);

  const handleTabClick = (tabId: RightPanelTabId) => {
    if (tabId === "roleCard") {
      setCharacterLibraryOpen(true);
      if (activeMode === "roleCard") onModeChange(null);
      return;
    }
    if (tabId === "termCard") {
      setTermLibraryOpen(true);
      if (activeMode === "termCard") onModeChange(null);
      return;
    }

    if (tabId === "dialog") setChatPanelActivatedByUser(true);
    onModeChange(activeMode === tabId ? null : tabId);
  };

  const renderTabButton = (tab: (typeof RIGHT_PANEL_TABS)[number] | (typeof RIGHT_PANEL_KNOWLEDGE_TABS)[number]) => {
    const active = tab.id === activeMode || (tab.id === "termCard" && termLibraryOpen) || (tab.id === "roleCard" && characterLibraryOpen);
    const Icon = tab.icon;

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
          <Icon className="size-4" />
          <span className="text-[11px] font-medium">{tab.label}</span>
        </Button>
      </div>
    );
  };

  return (
    <>
      <aside className="hidden h-full md:flex">
        {isAiGenerationPanelMode(activeMode) ? (
          <AiGeneratePanel
            key={activeMode === "aiPolish" ? `${activeMode}:${aiInitialPlot ?? ""}` : activeMode}
            config={aiPanelConfig}
            workId={workId}
            contextLibraryRefreshKey={contextLibraryRefreshKey}
            initialPlot={activeMode === "aiPolish" ? aiInitialPlot : undefined}
            onManageContextLibrary={(sourceKey) => {
              if (sourceKey === "character") {
                setCharacterLibraryOpen(true);
                return;
              }
              setTermLibraryOpen(true);
            }}
            onInsertResultToChapter={onInsertAiGenerationResult}
            onClose={() => onModeChange(null)}
          />
        ) : null}

        {chatPanelMounted ? (
          <div
            aria-hidden={activeMode !== "dialog"}
            className={cn("min-h-0 min-w-0 flex-1", activeMode === "dialog" ? "flex" : "hidden")}
          >
            <EditorAiChatPanel
              context={chatContext}
              contextLibraryRefreshKey={contextLibraryRefreshKey}
              selectedConversation={selectedChatConversation}
              onInsertMessageToEnd={onInsertAiChatMessageToEnd}
              onPushMessageToMemo={onPushAiChatMessageToMemo}
              onCaptureDiffSnapshot={onCaptureAiChatDiffSnapshot}
              onApplyDiffProposal={onApplyAiChatDiffProposal}
              onRevealDiffProposal={onRevealAiChatDiffProposal}
              onDismissDiffProposal={onDismissAiChatDiffProposal}
              onManageContextLibrary={(sourceKey) => {
                if (sourceKey === "character") {
                  setCharacterLibraryOpen(true);
                  return;
                }
                setTermLibraryOpen(true);
              }}
            />
          </div>
        ) : null}

        {isKnowledgePanelMode(activeMode) ? (
          <div className="min-w-0 flex-1 overflow-y-auto rounded-l-[24px] border border-r-0 border-[#e7edf5] bg-white/96 p-3 shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
            <EditorKnowledgePanel workId={workId} type={activeMode} />
          </div>
        ) : null}

        {activeMode === "split" ? (
          <div className="min-w-0 flex-1 overflow-y-auto rounded-l-[24px] border border-r-0 border-[#e7edf5] bg-white/96 p-3 shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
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
          </div>
        ) : null}

        <div
          className={cn(
            "ml-auto flex w-[56px] shrink-0 flex-col items-center border border-[#e7edf5] bg-white/98 py-3 shadow-[0_14px_38px_rgba(188,201,220,0.16)] dark:border-white/10 dark:bg-card/95 dark:shadow-none",
            activeMode ? "rounded-r-[24px]" : "rounded-[24px]",
          )}
        >
          <div className="flex w-full flex-col items-center gap-1.5">
            {RIGHT_PANEL_TABS.map(renderTabButton)}
            <div className="my-1 h-px w-8 rounded-full bg-[#e2e8f0] dark:bg-white/10" />
            {RIGHT_PANEL_KNOWLEDGE_TABS.map(renderTabButton)}
          </div>
        </div>
      </aside>

      <ContextLibraryDialog workId={workId} open={characterLibraryOpen} onOpenChange={setCharacterLibraryOpen} sourceKey="character" onDataChanged={() => setContextLibraryRefreshKey((current) => current + 1)} />
      <ContextLibraryDialog workId={workId} open={termLibraryOpen} onOpenChange={setTermLibraryOpen} sourceKey="glossary" onDataChanged={() => setContextLibraryRefreshKey((current) => current + 1)} />
    </>
  );
}