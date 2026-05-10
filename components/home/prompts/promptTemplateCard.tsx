import { Clock3, Star, Tag, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PromptTemplatePreview } from "@/types/site";

interface PromptTemplateCardProps {
  template: PromptTemplatePreview;
  actionLabel: string;
  featuredLabel: string;
}

export function PromptTemplateCard({
  template,
  actionLabel,
  featuredLabel,
}: PromptTemplateCardProps) {
  return (
    <article className="group flex min-h-[210px] flex-col rounded-xl border border-emerald-50 bg-white p-4 shadow-[0_8px_22px_rgba(45,120,98,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_14px_32px_rgba(45,120,98,0.14)] dark:border-white/10 dark:bg-card/85">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge className="rounded-full bg-[#eefaf4] px-2 py-0.5 text-[10px] font-medium text-emerald-600 hover:bg-[#eefaf4] dark:bg-emerald-500/10 dark:text-emerald-300">
              {template.category}
            </Badge>
            {template.isFeatured && (
              <Badge className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-500 hover:bg-rose-50 dark:bg-rose-500/10 dark:text-rose-300">
                {featuredLabel}
              </Badge>
            )}
          </div>
          <h3 className="line-clamp-2 text-sm font-bold leading-5 text-slate-800 dark:text-foreground">
            {template.title}
          </h3>
        </div>
        <Button
          variant="ghost"
          size="xs"
          className="h-6 shrink-0 rounded-full px-2 text-[11px] text-emerald-600 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
        >
          {actionLabel}
        </Button>
      </div>

      <p className="mt-3 line-clamp-4 flex-1 text-xs leading-5 text-slate-600 dark:text-muted-foreground">
        {template.summary}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {template.tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-[10px] text-slate-500 dark:bg-white/10 dark:text-muted-foreground"
          >
            <Tag className="size-2.5" />
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-emerald-50 pt-3 text-[11px] text-slate-500 dark:border-white/10 dark:text-muted-foreground">
        <span className="flex items-center gap-1">
          <UserRound className="size-3" />
          {template.author}
        </span>
        <span className="flex items-center gap-1">
          <Star className="size-3" />
          {template.usageCount}
        </span>
        <span className="flex items-center gap-1">
          <Clock3 className="size-3" />
          {template.updatedAt}
        </span>
      </div>
    </article>
  );
}