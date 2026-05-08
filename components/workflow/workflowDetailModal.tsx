"use client";

import {
  Heart,
  Play,
  Star,
  X,
} from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { WorkflowDetail } from "@/types/workflow";

interface WorkflowDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workflow: WorkflowDetail | null;
  loading?: boolean;
  onRun?: () => void;
  onToggleFavorite?: () => void;
  onRateUpdated?: () => void;
}

export function WorkflowDetailModal({
  open,
  onOpenChange,
  workflow,
  loading = false,
  onRun,
  onToggleFavorite,
}: WorkflowDetailModalProps) {
  if (loading || !workflow) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <div className="space-y-4">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-32 w-full" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarImage src={workflow.author.avatar} />
              <AvatarFallback>
                {workflow.author.nickname.slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle className="text-lg">{workflow.name}</DialogTitle>
              <p className="text-sm text-muted-foreground">
                {workflow.author.nickname}
              </p>
            </div>
          </div>
        </DialogHeader>

        <Separator />

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{workflow.description}</p>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-amber-500">
              <Star className="size-5 fill-current" />
              <span className="font-semibold">{workflow.rating_display ?? workflow.rating}</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {workflow.usage_count} 次使用
            </span>
          </div>

          {workflow.inputs.length > 0 && (
            <div>
              <h4 className="mb-2 text-sm font-semibold">输入参数</h4>
              <div className="space-y-2">
                {workflow.inputs.map((input) => (
                  <div key={input.name} className="rounded-md border px-3 py-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{input.label}</span>
                      {input.required && (
                        <Badge variant="outline" className="text-xs">必填</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{input.name} · {input.type}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <Separator />

        <div className="flex items-center gap-2">
          <Button className="flex-1 gap-1" onClick={onRun}>
            <Play className="size-4" />
            运行工作流
          </Button>
          <Button
            variant="outline"
            size="icon"
            className={cn(workflow.is_favorited && "text-red-500")}
            onClick={onToggleFavorite}
          >
            <Heart className={cn("size-4", workflow.is_favorited && "fill-current")} />
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          创建于 {new Date(workflow.created_at).toLocaleDateString()} · 更新于{" "}
          {new Date(workflow.updated_at).toLocaleDateString()}
        </p>
      </DialogContent>
    </Dialog>
  );
}