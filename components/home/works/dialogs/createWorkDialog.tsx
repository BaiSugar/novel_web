import { BookOpen, Check, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WORK_FORM_LIMITS, WORK_TYPE_OPTIONS } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import type { BookType } from "@/types/api";

const WORK_TYPE_ICON_MAP = {
  NOVEL: BookOpen,
  SCRIPT: FileText,
} as const satisfies Record<BookType, typeof BookOpen>;

interface CreateWorkDialogProps {
  open: boolean;
  workName: string;
  workDescription: string;
  selectedWorkType: BookType;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onWorkNameChange: (value: string) => void;
  onWorkDescriptionChange: (value: string) => void;
  onWorkTypeChange: (value: BookType) => void;
  onSubmit: () => void;
}

export function CreateWorkDialog({
  open,
  workName,
  workDescription,
  selectedWorkType,
  isSubmitting,
  onOpenChange,
  onWorkNameChange,
  onWorkDescriptionChange,
  onWorkTypeChange,
  onSubmit,
}: CreateWorkDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[750px] gap-5 rounded-[24px] bg-white p-5 text-[#1f2937] dark:bg-card sm:max-w-[750px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-medium leading-7">
            创建作品后可使用AI功能
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-7">
          <div className="space-y-2">
            <Label htmlFor="workName" className="text-base font-normal">
              作品名称 <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Input
                id="workName"
                value={workName}
                maxLength={WORK_FORM_LIMITS.nameMaxLength}
                onChange={(event) => onWorkNameChange(event.target.value)}
                className="h-10 rounded-[4px] border-[#d8dee8] pr-16 text-base shadow-none focus-visible:ring-0"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[#6b7280]">
                {workName.length} / {WORK_FORM_LIMITS.nameMaxLength}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-base font-normal">
              作品类型
              <span className="ml-1 text-sm text-[#a855f7]">
                · 不同类型将启用对应的AI创作工具与提示词
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {WORK_TYPE_OPTIONS.map((option) => {
                const Icon = WORK_TYPE_ICON_MAP[option.value];
                const isSelected = selectedWorkType === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onWorkTypeChange(option.value)}
                    className={cn(
                      "relative flex h-[64px] items-center gap-3 rounded-[12px] border bg-white px-4 text-left transition-all duration-200 active:scale-[0.97] dark:bg-background",
                      isSelected
                        ? "border-[#5b76ff] bg-[#f7f7ff] shadow-[0_0_0_1px_rgba(91,118,255,0.45)]"
                        : "border-[#e5e7eb] hover:border-[#cfd7e6] hover:bg-[#fafafa]",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-[10px]",
                        option.value === "NOVEL"
                          ? "bg-[#ecebff] text-[#6371e8]"
                          : "bg-[#ffeaf7] text-[#f472d0]",
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span>
                      <span className="block text-base font-semibold text-[#1f2937] dark:text-foreground">
                        {option.label}
                      </span>
                      <span className="block text-xs text-[#6b7280]">
                        {option.description}
                      </span>
                    </span>
                    {isSelected ? (
                      <span className="absolute right-2.5 top-2.5 grid size-4.5 place-items-center rounded-full bg-[#6677f2] text-white">
                        <Check className="size-3" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="workDescription" className="text-base font-normal">
              作品简介（选填、不影响AI生成内容）
            </Label>
            <div className="relative">
              <Textarea
                id="workDescription"
                value={workDescription}
                maxLength={WORK_FORM_LIMITS.descriptionMaxLength}
                placeholder="请输入作品简介"
                onChange={(event) => onWorkDescriptionChange(event.target.value)}
                className="max-h-[288px] min-h-[100px] overflow-y-auto rounded-[4px] border-[#d8dee8] bg-white pb-8 text-base leading-6 shadow-none placeholder:text-[#b6bcc7] focus-visible:ring-0 dark:bg-background"
              />
              <span className="absolute bottom-3 right-3 text-sm text-[#6b7280]">
                {workDescription.length} / {WORK_FORM_LIMITS.descriptionMaxLength}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            className="h-11 rounded-full bg-[#16a365] px-7 text-base text-white hover:bg-[#138f59]"
            onClick={onSubmit}
            disabled={!workName.trim() || isSubmitting}
          >
            {isSubmitting ? "提交中" : "提交"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}