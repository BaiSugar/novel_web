"use client";

import {
  ArrowRight,
  Eye,
  Heart,
  Pin,
  Star,
} from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { CaseItem } from "@/types/case";

interface CaseCardProps {
  caseItem: CaseItem;
  showViewDetail?: boolean;
  inMyPanel?: boolean;
  onReadMore?: () => void;
  onLike?: () => void;
}

function formatCount(n: number): string {
  if (!n && n !== 0) return "0";
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function CaseCard({
  caseItem,
  showViewDetail = true,
  inMyPanel = false,
  onReadMore,
  onLike,
}: CaseCardProps) {
  const hasCover = caseItem.cover && caseItem.cover.trim() !== "";
  const truncatedTitle =
    caseItem.title.length > 15
      ? caseItem.title.slice(0, 15) + "..."
      : caseItem.title;

  return (
    <Card
      className="group cursor-pointer transition-shadow hover:shadow-md"
      onClick={onReadMore}
    >
      <div className="relative aspect-[3/2] overflow-hidden rounded-t-xl">
        {hasCover ? (
          <img
            src={caseItem.cover}
            alt={caseItem.title}
            className="size-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
            <span className="text-lg font-bold text-muted-foreground">
              {truncatedTitle}
            </span>
          </div>
        )}

        {caseItem.featured && (
          <Badge className="absolute left-2 top-2 gap-1">
            <Star className="size-3 fill-current" />
            置顶
          </Badge>
        )}

        {inMyPanel && (
          <Badge
            variant={
              caseItem.status === 0
                ? "default"
                : caseItem.status === 1
                  ? "secondary"
                  : "destructive"
            }
            className="absolute right-2 top-2 gap-1"
          >
            {caseItem.status === 0
              ? "已过审"
              : caseItem.status === 1
                ? "审核中"
                : "已拒绝"}
          </Badge>
        )}
      </div>

      <CardHeader className="pb-2">
        <h3 className="font-semibold line-clamp-2">{caseItem.title}</h3>
      </CardHeader>

      <CardContent className="pb-2">
        <div className="flex items-center gap-2">
          <Avatar className="size-6">
            <AvatarImage src={caseItem.author.avatar} />
            <AvatarFallback className="text-xs">
              {caseItem.author.nickname.slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs text-muted-foreground">
            {caseItem.author.nickname}
          </span>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between pt-0">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Eye className="size-3.5" />
            {formatCount(caseItem.views)}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onLike?.();
            }}
            className={cn(
              "flex items-center gap-1 transition-colors",
              caseItem.is_liked && "text-red-500"
            )}
          >
            <Heart
              className={cn("size-3.5", caseItem.is_liked && "fill-current")}
            />
            {formatCount(caseItem.likes)}
          </button>
        </div>

        {showViewDetail && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="flex cursor-pointer items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
                阅读全文
                <ArrowRight className="size-3" />
              </span>
            </TooltipTrigger>
            <TooltipContent>阅读全文</TooltipContent>
          </Tooltip>
        )}
      </CardFooter>

      {inMyPanel && caseItem.status === -1 && caseItem.reason && (
        <div className="mx-5 mb-3 rounded-md bg-destructive/10 px-3 py-1.5">
          <p className="text-xs text-destructive line-clamp-1">
            {caseItem.reason}
          </p>
        </div>
      )}
    </Card>
  );
}