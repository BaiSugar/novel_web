"use client";

import {
  ArrowLeft,
  Eye,
  Heart,
  Calendar,
} from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { CaseDetail } from "@/types/case";

interface CaseDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseData: CaseDetail | null;
  loading?: boolean;
  onLike?: () => void;
}

export function CaseDetailModal({
  open,
  onOpenChange,
  caseData,
  loading = false,
  onLike,
}: CaseDetailModalProps) {
  if (loading || !caseData) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <div className="space-y-4">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-64 w-full" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto p-0">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur-sm">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            <ArrowLeft className="mr-1 size-4" />
            返回
          </Button>
        </div>

        {caseData.cover && (
          <div className="relative aspect-video w-full overflow-hidden">
            <img
              src={caseData.cover}
              alt={caseData.title}
              className="size-full object-cover"
            />
          </div>
        )}

        <div className="space-y-4 px-6 py-4">
          <div>
            <DialogTitle className="text-xl">{caseData.title}</DialogTitle>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Avatar className="size-8">
                  <AvatarImage src={caseData.author.avatar} />
                  <AvatarFallback>
                    {caseData.author.nickname.slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium">{caseData.author.nickname}</span>
              </div>

              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Calendar className="size-4" />
                {caseData.publish_time}
              </div>

              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Eye className="size-4" />
                  {caseData.views}
                </span>
                <button
                  onClick={onLike}
                  className={cn(
                    "flex items-center gap-1 transition-colors",
                    caseData.is_liked && "text-red-500"
                  )}
                >
                  <Heart
                    className={cn("size-4", caseData.is_liked && "fill-current")}
                  />
                  {caseData.likes}
                </button>
              </div>
            </div>
          </div>

          <div
            className="prose prose-sm max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: caseData.content }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}