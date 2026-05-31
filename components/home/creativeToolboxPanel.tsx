"use client";

import { useEffect, useMemo, useState } from "react";

import { CreativeToolCard } from "@/components/home/creative/creativeToolCard";
import { CreativeToolPromptDialog } from "@/components/home/creative/creativeToolPromptDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchCreativeTools } from "@/lib/api/creativeTools";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { CreativeToolApiItem, CreativeToolItem } from "@/types/site";

interface CreativeToolboxPanelProps {
  title: string;
  modeLabel: string;
  smartLabel: string;
  description: string;
}

function toToolItem(api: CreativeToolApiItem): CreativeToolItem {
  return {
    title: api.name,
    description: api.description,
    icon: api.icon as CreativeToolItem["icon"],
    isNew: api.isNew,
  };
}

export function CreativeToolboxPanel({
  title,
  modeLabel,
  smartLabel,
  description,
}: CreativeToolboxPanelProps) {
  const [apiTools, setApiTools] = useState<CreativeToolApiItem[]>([]);
  const [tools, setTools] = useState<CreativeToolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<{ name: string; categoryId: number | null } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetchCreativeTools();
        if (!cancelled) {
          setApiTools(response.data);
          setTools(response.data.map(toToolItem));
        }
      } catch (err) {
        appMessage.error("加载创意工具失败，请稍后重试");
        if (!cancelled) {
          setError("加载创意工具失败");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="relative min-h-full overflow-auto bg-[linear-gradient(115deg,#f1fbf6_0%,#eef8f7_42%,#edf4ff_100%)] px-4 py-7 dark:bg-[linear-gradient(115deg,#07130f_0%,#0b1716_42%,#0b1020_100%)] md:px-8">
      <div className="mx-auto w-full max-w-[1280px]">
        <div className="mb-7 flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-foreground">
            {title}
          </h2>
          <div className="flex items-center rounded-full bg-white/85 p-1 shadow-sm dark:bg-white/10">
            <Badge className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500">
              {modeLabel}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-full px-3 text-xs text-slate-600 hover:bg-transparent dark:text-muted-foreground"
            >
              {smartLabel}
            </Button>
          </div>
          <p className="text-sm text-slate-500 dark:text-muted-foreground">
            {description}
          </p>
        </div>

        {loading && (
          <p className="py-12 text-center text-xs text-slate-400">加载中...</p>
        )}
        {error && !loading && (
          <p className="py-12 text-center text-xs text-rose-500">{error}</p>
        )}
        {!loading && !error && (
          <div
            className={cn(
              "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
            )}
          >
            {tools.map((tool, index) => {
              const apiItem = apiTools[index];
              return (
                <CreativeToolCard
                  key={tool.title}
                  tool={tool}
                  onClick={() => setSelectedTool({ name: apiItem?.name ?? tool.title, categoryId: apiItem?.categoryId ?? null })}
                />
              );
            })}
          </div>
        )}
      </div>

      {selectedTool && (
        <CreativeToolPromptDialog
          toolName={selectedTool.name}
          categoryId={selectedTool.categoryId}
          open={selectedTool !== null}
          onOpenChange={(open) => { if (!open) setSelectedTool(null); }}
        />
      )}
    </section>
  );
}