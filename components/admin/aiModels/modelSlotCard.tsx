"use client";

import { CircleAlert, Layers, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { DeleteConfirmDialog } from "@/components/admin/aiModels/deleteConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ADMIN_AI_MODELS_OPTIONS, ADMIN_AI_MODELS_UI_TEXT } from "@/lib/config/constants";
import type { AiModelSlotAdmin, ModelDefinitionAdmin } from "@/types/ai";

interface ModelSlotCardProps {
  item: AiModelSlotAdmin;
  definitions: ModelDefinitionAdmin[];
  binding: boolean;
  onEdit: () => void;
  onDelete: () => Promise<void> | void;
  onBindModel: (slotId: number, modelId: number | null) => void;
}

const UNBOUND_MODEL_VALUE = "__unbound__";

export function ModelSlotCard({
  item,
  definitions,
  binding,
  onEdit,
  onDelete,
  onBindModel,
}: ModelSlotCardProps) {
  const [selectedModelValue, setSelectedModelValue] = useState(
    item.boundModelId ? String(item.boundModelId) : UNBOUND_MODEL_VALUE,
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const isDirty = selectedModelValue !== (item.boundModelId ? String(item.boundModelId) : UNBOUND_MODEL_VALUE);

  const handleSave = () => {
    onBindModel(item.id, selectedModelValue === UNBOUND_MODEL_VALUE ? null : Number(selectedModelValue));
  };

  return (
    <Card className="border-emerald-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="min-w-0 space-y-1">
          <CardTitle className="truncate text-sm font-semibold text-slate-900">{item.displayName}</CardTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            {item.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">
                {tag}
              </Badge>
            ))}
            <Badge variant={item.enabled ? "default" : "secondary"} className="text-[10px]">
              {item.enabled ? ADMIN_AI_MODELS_UI_TEXT.enabled : ADMIN_AI_MODELS_UI_TEXT.disabled}
            </Badge>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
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
            {ADMIN_AI_MODELS_UI_TEXT.slotCardStatusLabel}: {ADMIN_AI_MODELS_OPTIONS.healthStatusLabels[item.status]}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.slotCardFailoverLabel}: {ADMIN_AI_MODELS_OPTIONS.failoverStrategyLabels[item.failoverStrategy]}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.modelCardTemperatureLabel}: {item.defaultTemperature ?? "-"}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.slotCardSortLabel}: {item.sortOrder}
          </span>
        </div>
        {item.description ? <p className="text-slate-500">{item.description}</p> : null}
        <div className="rounded-2xl border border-emerald-100 bg-white p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
            <Layers className="size-3.5 text-emerald-600" />
            {ADMIN_AI_MODELS_UI_TEXT.slotBindingTitle}
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            <div className="min-w-0 rounded-2xl bg-emerald-50/50 p-3">
              <div className="mb-1 text-[10px] text-slate-400">
                {ADMIN_AI_MODELS_UI_TEXT.slotBindingCurrentLabel}
              </div>
              {item.boundModel ? (
                <div className="flex min-w-0 items-center gap-1.5">
                  <Layers className="size-3 shrink-0 text-emerald-600" />
                  <span className="truncate font-medium text-slate-900">{item.boundModel.displayName}</span>
                  <span className="truncate text-[10px] text-slate-400">
                    ({item.boundModel.identifier})
                  </span>
                </div>
              ) : (
                <div className="text-[10px] text-slate-400">{ADMIN_AI_MODELS_UI_TEXT.noBound}</div>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="text-[10px] text-slate-400">
                {ADMIN_AI_MODELS_UI_TEXT.slotBindingTargetLabel}
              </div>
              <Select
                value={selectedModelValue}
                onValueChange={setSelectedModelValue}
                disabled={binding || definitions.length === 0}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNBOUND_MODEL_VALUE}>{ADMIN_AI_MODELS_UI_TEXT.noBound}</SelectItem>
                  {definitions.map((model) => (
                    <SelectItem key={model.id} value={String(model.id)}>
                      {model.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant={isDirty ? "default" : "outline"}
              size="sm"
              className={isDirty ? "bg-emerald-600 hover:bg-emerald-700" : undefined}
              disabled={binding || definitions.length === 0 || !isDirty}
              onClick={handleSave}
            >
              {ADMIN_AI_MODELS_UI_TEXT.saveAction}
            </Button>
          </div>
          {definitions.length === 0 ? (
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-700">
              <CircleAlert className="size-3.5" />
              {ADMIN_AI_MODELS_UI_TEXT.slotNoDefinitionsHint}
            </p>
          ) : isDirty ? (
            <p className="mt-3 text-[11px] text-emerald-700">{ADMIN_AI_MODELS_UI_TEXT.slotUnsavedHint}</p>
          ) : null}
        </div>
      </CardContent>
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        title={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteTitle}
        description={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteSlot}
        confirmLabel={ADMIN_AI_MODELS_UI_TEXT.deleteAction}
        confirmingLabel={ADMIN_AI_MODELS_UI_TEXT.deletingAction}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={onDelete}
      />
    </Card>
  );
}