"use client";

import { KeyRound, Link2, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { DeleteConfirmDialog } from "@/components/admin/aiModels/deleteConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_AI_MODELS_UI_TEXT } from "@/lib/config/constants";
import type { ProviderAccountAdmin } from "@/types/ai";

export function ProviderAccountCard({
  item,
  healthRecordCount,
  onEdit,
  onDelete,
  onBindShortcut,
}: {
  item: ProviderAccountAdmin;
  healthRecordCount: number;
  onEdit: () => void;
  onDelete: () => Promise<void> | void;
  onBindShortcut: () => void;
}) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  return (
    <Card className="border-emerald-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="min-w-0 space-y-1">
          <CardTitle className="truncate text-sm font-semibold text-slate-900">{item.label}</CardTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">
              {item.platform}
            </Badge>
            <Badge variant={item.enabled ? "default" : "secondary"} className="text-[10px]">
              {item.enabled ? ADMIN_AI_MODELS_UI_TEXT.enabled : ADMIN_AI_MODELS_UI_TEXT.disabled}
            </Badge>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="rounded-2xl bg-emerald-50 p-2 text-emerald-600">
            <KeyRound className="size-4" />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            aria-label={`${ADMIN_AI_MODELS_UI_TEXT.editAction} ${item.label}`}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-rose-600 hover:text-rose-700"
            onClick={() => setDeleteDialogOpen(true)}
            aria-label={`${ADMIN_AI_MODELS_UI_TEXT.deleteAction} ${item.label}`}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-xs text-slate-600">
        <div className="grid gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 sm:grid-cols-2">
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.accountCardPriorityLabel}: {item.priority}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.accountCardWeightLabel}: {item.weight}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.accountHealthRecordCountLabel}: {healthRecordCount}
          </span>
          <span className="truncate">
            {ADMIN_AI_MODELS_UI_TEXT.accountCardApiKeyLabel}: {item.apiKeyMasked}
          </span>
          <span className="truncate sm:col-span-2">
            {ADMIN_AI_MODELS_UI_TEXT.accountCardBaseUrlLabel}: {item.baseUrl}
          </span>
        </div>
        <div className="grid gap-3 rounded-2xl border border-emerald-100 bg-white p-3 md:grid-cols-[1fr_auto] md:items-center">
          <p className="text-[11px] leading-4 text-slate-500">
            {ADMIN_AI_MODELS_UI_TEXT.accountRouteWeightHint}
          </p>
          <Button type="button" variant="outline" size="sm" disabled={!item.enabled} onClick={onBindShortcut}>
            <Link2 className="size-3.5" />
            {ADMIN_AI_MODELS_UI_TEXT.accountBindShortcutAction}
          </Button>
        </div>
      </CardContent>
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        title={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteTitle}
        description={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteAccount}
        confirmLabel={ADMIN_AI_MODELS_UI_TEXT.deleteAction}
        confirmingLabel={ADMIN_AI_MODELS_UI_TEXT.deletingAction}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={onDelete}
      />
    </Card>
  );
}