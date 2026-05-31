"use client";

import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ADMIN_AI_MODELS_FORM_DEFAULTS,
  ADMIN_AI_MODELS_UI_TEXT,
} from "@/lib/config/constants";
import type { AiJsonRecord, ProviderAccountAdmin, UpsertProviderAccountRequest } from "@/types/ai";

interface ProviderAccountFormDialogProps {
  open: boolean;
  saving: boolean;
  item?: ProviderAccountAdmin | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: UpsertProviderAccountRequest) => Promise<void> | void;
}

type AccountFormState = {
  platform: string;
  label: string;
  baseUrl: string;
  apiKey: string;
  extraHeaders: string;
  priority: string;
  weight: string;
  enabled: boolean;
};

const defaultState: AccountFormState = {
  platform: "",
  label: "",
  baseUrl: "",
  apiKey: "",
  extraHeaders: "",
  priority: String(ADMIN_AI_MODELS_FORM_DEFAULTS.priority),
  weight: String(ADMIN_AI_MODELS_FORM_DEFAULTS.weight),
  enabled: ADMIN_AI_MODELS_FORM_DEFAULTS.enabled,
};

function toAccountFormState(item?: ProviderAccountAdmin | null): AccountFormState {
  if (!item) return defaultState;

  return {
    platform: item.platform,
    label: item.label,
    baseUrl: item.baseUrl,
    apiKey: "",
    extraHeaders: item.extraHeaders ? JSON.stringify(item.extraHeaders, null, 2) : "",
    priority: String(item.priority),
    weight: String(item.weight),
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

export function ProviderAccountFormDialog({
  open,
  saving,
  item = null,
  onOpenChange,
  onSubmit,
}: ProviderAccountFormDialogProps) {
  const [form, setForm] = useState<AccountFormState>(() => toAccountFormState(item));
  const [error, setError] = useState<string | null>(null);
  const isEditing = Boolean(item);

  const updateForm = <K extends keyof AccountFormState>(key: K, value: AccountFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!form.platform.trim() || !form.label.trim() || !form.baseUrl.trim() || (!isEditing && !form.apiKey.trim())) {
      setError(ADMIN_AI_MODELS_UI_TEXT.formRequired);
      return;
    }

    try {
      const payload: UpsertProviderAccountRequest = {
        platform: form.platform.trim(),
        label: form.label.trim(),
        baseUrl: form.baseUrl.trim(),
        extraHeaders: parseJsonRecord(form.extraHeaders),
        priority: toPositiveNumber(form.priority),
        weight: toPositiveNumber(form.weight),
        enabled: form.enabled,
      };

      const apiKey = form.apiKey.trim();
      if (apiKey) {
        payload.apiKey = apiKey;
      }
      if (!isEditing) {
        payload.extraParams = null;
      }

      await onSubmit(payload);
      setForm(defaultState);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEditing
            ? ADMIN_AI_MODELS_UI_TEXT.updateAccountFailed
            : ADMIN_AI_MODELS_UI_TEXT.createAccountFailed,
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-hidden border-emerald-100 bg-white p-0 shadow-xl">
        <DialogHeader className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-5">
          <DialogTitle>
            {isEditing
              ? ADMIN_AI_MODELS_UI_TEXT.editAccountDialogTitle
              : ADMIN_AI_MODELS_UI_TEXT.createAccountDialogTitle}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? ADMIN_AI_MODELS_UI_TEXT.editAccountDialogDescription
              : ADMIN_AI_MODELS_UI_TEXT.createAccountDialogDescription}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <div className="editor-canvas-scroll grid max-h-[58vh] gap-4 overflow-y-auto px-6 py-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="account-platform">{ADMIN_AI_MODELS_UI_TEXT.fieldPlatform}</Label>
              <Input
                id="account-platform"
                value={form.platform}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderPlatform}
                onChange={(event) => updateForm("platform", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-label">{ADMIN_AI_MODELS_UI_TEXT.fieldAccountLabel}</Label>
              <Input
                id="account-label"
                value={form.label}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderAccountLabel}
                onChange={(event) => updateForm("label", event.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="account-base-url">{ADMIN_AI_MODELS_UI_TEXT.fieldBaseUrl}</Label>
              <Input
                id="account-base-url"
                value={form.baseUrl}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderBaseUrl}
                onChange={(event) => updateForm("baseUrl", event.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="account-api-key">{ADMIN_AI_MODELS_UI_TEXT.fieldApiKey}</Label>
              <Input
                id="account-api-key"
                type="password"
                value={form.apiKey}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderApiKey}
                onChange={(event) => updateForm("apiKey", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-priority">{ADMIN_AI_MODELS_UI_TEXT.fieldPriority}</Label>
              <Input
                id="account-priority"
                type="number"
                min={1}
                value={form.priority}
                onChange={(event) => updateForm("priority", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-weight">{ADMIN_AI_MODELS_UI_TEXT.fieldWeight}</Label>
              <Input
                id="account-weight"
                type="number"
                min={1}
                value={form.weight}
                onChange={(event) => updateForm("weight", event.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="account-extra-headers">{ADMIN_AI_MODELS_UI_TEXT.fieldExtraHeaders}</Label>
              <Textarea
                id="account-extra-headers"
                className="max-h-32 min-h-24"
                value={form.extraHeaders}
                placeholder={ADMIN_AI_MODELS_UI_TEXT.placeholderJson}
                onChange={(event) => updateForm("extraHeaders", event.target.value)}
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