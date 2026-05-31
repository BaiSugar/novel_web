"use client";

import { CircleAlert } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ADMIN_AI_MODELS_UI_TEXT } from "@/lib/config/constants";

interface DeleteConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmingLabel: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void> | void;
}

export function DeleteConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmingLabel,
  onOpenChange,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = async () => {
    if (confirming) return;

    setConfirming(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !confirming && onOpenChange(nextOpen)}>
      <DialogContent
        showCloseButton={!confirming}
        className="max-w-md overflow-hidden border-rose-100 bg-white p-0 shadow-xl"
      >
        <DialogHeader className="border-b border-rose-100 bg-rose-50/70 px-6 py-5">
          <div className="flex items-center gap-2">
            <span className="rounded-2xl bg-rose-100 p-2 text-rose-600">
              <CircleAlert className="size-4" />
            </span>
            <DialogTitle>{title}</DialogTitle>
          </div>
          <DialogDescription className="leading-5 text-slate-500">{description}</DialogDescription>
        </DialogHeader>

        <DialogFooter className="border-t border-rose-100 bg-white px-6 py-4">
          <Button type="button" variant="outline" disabled={confirming} onClick={() => onOpenChange(false)}>
            {ADMIN_AI_MODELS_UI_TEXT.cancelAction}
          </Button>
          <Button type="button" variant="destructive" disabled={confirming} onClick={handleConfirm}>
            {confirming ? confirmingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}