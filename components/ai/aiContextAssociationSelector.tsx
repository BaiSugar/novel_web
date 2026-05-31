"use client";

import {
  Check,
  ChevronDown,
  FileText,
  NotebookText,
  Search,
  Settings,
  Tags,
  UserRound,
} from "lucide-react";
import { type WheelEvent, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AI_CONTEXT_ASSOCIATION_PANEL_TEXT,
  AI_CONTEXT_ASSOCIATION_SELECTOR_CONFIG,
} from "@/lib/config/constants";
import {
  cn,
  isAiChapterContentAvailable,
  isAiChapterSummaryAvailable,
} from "@/lib/utils";
import type { AiContextAssociationOption, AiContextAssociationSourceKey } from "@/types/ai";
import type { ContextLibrarySourceKey } from "@/types/contextLibrary";

interface AiContextAssociationSelectorProps {
  sourceKey: AiContextAssociationSourceKey;
  options: AiContextAssociationOption[];
  selectedIds: number[];
  loading: boolean;
  disabled?: boolean;
  chapterSummaryOptions?: AiContextAssociationOption[];
  selectedChapterSummaryIds?: number[];
  onSelectionChange: (ids: number[]) => void;
  onChapterSummarySelectionChange?: (ids: number[]) => void;
  onOpen?: () => void;
  onManage?: (sourceKey: ContextLibrarySourceKey) => void;
}

function sortChapterOptions(options: AiContextAssociationOption[]) {
  return [...options].sort((a, b) => {
    const aOrder = a.order ?? a.id;
    const bOrder = b.order ?? b.id;
    return aOrder - bOrder;
  });
}

function isOptionId(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function getChapterReferenceIds(option: AiContextAssociationOption) {
  return [option.id, option.summaryId, option.chapterSummaryId].filter(isOptionId);
}

function findChapterSummaryOption(option: AiContextAssociationOption, summaryOptions: AiContextAssociationOption[]) {
  const referenceIds = new Set(getChapterReferenceIds(option));
  const idMatched = summaryOptions.find((summaryOption) =>
    getChapterReferenceIds(summaryOption).some((id) => referenceIds.has(id)),
  );
  if (idMatched) return idMatched;

  const orderMatched = option.order === null || option.order === undefined
    ? undefined
    : summaryOptions.find((summaryOption) => summaryOption.order === option.order);
  if (orderMatched) return orderMatched;

  return summaryOptions.find((summaryOption) => summaryOption.label === option.label) ?? null;
}

function uniqueIds(ids: number[]) {
  return Array.from(new Set(ids));
}

function handleScrollableListWheel(event: WheelEvent<HTMLDivElement>) {
  const element = event.currentTarget;
  const maxScrollTop = element.scrollHeight - element.clientHeight;
  if (maxScrollTop <= 0) return;

  event.preventDefault();
  event.stopPropagation();
  element.scrollTop = Math.min(maxScrollTop, Math.max(0, element.scrollTop + event.deltaY));
}

function isManageableContextSourceKey(sourceKey: AiContextAssociationSourceKey): sourceKey is ContextLibrarySourceKey {
  return sourceKey === "character" || sourceKey === "glossary";
}

export function AiContextAssociationSelector({
  sourceKey,
  options,
  selectedIds,
  loading,
  disabled = false,
  chapterSummaryOptions = [],
  selectedChapterSummaryIds = [],
  onSelectionChange,
  onChapterSummarySelectionChange,
  onOpen,
  onManage,
}: AiContextAssociationSelectorProps) {
  const text = AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources[sourceKey];
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const [keyword, setKeyword] = useState("");
  const [activeFolderName, setActiveFolderName] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const isChapterSource = sourceKey === "chapter" || sourceKey === "chapterSummary";
  const Icon = sourceKey === "character"
    ? UserRound
    : sourceKey === "glossary"
      ? Tags
      : isChapterSource
        ? FileText
        : NotebookText;
  const filteredByKeyword = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    if (!normalizedKeyword) return options;

    return options.filter((option) => (
      option.label.toLowerCase().includes(normalizedKeyword)
      || option.description.toLowerCase().includes(normalizedKeyword)
      || option.folderName.toLowerCase().includes(normalizedKeyword)
    ));
  }, [keyword, options]);
  const folderTabs = useMemo(() => {
    const counts = new Map<string, number>();
    filteredByKeyword.forEach((option) => {
      counts.set(option.folderName, (counts.get(option.folderName) ?? 0) + 1);
    });

    return Array.from(counts.entries());
  }, [filteredByKeyword]);
  const activeFolderValid = activeFolderName === null || folderTabs.some(([folderName]) => folderName === activeFolderName);
  const resolvedActiveFolderName = activeFolderValid ? activeFolderName : null;
  const filteredOptions = useMemo(() => {
    const folderFiltered = resolvedActiveFolderName !== null
      ? filteredByKeyword.filter((option) => option.folderName === resolvedActiveFolderName)
      : filteredByKeyword;

    return isChapterSource ? sortChapterOptions(folderFiltered) : folderFiltered;
  }, [resolvedActiveFolderName, filteredByKeyword, isChapterSource]);
  const totalPages = Math.max(1, Math.ceil(filteredOptions.length / AI_CONTEXT_ASSOCIATION_SELECTOR_CONFIG.pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * AI_CONTEXT_ASSOCIATION_SELECTOR_CONFIG.pageSize;
  const pageOptions = filteredOptions.slice(pageStart, pageStart + AI_CONTEXT_ASSOCIATION_SELECTOR_CONFIG.pageSize);
  const selectedSummaryIdSet = useMemo(() => new Set(selectedChapterSummaryIds), [selectedChapterSummaryIds]);
  const isCombinedChapterSource = sourceKey === "chapter" && onChapterSummarySelectionChange !== undefined;
  const isChapterContentSource = sourceKey === "chapter";
  const isChapterSummarySource = sourceKey === "chapterSummary";
  const summaryOptionByChapterId = useMemo(() => {
    return new Map(options.map((option) => [option.id, findChapterSummaryOption(option, chapterSummaryOptions)]));
  }, [chapterSummaryOptions, options]);
  const getSummaryOption = (option: AiContextAssociationOption) => summaryOptionByChapterId.get(option.id) ?? null;
  const getSummaryId = (option: AiContextAssociationOption) => {
    const summaryOption = getSummaryOption(option);
    if (summaryOption) return summaryOption.id;
    if (isOptionId(option.chapterSummaryId)) return option.chapterSummaryId;
    if (isOptionId(option.summaryId)) return option.summaryId;
    return isCombinedChapterSource ? null : option.id;
  };
  const isSummaryAvailable = (option: AiContextAssociationOption) => {
    const summaryOption = getSummaryOption(option);
    if (isCombinedChapterSource) {
      return summaryOption !== null && isAiChapterSummaryAvailable(summaryOption);
    }

    return getSummaryId(option) !== null && isAiChapterSummaryAvailable(summaryOption ?? option);
  };
  const isChapterOptionEnabled = (option: AiContextAssociationOption) => {
    if (isCombinedChapterSource) {
      return isAiChapterContentAvailable(option) || isSummaryAvailable(option);
    }
    if (isChapterContentSource) return isAiChapterContentAvailable(option);
    if (isChapterSummarySource) return isAiChapterSummaryAvailable(option);
    return true;
  };
  const isSummarySelected = (option: AiContextAssociationOption) => {
    const summaryId = getSummaryId(option);
    return summaryId !== null && selectedSummaryIdSet.has(summaryId);
  };
  const isChapterRowSelected = (option: AiContextAssociationOption) => selectedIdSet.has(option.id) || isSummarySelected(option);
  const selectedOptions = isCombinedChapterSource
    ? options.filter(isChapterRowSelected)
    : options.filter((option) => selectedIdSet.has(option.id));
  const selectedCount = isCombinedChapterSource ? selectedOptions.length : selectedIds.length;
  const triggerLabel = selectedOptions.length > 0
    ? selectedOptions.map((option) => option.label).join("、")
    : text.placeholder;
  const manageableSourceKey = isManageableContextSourceKey(sourceKey) ? sourceKey : null;
  const manageActionLabel = manageableSourceKey
    ? AI_CONTEXT_ASSOCIATION_PANEL_TEXT.sources[manageableSourceKey].manageAction
    : null;

  const applyChapterRows = (
    targetOptions: AiContextAssociationOption[],
    preferredMode: "content" | "summary",
    append = false,
    fallbackToAvailable = true,
  ) => {
    const nextContentIds = append ? [...selectedIds] : [];
    const nextSummaryIds = append ? [...selectedChapterSummaryIds] : [];

    for (const option of targetOptions) {
      const summaryId = getSummaryId(option);
      const canUseContent = isAiChapterContentAvailable(option);
      const canUseSummary = isSummaryAvailable(option);
      const useSummary = preferredMode === "summary" && canUseSummary;

      if (useSummary && summaryId !== null) {
        nextSummaryIds.push(summaryId);
        const contentIndex = nextContentIds.indexOf(option.id);
        if (contentIndex >= 0) nextContentIds.splice(contentIndex, 1);
        continue;
      }

      if (canUseContent && (preferredMode === "content" || fallbackToAvailable)) {
        nextContentIds.push(option.id);
        if (summaryId !== null) {
          const summaryIndex = nextSummaryIds.indexOf(summaryId);
          if (summaryIndex >= 0) nextSummaryIds.splice(summaryIndex, 1);
        }
        continue;
      }

      if (canUseSummary && summaryId !== null && fallbackToAvailable) {
        nextSummaryIds.push(summaryId);
      }
    }

    onSelectionChange(uniqueIds(nextContentIds));
    onChapterSummarySelectionChange?.(uniqueIds(nextSummaryIds));
  };

  const clearChapterRows = (targetOptions: AiContextAssociationOption[]) => {
    const contentIdsToRemove = new Set(targetOptions.map((option) => option.id));
    const summaryIdsToRemove = new Set(targetOptions.flatMap((option) => {
      const summaryId = getSummaryId(option);
      return summaryId === null ? [] : [summaryId];
    }));

    onSelectionChange(selectedIds.filter((id) => !contentIdsToRemove.has(id)));
    onChapterSummarySelectionChange?.(selectedChapterSummaryIds.filter((id) => !summaryIdsToRemove.has(id)));
  };

  const toggleChapterRow = (option: AiContextAssociationOption) => {
    if (!isChapterOptionEnabled(option)) return;

    if (isChapterRowSelected(option)) {
      clearChapterRows([option]);
      return;
    }

    applyChapterRows([option], "content", true);
  };

  const toggleChapterMode = (option: AiContextAssociationOption, mode: "content" | "summary") => {
    if (mode === "content" && !isAiChapterContentAvailable(option)) return;
    if (mode === "summary" && !isSummaryAvailable(option)) return;

    const contentSelected = selectedIdSet.has(option.id);
    const summarySelected = isSummarySelected(option);
    if ((mode === "content" && contentSelected) || (mode === "summary" && summarySelected)) {
      clearChapterRows([option]);
      return;
    }

    applyChapterRows([option], mode, true);
  };

  const handleSelectAll = () => {
    if (isCombinedChapterSource) {
      applyChapterRows(filteredOptions.filter(isChapterOptionEnabled), "content");
      return;
    }

    onSelectionChange(filteredOptions.filter((option) => !isChapterSource || isChapterOptionEnabled(option)).map((option) => option.id));
  };

  const handleClearSelection = () => {
    if (isCombinedChapterSource) {
      onSelectionChange([]);
      onChapterSummarySelectionChange?.([]);
      return;
    }

    onSelectionChange([]);
  };

  const toggleOption = (id: number) => {
    const option = options.find((item) => item.id === id);
    if (isCombinedChapterSource && option) {
      toggleChapterRow(option);
      return;
    }
    if (isChapterSource && option && !selectedIdSet.has(id) && !isChapterOptionEnabled(option)) return;

    onSelectionChange(selectedIdSet.has(id)
      ? selectedIds.filter((selectedId) => selectedId !== id)
      : [...selectedIds, id]);
  };

  const selectRecentChapters = (count: number) => {
    const selectableOptions = sortChapterOptions(options)
      .filter(isChapterOptionEnabled)
      .slice(-count);

    if (isCombinedChapterSource) {
      applyChapterRows(selectableOptions, "content");
      return;
    }

    onSelectionChange(selectableOptions.map((option) => option.id));
  };

  const appendNextChapters = () => {
    const appendedOptions = sortChapterOptions(options)
      .filter((option) => !isChapterRowSelected(option) && isChapterOptionEnabled(option))
      .slice(-AI_CONTEXT_ASSOCIATION_SELECTOR_CONFIG.chapterAppendCount);

    if (isCombinedChapterSource) {
      applyChapterRows(appendedOptions, "content", true);
      return;
    }

    onSelectionChange(uniqueIds([...selectedIds, ...appendedOptions.map((option) => option.id)]));
  };

  return (
    <Popover onOpenChange={(open) => {
      if (open && !disabled) onOpen?.();
    }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={AI_CONTEXT_ASSOCIATION_PANEL_TEXT.selectorAriaLabel(text.label)}
          className={cn(
            "group flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-white px-3 text-left text-[13px] text-[#4b5563] shadow-sm transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/40 active:scale-[0.97] dark:border-white/10 dark:bg-card",
            disabled && "cursor-not-allowed opacity-60 hover:border-emerald-100 hover:bg-white active:scale-100 dark:hover:bg-card",
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Icon className="size-3.5 shrink-0 text-emerald-500" />
            <span className={cn("min-w-0 truncate", selectedOptions.length === 0 && "text-[#9ca3af]")}>{triggerLabel}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {selectedCount > 0 ? (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.selectedCount(selectedCount)}
              </span>
            ) : null}
            <ChevronDown className="size-3.5 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="max-h-[calc(var(--radix-popover-content-available-height)_-_8px)] w-[460px] gap-0 overflow-hidden rounded-[18px] border border-emerald-100 bg-white p-0 shadow-[0_18px_50px_rgba(15,23,42,0.14)]">
        <div className="shrink-0 border-b border-emerald-100/70 p-4">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800">
                {text.label}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-slate-500">
                {text.description}
              </p>
            </div>
          </div>
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
            <Input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(1);
              }}
              placeholder={text.searchPlaceholder}
              className="h-9 rounded-full border-[#dfe6ee] bg-white pl-9 text-[13px] shadow-none"
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-[13px]">
            <span className="text-[#64748b]">
              {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.selectedCount(selectedCount)}
            </span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={handleSelectAll} className="text-emerald-600 transition-colors duration-200 hover:text-emerald-700">
                {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.selectAllAction}
              </button>
              <button type="button" onClick={handleClearSelection} className="text-[#64748b] transition-colors duration-200 hover:text-[#334155]">
                {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.clearAction}
              </button>
            </div>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            <button
              type="button"
              onClick={() => {
                setActiveFolderName(null);
                setPage(1);
              }}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs transition-all duration-200 active:scale-[0.97]",
                activeFolderName === null
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-500 hover:border-emerald-100 hover:bg-emerald-50/50",
              )}
            >
              {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.allFoldersTab} · {filteredByKeyword.length}
            </button>
            {folderTabs.map(([folderName, count]) => (
              <button
                key={folderName}
                type="button"
                onClick={() => {
                  setActiveFolderName(folderName);
                  setPage(1);
                }}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs transition-all duration-200 active:scale-[0.97]",
                  activeFolderName === folderName
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-500 hover:border-emerald-100 hover:bg-emerald-50/50",
                )}
              >
                {folderName} · {count}
              </button>
            ))}
          </div>
          {isChapterSource ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {isCombinedChapterSource ? (
                <>
                  <button type="button" onClick={() => applyChapterRows(filteredOptions, "content", false, false)} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700 transition-all duration-200 hover:bg-emerald-100 active:scale-[0.97]">
                    {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterUseContentAction}
                  </button>
                  <button type="button" onClick={() => applyChapterRows(filteredOptions, "summary", false, false)} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs text-amber-700 transition-all duration-200 hover:bg-amber-100 active:scale-[0.97]">
                    {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterUseSummaryAction}
                  </button>
                </>
              ) : null}
              {AI_CONTEXT_ASSOCIATION_SELECTOR_CONFIG.chapterRecentCounts.map((count) => (
                <button key={count} type="button" onClick={() => selectRecentChapters(count)} className="rounded-full bg-slate-50 px-2.5 py-1 text-xs text-slate-600 transition-all duration-200 hover:bg-slate-100 active:scale-[0.97]">
                  {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterRecentAction(count)}
                </button>
              ))}
              <button type="button" onClick={appendNextChapters} className="rounded-full bg-slate-50 px-2.5 py-1 text-xs text-slate-600 transition-all duration-200 hover:bg-slate-100 active:scale-[0.97]">
                {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterAppendAction}
              </button>
            </div>
          ) : null}
        </div>

        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent"
          onWheelCapture={handleScrollableListWheel}
        >
          {loading ? (
            <div className="px-4 py-3 text-[13px] text-[#64748b]">
              {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.loading}
            </div>
          ) : pageOptions.length > 0 ? (
            <div className="space-y-1 px-3">
              {pageOptions.map((option) => {
                const contentSelected = selectedIdSet.has(option.id);
                const summarySelected = isSummarySelected(option);
                const selected = isCombinedChapterSource ? contentSelected || summarySelected : contentSelected;
                const canUseContent = isAiChapterContentAvailable(option);
                const canUseSummary = isCombinedChapterSource ? isSummaryAvailable(option) : isAiChapterSummaryAvailable(option);
                const optionEnabled = isChapterOptionEnabled(option);

                if (isCombinedChapterSource) {
                  return (
                    <div
                      key={option.id}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-xl px-2 py-2 text-left transition-all duration-200 hover:bg-emerald-50/60",
                        selected && "bg-emerald-50/80",
                        !optionEnabled && "cursor-not-allowed opacity-60 hover:bg-transparent",
                      )}
                    >
                      <Checkbox checked={selected} disabled={!optionEnabled} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} onCheckedChange={() => toggleOption(option.id)} className="mt-0.5" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-[#334155]">{option.label}</span>
                        {option.description ? <span className="mt-0.5 block truncate text-[12px] text-[#94a3b8]">{option.description}</span> : null}
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={!canUseContent}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleChapterMode(option, "content");
                            }}
                            className={cn(
                              "rounded-full border px-1.5 py-0.5 text-[11px] transition-colors duration-200 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-slate-50 disabled:text-slate-400",
                              contentSelected
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-white text-slate-500 hover:border-emerald-100 hover:bg-emerald-50/70",
                            )}
                          >
                            {canUseContent ? AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterContentMode : AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterNoContent}
                          </button>
                          <button
                            type="button"
                            disabled={!canUseSummary}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleChapterMode(option, "summary");
                            }}
                            className={cn(
                              "rounded-full border px-1.5 py-0.5 text-[11px] transition-colors duration-200 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-slate-50 disabled:text-slate-400",
                              summarySelected
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-slate-200 bg-white text-slate-500 hover:border-amber-100 hover:bg-amber-50/70",
                            )}
                          >
                            {canUseSummary ? AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterSummaryMode : AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterNoSummary}
                          </button>
                        </span>
                      </span>
                      {selected ? <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" /> : null}
                    </div>
                  );
                }

                const activeChapterStatus = isChapterContentSource
                  ? {
                      available: canUseContent,
                      label: AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterContentMode,
                      unavailableLabel: AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterNoContent,
                      availableClassName: "bg-emerald-50 text-emerald-700",
                    }
                  : {
                      available: canUseSummary,
                      label: AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterSummaryMode,
                      unavailableLabel: AI_CONTEXT_ASSOCIATION_PANEL_TEXT.chapterNoSummary,
                      availableClassName: "bg-amber-50 text-amber-700",
                    };

                return (
                  <div
                    key={option.id}
                    role="button"
                    tabIndex={isChapterSource && !optionEnabled ? -1 : 0}
                    aria-disabled={isChapterSource && !optionEnabled}
                    onClick={() => toggleOption(option.id)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      toggleOption(option.id);
                    }}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-xl px-2 py-2 text-left transition-all duration-200 hover:bg-emerald-50/60 active:scale-[0.99]",
                      selected && "bg-emerald-50/80",
                      isChapterSource && !optionEnabled && "cursor-not-allowed opacity-60 hover:bg-transparent active:scale-100",
                    )}
                  >
                    <Checkbox checked={selected} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} onCheckedChange={() => toggleOption(option.id)} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-[#334155]">{option.label}</span>
                      {option.description ? <span className="mt-0.5 block truncate text-[12px] text-[#94a3b8]">{option.description}</span> : null}
                      {isChapterSource ? (
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          <span className={cn("rounded-full px-1.5 py-0.5 text-[11px]", activeChapterStatus.available ? activeChapterStatus.availableClassName : "bg-slate-50 text-slate-400")}>{activeChapterStatus.available ? activeChapterStatus.label : activeChapterStatus.unavailableLabel}</span>
                        </span>
                      ) : null}
                    </span>
                    {selected ? <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" /> : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-3 text-[13px] text-[#64748b]">
              {text.emptyText}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-emerald-100/70 px-4 py-3 text-xs text-slate-500">
          <button type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-full px-2.5 py-1 transition-all duration-200 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.97]">
            {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.previousPageAction}
          </button>
          <span>{AI_CONTEXT_ASSOCIATION_PANEL_TEXT.pageIndicator(currentPage, totalPages)}</span>
          <button type="button" disabled={currentPage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="rounded-full px-2.5 py-1 transition-all duration-200 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.97]">
            {AI_CONTEXT_ASSOCIATION_PANEL_TEXT.nextPageAction}
          </button>
        </div>

        {manageableSourceKey && manageActionLabel ? (
          <div className="border-t border-emerald-100/70 p-4">
            <Button type="button" variant="outline" onClick={() => onManage?.(manageableSourceKey)} className="h-9 w-full rounded-xl border-[#e5edf5] bg-white text-[13px] text-[#374151] hover:bg-[#f8fbff]">
              <Settings className="size-4" />
              {manageActionLabel}
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}