"use client";

import { Bell, Cpu, History, Mail, NotebookText, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { CreativeToolboxPanel } from "@/components/home/creativeToolboxPanel";
import { PromptLibraryPanel } from "@/components/home/prompts/promptLibraryPanel";
import { Sidebar } from "@/components/home/sidebar";
import { WorksPanel } from "@/components/home/worksPanel";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EditorMemoPanel } from "@/components/workEditor/editorMemoPanel";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { WelcomeModal } from "@/components/welcomeModal";
import { fetchCurrentUser, logout } from "@/lib/api/auth";
import {
  AUTH_UI_TEXT,
  EDITOR_MEMO_PANEL_CONFIG,
  HOME_DIALOG_VISIBILITY,
  HOME_HEADER_ACTIONS,
} from "@/lib/config/constants";
import { homePageContent } from "@/lib/siteData";
import { appMessage, cn } from "@/lib/utils";
import type { AuthRole } from "@/types/api";

const WORKBENCH_NAV_ITEMS = [
  { label: "作品", icon: "file-text", href: "#works" },
  { label: "创意", icon: "lightbulb", href: "#ideas" },
  { label: "提示词", icon: "message-square", href: "#prompts" },
 // { label: "工作流", icon: "workflow", href: "/workflows" },
  //{ label: "剧本", icon: "clapperboard", href: "#scripts" },
  //{ label: "榜单", icon: "trending-up", href: "#ranking" },
] as const;

export function HomePage() {
  const router = useRouter();
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [memoPanelOpen, setMemoPanelOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activeNav, setActiveNav] = useState("#works");
  const [userRole, setUserRole] = useState<AuthRole | null>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    fetchCurrentUser()
      .then((user) => setUserRole(user.role))
      .catch(() => setUserRole(null));
  }, []);

  const isAdmin = userRole === "ADMIN";

  const handleLogout = async () => {
    const loadingId = appMessage.loading();

    try {
      await logout();
      appMessage.hide(loadingId);
      appMessage.success(AUTH_UI_TEXT.logoutSuccess);
      router.replace("/login");
    } catch {
      appMessage.hide(loadingId);
      appMessage.error(AUTH_UI_TEXT.logoutFailed);
    }
  };

  return (
    <div className="relative h-dvh overflow-hidden bg-background">
      <header className="fixed inset-x-0 top-0 z-50 flex h-[59px] items-center justify-between border-b bg-card px-3 md:px-4">
        <div className="flex items-center gap-3">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-full"
              >
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">用户</AvatarFallback>
                </Avatar>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-44 p-2">
              <div className="space-y-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-xs"
                >
                  个人中心
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-xs"
                >
                  我的作品
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-xs"
                  onClick={handleLogout}
                >
                  退出登录
                </Button>
                {isAdmin && (
                  <>
                    <Separator className="my-1" />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-xs"
                      onClick={() => router.push("/admin/ai-models")}
                    >
                      <Cpu className="mr-2 size-3.5" />
                      AI模型
                    </Button>
                  </>
                )}
              </div>
            </PopoverContent>
          </Popover>
          <Button
            variant="ghost"
            size="sm"
            className="hidden gap-1 text-xs md:inline-flex"
          >
            <ShoppingCart className="size-4" />
            充值
          </Button>
        </div>

        <div className="pointer-events-none absolute left-1/2 max-w-[42vw] -translate-x-1/2 md:max-w-none">
          <h1 className="truncate text-sm font-bold tracking-wide md:text-lg">
            灵感写作
          </h1>
        </div>

        <div className="flex items-center gap-0.5 md:gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                aria-label={HOME_HEADER_ACTIONS.globalMemoAria}
                onClick={() => setMemoPanelOpen(true)}
              >
                <NotebookText className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{HOME_HEADER_ACTIONS.globalMemo}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9">
                <Bell className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>公告列表</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="relative size-9">
                <Mail className="size-4" />
                <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground">
                  3
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>站内信</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9">
                <History className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>历史记录</TooltipContent>
          </Tooltip>
        </div>
      </header>

      <div className="flex h-full pt-[59px]">
        {!isMobile && (
          <Sidebar
            variant="sidebar"
            items={WORKBENCH_NAV_ITEMS}
            activeHref={activeNav}
            onNavigate={setActiveNav}
            hideLogo
            className="hidden md:flex"
          />
        )}

        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
            isMobile && "pb-20",
          )}
        >
          {activeNav === "#works" && <WorksPanel />}
          {activeNav === "#prompts" && (
            <PromptLibraryPanel
              searchPlaceholder={homePageContent.promptLibrary.searchPlaceholder}
              primaryActionLabel={homePageContent.promptLibrary.primaryActionLabel}
              featuredLabel={homePageContent.promptLibrary.featuredLabel}
              templateActionLabel={homePageContent.promptLibrary.templateActionLabel}
            />
          )}
          {activeNav !== "#works" && activeNav !== "#prompts" && (
            <CreativeToolboxPanel
              title={homePageContent.creativeToolbox.title}
              modeLabel={homePageContent.creativeToolbox.modeLabel}
              smartLabel={homePageContent.creativeToolbox.smartLabel}
              description={homePageContent.creativeToolbox.description}
            />
          )}
        </div>

        {isMobile && (
          <Sidebar
            variant="bottombar"
            items={WORKBENCH_NAV_ITEMS}
            activeHref={activeNav}
            onNavigate={setActiveNav}
            hideLogo
          />
        )}
      </div>

      {HOME_DIALOG_VISIBILITY.showWelcomeModal ? (
        <WelcomeModal
          open={welcomeOpen}
          onOpenChange={setWelcomeOpen}
          onStart={() => {
            setWelcomeOpen(false);
            localStorage.setItem("welcomeDismissed", "1");
          }}
        />
      ) : null}

      <EditorMemoPanel
        open={memoPanelOpen}
        mode="globalOnly"
        config={EDITOR_MEMO_PANEL_CONFIG}
        onOpenChange={setMemoPanelOpen}
      />
    </div>
  );
}
