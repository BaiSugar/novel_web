"use client";

import {
  Bell,
  Clock,
  Heart,
  History,
  Mail,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Sparkles,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Sidebar } from "@/components/home/sidebar";
import { WorksPanel } from "@/components/home/worksPanel";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { WelcomeModal } from "@/components/welcomeModal";
import { logout } from "@/lib/api/auth";
import { AUTH_UI_TEXT } from "@/lib/config/constants";
import { appMessage, cn } from "@/lib/utils";

const WORKBENCH_NAV_ITEMS = [
  { label: "作品", icon: "file-text", href: "#works" },
  { label: "创意", icon: "lightbulb", href: "#ideas" },
  { label: "工作流", icon: "workflow", href: "/workflows" },
  { label: "剧本", icon: "clapperboard", href: "#scripts" },
  { label: "榜单", icon: "trending-up", href: "#ranking" },
  { label: "提示词", icon: "message-square", href: "#prompts" },
] as const;

const CATEGORIES = ["全部", "玄幻", "都市", "悬疑", "言情"] as const;
const TABS = [
  { value: "hot", label: "最热", icon: Star },
  { value: "latest", label: "最新", icon: Clock },
  { value: "favorites", label: "收藏", icon: Heart },
] as const;

type DiscoverItem = {
  id: number;
  title: string;
  description: string;
  category: (typeof CATEGORIES)[number];
  author: string;
  rating: number;
  usage: number;
};

const DISCOVER_ITEMS: DiscoverItem[] = [
  { id: 1, title: "东方玄幻开篇生成", description: "一键整理世界观、主角动机与前三章钩子。", category: "玄幻", author: "山月", rating: 4.9, usage: 1820 },
  { id: 2, title: "都市逆袭节奏模板", description: "适合爽文前十章铺垫和反转安排。", category: "都市", author: "木舟", rating: 4.8, usage: 1460 },
  { id: 3, title: "悬疑长线伏笔设计", description: "把案件线、角色线和终局翻转拆成可执行步骤。", category: "悬疑", author: "夜灯", rating: 4.7, usage: 980 },
  { id: 4, title: "言情人物关系升温", description: "聚焦人物张力、互动桥段和情感推进。", category: "言情", author: "青禾", rating: 4.8, usage: 1250 },
];

function DiscoverCard({ item }: { item: DiscoverItem }) {
  return (
    <Card className="flex h-full flex-col border-[#e7edf5] bg-white/90 transition-shadow hover:shadow-md dark:border-white/10 dark:bg-card/90">
      <CardHeader className="space-y-3 pb-3">
        <div className="flex items-center justify-between gap-3">
          <Badge variant="secondary" className="text-xs">
            {item.category}
          </Badge>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1 text-amber-500">
              <Star className="size-3 fill-current" />
              {item.rating}
            </span>
            <span>{item.usage} 使用</span>
          </div>
        </div>
        <CardTitle className="text-base">{item.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <p className="line-clamp-3 text-sm text-muted-foreground">{item.description}</p>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Avatar className="size-7">
              <AvatarFallback className="text-[11px]">{item.author.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground">{item.author}</span>
          </div>
          <Button size="sm" className="gap-1">
            <Play className="size-3.5" />
            运行
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function HomePage() {
  const router = useRouter();
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [activeNav, setActiveNav] = useState("#works");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("全部");
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("hot");

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const filteredItems = useMemo(() => {
    return DISCOVER_ITEMS.filter((item) => {
      const categoryMatch = category === "全部" || item.category === category;
      const searchMatch =
        search.trim().length === 0 ||
        item.title.includes(search.trim()) ||
        item.description.includes(search.trim());
      return categoryMatch && searchMatch;
    });
  }, [category, search]);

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
              <Button variant="ghost" size="icon" className="size-9 rounded-full">
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">用户</AvatarFallback>
                </Avatar>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-44 p-2">
              <div className="space-y-1">
                <Button variant="ghost" size="sm" className="w-full justify-start text-xs">
                  个人中心
                </Button>
                <Button variant="ghost" size="sm" className="w-full justify-start text-xs">
                  我的作品
                </Button>
                <Button variant="ghost" size="sm" className="w-full justify-start text-xs" onClick={handleLogout}>
                  退出登录
                </Button>
              </div>
            </PopoverContent>
          </Popover>
          <Button variant="ghost" size="sm" className="hidden gap-1 text-xs md:inline-flex">
            <ShoppingCart className="size-4" />
            充值
          </Button>
        </div>

        <div className="pointer-events-none absolute left-1/2 max-w-[42vw] -translate-x-1/2 md:max-w-none">
          <h1 className="truncate text-sm font-bold tracking-wide md:text-lg">灵感写作</h1>
        </div>

        <div className="flex items-center gap-0.5 md:gap-1">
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

        <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden", isMobile && "pb-20")}>
          {activeNav === "#works" ? (
            <WorksPanel />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3.5 md:px-6">
                <Sparkles className="size-5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <h2 className="text-base font-semibold">创作发现</h2>
                  <p className="text-xs text-muted-foreground">找到适合你的工作流、灵感模板和创作入口。</p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 md:ml-auto md:w-auto">
                  <Button variant="outline" size="sm" className="flex-1 gap-1 sm:flex-none">
                    <History className="size-3.5" />
                    最近使用
                  </Button>
                  <Button size="sm" className="flex-1 gap-1 sm:flex-none">
                    <Plus className="size-3.5" />
                    新建工作流
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5 md:px-6">
                <div className="relative w-full flex-1 md:max-w-sm">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="搜索工作流、题材或用途"
                    className="pl-9"
                  />
                </div>

                <Select value={category} onValueChange={(value) => setCategory(value as (typeof CATEGORIES)[number])}>
                  <SelectTrigger className="w-full sm:w-36">
                    <SelectValue placeholder="全部分类" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={() => {
                      setSearch("");
                      setCategory("全部");
                    }}>
                      <RefreshCw className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>重置筛选</TooltipContent>
                </Tooltip>
              </div>

              <div className="flex-1 overflow-auto">
                <Tabs value={tab} onValueChange={(value) => setTab(value as (typeof TABS)[number]["value"])} className="h-full">
                  <div className="sticky top-0 z-10 bg-background/95 px-4 pb-2 pt-3 backdrop-blur-sm md:px-6">
                    <TabsList className="w-full justify-start gap-0 overflow-x-auto rounded-lg bg-muted p-1">
                      {TABS.map((item) => (
                        <TabsTrigger
                          key={item.value}
                          value={item.value}
                          className="gap-1.5 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
                        >
                          <item.icon className="size-3.5" />
                          {item.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </div>

                  {TABS.map((item) => (
                    <TabsContent key={item.value} value={item.value} className="p-4 pt-3 md:p-6 md:pt-4">
                      {filteredItems.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3">
                          {filteredItems.map((discoverItem) => (
                            <DiscoverCard key={discoverItem.id} item={discoverItem} />
                          ))}
                        </div>
                      ) : (
                        <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-2xl border border-dashed text-center">
                          <p className="text-sm text-muted-foreground">没有找到符合条件的内容</p>
                        </div>
                      )}
                    </TabsContent>
                  ))}
                </Tabs>
              </div>
            </>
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

      <WelcomeModal
        open={welcomeOpen}
        onOpenChange={setWelcomeOpen}
        onStart={() => {
          setWelcomeOpen(false);
          localStorage.setItem("welcomeDismissed", "1");
        }}
      />
    </div>
  );
}
