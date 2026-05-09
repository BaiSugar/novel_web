import { FolderPlus, Grid3X3, LayoutList, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface WorksPanelToolbarProps {
  search: string;
  viewMode: "grid" | "list";
  onSearchChange: (value: string) => void;
  onViewModeChange: (value: "grid" | "list") => void;
}

export function WorksPanelToolbar({
  search,
  viewMode,
  onSearchChange,
  onViewModeChange,
}: WorksPanelToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf2f7] bg-[#f6f9fc] px-3 py-2.5 md:px-[18px] dark:border-white/10 dark:bg-muted/30">
      <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto">
        <Button
          variant="ghost"
          className="min-w-[8rem] flex-1 justify-center text-amber-500 hover:bg-amber-50 sm:flex-none dark:hover:bg-amber-950/30"
        >
          <FolderPlus className="size-4" />
          新建文件夹
        </Button>
      </div>

      <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto lg:justify-end">
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "grid" ? "default" : "outline"}
            size="icon-sm"
            onClick={() => onViewModeChange("grid")}
          >
            <Grid3X3 className="size-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            size="icon-sm"
            onClick={() => onViewModeChange("list")}
          >
            <LayoutList className="size-4" />
          </Button>
        </div>

        <div className="relative min-w-0 flex-1 sm:flex-none">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="搜索作品"
            className="w-full pl-8 sm:w-[180px]"
          />
        </div>

        <Button variant="outline" className="min-w-[7rem] flex-1 sm:flex-none">
          批量管理
        </Button>
      </div>
    </div>
  );
}