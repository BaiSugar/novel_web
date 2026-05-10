import { Loader2 } from "lucide-react";

import { WorksCard } from "./worksCard";
import { cn } from "@/lib/utils";
import type { WorkItem } from "@/types/api";

import { CreateWorkCard } from "./createWorkCard";

interface WorksPanelContentProps {
  works: WorkItem[];
  viewMode: "grid" | "list";
  isLoading?: boolean;
  onCreateWork: () => void;
  onImportWork: () => void;
  onOpenWork: (workId: number) => void;
}

export function WorksPanelContent({
  works,
  viewMode,
  isLoading = false,
  onCreateWork,
  onImportWork,
  onOpenWork,
}: WorksPanelContentProps) {
  const gridClassName = cn(
    "grid gap-[18px]",
    viewMode === "grid"
      ? "grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[1800px]:grid-cols-6"
      : "grid-cols-1",
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[18rem] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-[18px]">
      {works.length > 0 ? (
        <div className={gridClassName}>
          <CreateWorkCard onCreate={onCreateWork} onImport={onImportWork} />

          {works.map((work) => (
            <WorksCard key={work.id} work={work} onOpen={onOpenWork} />
          ))}
        </div>
      ) : (
        <div className="grid min-h-[18rem] grid-cols-1 gap-[18px] min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[1800px]:grid-cols-6">
          <CreateWorkCard onCreate={onCreateWork} onImport={onImportWork} />
          <div className="flex min-h-[220px] items-center justify-center text-center min-[520px]:col-span-1 lg:col-span-2 xl:col-span-3 2xl:col-span-4 min-[1800px]:col-span-5">
            <p className="text-sm text-muted-foreground">
              目前还没有作品，快去新建一个吧！
            </p>
          </div>
        </div>
      )}
    </div>
  );
}