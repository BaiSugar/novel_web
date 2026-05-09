"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CreateWorkDialog } from "@/components/home/works/dialogs/createWorkDialog";
import { WorksPanelContent } from "@/components/home/works/worksPanelContent";
import { WorksPanelTabs } from "@/components/home/works/worksPanelTabs";
import { WorksPanelToolbar } from "@/components/home/works/worksPanelToolbar";
import { createBook, fetchNovelBooks } from "@/lib/api/novel";
import { WORKS_UI_TEXT } from "@/lib/config/constants";
import { appMessage } from "@/lib/utils/message";
import type { Book, BookType, WorkItem } from "@/types/api";

const TABS = ["作品", "已归档", "回收站"] as const;

/** 将 Book 映射为 WorkItem，保持下游组件兼容 */
function bookToWorkItem(book: Book): WorkItem {
  return {
    id: book.id,
    title: book.name,
    author: "",
    status: book.archived ? "已归档" : book.isTrash ? "已删除" : "连载中",
    statusType: "serial",
    chapters: 0,
    words: book.totalWords,
    updatedAt: book.updatedAt,
    description: book.description,
  };
}

export function WorksPanel() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("作品");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [workName, setWorkName] = useState("新建作品");
  const [workDescription, setWorkDescription] = useState("");
  const [selectedWorkType, setSelectedWorkType] = useState<BookType>("NOVEL");
  const [isSubmittingCreateWork, setIsSubmittingCreateWork] = useState(false);
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [isLoadingWorks, setIsLoadingWorks] = useState(true);
  const importInputRef = useRef<HTMLInputElement>(null);

  const fetchParams = useMemo(() => {
    if (activeTab === "已归档") return { archived: true };
    if (activeTab === "回收站") return { isTrash: 1 };
    return {};
  }, [activeTab]);

  const loadWorks = useCallback(async () => {
    setIsLoadingWorks(true);
    try {
      const response = await fetchNovelBooks(fetchParams);
      const items = response.data.items.map(bookToWorkItem);
      setWorks(items);
    } catch {
      appMessage.error("获取作品列表失败，请稍后重试");
    } finally {
      setIsLoadingWorks(false);
    }
  }, [fetchParams]);

  useEffect(() => {
    loadWorks();
  }, [loadWorks]);

  const filteredWorks = useMemo(() => {
    return works.filter((work) => {
      if (!search.trim()) {
        return true;
      }

      return (
        work.title.includes(search.trim()) ||
        work.description?.includes(search.trim()) === true
      );
    });
  }, [search, works]);

  const resetCreateDialog = () => {
    setWorkName("新建作品");
    setWorkDescription("");
    setSelectedWorkType("NOVEL");
  };

  const handleCreateDialogOpenChange = (open: boolean) => {
    setIsCreateDialogOpen(open);

    if (!open) {
      resetCreateDialog();
    }
  };

  const openCreateDialog = () => setIsCreateDialogOpen(true);
  const openImportPicker = () => importInputRef.current?.click();

  const handleCreateWorkSubmit = async () => {
    const normalizedName = workName.trim();
    const normalizedDescription = workDescription.trim();

    if (!normalizedName || isSubmittingCreateWork) {
      return;
    }

    setIsSubmittingCreateWork(true);

    try {
      const response = await createBook({
        name: normalizedName,
        description: normalizedDescription || undefined,
        type: selectedWorkType,
      });

      appMessage.success(WORKS_UI_TEXT.createSuccess);
      handleCreateDialogOpenChange(false);
      await loadWorks();
      router.push(`/works/${response.data.id}`);
    } catch (error) {
      appMessage.error(error instanceof Error ? error.message : WORKS_UI_TEXT.createFailed);
    } finally {
      setIsSubmittingCreateWork(false);
    }
  };

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col py-4 md:py-6">
        <div className="mx-auto flex min-h-0 w-full max-w-[1200px] flex-1 flex-col px-2 md:px-4">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] border border-[#e7edf5] bg-white/90 shadow-[0_12px_30px_rgba(181,198,220,0.22)] dark:border-white/10 dark:bg-card/90 dark:shadow-none">
            <WorksPanelTabs
              tabs={TABS}
              activeTab={activeTab}
              onTabChange={(tab) => setActiveTab(tab as (typeof TABS)[number])}
            />
            <WorksPanelToolbar
              search={search}
              viewMode={viewMode}
              onSearchChange={setSearch}
              onViewModeChange={setViewMode}
            />
            <WorksPanelContent
              works={filteredWorks}
              viewMode={viewMode}
              isLoading={isLoadingWorks}
              onCreateWork={openCreateDialog}
              onImportWork={openImportPicker}
              onOpenWork={(workId) => router.push(`/works/${workId}`)}
            />
          </div>
        </div>
      </div>
      <input
        ref={importInputRef}
        type="file"
        accept=".txt,.doc,.docx,.md"
        className="hidden"
      />
      <CreateWorkDialog
        open={isCreateDialogOpen}
        workName={workName}
        workDescription={workDescription}
        selectedWorkType={selectedWorkType}
        isSubmitting={isSubmittingCreateWork}
        onOpenChange={handleCreateDialogOpenChange}
        onWorkNameChange={setWorkName}
        onWorkDescriptionChange={setWorkDescription}
        onWorkTypeChange={setSelectedWorkType}
        onSubmit={handleCreateWorkSubmit}
      />
    </>
  );
}