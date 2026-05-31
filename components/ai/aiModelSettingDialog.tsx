"use client";

import {
  Atom,
  BadgeCheck,
  BrainCircuit,
  ChevronLeft,
  CloudCog,
  Gauge,
  Leaf,
  Loader2,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AI_MODEL_SETTING_DIALOG_LIMITS,
  AI_MODEL_SETTING_DIALOG_TEXT,
} from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import type { AiModelHealthStatus, AiModelPublicItem, AiModelSlotTag } from "@/types/ai";

export interface AiModelSelectionValue {
  modelId: number;
  temperature: number;
}

export interface AiModelSettingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  models: AiModelPublicItem[];
  selectedModelId: number | null;
  temperature?: number | null;
  loading?: boolean;
  onApply: (value: AiModelSelectionValue) => Promise<void> | void;
}

const MODEL_ICON_CLASSES = [
  "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
  "bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-300",
  "bg-sky-50 text-sky-500 dark:bg-sky-500/10 dark:text-sky-300",
  "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
] as const;

const TAG_CLASS_NAMES: Record<AiModelSlotTag, string> = {
  hot: "border-rose-100 bg-rose-50 text-rose-500 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300",
  free: "border-emerald-100 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300",
  new: "border-sky-100 bg-sky-50 text-sky-600 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300",
  beta: "border-amber-100 bg-amber-50 text-amber-600 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300",
};

const STATUS_CLASS_NAMES: Record<AiModelHealthStatus, string> = {
  SMOOTH: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
  CONGESTED: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
  OUTAGE: "bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-300",
};

function formatTemperature(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function getModelIcon(index: number) {
  const icons = [BrainCircuit, Sparkles, Atom, CloudCog] as const;
  return icons[index % icons.length];
}

export function AiModelSettingDialog({
  open,
  onOpenChange,
  models,
  selectedModelId,
  temperature,
  loading = false,
  onApply,
}: AiModelSettingDialogProps) {
  const [draftSelection, setDraftSelection] = useState<AiModelSelectionValue | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const effectiveModelId = draftSelection?.modelId ?? selectedModelId;
  const selectedModel = models.find((model) => model.id === effectiveModelId) ?? null;
  const effectiveTemperature = draftSelection?.temperature
    ?? temperature
    ?? selectedModel?.temperature
    ?? AI_MODEL_SETTING_DIALOG_LIMITS.defaultTemperature;
  const displayModels = expanded
    ? models
    : models.slice(0, AI_MODEL_SETTING_DIALOG_LIMITS.collapsedModelCount);
  const canApply = Boolean(selectedModel && selectedModel.status !== "OUTAGE");
  const statusLabel = selectedModel
    ? AI_MODEL_SETTING_DIALOG_TEXT.healthStatusLabels[selectedModel.status]
    : AI_MODEL_SETTING_DIALOG_TEXT.emptyValue;
  const selectedModelTags = selectedModel?.tags ?? [];
  const shouldShowMore = models.length > AI_MODEL_SETTING_DIALOG_LIMITS.collapsedModelCount;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setDraftSelection(null);
      setExpanded(false);
    }

    onOpenChange(nextOpen);
  };

  const handleUse = async () => {
    if (!selectedModel || selectedModel.status === "OUTAGE" || isApplying) return;

    setIsApplying(true);
    try {
      await onApply({
        modelId: selectedModel.id,
        temperature: effectiveTemperature,
      });
      handleOpenChange(false);
    } catch {
      return;
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="grid h-[88dvh] max-h-[760px] w-[calc(100vw-1rem)] grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-[22px] border border-emerald-100/80 bg-white p-0 shadow-[0_24px_70px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-card sm:!max-w-[960px] md:grid-cols-[280px_minmax(0,1fr)] md:grid-rows-1"
        showCloseButton={false}
      >
        <aside className="min-h-0 border-b border-emerald-100/80 bg-[#f6fffb] dark:border-white/10 dark:bg-background/20 md:border-b-0 md:border-r">
          <div className="flex h-full min-h-0 flex-col">
            <div className="border-b border-emerald-100/70 px-4 py-3 dark:border-white/10">
              <DialogTitle className="flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-foreground">
                <BrainCircuit className="size-5 text-emerald-500" />
                {AI_MODEL_SETTING_DIALOG_TEXT.title}
              </DialogTitle>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                {AI_MODEL_SETTING_DIALOG_TEXT.description}
              </p>
            </div>

            {loading ? (
              <div className="flex min-h-40 flex-1 items-center justify-center gap-2 text-sm text-slate-500 dark:text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                {AI_MODEL_SETTING_DIALOG_TEXT.loading}
              </div>
            ) : models.length === 0 ? (
              <div className="flex min-h-40 flex-1 flex-col items-center justify-center px-6 text-center">
                <p className="text-sm font-semibold text-slate-700 dark:text-foreground">
                  {AI_MODEL_SETTING_DIALOG_TEXT.emptyTitle}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                  {AI_MODEL_SETTING_DIALOG_TEXT.emptyDescription}
                </p>
              </div>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent">
                <div className="space-y-1.5">
                  {displayModels.map((model, index) => {
                    const Icon = getModelIcon(index);
                    const isSelected = effectiveModelId === model.id;
                    const isDisabled = model.status === "OUTAGE";

                    return (
                      <button
                        key={model.id}
                        type="button"
                        disabled={isDisabled}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55",
                          isSelected
                            ? "bg-emerald-50 text-emerald-700 shadow-sm dark:bg-emerald-500/10 dark:text-emerald-300"
                            : "text-slate-600 hover:bg-emerald-50/60 dark:text-muted-foreground dark:hover:bg-emerald-500/5",
                        )}
                        onClick={() => setDraftSelection((prev) => ({
                          modelId: model.id,
                          temperature: prev?.temperature ?? model.temperature ?? effectiveTemperature,
                        }))}
                      >
                        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", MODEL_ICON_CLASSES[index % MODEL_ICON_CLASSES.length])}>
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{model.name}</span>
                          <span className="mt-1 flex flex-wrap gap-1">
                            {model.tags.map((tag) => (
                              <span key={tag} className={cn("rounded-full border px-1.5 py-0.5 text-[10px] leading-none", TAG_CLASS_NAMES[tag])}>
                                {AI_MODEL_SETTING_DIALOG_TEXT.tagLabels[tag]}
                              </span>
                            ))}
                            <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] leading-none", STATUS_CLASS_NAMES[model.status])}>
                              {AI_MODEL_SETTING_DIALOG_TEXT.healthStatusLabels[model.status]}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {shouldShowMore && (
                  <button
                    type="button"
                    className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
                    onClick={() => setExpanded((prev) => !prev)}
                  >
                    {expanded ? AI_MODEL_SETTING_DIALOG_TEXT.lessAction : AI_MODEL_SETTING_DIALOG_TEXT.moreAction}
                    <ChevronLeft className={cn("size-4 transition-transform duration-200", expanded ? "rotate-90" : "-rotate-90")} />
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>

        <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] bg-white dark:bg-card">
          <div className="flex items-center justify-between border-b border-emerald-100/80 px-5 py-3 dark:border-white/10">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-slate-800 dark:text-foreground">
                {selectedModel?.name ?? AI_MODEL_SETTING_DIALOG_TEXT.emptyTitle}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-muted-foreground">
                {selectedModel?.description || AI_MODEL_SETTING_DIALOG_TEXT.noDescription}
              </p>
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="ml-4 size-8 shrink-0 rounded-lg text-emerald-500 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/10"
              onClick={() => handleOpenChange(false)}
            >
              <X className="size-4" />
              <span className="sr-only">{AI_MODEL_SETTING_DIALOG_TEXT.closeAction}</span>
            </Button>
          </div>

          <div className="min-h-0 overflow-y-auto px-5 py-5 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent">
            <div className="grid gap-4">
              <div className="rounded-2xl border border-emerald-100 bg-[linear-gradient(135deg,rgba(236,253,245,0.9)_0%,rgba(255,255,255,0.96)_100%)] p-4 shadow-[0_10px_28px_rgba(45,120,98,0.08)] dark:border-white/10 dark:bg-emerald-500/10">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-300">
                      <BadgeCheck className="size-4" />
                      {AI_MODEL_SETTING_DIALOG_TEXT.modelDetailTitle}
                    </div>
                    <h3 className="truncate text-xl font-semibold text-slate-900 dark:text-foreground">
                      {selectedModel?.name ?? AI_MODEL_SETTING_DIALOG_TEXT.emptyTitle}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500 dark:text-muted-foreground">
                      {selectedModel?.description || AI_MODEL_SETTING_DIALOG_TEXT.noDescription}
                    </p>
                  </div>
                  <span className={cn("w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", selectedModel ? STATUS_CLASS_NAMES[selectedModel.status] : STATUS_CLASS_NAMES.OUTAGE)}>
                    {statusLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 dark:border-white/10 dark:bg-emerald-500/10">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                    <Gauge className="size-4 text-emerald-500" />
                    {AI_MODEL_SETTING_DIALOG_TEXT.temperatureAction}
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm dark:bg-white/10 dark:text-emerald-300">
                    {formatTemperature(effectiveTemperature)}
                  </span>
                </div>
                <input
                  type="range"
                  min={AI_MODEL_SETTING_DIALOG_LIMITS.minTemperature}
                  max={AI_MODEL_SETTING_DIALOG_LIMITS.maxTemperature}
                  step={AI_MODEL_SETTING_DIALOG_LIMITS.temperatureStep}
                  value={effectiveTemperature}
                  className="h-2 w-full cursor-pointer accent-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={!selectedModel}
                  onChange={(event) => {
                    if (!selectedModel) return;
                    setDraftSelection((prev) => ({
                      modelId: prev?.modelId ?? selectedModel.id,
                      temperature: Number(event.target.value),
                    }));
                  }}
                />
                <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                  <span>{AI_MODEL_SETTING_DIALOG_LIMITS.minTemperature}</span>
                  <span>{AI_MODEL_SETTING_DIALOG_LIMITS.maxTemperature}</span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                  {AI_MODEL_SETTING_DIALOG_TEXT.temperatureDescription}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-white/5">
                  <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                    <BadgeCheck className="size-4 text-emerald-500" />
                    {AI_MODEL_SETTING_DIALOG_TEXT.selectedLabel}
                  </div>
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-foreground">
                    {selectedModel?.name ?? AI_MODEL_SETTING_DIALOG_TEXT.emptyValue}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-white/5">
                  <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                    <Leaf className="size-4 text-emerald-500" />
                    {AI_MODEL_SETTING_DIALOG_TEXT.statusLabel}
                  </div>
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-foreground">
                    {statusLabel}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-white/5">
                  <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                    <Sparkles className="size-4 text-emerald-500" />
                    {AI_MODEL_SETTING_DIALOG_TEXT.temperatureValueLabel}
                  </div>
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-foreground">
                    {formatTemperature(effectiveTemperature)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_6px_18px_rgba(45,120,98,0.06)] dark:border-white/10 dark:bg-white/5">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                  <Leaf className="size-4 text-emerald-500" />
                  {AI_MODEL_SETTING_DIALOG_TEXT.tagsLabel}
                </div>
                {selectedModelTags.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedModelTags.map((tag) => (
                      <span key={tag} className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", TAG_CLASS_NAMES[tag])}>
                        {AI_MODEL_SETTING_DIALOG_TEXT.tagLabels[tag]}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-muted-foreground">
                    {AI_MODEL_SETTING_DIALOG_TEXT.emptyValue}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-emerald-100/80 bg-white/90 px-5 py-3 dark:border-white/10 dark:bg-card/80">
            <Button
              type="button"
              className="min-w-24 rounded-xl bg-emerald-600 text-white shadow-sm transition-all duration-200 hover:bg-emerald-700 active:scale-[0.97] dark:bg-emerald-500 dark:hover:bg-emerald-600"
              disabled={!canApply || isApplying}
              onClick={handleUse}
            >
              {isApplying ? (
                <Loader2 className="mr-1 size-4 animate-spin" />
              ) : (
                <Zap className="mr-1 size-4" />
              )}
              {isApplying ? AI_MODEL_SETTING_DIALOG_TEXT.usingAction : AI_MODEL_SETTING_DIALOG_TEXT.useAction}
            </Button>
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}