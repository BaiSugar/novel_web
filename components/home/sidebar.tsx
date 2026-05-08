"use client";

import {
  BookOpen,
  Clapperboard,
  Clock,
  FileText,
  Folder,
  Gift,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  ListOrdered,
  MessageSquare,
  PenTool,
  Search,
  TrendingUp,
  Trophy,
  Wand,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";

import { cn } from "@/lib/utils";

const iconMap: Record<string, ComponentType<{ className?: string }>> = {
  wand: Wand,
  "list-ordered": ListOrdered,
  "book-open": BookOpen,
  folder: Folder,
  clock: Clock,
  "file-text": FileText,
  lightbulb: Lightbulb,
  workflow: Workflow,
  clapperboard: Clapperboard,
  "trending-up": TrendingUp,
  "message-square": MessageSquare,
  "graduation-cap": GraduationCap,
  "pen-tool": PenTool,
  trophy: Trophy,
  search: Search,
  gift: Gift,
};

interface NavItem {
  label: string;
  icon: string;
  href: string;
}

interface SidebarProps {
  items: readonly NavItem[];
  activeHref?: string;
  onNavigate?: (href: string) => void;
  collapsed?: boolean;
  hideLogo?: boolean;
  variant?: "sidebar" | "bottombar";
  className?: string;
}

export function Sidebar({
  items,
  activeHref,
  onNavigate,
  collapsed = false,
  hideLogo = false,
  variant = "sidebar",
  className,
}: SidebarProps) {
  const pathname = usePathname();

  // 移动端底部导航栏
  if (variant === "bottombar") {
    return (
      <nav
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex h-16 items-center justify-around border-t border-[#e5edf5] bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur-sm dark:border-white/10 dark:bg-card/95",
          className,
        )}
      >
        {items.map((item) => {
          const Icon = iconMap[item.icon];
          const isHashHref = item.href.startsWith("#");
          const isActive = activeHref
            ? activeHref === item.href
            : item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          const btnContent = (
            <div className="flex min-w-0 flex-col items-center gap-0.5">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded transition-colors duration-200",
                  isActive
                    ? "bg-[#16a34a] text-white dark:bg-emerald-500"
                    : "bg-[#d1d5db] text-white dark:bg-muted-foreground/40",
                )}
              >
                {Icon && <Icon className="size-3.5" />}
              </span>
              <span
                className={cn(
                  "max-w-full truncate text-[10px] transition-colors duration-200",
                  isActive
                    ? "font-bold text-[#16a34a] dark:text-emerald-400"
                    : "text-[#6b7280] dark:text-muted-foreground",
                )}
              >
                {item.label}
              </span>
            </div>
          );

          if (isHashHref) {
            return (
              <button
                key={item.href}
                className="flex min-w-0 flex-1 justify-center border-0 bg-transparent"
                onClick={() => onNavigate?.(item.href)}
              >
                {btnContent}
              </button>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-w-0 flex-1 justify-center border-0 bg-transparent"
            >
              {btnContent}
            </Link>
          );
        })}
        {/* 关于我们 */}
        <button className="flex min-w-0 flex-1 flex-col items-center gap-0.5 border-0 bg-transparent">
          <span className="flex size-6 items-center justify-center rounded bg-[#d1d5db] text-white dark:bg-muted-foreground/40">
            <HelpCircle className="size-3.5" />
          </span>
          <span className="text-[10px] text-[#6b7280] dark:text-muted-foreground">关于</span>
        </button>
      </nav>
    );
  }

  return (
    <aside
      className={cn(
        "flex h-full flex-col justify-between overflow-hidden border-r border-[#e5edf5] bg-white/95 transition-all duration-300 dark:border-white/10 dark:bg-card/95",
        collapsed ? "w-14" : "w-[180px]",
        className,
      )}
    >
      {!hideLogo && (
        <Link
          href="/"
          className="flex h-14 items-center gap-3 border-b px-4 transition-colors hover:bg-muted/50"
        >
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            AI
          </div>
          {!collapsed && <span className="text-sm font-semibold">AI Novel Studio</span>}
        </Link>
      )}

      <nav className="flex-1 overflow-y-auto py-3">
        {items.map((item) => {
          const Icon = iconMap[item.icon];
          const isHashHref = item.href.startsWith("#");
          const isActive = activeHref
            ? activeHref === item.href
            : item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          const navClasses = cn(
            "flex w-full min-w-0 items-center border-0 bg-transparent transition-colors duration-200",
            collapsed
              ? "justify-center px-0 py-3.5"
              : "gap-3 px-6 py-3.5",
            isActive
              ? "font-bold text-[#16a34a] dark:text-emerald-400"
              : "text-[#4b5563] hover:text-foreground dark:text-muted-foreground",
          );

          const iconEl = Icon && (
            <span
              className={cn(
                "flex shrink-0 items-center justify-center rounded",
                isActive
                  ? "bg-[#16a34a] text-white dark:bg-emerald-500"
                  : "bg-[#d1d5db] text-white dark:bg-muted-foreground/30",
                collapsed ? "size-4" : "size-4",
              )}
            >
              <Icon className="size-3" />
            </span>
          );

          if (isHashHref) {
            return (
              <button
                key={item.href}
                className={navClasses}
                onClick={() => onNavigate?.(item.href)}
              >
                {iconEl}
                {!collapsed && (
                  <span className="text-base whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </button>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={navClasses}
            >
              {iconEl}
              {!collapsed && (
                <span className="text-base whitespace-nowrap">
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div
        className={cn(
          "border-t border-[#e5edf5] pt-3 dark:border-white/10",
          collapsed ? "px-1.5" : "px-3.5 pb-5",
        )}
      >
        {!collapsed && (
          <button className="flex w-full min-w-0 items-center gap-3 border-0 bg-transparent px-6 py-3.5 text-base text-[#4b5563] transition-colors duration-200 hover:text-foreground dark:text-muted-foreground">
            <span className="flex size-4 shrink-0 items-center justify-center rounded bg-[#d1d5db] text-white dark:bg-muted-foreground/30">
              <HelpCircle className="size-3" />
            </span>
            <span className="whitespace-nowrap">关于我们</span>
          </button>
        )}
      </div>
    </aside>
  );
}
