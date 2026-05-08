"use client";

import { Play, Star } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import type { FavoriteWorkflow } from "@/types/workflow";

interface FavoriteWorkflowCardProps {
  workflow: FavoriteWorkflow;
  isAdmin?: boolean;
  onView?: () => void;
  onRun?: () => void;
  onTogglePreset?: (value: boolean) => void;
}

export function FavoriteWorkflowCard({
  workflow,
  isAdmin = false,
  onView,
  onRun,
  onTogglePreset,
}: FavoriteWorkflowCardProps) {
  return (
    <Card
      className="group cursor-pointer transition-shadow hover:shadow-md"
      onClick={onView}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <Badge variant={workflow.is_shared ? "secondary" : "outline"} className="text-xs">
            {workflow.is_shared ? "共享工作流" : "我的工作流"}
          </Badge>

          {workflow.is_shared && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-amber-500">
                <Star className="size-3.5 fill-current" />
                <span className="text-xs font-medium">{workflow.rating}</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {workflow.usage_count}次使用
              </span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pb-2">
        <h3 className="font-semibold truncate">{workflow.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
          {workflow.description}
        </p>
      </CardContent>

      <CardFooter className="flex items-center justify-between pt-0">
        {workflow.author ? (
          <div className="flex items-center gap-2">
            <Avatar className="size-6">
              <AvatarImage src={workflow.author.avatar} />
              <AvatarFallback className="text-xs">
                {workflow.author.nickname.slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground">
              {workflow.author.nickname}
            </span>
          </div>
        ) : (
          <div />
        )}
        <span className="text-xs text-muted-foreground">
          收藏于 {new Date(workflow.favorited_at).toLocaleDateString()}
        </span>
      </CardFooter>

      <div className="flex items-center gap-2 border-t px-6 py-3">
        <Button
          size="sm"
          className="w-full gap-1"
          onClick={(e) => {
            e.stopPropagation();
            onRun?.();
          }}
        >
          <Play className="size-3.5" />
          运行
        </Button>
      </div>

      {isAdmin && workflow.is_shared && workflow.shared_id && (
        <div className="border-t px-6 py-2">
          <div className="flex items-center gap-2">
            <Switch
              checked={!!workflow.is_preset}
              onCheckedChange={(checked) => {
                onTogglePreset?.(checked);
              }}
            />
            <span className="text-xs text-muted-foreground">
              {workflow.is_preset ? "已预制" : "未预制"}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}