"use client";

import {
  Copy,
  Edit,
  Heart,
  Play,
  Shield,
  Star,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { MyWorkflow, WorkflowStatus } from "@/types/workflow";
import { WorkflowStatusLabel, WorkflowStatusVariant } from "@/types/workflow";

interface MyWorkflowCardProps {
  workflow: MyWorkflow;
  isFavorite?: boolean;
  isAdmin?: boolean;
  isLocked?: boolean;
  showFavorite?: boolean;
  showPermission?: boolean;
  onView?: () => void;
  onEdit?: () => void;
  onRun?: () => void;
  onCopy?: () => void;
  onDelete?: () => void;
  onSubmit?: () => void;
  onToggleFavorite?: () => void;
  onOpenPermission?: () => void;
  onTogglePreset?: (value: boolean) => void;
}

export function MyWorkflowCard({
  workflow,
  isFavorite = false,
  isAdmin = false,
  isLocked = false,
  showFavorite = true,
  showPermission = true,
  onView,
  onEdit,
  onRun,
  onCopy,
  onDelete,
  onSubmit,
  onToggleFavorite,
  onOpenPermission,
  onTogglePreset,
}: MyWorkflowCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const status = workflow.latest_submission_status as WorkflowStatus;

  return (
    <Card
      className="group relative cursor-pointer transition-shadow hover:shadow-md"
      onClick={onView}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <Badge variant={WorkflowStatusVariant[status] ?? "secondary"} className="gap-1">
            <span className="text-xs">{WorkflowStatusLabel[status] ?? "未知"}</span>
          </Badge>

          <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            {showPermission && isLocked && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenPermission?.();
                    }}
                  >
                    <Shield className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>管理授权</TooltipContent>
              </Tooltip>
            )}

            {showFavorite && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn("size-7", isFavorite && "text-red-500")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite?.();
                    }}
                  >
                    <Heart className={cn("size-3.5", isFavorite && "fill-current")} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{isFavorite ? "取消收藏" : "收藏"}</TooltipContent>
              </Tooltip>
            )}

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopy?.();
                  }}
                >
                  <Copy className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>复制工作流</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirmDelete) {
                      onDelete?.();
                      setConfirmDelete(false);
                    } else {
                      setConfirmDelete(true);
                      setTimeout(() => setConfirmDelete(false), 3000);
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{confirmDelete ? "确认删除" : "删除"}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-2">
        <h3 className="font-semibold truncate">{workflow.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
          {workflow.description}
        </p>
      </CardContent>

      <CardFooter className="flex items-center justify-between pt-0">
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

        <span className="text-xs text-muted-foreground">
          {new Date(workflow.updated_at).toLocaleDateString()}
        </span>
      </CardFooter>

      {workflow.is_shared && (
        <div className="px-6 py-1">
          <Badge variant="outline" className="text-xs">已发布</Badge>
        </div>
      )}

      {workflow.rejected_note && (
        <div className="mx-6 mb-2 rounded-md bg-destructive/10 px-3 py-1.5">
          <p className="text-xs text-destructive">拒绝原因：{workflow.rejected_note}</p>
        </div>
      )}

      <div className="flex items-center gap-2 border-t px-6 py-3">
        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={(e) => {
            e.stopPropagation();
            onEdit?.();
          }}
        >
          <Edit className="size-3.5" />
          编辑
        </Button>
        <Button
          size="sm"
          className="gap-1"
          onClick={(e) => {
            e.stopPropagation();
            onRun?.();
          }}
        >
          <Play className="size-3.5" />
          运行
        </Button>
        {workflow.can_submit_review && (
          <Button
            variant="default"
            size="sm"
            className="gap-1"
            onClick={(e) => {
              e.stopPropagation();
              onSubmit?.();
            }}
          >
            提交审核
          </Button>
        )}
        {!workflow.can_submit_review && (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 ml-auto shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-xs text-muted-foreground">?</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 text-sm" onClick={(e) => e.stopPropagation()}>
              <p className="font-medium">为什么没有提审按钮？</p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-muted-foreground">
                <li>该工作流步骤中的提示词可能被原作者删除或上锁</li>
                <li>工作流正在审核状态</li>
                <li>当前版本与最近过审版本一致</li>
              </ul>
            </PopoverContent>
          </Popover>
        )}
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