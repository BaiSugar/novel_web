"use client";

import { Clock, Flame, Heart, History, Play, Plus, RefreshCw, Search, Sparkles, Star } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type TabKey = "hot" | "latest" | "featured" | "favorites";

const TAB_LIST: { key: TabKey; label: string; icon: typeof Flame }[] = [
  { key: "hot", label: "最热", icon: Flame },
  { key: "latest", label: "最新", icon: Clock },
  { key: "featured", label: "精选", icon: Sparkles },
  { key: "favorites", label: "收藏", icon: Heart },
];

const CATEGORIES = ["全部", "玄幻", "都市", "悬疑", "言情"] as const;

type WorkflowItem = {
  id: number;
  title: string;
  description: string;
  category: (typeof CATEGORIES)[number];
  author: string;
  usage: number;
  rating: number;
};

const WORKFLOW_ITEMS: WorkflowItem[] = [
  { id: 1, title: "开篇三章生成器", description: "围绕题材、设定与冲突自动整理前三章结构。", category: "玄幻", author: "山月", usage: 2310, rating: 4.9 },
  { id: 2, title: "都市逆袭节奏板", description: "适合爽点前置、反派压制与反转释放。", category: "都市", author: "木舟", usage: 1680, rating: 4.8 },
  { id: 3, title: "悬疑伏笔编排器", description: "把线索、误导和回收节点拆成清晰流程。", category: "悬疑", author: "夜灯", usage: 1190, rating: 4.7 },
  { id: 4, title: "感情线推进模板", description: "处理相识、拉扯、误会与升温的叙事节奏。", category: "言情", author: "青禾", usage: 980, rating: 4.8 },
];

function WorkflowCard({ item }: { item: WorkflowItem }) {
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
      <CardContent className="flex-1">
        <p className="text-sm text-muted-foreground">{item.description}</p>
      </CardContent>
      <CardFooter className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{item.author}</span>
        <Button size="sm" className="gap-1">
          <Play className="size-3.5" />
          运行
        </Button>
      </CardFooter>
    </Card>
  );
}

export function WorkflowPanel() {
  const [activeTab, setActiveTab] = useState<TabKey>("hot");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("全部");

  const filteredItems = useMemo(() => {
    return WORKFLOW_ITEMS.filter((item) => {
      const categoryMatch = category === "全部" || item.category === category;
      const searchMatch =
        search.trim().length === 0 ||
        item.title.includes(search.trim()) ||
        item.description.includes(search.trim());
      return categoryMatch && searchMatch;
    });
  }, [category, search]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-4 md:px-6">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-primary" />
          <h1 className="text-lg font-bold">工作流</h1>
        </div>
        <p className="text-sm text-muted-foreground">探索并复用适合中文创作场景的工作流模板。</p>

        <div className="flex w-full flex-wrap items-center gap-2 md:ml-auto md:w-auto">
          <Button variant="outline" size="sm" className="flex-1 sm:flex-none">
            <History className="mr-1 size-4" />
            历史记录
          </Button>
          <Button size="sm" className="flex-1 sm:flex-none">
            <Plus className="mr-1 size-4" />
            创建工作流
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3 md:px-6">
        <div className="relative w-full flex-1 md:max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索工作流"
            className="pl-9"
          />
        </div>

        <Select value={category} onValueChange={(value) => setCategory(value as (typeof CATEGORIES)[number])}>
          <SelectTrigger className="w-full sm:w-40">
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
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setSearch("");
                setCategory("全部");
              }}
            >
              <RefreshCw className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>重置筛选</TooltipContent>
        </Tooltip>
      </div>

      <div className="flex-1 overflow-auto">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabKey)} className="h-full">
          <div className="sticky top-0 z-10 border-b bg-background px-4 pt-4 md:px-6">
            <TabsList className="max-w-full justify-start overflow-x-auto">
              {TAB_LIST.map((tab) => (
                <TabsTrigger key={tab.key} value={tab.key} className="gap-1.5">
                  <tab.icon className="size-4" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {TAB_LIST.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="p-4 pt-4 md:p-6">
              {filteredItems.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3">
                  {filteredItems.map((item) => (
                    <WorkflowCard key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-2xl border border-dashed text-center">
                  <p className="text-sm text-muted-foreground">没有找到匹配的工作流</p>
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
