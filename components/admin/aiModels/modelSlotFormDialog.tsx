"use client";

import { FormEvent, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ADMIN_AI_MODELS_FORM_DEFAULTS,
  ADMIN_AI_MODELS_OPTIONS,
  ADMIN_AI_MODELS_UI_TEXT,
} from "@/lib/config/constants";
import type {
  AiFailoverStrategy,
  AiModelSlotAdmin,
  AiModelSlotTag,
  ModelDefinitionAdmin,
  UpsertAiModelSlotRequest,
} from "@/types/ai";

interface ModelSlotFormDialogProps {
  open: boolean;
  saving: boolean;
  item?: AiModelSlotAdmin | null;
  definitions: ModelDefinitionAdmin[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: UpsertAiModelSlotRequest) => Promise<void> | void;
}

type SlotFormState = {
  id: string;
  displayName: string;
  description: string;
  tags: AiModelSlotTag[];
  sortOrder: string;
  failoverStrategy: AiFailoverStrategy;
  defaultTemperature: string;
  boundModelId: string;
  enabled: boolean;
};

const UNBOUND_MODEL_VALUE = "__unbound__";

const defaultState: SlotFormState = {
  id: "",
  displayName: "",
  description: "",
  tags: [],
  sortOrder: "1",
  failoverStrategy: "SEQUENTIAL",
  defaultTemperature: String(ADMIN_AI_MODELS_FORM_DEFAULTS.defaultTemperature),
  boundModelId: UNBOUND_MODEL_VALUE,
  enabled: ADMIN_AI_MODELS_FORM_DEFAULTS.enabled,
};

function toSlotFormState(item?: AiModelSlotAdmin | null): SlotFormState {
  if (!item) return defaultState;

  return {
    id: String(item.id),
    displayName: item.displayName,
    description: item.description ?? "",
    tags: item.tags,
    sortOrder: String(item.sortOrder),
    failoverStrategy: item.failoverStrategy,
    defaultTemperature: item.defaultTemperature === null ? "" : String(item.defaultTemperature),
    boundModelId: item.boundModelId ? String(item.boundModelId) : UNBOUND_MODEL_VALUE,
    enabled: item.enabled,
  };
}

function toPositiveNumber(value: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(ADMIN_AI_MODELS_UI_TEXT.formInvalidNumber);
  }
  return parsed;
}

function toNullableNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new Error(ADMIN_AI_MODELS_UI_TEXT.formInvalidNumber);
  }
  return parsed;
}

export function ModelSlotFormDialog({
  open,
  saving,
  item = null,
  definitions,
  onOpenChange,
  onSubmit,
}: ModelSlotFormDialogProps) {
  const [form, setForm] = useState<SlotFormState>(() => toSlotFormState(item));
  const [error, setError] = useState<string | null>(null);
  const tagOptions = useMemo(() => ADMIN_AI_MODELS_OPTIONS.slotTags, []);
  const isEditing = Boolean(item);

  const updateForm = <K extends keyof SlotFormState>(key: K, value: SlotFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const toggleTag = (value: AiModelSlotTag, checked: boolean) => {
    setForm((current) => ({
      ...current,
      tags: checked ? Array.from(new Set([...current.tags, value])) : current.tags.filter((tag) => tag !== value),
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!form.displayName.trim() || (!isEditing && !form.id.trim())) {
      setError(ADMIN_AI_MODELS_UI_TEXT.formRequired);
      return;
    }

    try {
      const payload: UpsertAiModelSlotRequest = {
        displayName: form.displayName.trim(),
        description: form.description.trim() || undefined,
        tags: form.tags,
        sortOrder: toPositiveNumber(form.sortOrder),
        failoverStrategy: form.failoverStrategy,
        defaultTemperature: toNullableNumber(form.defaultTemperature),
        boundModelId: form.boundModelId === UNBOUND_MODEL_VALUE ? null : Number(form.boundModelId),
        enabled: form.enabled,
      };

      if (!isEditing) {
        payload.id = toPositiveNumber(form.id);
      }

      await onSubmit(payload);
      setForm(defaultState);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEditing
            ? ADMIN_AI_MODELS_UI_TEXT.updateSlotFailed
            : ADMIN_AI_MODELS_UI_TEXT.createSlotFailed,
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-hidden border-emerald-100 bg-white p-0 shadow-xl">
        <DialogHeader className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-5">
          <DialogTitle>
            {isEditing ? ADMIN_AI_MODELS_UI_TEXT.editSlotDialogTitle : ADMIN_AI_MODELS_UI_TEXT.createSlotDialogTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? ADMIN_AI_MODELS_UI_TEXT.editSlotDialogDescription
              : ADMIN_AI_MODELS_UI_TEXT.createSlotDialogDescription}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <div className="editor-canvas-scroll grid max-h-[58vh] gap-4 overflow-y-auto px-6 py-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="slot-id">{ADMIN_AI_MODELS_UI_TEXT.fieldSlotId}</Label>
              <Input
                id="slot-id"
                type="number"
                min={1}
                value={form.id}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderSlotId}
                disabled={isEditing}
                onChange={(event) => updateForm("id", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-display-name">{ADMIN_AI_MODELS_UI_TEXT.fieldDisplayName}</Label>
              <Input
                id="slot-display-name"
                value={form.displayName}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderSlotName}
                onChange={(event) => updateForm("displayName", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-sort-order">{ADMIN_AI_MODELS_UI_TEXT.fieldSlotSortOrder}</Label>
              <Input
                id="slot-sort-order"
                type="number"
                min={1}
                value={form.sortOrder}
                onChange={(event) => updateForm("sortOrder", event.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="slot-description">{ADMIN_AI_MODELS_UI_TEXT.fieldSlotDescription}</Label>
              <Textarea
                id="slot-description"
                className="max-h-32 min-h-20"
                value={form.description}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderSlotDescription}
                onChange={(event) => updateForm("description", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldFailoverStrategy}</Label>
              <Select
                value={form.failoverStrategy}
                onValueChange={(value) => updateForm("failoverStrategy", value as AiFailoverStrategy)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ADMIN_AI_MODELS_OPTIONS.failoverStrategyLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-temperature">{ADMIN_AI_MODELS_UI_TEXT.fieldDefaultTemperature}</Label>
              <Input
                id="slot-temperature"
                type="number"
                step="0.1"
                min={0}
                value={form.defaultTemperature}
                onChange={(event) => updateForm("defaultTemperature", event.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldSlotBoundModel}</Label>
              <Select value={form.boundModelId} onValueChange={(value) => updateForm("boundModelId", value)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNBOUND_MODEL_VALUE}>{ADMIN_AI_MODELS_UI_TEXT.noBound}</SelectItem>
                  {definitions.map((definition) => (
                    <SelectItem key={definition.id} value={String(definition.id)}>
                      {definition.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3 md:col-span-2">
              <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldSlotTags}</Label>
              <div className="grid gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 md:grid-cols-4">
                {tagOptions.map((tag) => (
                  <label key={tag.value} className="flex items-center gap-2 text-xs text-slate-600">
                    <Checkbox
                      checked={form.tags.includes(tag.value)}
                      onCheckedChange={(checked) => toggleTag(tag.value, checked === true)}
                    />
                    {tag.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 md:col-span-2">
              <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldEnabled}</Label>
              <Switch checked={form.enabled} onCheckedChange={(checked) => updateForm("enabled", checked)} />
            </div>
            {error ? <p className="text-xs text-rose-600 md:col-span-2">{error}</p> : null}
          </div>

          <DialogFooter className="border-t border-emerald-100 bg-white px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {ADMIN_AI_MODELS_UI_TEXT.cancelAction}
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={saving}>
              {saving ? ADMIN_AI_MODELS_UI_TEXT.savingAction : ADMIN_AI_MODELS_UI_TEXT.saveAction}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}