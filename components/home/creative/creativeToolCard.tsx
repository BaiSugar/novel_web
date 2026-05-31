import {
  BadgeCheck,
  BookOpen,
  FileText,
  Gem,
  Globe2,
  Image,
  ListChecks,
  MoveRight,
  type LucideIcon,
  Paperclip,
  Sparkles,
  Triangle,
  UserRound,
  VenetianMask,
} from "lucide-react";

import type { CreativeToolItem } from "@/types/site";

const creativeToolIconMap: Record<CreativeToolItem["icon"], LucideIcon> = {
  sparkles: Sparkles,
  book: BookOpen,
  badge: BadgeCheck,
  file: FileText,
  list: ListChecks,
  triangle: Triangle,
  gem: Gem,
  paperclip: Paperclip,
  user: UserRound,
  mask: VenetianMask,
  globe: Globe2,
  lines: ListChecks,
  image: Image,
};

interface CreativeToolCardProps {
  tool: CreativeToolItem;
  onClick?: () => void;
}

export function CreativeToolCard({ tool, onClick }: CreativeToolCardProps) {
  const Icon = creativeToolIconMap[tool.icon.toLowerCase() as keyof typeof creativeToolIconMap];

  return (
    <button
      className="group relative min-h-[104px] overflow-hidden rounded-3xl border border-white/70 bg-white/85 px-6 py-5 text-left shadow-[0_14px_35px_rgba(166,185,210,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-white hover:shadow-[0_22px_48px_rgba(16,185,129,0.24)] active:scale-[0.97] dark:border-white/10 dark:bg-card/80 dark:hover:bg-card"
      onClick={onClick}
    >
      {tool.isNew && (
        <span className="absolute left-0 top-0 z-20 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-500 dark:bg-rose-500/10">
          NEW
        </span>
      )}
      <div className="relative z-10 flex min-h-[62px] flex-col justify-center gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-slate-800 dark:text-foreground">
            {tool.title}
          </h3>
        </div>
        <p className="line-clamp-1 text-[13px] leading-5 text-slate-500 dark:text-muted-foreground">
          {tool.description}
        </p>
      </div>
      <div className="absolute right-6 top-5 z-20 translate-x-[-6px] text-slate-700 opacity-0 transition-all duration-500 ease-out group-hover:translate-x-0 group-hover:opacity-100 dark:text-foreground">
        <MoveRight className="size-4" />
      </div>
      <Icon className="absolute -right-5 bottom-[-20px] size-28 text-slate-100 transition-all duration-200 group-hover:scale-110 group-hover:text-emerald-100 dark:text-white/5 dark:group-hover:text-emerald-500/20" />
    </button>
  );
}