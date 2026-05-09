"use client";

import { CheckCircle2, Gift, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const BENEFITS = [
  "新用户注册可领取 20000 字数额度",
  "加入官方群再送 30000 字数福利",
];

interface WelcomeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStart?: () => void;
  onTutorial?: () => void;
}

export function WelcomeModal({ open, onOpenChange, onStart, onTutorial }: WelcomeModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0">
        <div className="relative overflow-hidden rounded-t-xl bg-gradient-to-br from-primary/10 via-primary/5 to-background p-8 pb-4">
          <div className="mb-6 flex justify-center">
            <div className="flex size-20 items-center justify-center rounded-full bg-primary/10">
              <Sparkles className="size-10 text-primary" />
            </div>
          </div>

          <DialogHeader className="text-center">
            <DialogTitle className="text-2xl">欢迎来到灵感写作</DialogTitle>
            <p className="mt-2 text-sm text-muted-foreground">从灵感到章节，让 AI 帮你更快进入创作状态。</p>
          </DialogHeader>
        </div>

        <div className="space-y-4 px-8 pb-8 pt-4">
          <div className="flex items-center gap-2">
            <Gift className="size-5 text-primary" />
            <h4 className="font-semibold">新手福利</h4>
          </div>

          <div className="space-y-3">
            {BENEFITS.map((benefit) => (
              <div key={benefit} className="flex items-center gap-3">
                <CheckCircle2 className="size-5 shrink-0 text-green-500" />
                <div className="text-sm">{benefit}</div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border bg-muted/50 p-4 text-center">
            <p className="text-sm text-muted-foreground">扫码加入官方群，获取更多模板、字数奖励和创作活动信息。</p>
            <div className="mt-3 flex justify-center">
              <div className="flex size-28 items-center justify-center rounded-lg border-2 border-dashed bg-background text-xs text-muted-foreground">
                二维码占位
              </div>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={onTutorial}
              className="text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              查看新手引导
            </button>
          </div>

          <Button className="w-full" size="lg" onClick={onStart}>
            立即开始
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
