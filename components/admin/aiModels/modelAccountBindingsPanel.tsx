"use client";

import { CheckCircle2, CircleAlert, Link2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { DeleteConfirmDialog } from "@/components/admin/aiModels/deleteConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  ADMIN_AI_MODELS_FORM_DEFAULTS,
  ADMIN_AI_MODELS_UI_TEXT,
} from "@/lib/config/constants";
import type {
  BindModelAccountRequest,
  ModelAccountBindingAdmin,
  ModelDefinitionAdmin,
  ProviderAccountAdmin,
  UpdateModelAccountBindingRequest,
} from "@/types/ai";

interface ModelAccountBindingsPanelProps {
  loading: boolean;
  binding: boolean;
  definitions: ModelDefinitionAdmin[];
  accounts: ProviderAccountAdmin[];
  bindings: ModelAccountBindingAdmin[];
  selectedModelId: number | null;
  shortcutAccountId: number | null;
  shortcutVersion: number;
  onModelChange: (modelId: number) => void;
  onBind: (modelId: number, payload: BindModelAccountRequest) => Promise<void> | void;
  onUpdate: (
    modelId: number,
    accountId: number,
    payload: UpdateModelAccountBindingRequest,
  ) => Promise<void> | void;
  onDelete: (modelId: number, accountId: number) => Promise<void> | void;
}

type AccountSelection = {
  accountId: string;
  shortcutVersion: number;
};

type BindingDraft = {
  modelId: number | null;
  accountId: string;
  priority: string;
  enabled: boolean;
};

type ModelAccountBindingCardProps = {
  item: ModelAccountBindingAdmin;
  binding: boolean;
  onUseAccount: () => void;
  onDelete: () => Promise<void> | void;
};

function ModelAccountBindingCard({ item, binding, onUseAccount, onDelete }: ModelAccountBindingCardProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/30 p-4 text-xs text-slate-600">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="font-medium text-slate-900">{item.account.label}</div>
          <div className="text-slate-500">{item.account.platform}</div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Badge variant="outline" className="bg-white text-[10px]">
            {ADMIN_AI_MODELS_UI_TEXT.fieldPriority}: {item.priority}
          </Badge>
          <Badge variant={item.enabled ? "default" : "secondary"} className="text-[10px]">
            {item.enabled ? ADMIN_AI_MODELS_UI_TEXT.enabled : ADMIN_AI_MODELS_UI_TEXT.disabled}
          </Badge>
          <Button type="button" variant="outline" size="sm" className="h-7 bg-white text-[11px]" onClick={onUseAccount}>
            {ADMIN_AI_MODELS_UI_TEXT.bindingUseAccountAction}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="h-7 text-[11px]"
            disabled={binding}
            onClick={() => setDeleteDialogOpen(true)}
            aria-label={`${ADMIN_AI_MODELS_UI_TEXT.unbindAccountAction} ${item.account.label}`}
          >
            <Trash2 className="size-3.5" />
            {ADMIN_AI_MODELS_UI_TEXT.unbindAccountAction}
          </Button>
        </div>
      </div>
      {item.health ? (
        <div className="mt-3 grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-4">
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.healthSuccessLabel}: {item.health.successCount}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.healthFailureLabel}: {item.health.failureCount}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.healthLatencyLabel}: {item.health.p95LatencyMs ?? "-"}
          </span>
          <span>
            {ADMIN_AI_MODELS_UI_TEXT.healthConsecutiveFailuresLabel}: {item.health.consecutiveFailures}
          </span>
        </div>
      ) : (
        <p className="mt-3 rounded-xl bg-white p-3 text-slate-500">
          {ADMIN_AI_MODELS_UI_TEXT.noHealthRecord}
        </p>
      )}
      <DeleteConfirmDialog
        open={deleteDialogOpen}
        title={ADMIN_AI_MODELS_UI_TEXT.confirmUnbindTitle}
        description={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteBinding}
        confirmLabel={ADMIN_AI_MODELS_UI_TEXT.unbindAccountAction}
        confirmingLabel={ADMIN_AI_MODELS_UI_TEXT.unbindingAction}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={onDelete}
      />
    </div>
  );
}

export function ModelAccountBindingsPanel({
  loading,
  binding,
  definitions,
  accounts,
  bindings,
  selectedModelId,
  shortcutAccountId,
  shortcutVersion,
  onModelChange,
  onBind,
  onUpdate,
  onDelete,
}: ModelAccountBindingsPanelProps) {
  const [accountSelection, setAccountSelection] = useState<AccountSelection | null>(null);
  const [bindingDraft, setBindingDraft] = useState<BindingDraft | null>(null);
  const enabledAccounts = useMemo(() => accounts.filter((item) => item.enabled), [accounts]);
  const selectedDefinition = definitions.find((item) => item.id === selectedModelId);
  const shortcutAccount = shortcutAccountId
    ? enabledAccounts.find((item) => item.id === shortcutAccountId)
    : undefined;
  const selectedAccountId =
    accountSelection?.shortcutVersion === shortcutVersion
      ? accountSelection.accountId
      : shortcutAccount
        ? String(shortcutAccount.id)
        : enabledAccounts[0]
          ? String(enabledAccounts[0].id)
          : "";
  const selectedBinding = bindings.find((item) => String(item.accountId) === selectedAccountId);
  const defaultPriority = selectedBinding
    ? String(selectedBinding.priority)
    : String(ADMIN_AI_MODELS_FORM_DEFAULTS.priority);
  const defaultEnabled = selectedBinding ? selectedBinding.enabled : ADMIN_AI_MODELS_FORM_DEFAULTS.enabled;
  const hasCurrentDraft =
    bindingDraft?.modelId === selectedModelId && bindingDraft.accountId === selectedAccountId;
  const priority = hasCurrentDraft ? bindingDraft.priority : defaultPriority;
  const enabled = hasCurrentDraft ? bindingDraft.enabled : defaultEnabled;
  const bindingStatusHint = selectedBinding
    ? ADMIN_AI_MODELS_UI_TEXT.bindingAlreadyExistsHint
    : ADMIN_AI_MODELS_UI_TEXT.bindingCreateHint;

  const handleAccountChange = (nextAccountId: string) => {
    setAccountSelection({ accountId: nextAccountId, shortcutVersion });
    setBindingDraft(null);
  };

  const handlePriorityChange = (nextPriority: string) => {
    setBindingDraft({
      modelId: selectedModelId,
      accountId: selectedAccountId,
      priority: nextPriority,
      enabled,
    });
  };

  const handleEnabledChange = (nextEnabled: boolean) => {
    setBindingDraft({
      modelId: selectedModelId,
      accountId: selectedAccountId,
      priority,
      enabled: nextEnabled,
    });
  };

  const handleBind = async () => {
    if (!selectedModelId || !selectedAccountId) return;
    const parsedPriority = Number(priority);
    const nextPriority = Number.isFinite(parsedPriority) && parsedPriority > 0 ? parsedPriority : 1;
    const accountId = Number(selectedAccountId);

    if (selectedBinding) {
      await onUpdate(selectedModelId, accountId, {
        priority: nextPriority,
        enabled,
      });
    } else {
      await onBind(selectedModelId, {
        accountId,
        priority: nextPriority,
        enabled,
      });
    }

    setBindingDraft(null);
  };

  if (definitions.length === 0) {
    return (
      <p className="rounded-2xl border border-emerald-100 bg-white py-10 text-center text-xs text-slate-500">
        {ADMIN_AI_MODELS_UI_TEXT.emptyBindingModels}
      </p>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Card className="border-emerald-100 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Link2 className="size-4 text-emerald-600" />
            {ADMIN_AI_MODELS_UI_TEXT.bindingPanelTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs text-slate-600">
          <p>{ADMIN_AI_MODELS_UI_TEXT.bindingPanelDescription}</p>
          <div className="grid gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2">
              <span className="text-slate-500">{ADMIN_AI_MODELS_UI_TEXT.currentBindingModelLabel}</span>
              <span className="truncate font-medium text-slate-900">
                {selectedDefinition?.displayName ?? "-"}
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl bg-white px-3 py-2">
                <div className="text-[10px] text-slate-400">{ADMIN_AI_MODELS_UI_TEXT.usableAccountCountLabel}</div>
                <div className="mt-1 text-base font-semibold text-slate-900">{enabledAccounts.length}</div>
              </div>
              <div className="rounded-xl bg-white px-3 py-2">
                <div className="text-[10px] text-slate-400">{ADMIN_AI_MODELS_UI_TEXT.boundAccountCountLabel}</div>
                <div className="mt-1 text-base font-semibold text-slate-900">{bindings.length}</div>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-[11px] leading-4 text-slate-500">
              {selectedBinding ? (
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
              ) : (
                <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
              )}
              <span>{bindingStatusHint}</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldModelBinding}</Label>
            <Select
              value={selectedModelId ? String(selectedModelId) : ""}
              onValueChange={(value) => onModelChange(Number(value))}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {definitions.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {enabledAccounts.length > 0 ? (
            <div className="space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3">
              <div className="space-y-2">
                <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldAccountBinding}</Label>
                <Select value={selectedAccountId} onValueChange={handleAccountChange}>
                  <SelectTrigger className="w-full bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {enabledAccounts.map((item) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="binding-priority">{ADMIN_AI_MODELS_UI_TEXT.fieldPriority}</Label>
                <Input
                  id="binding-priority"
                  type="number"
                  min={1}
                  value={priority}
                  onChange={(event) => handlePriorityChange(event.target.value)}
                />
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-white p-3">
                <Label>{ADMIN_AI_MODELS_UI_TEXT.fieldEnabled}</Label>
                <Switch checked={enabled} onCheckedChange={handleEnabledChange} />
              </div>
              <Button
                type="button"
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                disabled={binding || !selectedModelId || !selectedAccountId}
                onClick={handleBind}
              >
                {binding
                  ? ADMIN_AI_MODELS_UI_TEXT.bindingAction
                  : selectedBinding
                    ? ADMIN_AI_MODELS_UI_TEXT.updateBindingAction
                    : ADMIN_AI_MODELS_UI_TEXT.bindAccountAction}
              </Button>
            </div>
          ) : (
            <p className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 text-center">
              {ADMIN_AI_MODELS_UI_TEXT.emptyBindingAccounts}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="border-emerald-100 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-slate-900">
            {ADMIN_AI_MODELS_UI_TEXT.bindingListTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="space-y-2 text-xs text-slate-500">
              {ADMIN_AI_MODELS_UI_TEXT.loading}
            </div>
          ) : bindings.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-emerald-100 py-10 text-center text-xs text-slate-500">
              {ADMIN_AI_MODELS_UI_TEXT.emptyBindings}
            </p>
          ) : (
            bindings.map((item) => (
              <ModelAccountBindingCard
                key={`${item.modelId}-${item.accountId}`}
                item={item}
                binding={binding}
                onUseAccount={() => handleAccountChange(String(item.accountId))}
                onDelete={() => onDelete(item.modelId, item.accountId)}
              />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}