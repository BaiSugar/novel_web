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
  AiJsonRecord,
  AiModelCapability,
  AiReasoningEffort,
  ModelDefinitionAdmin,
  UpsertModelDefinitionRequest,
} from "@/types/ai";

interface ModelDefinitionFormDialogProps {
  open: boolean;
  saving: boolean;
  item?: ModelDefinitionAdmin | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: UpsertModelDefinitionRequest) => Promise<void> | void;
}

type ModelFormState = {
  identifier: string;
  displayName: string;
  contextWindow: string;
  maxOutputTokens: string;
  defaultTemperature: string;
  reasoningEffort: AiReasoningEffort;
  extraParams: string;
  capabilities: AiModelCapability[];
  enabled: boolean;
};

const defaultState: ModelFormState = {
  identifier: "",
  displayName: "",
  contextWindow: String(ADMIN_AI_MODELS_FORM_DEFAULTS.contextWindow),
  maxOutputTokens: String(ADMIN_AI_MODELS_FORM_DEFAULTS.maxOutputTokens),
  defaultTemperature: String(ADMIN_AI_MODELS_FORM_DEFAULTS.defaultTemperature),
  reasoningEffort: ADMIN_AI_MODELS_FORM_DEFAULTS.reasoningEffort,
  extraParams: "",
  capabilities: [ADMIN_AI_MODELS_FORM_DEFAULTS.capability],
  enabled: ADMIN_AI_MODELS_FORM_DEFAULTS.enabled,
};

function toModelFormState(item?: ModelDefinitionAdmin | null): ModelFormState {
  if (!item) return defaultState;

  return {
    identifier: item.identifier,
    displayName: item.displayName,
    contextWindow: String(item.contextWindow),
    maxOutputTokens: String(item.maxOutputTokens),
    defaultTemperature: String(item.defaultTemperature),
    reasoningEffort: item.reasoningEffort,
    extraParams: item.extraParams ? JSON.stringify(item.extraParams, null, 2) : "",
    capabilities: item.capabilities.length > 0 ? item.capabilities : [ADMIN_AI_MODELS_FORM_DEFAULTS.capability],
    enabled: item.enabled,
  };
}

function parseJsonRecord(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const parsed = JSON.parse(trimmed) as unknown;
  if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") {
    throw new Error(ADMIN_AI_MODELS_UI_TEXT.formInvalidJson);
  }

  return parsed as AiJsonRecord;
}

function toPositiveNumber(value: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(ADMIN_AI_MODELS_UI_TEXT.formInvalidNumber);
  }
  return parsed;
}

export function ModelDefinitionFormDialog({
  open,
  saving,
  item = null,
  onOpenChange,
  onSubmit,
}: ModelDefinitionFormDialogProps) {
  const [form, setForm] = useState<ModelFormState>(() => toModelFormState(item));
  const [error, setError] = useState<string | null>(null);
  const capabilityOptions = useMemo(() => ADMIN_AI_MODELS_OPTIONS.capabilities, []);
  const isEditing = Boolean(item);

  const updateForm = <K extends keyof ModelFormState>(key: K, value: ModelFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const toggleCapability = (value: AiModelCapability, checked: boolean) => {
    setForm((current) => {
      const capabilities = checked
        ? Array.from(new Set([...current.capabilities, value]))
        : current.capabilities.filter((item) => item !== value);
      return {
        ...current,
        capabilities: capabilities.length > 0 ? capabilities : [ADMIN_AI_MODELS_FORM_DEFAULTS.capability],
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!form.identifier.trim() || !form.displayName.trim()) {
      setError(ADMIN_AI_MODELS_UI_TEXT.formRequired);
      return;
    }

    try {
      await onSubmit({
        identifier: form.identifier.trim(),
        displayName: form.displayName.trim(),
        contextWindow: toPositiveNumber(form.contextWindow),
        maxOutputTokens: toPositiveNumber(form.maxOutputTokens),
        defaultTemperature: Number(form.defaultTemperature),
        reasoningEffort: form.reasoningEffort,
        extraParams: parseJsonRecord(form.extraParams),
        capabilities: form.capabilities,
        enabled: form.enabled,
      });
      setForm(defaultState);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEditing
            ? ADMIN_AI_MODELS_UI_TEXT.updateModelFailed
            : ADMIN_AI_MODELS_UI_TEXT.createModelFailed,
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-hidden border-emerald-100 bg-white p-0 shadow-xl">
        <DialogHeader className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-5">
          <DialogTitle>
            {isEditing
              ? ADMIN_AI_MODELS_UI_TEXT.editModelDialogTitle
              : ADMIN_AI_MODELS_UI_TEXT.createModelDialogTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? ADMIN_AI_MODELS_UI_TEXT.editModelDialogDescription
              : ADMIN_AI_MODELS_UI_TEXT.createModelDialogDescription}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <div className="editor-canvas-scroll grid max-h-[58vh] gap-4 overflow-y-auto px-6 py-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="model-identifier">{ADMIN_AI_MODELS_UI_TEXT.fieldIdentifier}</Label>
              <Input
                id="model-identifier"
                value={form.identifier}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderIdentifier}
                onChange={(event) => updateForm("identifier", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model-display-name">{ADMIN_AI_MODELS_UI_TEXT.fieldDisplayName}</Label>
              <Input
                id="model-display-name"
                value={form.displayName}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderDisplayName}
                onChange={(event) => updateForm("displayName", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model-context-window">{ADMIN_AI_MODELS_UI_TEXT.fieldContextWindow}</Label>
              <Input
                id="model-context-window"
                type="number"
                min={1}
                value={form.contextWindow}
                onChange={(event) => updateForm("contextWindow", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model-max-output">{ADMIN_AI_MODELS_UI_TEXT.fieldMaxOutputTokens}</Label>
              <Input
                id="model-max-output"
                type="number"
                min={1}
                value={form.maxOutputTokens}
                onChange={(event) => updateForm("maxOutputTokens", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model-temperature">{ADMIN_AI_MODELS_UI_TEXT.fieldDefaultTemperature}</Label>
              <Input
                id="model-temperature"
                type="number"
                step="0.1"
                min={0}
                value={form.defaultTemperature}
                onChange={(event) => updateForm("defaultTemperature", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldReasoningEffort}</Label>
              <Select
                value={form.reasoningEffort}
                onValueChange={(value) => updateForm("reasoningEffort", value as AiReasoningEffort)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ADMIN_AI_MODELS_OPTIONS.reasoningEfforts.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3 md:col-span-2">
              <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldCapabilities}</Label>
              <div className="grid gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 md:grid-cols-3">
                {capabilityOptions.map((item) => (
                  <label key={item.value} className="flex items-center gap-2 text-xs text-slate-600">
                    <Checkbox
                      checked={form.capabilities.includes(item.value)}
                      onCheckedChange={(checked) => toggleCapability(item.value, checked === true)}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="model-extra-params">{ADMIN_AI_MODELS_UI_TEXT.fieldExtraParams}</Label>
              <Textarea
                id="model-extra-params"
                className="max-h-32 min-h-24"
                value={form.extraParams}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderJson}
                onChange={(event) => updateForm("extraParams", event.target.value)}
              />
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