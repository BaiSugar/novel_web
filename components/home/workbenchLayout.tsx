"use client";

import { PanelRightClose, PanelRightOpen, Sparkles, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface WorkbenchLayoutProps {
  sidebar: ReactNode;
  title: string;
  badge?: string;
  toolbar?: ReactNode;
  children: ReactNode;
  sidePanel?: ReactNode;
  mobileNavigation?: ReactNode;
}

export function WorkbenchLayout({
  sidebar,
  title,
  badge,
  toolbar,
  children,
  sidePanel,
  mobileNavigation,
}: WorkbenchLayoutProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-background">
      {!isMobile && sidebar}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-3 border-b bg-card px-4 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {badge && (
              <Badge variant="outline" className="shrink-0 text-xs">
                <Sparkles className="mr-1 size-3" />
                {badge}
              </Badge>
            )}
            <h1 className="truncate text-sm font-semibold">{title}</h1>
          </div>

          {toolbar && (
            <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:shrink-0">
              {toolbar}
            </div>
          )}

          {/* 右侧面板切换按钮 */}
          {sidePanel && (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              onClick={() => setPanelOpen(!panelOpen)}
            >
              {panelOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
            </Button>
          )}
        </header>

        <div className="flex min-h-0 flex-1">
          <main
            className={cn(
              "flex-1 overflow-auto",
              isMobile && mobileNavigation ? "pb-20" : "",
            )}
          >
            {children}
          </main>

          {sidePanel && (
            <>
              {/* 桌面端: 固定右侧面板 */}
              {!isMobile && panelOpen && (
                <>
                  <Separator orientation="vertical" />
                  <aside className="w-80 shrink-0 overflow-auto border-l bg-card">
                    {sidePanel}
                  </aside>
                </>
              )}

              {/* 移动端: overlay sheet 从右侧滑入 */}
              {isMobile && panelOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-black/50"
                    onClick={() => setPanelOpen(false)}
                  />
                  <aside className="fixed right-0 top-0 z-50 h-full w-full max-w-sm overflow-auto border-l bg-card shadow-2xl">
                    <div className="flex h-14 items-center justify-between border-b px-4">
                      <span className="text-sm font-semibold">{title}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => setPanelOpen(false)}
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                    {sidePanel}
                  </aside>
                </>
              )}
            </>
          )}
        </div>

        {isMobile && mobileNavigation}
      </div>
    </div>
  );
}
