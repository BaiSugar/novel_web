"use client";

import { Layers, Link2, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { DeleteConfirmDialog } from "@/components/admin/aiModels/deleteConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_AI_MODELS_OPTIONS, ADMIN_AI_MODELS_UI_TEXT } from "@/lib/config/constants";
import type { ModelDefinitionAdmin } from "@/types/ai";

interface ModelDefinitionCardProps {
  item: ModelDefinitionAdmin;
  slotNames: string[];
  onEdit: () => void;
  onDelete: () => Promise<void> | void;
  onConfigureSlots: () => void;
  onConfigureRoute: () => void;
}

export function ModelDefinitionCard({
  item,
  slotNames,
  onEdit,
  onDelete,
  onConfigureSlots,
  onConfigureRoute,
}: ModelDefinitionCardProps) {
  const reasoningEffortLabel =
    ADMIN_AI_MODELS_OPTIONS.reasoningEfforts.find((option) => option.value === item.reasoningEffort)?.label ??
    item.reasoningEffort;
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  return (
    <Card className="border-emerald-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="min-w-0 space-y-1">
          <CardTitle className="truncate text-sm font-semibold text-slate-900">{item.displayName}</CardTitle>
          <div className="truncate text-xs text-slate-500">
            {ADMIN_AI_MODELS_UI_TEXT.modelCardIdentifierLabel}: {item.identifier}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge variant={item.enabled ? "default" : "secondary"} className="text-[10px]">
            {item.enabled ? ADMIN_AI_MODELS_UI_TEXT.enabled : ADMIN_AI_MODELS_UI_TEXT.disabled}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onEdit}
            aria-label={`${ADMIN_AI_MODELS_UI_TEXT.editAction} ${item.displayName}`}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-rose-600 hover:text-rose-700"
            onClick={() => setDeleteDialogOpen(true)}
            aria-label={`${ADMIN_AI_MODELS_UI_TEXT.deleteAction} ${item.displayName}`}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-xs text-slate-600">
        <div className="grid gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.modelCardContextLabel}: {item.contextWindow.toLocaleString()}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.modelCardOutputLabel}: {item.maxOutputTokens.toLocaleString()}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.modelCardTemperatureLabel}: {item.defaultTemperature}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.modelCardReasoningLabel}: {reasoningEffortLabel}
          </span>
        </div>
        {item.capabilities.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {item.capabilities.map((cap) => (
              <Badge key={cap} variant="outline" className="border-emerald-200 bg-white text-[10px] text-emerald-700">
                {ADMIN_AI_MODELS_OPTIONS.capabilities.find((option) => option.value === cap)?.label ?? cap}
              </Badge>
            ))}
          </div>
        ) : null}
        <div className="grid gap-3 rounded-2xl border border-emerald-100 bg-white p-3 md:grid-cols-[1fr_auto] md:items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
              <Layers className="size-3.5 text-emerald-600" />
              {ADMIN_AI_MODELS_UI_TEXT.modelCardSlotUsageLabel}
            </div>
            {slotNames.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {slotNames.map((name) => (
                  <Badge key={name} variant="outline" className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">
                    {name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">{ADMIN_AI_MODELS_UI_TEXT.modelCardNoSlotUsage}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            <Button type="button" variant="outline" size="sm" onClick={onConfigureSlots}>
              <Layers className="size-3.5" />
              {ADMIN_AI_MODELS_UI_TEXT.configureSlotsAction}
            </Button>
            <Button type="button" size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={onConfigureRoute}>
              <Link2 className="size-3.5" />
              {ADMIN_AI_MODELS_UI_TEXT.configureRouteAction}
            </Button>
          </div>
        </div>
      </CardContent>
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        title={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteTitle}
        description={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteModel}
        confirmLabel={ADMIN_AI_MODELS_UI_TEXT.deleteAction}
        confirmingLabel={ADMIN_AI_MODELS_UI_TEXT.deletingAction}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={onDelete}
      />
    </Card>
  );
}