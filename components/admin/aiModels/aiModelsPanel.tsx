"use client";

import {
  ArrowLeft,
  Layers,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { DeleteConfirmDialog } from "@/components/admin/aiModels/deleteConfirmDialog";
import { ModelAccountBindingsPanel } from "@/components/admin/aiModels/modelAccountBindingsPanel";
import { ModelDefinitionFormDialog } from "@/components/admin/aiModels/modelDefinitionFormDialog";
import { ModelSlotCard } from "@/components/admin/aiModels/modelSlotCard";
import { ModelSlotFormDialog } from "@/components/admin/aiModels/modelSlotFormDialog";
import { ProviderAccountCard } from "@/components/admin/aiModels/providerAccountCard";
import { ProviderAccountFormDialog } from "@/components/admin/aiModels/providerAccountFormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  bindAdminAiModelSlot,
  bindAdminModelAccount,
  createAdminAiModelSlot,
  createAdminModelDefinition,
  createAdminProviderAccount,
  deleteAdminAiModelSlot,
  deleteAdminModelAccountBinding,
  deleteAdminModelDefinition,
  deleteAdminProviderAccount,
  fetchAdminAiModelSlots,
  fetchAdminModelAccountBindings,
  fetchAdminModelDefinitions,
  fetchAdminProviderAccountHealth,
  fetchAdminProviderAccounts,
  updateAdminAiModelSlot,
  updateAdminModelAccountBinding,
  updateAdminModelDefinition,
  updateAdminProviderAccount,
} from "@/lib/api/ai";
import { isLoggedIn } from "@/lib/api/auth";
import { ADMIN_AI_MODELS_OPTIONS, ADMIN_AI_MODELS_UI_TEXT } from "@/lib/config/constants";
import { appMessage } from "@/lib/utils/message";
import type {
  AiModelSlotAdmin,
  BindModelAccountRequest,
  ModelAccountBindingAdmin,
  ModelDefinitionAdmin,
  ProviderAccountAdmin,
  ProviderAccountHealthAdmin,
  UpsertModelDefinitionRequest,
  UpsertProviderAccountRequest,
  UpsertAiModelSlotRequest,
  UpdateModelAccountBindingRequest,
} from "@/types/ai";

type LoadableListProps<T> = {
  loading: boolean;
  items: T[];
};

function normalizeItems<T>(data: T[] | { items?: T[] }) {
  return Array.isArray(data) ? data : data.items ?? [];
}

function TabSectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="border-emerald-100 bg-white shadow-sm">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <p className="text-xs leading-5 text-slate-500">{description}</p>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </CardContent>
    </Card>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
    </div>
  );
}

function ModelWorkspaceCard({
  item,
  slots,
  routeBindingCount,
  routeLoading,
  onEditModel,
  onDeleteModel,
  onOpenSlotSettings,
  onOpenRouteSettings,
}: {
  item: ModelDefinitionAdmin;
  slots: AiModelSlotAdmin[];
  routeBindingCount: number | null;
  routeLoading: boolean;
  onEditModel: (item: ModelDefinitionAdmin) => void;
  onDeleteModel: (id: number) => Promise<void> | void;
  onOpenSlotSettings: (item: ModelDefinitionAdmin) => void;
  onOpenRouteSettings: (item: ModelDefinitionAdmin) => void;
}) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const reasoningEffortLabel =
    ADMIN_AI_MODELS_OPTIONS.reasoningEfforts.find((option) => option.value === item.reasoningEffort)?.label ??
    item.reasoningEffort;
  const routeBindingSummary = routeLoading
    ? ADMIN_AI_MODELS_UI_TEXT.loading
    : routeBindingCount === null
      ? ADMIN_AI_MODELS_UI_TEXT.modelRouteSummaryUnloaded
      : String(routeBindingCount);

  return (
    <Card className="border-emerald-100 bg-white shadow-sm transition-all duration-200 hover:border-emerald-200 hover:shadow-md">
      <CardHeader className="flex flex-col gap-3 space-y-0 border-b border-emerald-100 pb-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="truncate text-base font-semibold text-slate-900">{item.displayName}</CardTitle>
            <Badge variant={item.enabled ? "default" : "secondary"} className="text-[10px]">
              {item.enabled ? ADMIN_AI_MODELS_UI_TEXT.enabled : ADMIN_AI_MODELS_UI_TEXT.disabled}
            </Badge>
          </div>
          <div className="truncate text-xs text-slate-500">
            {ADMIN_AI_MODELS_UI_TEXT.modelCardIdentifierLabel}: {item.identifier}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onEditModel(item)}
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
      <CardContent className="space-y-4 p-4">
        <div className="grid gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 text-xs text-slate-600 sm:grid-cols-2 xl:grid-cols-4">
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

        <div className="flex flex-wrap gap-1.5">
          {item.capabilities.map((cap) => (
            <Badge key={cap} variant="outline" className="border-emerald-200 bg-white text-[10px] text-emerald-700">
              {ADMIN_AI_MODELS_OPTIONS.capabilities.find((option) => option.value === cap)?.label ?? cap}
            </Badge>
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onOpenSlotSettings(item)}
            className="rounded-2xl border border-emerald-100 bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/40 hover:shadow-sm active:scale-[0.97]"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Layers className="size-3.5 text-emerald-600" />
              {ADMIN_AI_MODELS_UI_TEXT.modelGroupSlotsTitle}
              <span className="ml-auto rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">
                {slots.length}
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-4 text-slate-500">
              {slots.length > 0 ? ADMIN_AI_MODELS_UI_TEXT.modelSlotSummaryBound : ADMIN_AI_MODELS_UI_TEXT.modelSlotSummaryEmpty}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenRouteSettings(item)}
            className="rounded-2xl border border-emerald-100 bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/40 hover:shadow-sm active:scale-[0.97]"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Link2 className="size-3.5 text-emerald-600" />
              {ADMIN_AI_MODELS_UI_TEXT.modelGroupRouteTitle}
              <span className="ml-auto rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">
                {routeBindingSummary}
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-4 text-slate-500">
              {ADMIN_AI_MODELS_UI_TEXT.modelRouteSummaryHint}
            </p>
          </button>
        </div>
      </CardContent>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        title={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteTitle}
        description={ADMIN_AI_MODELS_UI_TEXT.confirmDeleteModel}
        confirmLabel={ADMIN_AI_MODELS_UI_TEXT.deleteAction}
        confirmingLabel={ADMIN_AI_MODELS_UI_TEXT.deletingAction}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={() => onDeleteModel(item.id)}
      />
    </Card>
  );
}

function AccountsTab({
  loading,
  items,
  healthRecords,
  onEdit,
  onDelete,
  onBindShortcut,
}: LoadableListProps<ProviderAccountAdmin> & {
  healthRecords: ProviderAccountHealthAdmin[];
  onEdit: (item: ProviderAccountAdmin) => void;
  onDelete: (id: number) => Promise<void> | void;
  onBindShortcut: (accountId: number) => void;
}) {
  if (loading) return <ListSkeleton />;

  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-emerald-100 bg-white py-10 text-center text-xs text-slate-500">
        {ADMIN_AI_MODELS_UI_TEXT.emptyAccounts}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <ProviderAccountCard
          key={item.id}
          item={item}
          healthRecordCount={healthRecords.filter((record) => record.accountId === item.id).length}
          onEdit={() => onEdit(item)}
          onDelete={() => onDelete(item.id)}
          onBindShortcut={() => onBindShortcut(item.id)}
        />
      ))}
    </div>
  );
}

export function AiModelsPanel() {
  const router = useRouter();
  const [definitions, setDefinitions] = useState<ModelDefinitionAdmin[]>([]);
  const [slots, setSlots] = useState<AiModelSlotAdmin[]>([]);
  const [accounts, setAccounts] = useState<ProviderAccountAdmin[]>([]);
  const [healthRecords, setHealthRecords] = useState<ProviderAccountHealthAdmin[]>([]);
  const [bindings, setBindings] = useState<ModelAccountBindingAdmin[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const selectedModelIdRef = useRef<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [bindingsLoading, setBindingsLoading] = useState(false);
  const [savingModel, setSavingModel] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingSlot, setSavingSlot] = useState(false);
  const [bindingSlot, setBindingSlot] = useState(false);
  const [bindingAccount, setBindingAccount] = useState(false);
  const [modelDialogOpen, setModelDialogOpen] = useState(false);
  const [slotDialogOpen, setSlotDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [slotSettingsModelId, setSlotSettingsModelId] = useState<number | null>(null);
  const [routeSettingsModelId, setRouteSettingsModelId] = useState<number | null>(null);
  const [editingModel, setEditingModel] = useState<ModelDefinitionAdmin | null>(null);
  const [editingSlot, setEditingSlot] = useState<AiModelSlotAdmin | null>(null);
  const [editingAccount, setEditingAccount] = useState<ProviderAccountAdmin | null>(null);
  const [shortcutAccountId, setShortcutAccountId] = useState<number | null>(null);
  const [shortcutVersion, setShortcutVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const loadBindings = useCallback(async (modelId: number) => {
    setBindingsLoading(true);
    try {
      const res = await fetchAdminModelAccountBindings(modelId);
      setBindings(normalizeItems(res.data));
    } finally {
      setBindingsLoading(false);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [defRes, slotRes, accountRes, healthRes] = await Promise.all([
        fetchAdminModelDefinitions(),
        fetchAdminAiModelSlots(),
        fetchAdminProviderAccounts(),
        fetchAdminProviderAccountHealth(),
      ]);

      const nextDefinitions = normalizeItems(defRes.data);
      const nextSlots = normalizeItems(slotRes.data);
      const nextAccounts = normalizeItems(accountRes.data);
      const preservedModelId = selectedModelIdRef.current;
      const nextSelectedModelId =
        preservedModelId && nextDefinitions.some((item) => item.id === preservedModelId)
          ? preservedModelId
          : nextDefinitions[0]?.id ?? null;

      setDefinitions(nextDefinitions);
      setSlots(nextSlots);
      setAccounts(nextAccounts);
      setHealthRecords(healthRes.data);
      setSelectedModelId(nextSelectedModelId);
      selectedModelIdRef.current = nextSelectedModelId;

      if (nextSelectedModelId) {
        await loadBindings(nextSelectedModelId);
      } else {
        setBindings([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.fetchFailed);
    } finally {
      setLoading(false);
    }
  }, [loadBindings]);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/login");
      return;
    }

    const timer = window.setTimeout(() => {
      void loadAdminData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadAdminData, router]);

  const handleModelChange = (modelId: number) => {
    selectedModelIdRef.current = modelId;
    setSelectedModelId(modelId);
    void loadBindings(modelId);
  };

  const openCreateModelDialog = () => {
    setEditingModel(null);
    setModelDialogOpen(true);
  };

  const openEditModelDialog = (item: ModelDefinitionAdmin) => {
    setEditingModel(item);
    setModelDialogOpen(true);
  };

  const handleModelDialogOpenChange = (open: boolean) => {
    setModelDialogOpen(open);
    if (!open) setEditingModel(null);
  };

  const openCreateSlotDialog = () => {
    setEditingSlot(null);
    setSlotDialogOpen(true);
  };

  const openEditSlotDialog = (item: AiModelSlotAdmin) => {
    setEditingSlot(item);
    setSlotDialogOpen(true);
  };

  const handleSlotDialogOpenChange = (open: boolean) => {
    setSlotDialogOpen(open);
    if (!open) setEditingSlot(null);
  };

  const openCreateAccountDialog = () => {
    setEditingAccount(null);
    setAccountDialogOpen(true);
  };

  const openEditAccountDialog = (item: ProviderAccountAdmin) => {
    setEditingAccount(item);
    setAccountDialogOpen(true);
  };

  const handleAccountDialogOpenChange = (open: boolean) => {
    setAccountDialogOpen(open);
    if (!open) setEditingAccount(null);
  };

  const openSlotSettingsDialog = (item: ModelDefinitionAdmin) => {
    setSlotSettingsModelId(item.id);
  };

  const handleSlotSettingsOpenChange = (open: boolean) => {
    if (!open) setSlotSettingsModelId(null);
  };

  const openRouteSettingsDialog = (item: ModelDefinitionAdmin) => {
    setRouteSettingsModelId(item.id);
    selectedModelIdRef.current = item.id;
    setSelectedModelId(item.id);
    void loadBindings(item.id);
  };

  const handleRouteSettingsOpenChange = (open: boolean) => {
    if (!open) setRouteSettingsModelId(null);
  };

  const handleRouteSettingsModelChange = (modelId: number) => {
    setRouteSettingsModelId(modelId);
    handleModelChange(modelId);
  };

  const handleSaveModel = async (payload: UpsertModelDefinitionRequest) => {
    setSavingModel(true);
    try {
      if (editingModel) {
        const res = await updateAdminModelDefinition(editingModel.id, payload);
        setDefinitions((current) => current.map((item) => (item.id === res.data.id ? res.data : item)));
        setSlots((current) =>
          current.map((slot) =>
            slot.boundModelId === res.data.id
              ? {
                  ...slot,
                  boundModel: {
                    id: res.data.id,
                    identifier: res.data.identifier,
                    displayName: res.data.displayName,
                    enabled: res.data.enabled,
                  },
                }
              : slot,
          ),
        );
        appMessage.success(ADMIN_AI_MODELS_UI_TEXT.updateModelSuccess);
        return;
      }

      const res = await createAdminModelDefinition(payload);
      setDefinitions((current) => [res.data, ...current]);
      selectedModelIdRef.current = res.data.id;
      setSelectedModelId(res.data.id);
      setBindings([]);
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.createModelSuccess);
    } catch (err) {
      appMessage.error(
        err instanceof Error
          ? err.message
          : editingModel
            ? ADMIN_AI_MODELS_UI_TEXT.updateModelFailed
            : ADMIN_AI_MODELS_UI_TEXT.createModelFailed,
      );
      throw err;
    } finally {
      setSavingModel(false);
    }
  };

  const handleDeleteModel = async (id: number) => {
    try {
      await deleteAdminModelDefinition(id);
      const nextDefinitions = definitions.filter((item) => item.id !== id);
      setDefinitions(nextDefinitions);
      setSlots((current) =>
        current.map((slot) =>
          slot.boundModelId === id ? { ...slot, boundModelId: null, boundModel: null } : slot,
        ),
      );

      if (selectedModelIdRef.current === id) {
        const nextSelectedModelId = nextDefinitions[0]?.id ?? null;
        selectedModelIdRef.current = nextSelectedModelId;
        setSelectedModelId(nextSelectedModelId);
        setBindings([]);
        if (nextSelectedModelId) void loadBindings(nextSelectedModelId);
      }

      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.deleteModelSuccess);
    } catch (err) {
      appMessage.error(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.deleteModelFailed);
    }
  };

  const handleSaveSlot = async (payload: UpsertAiModelSlotRequest) => {
    setSavingSlot(true);
    try {
      if (editingSlot) {
        const res = await updateAdminAiModelSlot(editingSlot.id, payload);
        setSlots((current) => current.map((item) => (item.id === res.data.id ? res.data : item)));
        appMessage.success(ADMIN_AI_MODELS_UI_TEXT.updateSlotSuccess);
        return;
      }

      const res = await createAdminAiModelSlot(payload);
      setSlots((current) => [res.data, ...current]);
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.createSlotSuccess);
    } catch (err) {
      appMessage.error(
        err instanceof Error
          ? err.message
          : editingSlot
            ? ADMIN_AI_MODELS_UI_TEXT.updateSlotFailed
            : ADMIN_AI_MODELS_UI_TEXT.createSlotFailed,
      );
      throw err;
    } finally {
      setSavingSlot(false);
    }
  };

  const handleDeleteSlot = async (id: number) => {
    try {
      await deleteAdminAiModelSlot(id);
      setSlots((current) => current.filter((item) => item.id !== id));
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.deleteSlotSuccess);
    } catch (err) {
      appMessage.error(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.deleteSlotFailed);
    }
  };

  const handleSaveAccount = async (payload: UpsertProviderAccountRequest) => {
    setSavingAccount(true);
    try {
      if (editingAccount) {
        const res = await updateAdminProviderAccount(editingAccount.id, payload);
        setAccounts((current) => current.map((item) => (item.id === res.data.id ? res.data : item)));
        setBindings((current) =>
          current.map((item) => (item.accountId === res.data.id ? { ...item, account: res.data } : item)),
        );
        appMessage.success(ADMIN_AI_MODELS_UI_TEXT.updateAccountSuccess);
        return;
      }

      const res = await createAdminProviderAccount(payload);
      setAccounts((current) => [res.data, ...current]);
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.createAccountSuccess);
    } catch (err) {
      appMessage.error(
        err instanceof Error
          ? err.message
          : editingAccount
            ? ADMIN_AI_MODELS_UI_TEXT.updateAccountFailed
            : ADMIN_AI_MODELS_UI_TEXT.createAccountFailed,
      );
      throw err;
    } finally {
      setSavingAccount(false);
    }
  };

  const handleDeleteAccount = async (id: number) => {
    try {
      await deleteAdminProviderAccount(id);
      setAccounts((current) => current.filter((item) => item.id !== id));
      setHealthRecords((current) => current.filter((item) => item.accountId !== id));
      setBindings((current) => current.filter((item) => item.accountId !== id));
      setShortcutAccountId((current) => (current === id ? null : current));
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.deleteAccountSuccess);
    } catch (err) {
      appMessage.error(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.deleteAccountFailed);
    }
  };

  const handleBindSlotModel = async (slotId: number, modelId: number | null) => {
    setBindingSlot(true);
    try {
      const res = await bindAdminAiModelSlot(slotId, { modelId });
      setSlots((current) => current.map((item) => (item.id === slotId ? res.data : item)));
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.bindSlotSuccess);
    } catch (err) {
      appMessage.error(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.bindSlotFailed);
    } finally {
      setBindingSlot(false);
    }
  };

  const handleBindAccount = async (modelId: number, payload: BindModelAccountRequest) => {
    setBindingAccount(true);
    try {
      const res = await bindAdminModelAccount(modelId, payload);
      setBindings(normalizeItems(res.data));
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.bindAccountSuccess);
    } catch (err) {
      appMessage.error(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.bindAccountFailed);
    } finally {
      setBindingAccount(false);
    }
  };

  const handleUpdateAccountBinding = async (
    modelId: number,
    accountId: number,
    payload: UpdateModelAccountBindingRequest,
  ) => {
    setBindingAccount(true);
    try {
      const res = await updateAdminModelAccountBinding(modelId, accountId, payload);
      setBindings(normalizeItems(res.data));
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.updateBindingSuccess);
    } catch (err) {
      appMessage.error(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.updateBindingFailed);
    } finally {
      setBindingAccount(false);
    }
  };

  const handleDeleteAccountBinding = async (modelId: number, accountId: number) => {
    setBindingAccount(true);
    try {
      const res = await deleteAdminModelAccountBinding(modelId, accountId);
      setBindings(normalizeItems(res.data));
      appMessage.success(ADMIN_AI_MODELS_UI_TEXT.unbindAccountSuccess);
    } catch (err) {
      appMessage.error(err instanceof Error ? err.message : ADMIN_AI_MODELS_UI_TEXT.unbindAccountFailed);
    } finally {
      setBindingAccount(false);
    }
  };

  const handleAccountBindShortcut = (accountId: number) => {
    const nextModelId = selectedModelId ?? definitions[0]?.id ?? null;
    setShortcutAccountId(accountId);
    setShortcutVersion((current) => current + 1);

    if (nextModelId) {
      selectedModelIdRef.current = nextModelId;
      setSelectedModelId(nextModelId);
      void loadBindings(nextModelId);
    }
  };

  const handleShortcutRouteOpen = (accountId: number) => {
    handleAccountBindShortcut(accountId);
    const nextModelId = selectedModelIdRef.current ?? definitions[0]?.id ?? null;
    setRouteSettingsModelId(nextModelId);
  };

  const unboundSlots = slots.filter((item) => !item.boundModelId);
  const slotSettingsModel = definitions.find((item) => item.id === slotSettingsModelId) ?? null;
  const routeSettingsModel = definitions.find((item) => item.id === routeSettingsModelId) ?? null;
  const slotSettingsSlots = slotSettingsModel
    ? slots.filter((item) => item.boundModelId === slotSettingsModel.id)
    : [];
  const routeSettingsBindings = routeSettingsModel && selectedModelId === routeSettingsModel.id ? bindings : [];
  const routeSettingsLoading = routeSettingsModel ? selectedModelId !== routeSettingsModel.id || bindingsLoading : false;

  return (
    <div className="flex min-h-screen flex-col bg-emerald-50/50">
      <header className="sticky top-0 z-40 flex min-h-[64px] items-center gap-3 border-b border-emerald-100 bg-white/90 px-4 backdrop-blur md:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => router.push("/")}
          aria-label={ADMIN_AI_MODELS_UI_TEXT.back}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-semibold text-slate-900">{ADMIN_AI_MODELS_UI_TEXT.title}</h1>
          <p className="mt-0.5 truncate text-xs text-slate-500">{ADMIN_AI_MODELS_UI_TEXT.subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadAdminData} disabled={loading}>
            <RefreshCw className="size-3.5" />
            {ADMIN_AI_MODELS_UI_TEXT.refreshAction}
          </Button>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={openCreateModelDialog}>
            <Plus className="size-3.5" />
            {ADMIN_AI_MODELS_UI_TEXT.addModelAction}
          </Button>
          <Button variant="outline" size="sm" onClick={openCreateAccountDialog}>
            <UserRound className="size-3.5" />
            {ADMIN_AI_MODELS_UI_TEXT.addAccountAction}
          </Button>
        </div>
      </header>

      <main className="editor-canvas-scroll flex-1 overflow-y-auto p-4 md:p-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4">
          {error ? (
            <Card className="border-rose-200 bg-white">
              <CardContent className="flex items-center gap-2 py-3 text-xs text-rose-600">
                <ShieldAlert className="size-3.5" />
                {error}
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <section className="space-y-4">
              <TabSectionHeader
                title={ADMIN_AI_MODELS_UI_TEXT.modelWorkspaceTitle}
                description={ADMIN_AI_MODELS_UI_TEXT.modelWorkspaceDescription}
                action={
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={openCreateModelDialog}>
                      <Plus className="size-3.5" />
                      {ADMIN_AI_MODELS_UI_TEXT.addModelAction}
                    </Button>
                    <Button variant="outline" size="sm" onClick={openCreateSlotDialog}>
                      <Layers className="size-3.5" />
                      {ADMIN_AI_MODELS_UI_TEXT.addSlotAction}
                    </Button>
                  </div>
                }
              />

              {loading ? (
                <ListSkeleton />
              ) : definitions.length === 0 ? (
                <p className="rounded-2xl border border-emerald-100 bg-white py-10 text-center text-xs text-slate-500">
                  {ADMIN_AI_MODELS_UI_TEXT.emptyDefinitions}
                </p>
              ) : (
                <div className="space-y-4">
                  {definitions.map((item) => {
                    const modelSlots = slots.filter((slot) => slot.boundModelId === item.id);
                    const routeBindingCount = selectedModelId === item.id ? bindings.length : null;
                    const routeLoading = selectedModelId === item.id ? bindingsLoading : false;

                    return (
                      <ModelWorkspaceCard
                        key={item.id}
                        item={item}
                        slots={modelSlots}
                        routeBindingCount={routeBindingCount}
                        routeLoading={routeLoading}
                        onEditModel={openEditModelDialog}
                        onDeleteModel={handleDeleteModel}
                        onOpenSlotSettings={openSlotSettingsDialog}
                        onOpenRouteSettings={openRouteSettingsDialog}
                      />
                    );
                  })}
                </div>
              )}
            </section>

            <aside className="space-y-4">
              <section className="space-y-3">
                <TabSectionHeader
                  title={ADMIN_AI_MODELS_UI_TEXT.accountPoolTitle}
                  description={ADMIN_AI_MODELS_UI_TEXT.accountsTabDescription}
                  action={
                    <Button variant="outline" size="sm" onClick={openCreateAccountDialog}>
                      <UserRound className="size-3.5" />
                      {ADMIN_AI_MODELS_UI_TEXT.addAccountAction}
                    </Button>
                  }
                />
                <AccountsTab
                  loading={loading}
                  items={accounts}
                  healthRecords={healthRecords}
                  onEdit={openEditAccountDialog}
                  onDelete={handleDeleteAccount}
                  onBindShortcut={handleShortcutRouteOpen}
                />
              </section>

              <section className="space-y-3">
                <TabSectionHeader
                  title={ADMIN_AI_MODELS_UI_TEXT.slotManagementTitle}
                  description={ADMIN_AI_MODELS_UI_TEXT.slotManagementDescription}
                  action={
                    <Button variant="outline" size="sm" onClick={openCreateSlotDialog}>
                      <Layers className="size-3.5" />
                      {ADMIN_AI_MODELS_UI_TEXT.addSlotAction}
                    </Button>
                  }
                />
              </section>
            </aside>
          </div>
        </div>
      </main>

      {modelDialogOpen ? (
        <ModelDefinitionFormDialog
          key={editingModel ? `edit-model-${editingModel.id}` : "create-model"}
          open={modelDialogOpen}
          saving={savingModel}
          item={editingModel}
          onOpenChange={handleModelDialogOpenChange}
          onSubmit={handleSaveModel}
        />
      ) : null}
      {slotDialogOpen ? (
        <ModelSlotFormDialog
          key={editingSlot ? `edit-slot-${editingSlot.id}` : "create-slot"}
          open={slotDialogOpen}
          saving={savingSlot}
          item={editingSlot}
          definitions={definitions}
          onOpenChange={handleSlotDialogOpenChange}
          onSubmit={handleSaveSlot}
        />
      ) : null}
      {accountDialogOpen ? (
        <ProviderAccountFormDialog
          key={editingAccount ? `edit-account-${editingAccount.id}` : "create-account"}
          open={accountDialogOpen}
          saving={savingAccount}
          item={editingAccount}
          onOpenChange={handleAccountDialogOpenChange}
          onSubmit={handleSaveAccount}
        />
      ) : null}

      <Dialog open={slotSettingsModel !== null} onOpenChange={handleSlotSettingsOpenChange}>
        <DialogContent className="max-h-[min(88vh,900px)] max-w-[min(1040px,calc(100%-2rem))] gap-0 overflow-hidden p-0 sm:max-w-[min(1040px,calc(100%-2rem))]">
          {slotSettingsModel ? (
            <>
              <DialogHeader className="flex-row items-start justify-between gap-4 border-b border-emerald-100 bg-white p-5 pr-12">
                <div className="space-y-2">
                  <DialogTitle>
                    {ADMIN_AI_MODELS_UI_TEXT.modelSlotSettingsDialogTitle(slotSettingsModel.displayName)}
                  </DialogTitle>
                  <DialogDescription>{ADMIN_AI_MODELS_UI_TEXT.modelSlotSettingsDialogDescription}</DialogDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-700"
                  onClick={openCreateSlotDialog}
                >
                  <Plus className="size-3.5" />
                  {ADMIN_AI_MODELS_UI_TEXT.addSlotAction}
                </Button>
              </DialogHeader>
              <div className="max-h-[calc(min(88vh,900px)-112px)] overflow-y-auto bg-emerald-50/30 p-4 sm:p-5">
                <div className="space-y-4">
                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-900">
                        {ADMIN_AI_MODELS_UI_TEXT.modelGroupSlotsTitle}
                      </div>
                      <Badge variant="outline" className="border-emerald-200 bg-white text-[10px] text-emerald-700">
                        {slotSettingsSlots.length}
                      </Badge>
                    </div>
                    {slotSettingsSlots.length > 0 ? (
                      <div className="space-y-3">
                        {slotSettingsSlots.map((slot) => (
                          <ModelSlotCard
                            key={`${slot.id}-${slot.boundModelId ?? "unbound"}`}
                            item={slot}
                            definitions={definitions}
                            binding={bindingSlot}
                            onEdit={() => openEditSlotDialog(slot)}
                            onDelete={() => handleDeleteSlot(slot.id)}
                            onBindModel={handleBindSlotModel}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-2xl border border-dashed border-emerald-100 bg-white py-8 text-center text-xs text-slate-500">
                        {ADMIN_AI_MODELS_UI_TEXT.modelGroupNoSlots}
                      </p>
                    )}
                  </section>

                  {unboundSlots.length > 0 ? (
                    <section className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-slate-900">
                            {ADMIN_AI_MODELS_UI_TEXT.unboundSlotsTitle}
                          </div>
                          <p className="text-[11px] leading-4 text-slate-500">
                            {ADMIN_AI_MODELS_UI_TEXT.unboundSlotsDescription}
                          </p>
                        </div>
                        <Badge variant="outline" className="border-emerald-200 bg-white text-[10px] text-emerald-700">
                          {unboundSlots.length}
                        </Badge>
                      </div>
                      <div className="space-y-3">
                        {unboundSlots.map((slot) => (
                          <ModelSlotCard
                            key={`${slot.id}-${slot.boundModelId ?? "unbound"}`}
                            item={slot}
                            definitions={definitions}
                            binding={bindingSlot}
                            onEdit={() => openEditSlotDialog(slot)}
                            onDelete={() => handleDeleteSlot(slot.id)}
                            onBindModel={handleBindSlotModel}
                          />
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={routeSettingsModel !== null} onOpenChange={handleRouteSettingsOpenChange}>
        <DialogContent className="max-h-[min(88vh,900px)] max-w-[min(1120px,calc(100%-2rem))] gap-0 overflow-hidden p-0 sm:max-w-[min(1120px,calc(100%-2rem))]">
          {routeSettingsModel ? (
            <>
              <DialogHeader className="border-b border-emerald-100 bg-white p-5 pr-12">
                <DialogTitle>
                  {ADMIN_AI_MODELS_UI_TEXT.modelRouteSettingsDialogTitle(routeSettingsModel.displayName)}
                </DialogTitle>
                <DialogDescription>{ADMIN_AI_MODELS_UI_TEXT.modelRouteSettingsDialogDescription}</DialogDescription>
              </DialogHeader>
              <div className="max-h-[calc(min(88vh,900px)-112px)] overflow-y-auto bg-emerald-50/30 p-4 sm:p-5">
                <ModelAccountBindingsPanel
                  loading={routeSettingsLoading}
                  binding={bindingAccount}
                  definitions={[routeSettingsModel]}
                  accounts={accounts}
                  bindings={routeSettingsBindings}
                  selectedModelId={routeSettingsModel.id}
                  shortcutAccountId={shortcutAccountId}
                  shortcutVersion={shortcutVersion}
                  onModelChange={handleRouteSettingsModelChange}
                  onBind={handleBindAccount}
                  onUpdate={handleUpdateAccountBinding}
                  onDelete={handleDeleteAccountBinding}
                />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}