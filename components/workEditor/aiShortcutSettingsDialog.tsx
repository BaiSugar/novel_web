"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { fetchPromptCategories, fetchPrompts } from "@/lib/api/prompt";
import {
  fetchEditorAiQuickActionPreference,
  updateEditorAiQuickActionPreference,
} from "@/lib/api/userPreferences";
import {
  EDITOR_AI_QUICK_ACTION_LIMITS,
  EDITOR_AI_QUICK_ACTION_SETTING_TEXT,
  EDITOR_AI_QUICK_ACTION_TEXT,
  EDITOR_AI_QUICK_ACTIONS,
  EDITOR_AI_QUICK_CONTEXT_MODE_OPTIONS,
  EDITOR_AI_QUICK_PROMPT_MODE_OPTIONS,
} from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import {
  formatEditorAiShortcutKey,
  getDefaultEditorAiShortcutConfig,
  getEditorAiShortcutConflicts,
  getEditorAiShortcutKeyFromEvent,
  isEditorAiShortcutKeyValid,
  normalizeEditorAiShortcutConfig,
  normalizeEditorAiShortcutKey,
} from "@/lib/utils/aiEditorShortcutStore";
import { appMessage } from "@/lib/utils/message";
import type { PromptCategory, PromptTemplateListItem } from "@/types/prompt";
import type {
  EditorAiQuickActionId,
  EditorAiQuickActionSetting,
  EditorAiQuickContextMode,
  EditorAiQuickPromptMode,
  EditorAiShortcutBinding,
  EditorAiShortcutConfig,
} from "@/types/workEditor";

interface AiShortcutSettingsDialogProps {
  open: boolean;
  config: EditorAiShortcutConfig;
  onOpenChange: (open: boolean) => void;
  onConfigChange: (config: EditorAiShortcutConfig) => void;
}

function getBindingByActionId(bindings: EditorAiShortcutBinding[], actionId: EditorAiQuickActionId) {
  return bindings.find((binding) => binding.actionId === actionId);
}

function getActionSettingByActionId(settings: EditorAiQuickActionSetting[], actionId: EditorAiQuickActionId) {
  return settings.find((setting) => setting.actionId === actionId);
}

const PROMPT_CATEGORY_FALLBACK_VALUE = "__builtin_category__";
const PROMPT_TEMPLATE_FALLBACK_VALUE = "__builtin_prompt__";

type EditorAiQuickPromptTemplateRecord = Record<EditorAiQuickActionId, PromptTemplateListItem[]>;
type EditorAiQuickPromptTemplateLoadingRecord = Record<EditorAiQuickActionId, boolean>;
type EditorAiQuickPromptTemplateErrorRecord = Record<EditorAiQuickActionId, string | null>;

function createEmptyPromptTemplateRecord(): EditorAiQuickPromptTemplateRecord {
  return EDITOR_AI_QUICK_ACTIONS.reduce<EditorAiQuickPromptTemplateRecord>((record, action) => {
    record[action.id] = [];
    return record;
  }, {} as EditorAiQuickPromptTemplateRecord);
}

function createPromptTemplateLoadingRecord(value = false): EditorAiQuickPromptTemplateLoadingRecord {
  return EDITOR_AI_QUICK_ACTIONS.reduce<EditorAiQuickPromptTemplateLoadingRecord>((record, action) => {
    record[action.id] = value;
    return record;
  }, {} as EditorAiQuickPromptTemplateLoadingRecord);
}

function createPromptTemplateErrorRecord(value: string | null = null): EditorAiQuickPromptTemplateErrorRecord {
  return EDITOR_AI_QUICK_ACTIONS.reduce<EditorAiQuickPromptTemplateErrorRecord>((record, action) => {
    record[action.id] = value;
    return record;
  }, {} as EditorAiQuickPromptTemplateErrorRecord);
}

function getPromptTemplateLabel(prompt: PromptTemplateListItem | null) {
  return prompt?.name ?? null;
}

function findPromptTemplateById(prompts: PromptTemplateListItem[], promptTemplateId: number | null) {
  if (promptTemplateId === null) return null;
  return prompts.find((prompt) => prompt.id === promptTemplateId) ?? null;
}

function findPromptCategoryById(categories: PromptCategory[], promptCategoryId: number | null) {
  if (promptCategoryId === null) return null;
  return categories.find((category) => category.id === promptCategoryId) ?? null;
}

function normalizeLengthInput(value: string, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(
    Math.max(Math.round(parsed), EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMin),
    EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMax,
  );
}

function normalizeChapterFullTextCountInput(value: string, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(
    Math.max(Math.round(parsed), EDITOR_AI_QUICK_ACTION_LIMITS.chapterFullTextCountMin),
    EDITOR_AI_QUICK_ACTION_LIMITS.chapterFullTextCountMax,
  );
}

function resolvePromptCategoryIdByActionId(categoryKey: string) {
  const categoryIdByActionId = new Map<EditorAiQuickActionId, number | null>();

  categoryKey.split("|").forEach((entry) => {
    const [actionId, rawCategoryId] = entry.split(":");
    const action = EDITOR_AI_QUICK_ACTIONS.find((item) => item.id === actionId);
    if (!action) return;

    const categoryId = Number(rawCategoryId);
    categoryIdByActionId.set(action.id, Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null);
  });

  return categoryIdByActionId;
}

export function AiShortcutSettingsDialog({
  open,
  config,
  onOpenChange,
  onConfigChange,
}: AiShortcutSettingsDialogProps) {
  const [draftBindings, setDraftBindings] = useState<EditorAiShortcutBinding[]>(config.bindings);
  const [draftActionSettings, setDraftActionSettings] = useState<EditorAiQuickActionSetting[]>(config.actionSettings);
  const [capturingActionId, setCapturingActionId] = useState<EditorAiQuickActionId | null>(null);
  const [promptCategories, setPromptCategories] = useState<PromptCategory[]>([]);
  const [promptCategoriesLoading, setPromptCategoriesLoading] = useState(false);
  const [promptCategoriesError, setPromptCategoriesError] = useState<string | null>(null);
  const [promptTemplatesByActionId, setPromptTemplatesByActionId] = useState<EditorAiQuickPromptTemplateRecord>(() => (
    createEmptyPromptTemplateRecord()
  ));
  const [promptTemplatesLoadingByActionId, setPromptTemplatesLoadingByActionId] = useState<EditorAiQuickPromptTemplateLoadingRecord>(() => (
    createPromptTemplateLoadingRecord()
  ));
  const [promptTemplatesErrorByActionId, setPromptTemplatesErrorByActionId] = useState<EditorAiQuickPromptTemplateErrorRecord>(() => (
    createPromptTemplateErrorRecord()
  ));
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsLoadError, setSettingsLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const latestConfigRef = useRef(config);
  const onConfigChangeRef = useRef(onConfigChange);

  useEffect(() => {
    latestConfigRef.current = config;
  }, [config]);

  useEffect(() => {
    onConfigChangeRef.current = onConfigChange;
  }, [onConfigChange]);

  const conflictActionIds = useMemo(() => getEditorAiShortcutConflicts(draftBindings), [draftBindings]);
  const hasInvalidBinding = draftBindings.some((binding) => binding.enabled && !isEditorAiShortcutKeyValid(binding.key));
  const hasValidDraft = conflictActionIds.size === 0 && !hasInvalidBinding;
  const canSave = hasValidDraft && !settingsLoading && !settingsLoadError && !saving;

  const updateBinding = (actionId: EditorAiQuickActionId, updater: (binding: EditorAiShortcutBinding) => EditorAiShortcutBinding) => {
    setDraftBindings((current) => current.map((binding) => (
      binding.actionId === actionId ? updater(binding) : binding
    )));
  };

  const updateActionSetting = (
    actionId: EditorAiQuickActionId,
    updater: (setting: EditorAiQuickActionSetting) => EditorAiQuickActionSetting,
  ) => {
    setDraftActionSettings((current) => current.map((setting) => (
      setting.actionId === actionId ? updater(setting) : setting
    )));
  };

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadRemoteSettings() {
      setSettingsLoading(true);
      setSettingsLoadError(null);
      const currentConfig = latestConfigRef.current;
      setDraftBindings(currentConfig.bindings);
      setDraftActionSettings(currentConfig.actionSettings);

      try {
        const response = await fetchEditorAiQuickActionPreference();
        if (cancelled) return;
        const remoteConfig = normalizeEditorAiShortcutConfig(response.data);
        setDraftBindings(remoteConfig.bindings);
        setDraftActionSettings(remoteConfig.actionSettings);
        onConfigChangeRef.current(remoteConfig);
      } catch {
        if (cancelled) return;
        setSettingsLoadError(EDITOR_AI_QUICK_ACTION_TEXT.shortcutLoadFailedMessage);
        appMessage.error(EDITOR_AI_QUICK_ACTION_TEXT.shortcutLoadFailedMessage);
      } finally {
        if (!cancelled) setSettingsLoading(false);
      }
    }

    void loadRemoteSettings();

    return () => { cancelled = true; };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadPromptCategories() {
      setPromptCategoriesLoading(true);
      setPromptCategoriesError(null);

      try {
        const response = await fetchPromptCategories();
        if (cancelled) return;
        setPromptCategories(response.data ?? []);
      } catch {
        if (cancelled) return;
        setPromptCategories([]);
        setPromptCategoriesError(EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptCategoryLoadFailed);
      } finally {
        if (!cancelled) setPromptCategoriesLoading(false);
      }
    }

    void loadPromptCategories();

    return () => { cancelled = true; };
  }, [open]);

  const selectedPromptCategoryKey = useMemo(
    () => draftActionSettings.map((setting) => `${setting.actionId}:${setting.promptCategoryId ?? ""}`).join("|"),
    [draftActionSettings],
  );

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadPromptTemplates() {
      const categoryIdByActionId = resolvePromptCategoryIdByActionId(selectedPromptCategoryKey);
      const nextLoading = createPromptTemplateLoadingRecord(false);

      EDITOR_AI_QUICK_ACTIONS.forEach((action) => {
        const categoryId = categoryIdByActionId.get(action.id) ?? null;
        nextLoading[action.id] = categoryId !== null;
      });
      setPromptTemplatesLoadingByActionId(nextLoading);
      setPromptTemplatesErrorByActionId(createPromptTemplateErrorRecord());

      const entries = await Promise.all(
        EDITOR_AI_QUICK_ACTIONS.map(async (action) => {
          const categoryId = categoryIdByActionId.get(action.id) ?? null;

          if (categoryId === null) {
            return { actionId: action.id, categoryId, items: [], error: null };
          }

          try {
            const response = await fetchPrompts({
              categoryId,
              pageSize: EDITOR_AI_QUICK_ACTION_LIMITS.promptTemplatePageSize,
            });
            const items = (response.data.items ?? []).filter((prompt) => prompt.categoryId === categoryId);
            return { actionId: action.id, categoryId, items, error: null };
          } catch {
            return {
              actionId: action.id,
              categoryId,
              items: [],
              error: EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptTemplateLoadFailed,
            };
          }
        }),
      );

      if (cancelled) return;

      const nextTemplates = createEmptyPromptTemplateRecord();
      const nextErrors = createPromptTemplateErrorRecord();

      entries.forEach((entry) => {
        nextTemplates[entry.actionId] = entry.items;
        nextErrors[entry.actionId] = entry.error;
      });

      setPromptTemplatesByActionId(nextTemplates);
      setPromptTemplatesErrorByActionId(nextErrors);
      setPromptTemplatesLoadingByActionId(createPromptTemplateLoadingRecord(false));
      setDraftActionSettings((current) => current.map((setting) => {
        if (setting.promptTemplateId === null) return setting;

        if (setting.promptCategoryId === null) {
          return {
            ...setting,
            promptTemplateId: null,
            promptTemplateLabel: null,
          };
        }

        if (nextErrors[setting.actionId] !== null) return setting;

        const exists = nextTemplates[setting.actionId].some((prompt) => prompt.id === setting.promptTemplateId);
        if (exists) return setting;

        return {
          ...setting,
          promptTemplateId: null,
          promptTemplateLabel: null,
        };
      }));
    }

    void loadPromptTemplates();

    return () => { cancelled = true; };
  }, [open, selectedPromptCategoryKey]);

  const handlePromptCategoryChange = (actionId: EditorAiQuickActionId, value: string) => {
    const promptCategoryId = value === PROMPT_CATEGORY_FALLBACK_VALUE ? null : Number(value);
    const category = Number.isFinite(promptCategoryId)
      ? findPromptCategoryById(promptCategories, promptCategoryId)
      : null;

    updateActionSetting(actionId, (current) => ({
      ...current,
      promptCategoryId: category?.id ?? null,
      promptCategoryName: category?.name ?? null,
      promptTemplateId: null,
      promptTemplateLabel: null,
    }));
  };

  const handlePromptTemplateChange = (actionId: EditorAiQuickActionId, value: string) => {
    const promptTemplateId = value === PROMPT_TEMPLATE_FALLBACK_VALUE ? null : Number(value);
    const prompt = Number.isFinite(promptTemplateId)
      ? findPromptTemplateById(promptTemplatesByActionId[actionId], promptTemplateId)
      : null;

    updateActionSetting(actionId, (current) => ({
      ...current,
      promptTemplateId: prompt?.id ?? null,
      promptTemplateLabel: getPromptTemplateLabel(prompt),
    }));
  };

  const handleSave = async () => {
    if (!hasValidDraft) {
      appMessage.error(conflictActionIds.size > 0
        ? EDITOR_AI_QUICK_ACTION_TEXT.shortcutConflictMessage
        : EDITOR_AI_QUICK_ACTION_TEXT.shortcutInvalidMessage);
      return;
    }
    if (settingsLoading || settingsLoadError || saving) return;

    const draftConfig = normalizeEditorAiShortcutConfig({
      ...config,
      bindings: draftBindings.map((binding) => ({
        ...binding,
        key: normalizeEditorAiShortcutKey(binding.key),
      })),
      actionSettings: draftActionSettings,
      updatedAt: new Date().toISOString(),
    });

    setSaving(true);
    try {
      const response = await updateEditorAiQuickActionPreference(draftConfig);
      const savedConfig = normalizeEditorAiShortcutConfig(response.data);
      onConfigChange(savedConfig);
      appMessage.success(EDITOR_AI_QUICK_ACTION_TEXT.shortcutSavedMessage);
      onOpenChange(false);
    } catch {
      appMessage.error(EDITOR_AI_QUICK_ACTION_TEXT.shortcutSaveFailedMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    const defaults = getDefaultEditorAiShortcutConfig();
    setDraftBindings(defaults.bindings);
    setDraftActionSettings(defaults.actionSettings);
    appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.shortcutResetDraftMessage);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(820px,calc(100dvh-2rem))] w-[min(1020px,calc(100vw-2rem))] flex-col gap-0 overflow-hidden rounded-[28px] border border-emerald-100 bg-[#f7fbf8] p-0 shadow-[0_24px_56px_rgba(15,118,110,0.14)] sm:max-w-[min(1020px,calc(100vw-2rem))] dark:border-emerald-500/20 dark:bg-card">
        <DialogHeader className="shrink-0 border-b border-emerald-100 bg-white/90 px-7 pb-5 pt-6 dark:border-white/10 dark:bg-card/90">
          <DialogTitle className="text-lg font-semibold text-[#1f2937] dark:text-foreground">
            {EDITOR_AI_QUICK_ACTION_TEXT.settingsDialogTitle}
          </DialogTitle>
          <DialogDescription className="max-w-3xl text-sm leading-6 text-[#64748b] dark:text-muted-foreground">
            {EDITOR_AI_QUICK_ACTION_TEXT.settingsDialogDescription}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-4 [scrollbar-color:rgba(16,185,129,0.24)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/30 [&::-webkit-scrollbar-track]:bg-transparent">
          {settingsLoading ? (
            <div className="rounded-2xl border border-emerald-100 bg-white px-4 py-3 text-sm text-[#64748b] shadow-sm dark:border-white/10 dark:bg-white/[0.03] dark:text-muted-foreground">
              {EDITOR_AI_QUICK_ACTION_TEXT.shortcutLoadingAction}
            </div>
          ) : null}
          {settingsLoadError ? (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600 shadow-sm dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
              {settingsLoadError}
            </div>
          ) : null}
          {EDITOR_AI_QUICK_ACTIONS.map((action) => {
            const binding = getBindingByActionId(draftBindings, action.id);
            const setting = getActionSettingByActionId(draftActionSettings, action.id);
            if (!binding || !setting) return null;
            const isCapturing = capturingActionId === action.id;
            const hasConflict = conflictActionIds.has(action.id);
            const isInvalid = binding.enabled && !isEditorAiShortcutKeyValid(binding.key);
            const actionPromptTemplates = promptTemplatesByActionId[action.id];
            const selectedPromptCategory = findPromptCategoryById(promptCategories, setting.promptCategoryId);
            const selectedPromptCategoryValue = setting.promptCategoryId === null
              ? PROMPT_CATEGORY_FALLBACK_VALUE
              : String(setting.promptCategoryId);
            const shouldRenderMissingPromptCategory = setting.promptCategoryId !== null
              && selectedPromptCategory === null
              && setting.promptCategoryName !== null;
            const selectedPromptTemplate = findPromptTemplateById(actionPromptTemplates, setting.promptTemplateId);
            const selectedPromptTemplateValue = setting.promptTemplateId === null
              ? PROMPT_TEMPLATE_FALLBACK_VALUE
              : String(setting.promptTemplateId);
            const shouldRenderMissingPromptTemplate = setting.promptTemplateId !== null
              && selectedPromptTemplate === null
              && setting.promptTemplateLabel !== null;
            const promptTemplateLoading = promptTemplatesLoadingByActionId[action.id];
            const promptTemplateError = promptTemplatesErrorByActionId[action.id];

            return (
              <div
                key={action.id}
                className={cn(
                  "overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm transition-all duration-200 hover:border-emerald-200 hover:shadow-md dark:border-white/10 dark:bg-white/[0.03]",
                  (hasConflict || isInvalid) && "border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10",
                )}
              >
                <div className="flex flex-col gap-4 border-b border-emerald-50 bg-gradient-to-r from-emerald-50/80 to-white px-5 py-4 sm:flex-row sm:items-start sm:justify-between dark:border-white/10 dark:from-emerald-500/10 dark:to-transparent">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-[#1f2937] dark:text-foreground">{action.label}</h3>
                      {hasConflict ? (
                        <Badge variant="destructive">{EDITOR_AI_QUICK_ACTION_TEXT.shortcutConflictTag}</Badge>
                      ) : null}
                    </div>
                    <p className="max-w-2xl text-xs leading-5 text-[#64748b] dark:text-muted-foreground">{action.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 rounded-full border border-emerald-100 bg-white px-3 py-2 shadow-sm dark:border-white/10 dark:bg-background/60">
                    <span className="text-xs text-[#64748b] dark:text-muted-foreground">
                      {binding.enabled ? EDITOR_AI_QUICK_ACTION_TEXT.enabledLabel : EDITOR_AI_QUICK_ACTION_TEXT.disabledLabel}
                    </span>
                    <Switch
                      size="sm"
                      checked={binding.enabled}
                      onCheckedChange={(enabled) => updateBinding(action.id, (current) => ({ ...current, enabled }))}
                    />
                  </div>
                </div>

                <div className="grid gap-4 p-4 lg:grid-cols-[minmax(220px,0.75fr)_minmax(0,1.35fr)]">
                  <section className="rounded-2xl border border-emerald-100 bg-[#f8fcfa] p-4 shadow-sm dark:border-white/10 dark:bg-background/40">
                    <h4 className="text-sm font-semibold text-[#1f2937] dark:text-foreground">
                      {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.shortcutSectionTitle}
                    </h4>
                    <div className="mt-3 grid gap-2">
                      <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                        {EDITOR_AI_QUICK_ACTION_TEXT.shortcutLabel}
                      </Label>
                      <Input
                        value={isCapturing
                          ? EDITOR_AI_QUICK_ACTION_TEXT.shortcutInputPlaceholder
                          : formatEditorAiShortcutKey(binding.key) || EDITOR_AI_QUICK_ACTION_TEXT.shortcutEmptyValue}
                        readOnly
                        onFocus={() => setCapturingActionId(action.id)}
                        onClick={() => setCapturingActionId(action.id)}
                        onKeyDown={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          if (event.key === "Escape") {
                            setCapturingActionId(null);
                            return;
                          }
                          if (event.key === "Backspace" || event.key === "Delete") {
                            updateBinding(action.id, (current) => ({ ...current, key: "" }));
                            setCapturingActionId(null);
                            return;
                          }
                          const shortcutKey = getEditorAiShortcutKeyFromEvent(event.nativeEvent);
                          if (!shortcutKey) return;
                          updateBinding(action.id, (current) => ({ ...current, key: shortcutKey }));
                          setCapturingActionId(null);
                        }}
                        className={cn(
                          "cursor-pointer bg-white text-sm dark:bg-background",
                          (hasConflict || isInvalid) && "border-rose-300 focus-visible:ring-rose-200 dark:border-rose-500/40",
                        )}
                      />
                      {isInvalid ? (
                        <p className="text-xs text-rose-600 dark:text-rose-300">
                          {EDITOR_AI_QUICK_ACTION_TEXT.shortcutInvalidMessage}
                        </p>
                      ) : null}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-emerald-100 bg-[#f8fcfa] p-4 shadow-sm dark:border-white/10 dark:bg-background/40">
                    <h4 className="text-sm font-semibold text-[#1f2937] dark:text-foreground">
                      {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptSectionTitle}
                    </h4>
                    <div className="mt-3 grid gap-3">
                      <div className="grid gap-2">
                        <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                          {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptModeLabel}
                        </Label>
                        <Select
                          value={setting.promptMode}
                          onValueChange={(value) => updateActionSetting(action.id, (current) => ({
                            ...current,
                            promptMode: value as EditorAiQuickPromptMode,
                          }))}
                        >
                          <SelectTrigger className="w-full bg-white dark:bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EDITOR_AI_QUICK_PROMPT_MODE_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {setting.promptMode === "default" ? (
                        <>
                          <div className="grid gap-2">
                            <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                              {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptCategoryLabel}
                            </Label>
                            <Select
                              value={selectedPromptCategoryValue}
                              disabled={promptCategoriesLoading}
                              onValueChange={(value) => handlePromptCategoryChange(action.id, value)}
                            >
                              <SelectTrigger className="w-full bg-white dark:bg-background">
                                <SelectValue placeholder={EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptCategoryPlaceholder} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={PROMPT_CATEGORY_FALLBACK_VALUE}>
                                  {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptCategoryFallbackHint}
                                </SelectItem>
                                {shouldRenderMissingPromptCategory ? (
                                  <SelectItem value={String(setting.promptCategoryId)}>
                                    {setting.promptCategoryName}
                                  </SelectItem>
                                ) : null}
                                {promptCategories.map((category) => (
                                  <SelectItem key={category.id} value={String(category.id)}>{category.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {promptCategoriesLoading ? (
                              <p className="text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                                {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptCategoryLoading}
                              </p>
                            ) : null}
                            {promptCategoriesError ? (
                              <p className="text-xs leading-5 text-rose-600 dark:text-rose-300">
                                {promptCategoriesError}
                              </p>
                            ) : null}
                            {!promptCategoriesLoading && !promptCategoriesError && promptCategories.length === 0 ? (
                              <p className="text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                                {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptCategoryEmpty}
                              </p>
                            ) : null}
                          </div>
                          <div className="grid gap-2">
                            <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                              {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptTemplateLabel}
                            </Label>
                            <Select
                              value={selectedPromptTemplateValue}
                              disabled={setting.promptCategoryId === null || promptTemplateLoading}
                              onValueChange={(value) => handlePromptTemplateChange(action.id, value)}
                            >
                              <SelectTrigger className="w-full bg-white dark:bg-background">
                                <SelectValue placeholder={EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptTemplatePlaceholder} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={PROMPT_TEMPLATE_FALLBACK_VALUE}>
                                  {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptTemplateFallbackHint}
                                </SelectItem>
                                {shouldRenderMissingPromptTemplate ? (
                                  <SelectItem value={String(setting.promptTemplateId)}>
                                    {setting.promptTemplateLabel}
                                  </SelectItem>
                                ) : null}
                                {actionPromptTemplates.map((prompt) => (
                                  <SelectItem key={prompt.id} value={String(prompt.id)}>{prompt.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {setting.promptCategoryId === null ? (
                              <p className="text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                                {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptTemplateSelectCategoryHint}
                              </p>
                            ) : null}
                            {promptTemplateLoading ? (
                              <p className="text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                                {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptTemplateLoading}
                              </p>
                            ) : null}
                            {promptTemplateError ? (
                              <p className="text-xs leading-5 text-rose-600 dark:text-rose-300">
                                {promptTemplateError}
                              </p>
                            ) : null}
                            {setting.promptCategoryId !== null && !promptTemplateLoading && !promptTemplateError && actionPromptTemplates.length === 0 ? (
                              <p className="text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                                {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.promptTemplateEmpty}
                              </p>
                            ) : null}
                          </div>
                        </>
                      ) : null}
                      {setting.promptMode === "custom" ? (
                        <div className="grid gap-2">
                          <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                            {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.customPromptLabel}
                          </Label>
                          <Textarea
                            value={setting.customPrompt}
                            maxLength={EDITOR_AI_QUICK_ACTION_LIMITS.customPromptMaxLength}
                            placeholder={EDITOR_AI_QUICK_ACTION_SETTING_TEXT.customPromptPlaceholder}
                            onChange={(event) => updateActionSetting(action.id, (current) => ({
                              ...current,
                              customPrompt: event.target.value,
                            }))}
                            className="max-h-40 min-h-28 overflow-y-auto bg-white text-xs leading-5 dark:bg-background"
                          />
                        </div>
                      ) : null}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-emerald-100 bg-[#f8fcfa] p-4 shadow-sm lg:col-span-2 dark:border-white/10 dark:bg-background/40">
                    <h4 className="text-sm font-semibold text-[#1f2937] dark:text-foreground">
                      {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.contextSectionTitle}
                    </h4>
                    <div className="mt-3 grid gap-3">
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="grid gap-2">
                          <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                            {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.contextModeLabel}
                          </Label>
                          <Select
                            value={setting.contextMode}
                            onValueChange={(value) => updateActionSetting(action.id, (current) => ({
                              ...current,
                              contextMode: value as EditorAiQuickContextMode,
                            }))}
                          >
                            <SelectTrigger className="w-full bg-white dark:bg-background">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {EDITOR_AI_QUICK_CONTEXT_MODE_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid gap-2">
                          <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                            {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.chapterFullTextCountLabel}
                          </Label>
                          <Input
                            type="number"
                            min={EDITOR_AI_QUICK_ACTION_LIMITS.chapterFullTextCountMin}
                            max={EDITOR_AI_QUICK_ACTION_LIMITS.chapterFullTextCountMax}
                            value={setting.chapterFullTextCount}
                            onChange={(event) => updateActionSetting(action.id, (current) => ({
                              ...current,
                              chapterFullTextCount: normalizeChapterFullTextCountInput(event.target.value, current.chapterFullTextCount),
                            }))}
                            className="bg-white dark:bg-background"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                          <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                            {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.contextBeforeMaxLengthLabel}
                          </Label>
                          <Input
                            type="number"
                            min={EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMin}
                            max={EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMax}
                            value={setting.contextBeforeMaxLength}
                            disabled={setting.contextMode === "fullChapter"}
                            onChange={(event) => updateActionSetting(action.id, (current) => ({
                              ...current,
                              contextBeforeMaxLength: normalizeLengthInput(event.target.value, current.contextBeforeMaxLength),
                            }))}
                            className="bg-white dark:bg-background"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label className="text-xs text-[#64748b] dark:text-muted-foreground">
                            {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.contextAfterMaxLengthLabel}
                          </Label>
                          <Input
                            type="number"
                            min={EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMin}
                            max={EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMax}
                            value={setting.contextAfterMaxLength}
                            disabled={setting.contextMode === "fullChapter"}
                            onChange={(event) => updateActionSetting(action.id, (current) => ({
                              ...current,
                              contextAfterMaxLength: normalizeLengthInput(event.target.value, current.contextAfterMaxLength),
                            }))}
                            className="bg-white dark:bg-background"
                          />
                        </div>
                      </div>

                      <p className="text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                        {EDITOR_AI_QUICK_ACTION_SETTING_TEXT.chapterFullTextCountHint}
                      </p>

                      <p className="text-xs leading-5 text-[#64748b] dark:text-muted-foreground">
                        {setting.contextMode === "fullChapter"
                          ? EDITOR_AI_QUICK_ACTION_SETTING_TEXT.contextFullChapterHint
                          : EDITOR_AI_QUICK_ACTION_SETTING_TEXT.contextAutoHint}
                      </p>

                    </div>
                  </section>
                </div>
              </div>
            );
          })}

        </div>

        <DialogFooter className="shrink-0 border-t border-emerald-50 px-7 pb-6 pt-4 dark:border-white/10">
          <Button type="button" variant="outline" onClick={handleReset} disabled={saving || settingsLoading || Boolean(settingsLoadError)}>
            {EDITOR_AI_QUICK_ACTION_TEXT.restoreDefaultAction}
          </Button>
          <Button type="button" onClick={handleSave} disabled={!canSave} className="bg-emerald-600 hover:bg-emerald-500">
            {saving
              ? EDITOR_AI_QUICK_ACTION_TEXT.shortcutSavingAction
              : EDITOR_AI_QUICK_ACTION_TEXT.closeSettingsAction}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}