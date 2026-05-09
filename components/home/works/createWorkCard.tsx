import { Plus, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CreateWorkCardProps {
  onCreate: () => void;
  onImport: () => void;
}

export function CreateWorkCard({ onCreate, onImport }: CreateWorkCardProps) {
  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onCreate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onCreate();
        }
      }}
      className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-4 border-2 border-dashed border-[#d6dde8] bg-transparent transition-all duration-200 hover:-translate-y-1.5 hover:border-[#b9c6d8] hover:bg-[#f1f7ff] hover:shadow-[0_30px_60px_rgba(181,198,220,0.34),0_10px_24px_rgba(154,173,199,0.2),0_0_0_1px_rgba(219,231,255,0.88)] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 dark:border-white/15 dark:hover:border-white/25 dark:hover:bg-white/[0.04] dark:hover:shadow-[0_26px_50px_rgba(0,0,0,0.34),0_10px_22px_rgba(0,0,0,0.2),0_0_0_1px_rgba(255,255,255,0.08)]"
    >
      <div className="grid size-[86px] place-items-center rounded-full border-[5px] border-[#5f6368] text-[#5f6368] transition-all duration-200 group-hover/card:scale-105 group-hover/card:border-[#4b5563] group-hover/card:text-[#4b5563] dark:border-muted-foreground/50 dark:text-muted-foreground/50 dark:group-hover/card:border-muted-foreground dark:group-hover/card:text-muted-foreground">
        <Plus className="size-12 stroke-[2.5]" />
      </div>
      <h3 className="text-base font-semibold text-[#4b5563] transition-colors duration-200 group-hover/card:text-[#111827] dark:text-muted-foreground dark:group-hover/card:text-white">
        新建作品
      </h3>
      <div className="flex w-full flex-wrap justify-center gap-8 px-4">
        <Button
          variant="outline"
          className="rounded-[8px] bg-[#f6f7f9] px-3"
          onClick={(event) => {
            event.stopPropagation();
            onCreate();
          }}
        >
          <Plus className="size-4" />
          新建作品
        </Button>
        <Button
          variant="outline"
          className="rounded-[8px] bg-[#f6f7f9] px-3"
          onClick={(event) => {
            event.stopPropagation();
            onImport();
          }}
        >
          <Upload className="size-4" />
          导入作品
        </Button>
      </div>
    </Card>
  );
}