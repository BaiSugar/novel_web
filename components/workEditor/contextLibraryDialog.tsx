"use client";

import {
  ChevronDown,
  Folder,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tags,
  Trash2,
  Upload,
  UserRound,
  WandSparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createContextLibraryFolder,
  createContextLibraryItem,
  deleteContextLibraryFolder,
  deleteContextLibraryItem,
  fetchContextLibraryFolders,
  fetchContextLibraryItems,
  updateContextLibraryFolder,
  updateContextLibraryItem,
} from "@/lib/api/contextLibrary";
import { EDITOR_CHARACTER_LIBRARY_LIMITS, EDITOR_RIGHT_PANEL_TEXT, EDITOR_TERM_LIBRARY_LIMITS } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type { ApiPrimitiveId } from "@/types/api";
import type {
  ContextLibraryCharacterItem,
  ContextLibraryFolder,
  ContextLibraryGlossaryItem,
  ContextLibraryItem,
  ContextLibrarySourceKey,
} from "@/types/contextLibrary";

// ---------- types ----------

type ContextLibraryDraft = {
  name: string;
  explain: string;
  gender: string;
  personality: string;
  background: string;
  appearance: string;
};

type ContextLibraryFolderItem = Pick<ContextLibraryFolder, "id" | "name">;

type ContextLibraryDialogItem = {
  id: number;
  name: string;
  explain: string;
  gender: string;
  personality: string;
  background: string;
  appearance: string;
  folderId: number | null;
  updatedAt: string;
  isLocalDraft?: boolean;
};

type LibraryLimits = typeof EDITOR_TERM_LIBRARY_LIMITS;

interface ContextLibraryDialogProps {
  workId: ApiPrimitiveId;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceKey: ContextLibrarySourceKey;
  onDataChanged?: (sourceKey: ContextLibrarySourceKey) => void;
}

// ---------- helpers ----------

function createLocalItemId() {
  return -Date.now();
}

function formatContextLibraryUpdatedAt(value?: string) {
  if (!value) return EDITOR_RIGHT_PANEL_TEXT.contextLibraryUpdatedAtFallback;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EDITOR_RIGHT_PANEL_TEXT.contextLibraryUpdatedAtFallback;

  const dateText = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date).replaceAll("/", "-");
  const timeText = new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

  return `${dateText} ${timeText}`;
}

function hasDraftChanged(
  item: ContextLibraryDialogItem | null,
  draft: ContextLibraryDraft,
) {
  if (!item) return false;
  if (item.isLocalDraft) return true;

  const fieldsChanged = item.name !== draft.name
    || item.explain !== draft.explain
    || item.gender !== draft.gender
    || item.personality !== draft.personality
    || item.background !== draft.background
    || item.appearance !== draft.appearance;

  return fieldsChanged;
}

function createItemDraft(item: ContextLibraryDialogItem | null): ContextLibraryDraft {
  return {
    name: item?.name ?? "",
    explain: item?.explain ?? "",
    gender: item?.gender ?? "",
    personality: item?.personality ?? "",
    background: item?.background ?? "",
    appearance: item?.appearance ?? "",
  };
}

function flattenContextLibraryFolders(
  folders: ContextLibraryFolder[],
  maxDepth = Number.POSITIVE_INFINITY,
  depth = 1,
): ContextLibraryFolderItem[] {
  if (depth > maxDepth) return [];

  return folders.flatMap((folder) => [
    { id: folder.id, name: folder.name },
    ...flattenContextLibraryFolders(folder.children ?? [], maxDepth, depth + 1),
  ]);
}

function isGlossaryContextItem(item: ContextLibraryItem): item is ContextLibraryGlossaryItem {
  return item.sourceKey === "glossary" || item.source_key === "glossary" || item.source?.key === "glossary";
}

function isCharacterContextItem(item: ContextLibraryItem): item is ContextLibraryCharacterItem {
  return item.sourceKey === "character" || item.source_key === "character" || item.source?.key === "character";
}

function getContextItemFolderId(item: ContextLibraryGlossaryItem | ContextLibraryCharacterItem) {
  return item.folderId ?? item.folder_id ?? null;
}

function toGlossaryDialogItem(item: ContextLibraryGlossaryItem): ContextLibraryDialogItem {
  return {
    id: item.id,
    name: item.data.name,
    explain: item.data.definition,
    gender: "",
    personality: "",
    background: "",
    appearance: "",
    folderId: getContextItemFolderId(item),
    updatedAt: item.updatedAt ?? item.updated_at ?? "",
  };
}

function toCharacterDialogItem(item: ContextLibraryCharacterItem): ContextLibraryDialogItem {
  return {
    id: item.id,
    name: item.data.name,
    explain: "",
    gender: item.data.gender,
    personality: item.data.personality,
    background: item.data.background,
    appearance: item.data.appearance,
    folderId: getContextItemFolderId(item),
    updatedAt: item.updatedAt ?? item.updated_at ?? "",
  };
}

type DialogText = typeof EDITOR_RIGHT_PANEL_TEXT.termLibraryDialog | typeof EDITOR_RIGHT_PANEL_TEXT.characterLibraryDialog;


// ---------- component ----------

export function ContextLibraryDialog({ workId, open, onOpenChange, sourceKey, onDataChanged }: ContextLibraryDialogProps) {
  const isCharacter = sourceKey === "character";
  const text: DialogText = isCharacter
    ? EDITOR_RIGHT_PANEL_TEXT.characterLibraryDialog
    : EDITOR_RIGHT_PANEL_TEXT.termLibraryDialog;
  const characterText = EDITOR_RIGHT_PANEL_TEXT.characterLibraryDialog;
  const libLimits: LibraryLimits = isCharacter
    ? EDITOR_CHARACTER_LIBRARY_LIMITS as unknown as LibraryLimits
    : EDITOR_TERM_LIBRARY_LIMITS;

  const [items, setItems] = useState<ContextLibraryDialogItem[]>([]);
  const [dirs, setDirs] = useState<ContextLibraryFolderItem[]>([]);
  const [selectedDirId, setSelectedDirId] = useState<number | "all">("all");
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [draft, setDraft] = useState<ContextLibraryDraft>(() => createItemDraft(null));
  const [folderNameDraft, setFolderNameDraft] = useState("");
  const [renamingFolderId, setRenamingFolderId] = useState<number | null>(null);
  const [renamingFolderNameDraft, setRenamingFolderNameDraft] = useState("");
  const [deletingFolderId, setDeletingFolderId] = useState<number | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedItem = useMemo(
    () => items.find((item) => String(item.id) === String(selectedItemId)) ?? null,
    [items, selectedItemId],
  );
  const selectedItemFolderName = useMemo(() => {
    if (!selectedItem?.folderId) return text.unfiledFolderLabel;
    return dirs.find((dir) => dir.id === selectedItem.folderId)?.name ?? text.unknownFolderLabel;
  }, [dirs, selectedItem, text.unfiledFolderLabel, text.unknownFolderLabel]);
  const hasUnsavedDraft = hasDraftChanged(selectedItem, draft);
  const activeDirItemCount = selectedDirId === "all"
    ? items.length
    : items.filter((item) => item.folderId === selectedDirId).length;

  const filteredItems = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return items.filter((item) => {
      const inDir = selectedDirId === "all" || item.folderId === selectedDirId;
      if (!inDir) return false;
      if (!keyword) return true;

      if (isCharacter) {
        return item.name.toLowerCase().includes(keyword)
          || item.gender.toLowerCase().includes(keyword)
          || item.personality.toLowerCase().includes(keyword)
          || item.background.toLowerCase().includes(keyword)
          || item.appearance.toLowerCase().includes(keyword);
      }

      return item.name.toLowerCase().includes(keyword)
        || item.explain.toLowerCase().includes(keyword);
    });
  }, [items, searchKeyword, selectedDirId, isCharacter]);

  // ---------- data ----------

  const novelId = Number(workId);

  const refreshItems = useCallback(async (nextSelectedId?: number | null) => {
    const [itemsResponse, foldersResponse] = await Promise.all([
      fetchContextLibraryItems({ novelId, sourceKey, page: 1, pageSize: libLimits.pageSize }),
      fetchContextLibraryFolders({ novelId, sourceKey }).catch(() => ({ data: [] as ContextLibraryFolder[] })),
    ]);

    let nextItems: ContextLibraryDialogItem[];
    if (isCharacter) {
      nextItems = (itemsResponse.data.items ?? [])
        .filter(isCharacterContextItem)
        .map(toCharacterDialogItem);
    } else {
      nextItems = (itemsResponse.data.items ?? [])
        .filter(isGlossaryContextItem)
        .map(toGlossaryDialogItem);
    }

    setItems(nextItems);
    setDirs(flattenContextLibraryFolders(foldersResponse.data ?? [], libLimits.folderPathMaxDepth));

    const fallbackId = nextSelectedId ?? nextItems[0]?.id ?? null;
    setSelectedItemId(fallbackId);
    setDraft(createItemDraft(nextItems.find((item) => item.id === fallbackId) ?? null));
  }, [isCharacter, libLimits.folderPathMaxDepth, libLimits.pageSize, novelId, sourceKey]);

  const discardLocalDrafts = () => {
    setItems((current) => current.filter((item) => !item.isLocalDraft));
  };

  const confirmDiscardUnsavedDraft = (message: string) => {
    return !hasUnsavedDraft || window.confirm(message);
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoading(true);

      try {
        await refreshItems();
      } catch {
        if (!cancelled) appMessage.error(EDITOR_RIGHT_PANEL_TEXT.loadFailed);
      } finally {
        if (!cancelled) setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, refreshItems]);

  // ---------- handlers ----------

  const handleCloseDetail = () => {
    if (!confirmDiscardUnsavedDraft(text.unsavedSwitchConfirm)) return false;

    if (selectedItem?.isLocalDraft) discardLocalDrafts();
    setSelectedItemId(null);
    setDraft(createItemDraft(null));
    return true;
  };

  const handleSelectItem = (item: ContextLibraryDialogItem) => {
    if (String(item.id) === String(selectedItemId)) {
      handleCloseDetail();
      return;
    }

    if (!confirmDiscardUnsavedDraft(text.unsavedSwitchConfirm)) return;

    discardLocalDrafts();
    setSelectedItemId(item.id);
    setDraft(createItemDraft(item));
  };

  const handleCreateItem = () => {
    if (!confirmDiscardUnsavedDraft(text.unsavedSwitchConfirm)) return;

    const targetFolderId = selectedDirId === "all" ? null : selectedDirId;
    const nextItem: ContextLibraryDialogItem = {
      id: createLocalItemId(),
      name: text.defaultNewName,
      explain: isCharacter ? "" : (text as typeof EDITOR_RIGHT_PANEL_TEXT.termLibraryDialog).defaultNewDefinition,
      gender: "",
      personality: "",
      background: "",
      appearance: "",
      folderId: targetFolderId,
      updatedAt: "",
      isLocalDraft: true,
    };

    setSearchKeyword("");
    setItems((current) => [nextItem, ...current.filter((item) => !item.isLocalDraft)]);
    setSelectedItemId(nextItem.id);
    setDraft(createItemDraft(nextItem));
  };

  const handleSaveItem = async () => {
    if (!selectedItem) return;
    const name = draft.name.trim();
    if (!name) {
      appMessage.info(text.nameRequired);
      return;
    }

    // glossary: definition required; character: name-only required
    if (!isCharacter) {
      const definition = draft.explain.trim();
      if (!definition) {
        const glossaryText = text as typeof EDITOR_RIGHT_PANEL_TEXT.termLibraryDialog;
        appMessage.info(glossaryText.explainRequired);
        return;
      }
    }

    setSaving(true);

    const buildData = () => {
      if (isCharacter) {
        const climits = EDITOR_CHARACTER_LIBRARY_LIMITS;
        return {
          name: name.slice(0, climits.nameMaxLength),
          gender: draft.gender.trim().slice(0, climits.genderMaxLength),
          personality: draft.personality.trim().slice(0, climits.personalityMaxLength),
          background: draft.background.trim().slice(0, climits.backgroundMaxLength),
          appearance: draft.appearance.trim().slice(0, climits.appearanceMaxLength),
        };
      }
      return {
        name: name.slice(0, EDITOR_TERM_LIBRARY_LIMITS.nameMaxLength),
        definition: draft.explain.trim().slice(0, EDITOR_TERM_LIBRARY_LIMITS.explainMaxLength),
      };
    };

    try {
      if (selectedItem.isLocalDraft) {
        const response = await createContextLibraryItem({
          novelId,
          sourceKey,
          folderId: selectedItem.folderId,
          data: buildData(),
        } as Parameters<typeof createContextLibraryItem>[0]);
        await refreshItems(response.data.id);
        onDataChanged?.(sourceKey);
        appMessage.success(text.createSuccess);
        return;
      }

      await updateContextLibraryItem(selectedItem.id, { novelId }, {
        folderId: selectedItem.folderId,
        data: buildData(),
      } as Parameters<typeof updateContextLibraryItem>[2]);
      await refreshItems(selectedItem.id);
      onDataChanged?.(sourceKey);
      appMessage.success(text.saveSuccess);
    } catch {
      appMessage.error(selectedItem.isLocalDraft ? text.createFailed : text.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!selectedItem) return;

    if (selectedItem.isLocalDraft) {
      discardLocalDrafts();
      setSelectedItemId(null);
      setDraft(createItemDraft(null));
      return;
    }

    setSaving(true);
    try {
      await deleteContextLibraryItem(selectedItem.id, { novelId });
      await refreshItems(null);
      onDataChanged?.(sourceKey);
      appMessage.success(text.deleteSuccess);
    } catch {
      appMessage.error(text.deleteFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!creatingFolder) {
      setCreatingFolder(true);
      setFolderNameDraft("");
      return;
    }

    const folderName = folderNameDraft.trim();
    if (!folderName) {
      appMessage.info(text.folderNameRequired);
      return;
    }

    setSaving(true);
    try {
      const response = await createContextLibraryFolder({
        novelId: Number(workId),
        sourceKey,
        name: folderName.slice(0, libLimits.folderNameMaxLength),
      });
      await refreshItems(selectedItemId);
      setSelectedDirId(response.data.id);
      setCreatingFolder(false);
      setFolderNameDraft("");
      appMessage.success(text.createFolderSuccess);
      onDataChanged?.(sourceKey);
    } catch {
      appMessage.error(text.createFolderFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelCreateFolder = () => {
    setCreatingFolder(false);
    setFolderNameDraft("");
  };

  const handleStartRenameFolder = (dir: ContextLibraryFolderItem) => {
    setCreatingFolder(false);
    setFolderNameDraft("");
    setRenamingFolderId(dir.id);
    setRenamingFolderNameDraft(dir.name);
  };

  const handleCancelRenameFolder = () => {
    setRenamingFolderId(null);
    setRenamingFolderNameDraft("");
  };

  const handleRenameFolder = async (dir: ContextLibraryFolderItem) => {
    const folderName = renamingFolderNameDraft.trim();
    if (!folderName) {
      appMessage.info(text.folderNameRequired);
      return;
    }

    if (folderName === dir.name) {
      handleCancelRenameFolder();
      return;
    }

    setSaving(true);
    try {
      await updateContextLibraryFolder(dir.id, {
        name: folderName.slice(0, libLimits.folderNameMaxLength),
      });
      await refreshItems(selectedItemId);
      setRenamingFolderId(null);
      setRenamingFolderNameDraft("");
      appMessage.success(text.renameFolderSuccess);
      onDataChanged?.(sourceKey);
    } catch {
      appMessage.error(text.renameFolderFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFolder = async (dir: ContextLibraryFolderItem) => {
    setDeletingFolderId(dir.id);
    setSaving(true);

    try {
      await deleteContextLibraryFolder(dir.id);
      await refreshItems(selectedItemId);
      setSelectedDirId("all");
      setRenamingFolderId((current) => (current === dir.id ? null : current));
      setRenamingFolderNameDraft("");
      appMessage.success(text.deleteFolderSuccess);
      onDataChanged?.(sourceKey);
    } catch {
      appMessage.error(text.deleteFolderFailed);
    } finally {
      setDeletingFolderId(null);
      setSaving(false);
    }
  };

  const handleDraftChange = (nextDraft: ContextLibraryDraft) => {
    setDraft(nextDraft);
    if (!selectedItem?.isLocalDraft) return;

    setItems((current) => current.map((item) => (
      item.id === selectedItem.id
        ? { ...item, name: nextDraft.name, explain: nextDraft.explain, gender: nextDraft.gender, personality: nextDraft.personality, background: nextDraft.background, appearance: nextDraft.appearance }
        : item
    )));
  };

  const handleSecondaryAction = () => {
    appMessage.info(text.secondaryActionUnavailable);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      onOpenChange(true);
      return;
    }

    if (!confirmDiscardUnsavedDraft(text.unsavedCloseConfirm)) return;

    discardLocalDrafts();
    setSelectedItemId(null);
    setDraft(createItemDraft(null));
    onOpenChange(false);
  };

  const handleCloseDialog = () => {
    handleOpenChange(false);
  };

  // ---------- render ----------

  const SrcIcon = isCharacter ? UserRound : Tags;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} className="h-[86vh] max-h-[900px] w-[min(1280px,calc(100vw-48px))] !max-w-[min(1280px,calc(100vw-48px))] gap-0 overflow-hidden rounded-[28px] border border-[#dbe7ef] bg-white p-0 shadow-[0_24px_72px_rgba(15,23,42,0.18)] sm:!max-w-[min(1280px,calc(100vw-48px))] dark:border-white/10 dark:bg-card">
        <div className="grid h-full min-h-0 grid-cols-[240px_360px_minmax(0,1fr)] bg-[#f8fbff] dark:bg-background">
          {/* ---------- left sidebar: folders ---------- */}
          <aside className="flex min-h-0 flex-col border-r border-[#edf2f7] bg-white/88 p-3 dark:border-white/10 dark:bg-card/90">
            <div className="mb-4 flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
                <SrcIcon className="size-4" />
              </span>
              <DialogTitle className="text-sm font-semibold text-[#1f2937] dark:text-foreground">{text.title}</DialogTitle>
              <DialogDescription className="sr-only">{text.sidebarTitle}</DialogDescription>
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <Button type="button" size="sm" onClick={handleCreateItem} disabled={saving} className="h-8 rounded-full bg-blue-600 px-3 text-xs text-white hover:bg-blue-600/90">
                <Plus className="size-3.5" />
                {text.newAction}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleSecondaryAction} className="h-8 rounded-full border-[#dbe7ef] bg-white px-3 text-xs text-[#475569] hover:bg-[#f8fbff]">
                <Upload className="size-3.5" />
                {text.importAction}
              </Button>
            </div>
            <p className="mb-2 px-1 text-xs font-medium text-[#64748b]">{text.sidebarTitle}</p>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
              <button
                type="button"
                onClick={() => setSelectedDirId("all")}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition-all duration-200 active:scale-[0.97]",
                  selectedDirId === "all" ? "bg-blue-50 text-blue-600" : "text-[#64748b] hover:bg-[#f8fbff] hover:text-[#1f2937]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Folder className="size-3.5 shrink-0" />
                  <span className="truncate">{text.allFolder}</span>
                </span>
                <span>{items.length}</span>
              </button>
              {dirs.map((dir) => {
                const active = String(selectedDirId) === String(dir.id);
                const count = items.filter((item) => item.folderId === dir.id).length;
                const renaming = renamingFolderId === dir.id;
                const deleting = deletingFolderId === dir.id;

                if (renaming) {
                  return (
                    <div key={String(dir.id)} className="rounded-xl border border-blue-100 bg-blue-50/70 p-2">
                      <Input
                        value={renamingFolderNameDraft}
                        maxLength={libLimits.folderNameMaxLength}
                        onChange={(event) => setRenamingFolderNameDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void handleRenameFolder(dir);
                          if (event.key === "Escape") handleCancelRenameFolder();
                        }}
                        placeholder={text.folderNamePlaceholder}
                        autoFocus
                        className="h-8 rounded-xl border-[#e5edf5] bg-white px-3 text-xs shadow-none"
                      />
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Button type="button" size="sm" onClick={() => handleRenameFolder(dir)} disabled={saving || deleting} className="h-8 rounded-xl bg-blue-600 px-3 text-xs text-white hover:bg-blue-600/90">
                          {deleting ? text.deletingFolderAction : saving ? text.renamingFolderAction : text.confirmRenameFolderAction}
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={handleCancelRenameFolder} disabled={saving || deleting} className="h-8 rounded-xl border-[#e5edf5] bg-white px-3 text-xs text-[#64748b] hover:bg-[#f8fbff]">
                          {text.cancelCreateFolderAction}
                        </Button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={String(dir.id)}
                    className={cn(
                      "group flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition-all duration-200",
                      active ? "bg-blue-50 text-blue-600" : "text-[#64748b] hover:bg-[#f8fbff] hover:text-[#1f2937]",
                    )}
                  >
                    <button type="button" onClick={() => setSelectedDirId(dir.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left active:scale-[0.97]">
                      <Folder className="size-3.5 shrink-0" />
                      <span className="truncate">{dir.name}</span>
                    </button>
                    <span className="ml-2 shrink-0">{count}</span>
                    <button
                      type="button"
                      onClick={() => handleStartRenameFolder(dir)}
                      disabled={saving || deleting}
                      className="ml-1 grid size-6 shrink-0 place-items-center rounded-lg text-[#94a3b8] opacity-0 transition-all duration-200 hover:bg-white hover:text-blue-600 group-hover:opacity-100 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40"
                      aria-label={text.renameFolderAction}
                    >
                      <Pencil className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteFolder(dir)}
                      disabled={saving || deleting}
                      className="ml-1 grid size-6 shrink-0 place-items-center rounded-lg text-[#94a3b8] opacity-0 transition-all duration-200 hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40"
                      aria-label={text.deleteFolderAction}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                );
              })}
            </div>
            {creatingFolder ? (
              <div className="mt-3 rounded-2xl border border-[#e5edf5] bg-white p-2 shadow-none">
                <Input
                  value={folderNameDraft}
                  maxLength={libLimits.folderNameMaxLength}
                  onChange={(event) => setFolderNameDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void handleCreateFolder();
                    if (event.key === "Escape") handleCancelCreateFolder();
                  }}
                  placeholder={text.folderNamePlaceholder}
                  autoFocus
                  className="h-8 rounded-xl border-[#e5edf5] bg-white px-3 text-xs shadow-none"
                />
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button type="button" size="sm" onClick={handleCreateFolder} disabled={saving} className="h-8 rounded-xl bg-blue-600 px-3 text-xs text-white hover:bg-blue-600/90">
                    {saving ? text.creatingFolderAction : text.confirmCreateFolderAction}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={handleCancelCreateFolder} disabled={saving} className="h-8 rounded-xl border-[#e5edf5] bg-white px-3 text-xs text-[#64748b] hover:bg-[#f8fbff]">
                    {text.cancelCreateFolderAction}
                  </Button>
                </div>
              </div>
            ) : (
              <Button type="button" variant="outline" onClick={handleCreateFolder} disabled={saving} className="mt-3 h-8 rounded-xl border-[#e5edf5] bg-white text-xs text-[#64748b] hover:bg-[#f8fbff]">
                <Plus className="size-3.5" />
                {text.newFolderAction}
              </Button>
            )}
          </aside>

          {/* ---------- middle: item list ---------- */}
          <section className="flex min-h-0 flex-col border-r border-[#edf2f7] bg-white/72 p-4 dark:border-white/10 dark:bg-card/80">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
              <Input
                value={searchKeyword}
                onChange={(event) => setSearchKeyword(event.target.value)}
                placeholder={text.searchPlaceholder}
                className="h-9 rounded-full border-[#e5edf5] bg-white pl-9 text-sm shadow-none"
              />
            </div>
            <div className="mb-3 flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleSecondaryAction} className="h-8 rounded-full border-[#eadcff] bg-white text-xs text-purple-600 hover:bg-purple-50">
                <WandSparkles className="size-3.5" />
                {text.aiGenerateAction}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleSecondaryAction} className="h-8 rounded-full border-[#d7e7ff] bg-white text-xs text-blue-600 hover:bg-blue-50">
                <Sparkles className="size-3.5" />
                {text.smartRecognitionAction}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleSecondaryAction} className="h-8 rounded-full border-[#e5edf5] bg-white text-xs text-[#475569] hover:bg-[#f8fbff]">
                {text.batchAction}
                <ChevronDown className="size-3.5" />
              </Button>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
              {loading ? (
                <div className="rounded-2xl border border-dashed border-[#dbe7ef] bg-white p-4 text-sm text-[#64748b]">{EDITOR_RIGHT_PANEL_TEXT.loading}</div>
              ) : filteredItems.length > 0 ? (
                filteredItems.map((item) => {
                  const active = String(item.id) === String(selectedItemId);
                  const updatedAtText = item.isLocalDraft
                    ? text.unsavedStatus
                    : `${EDITOR_RIGHT_PANEL_TEXT.contextLibraryUpdatedAtLabel} ${formatContextLibraryUpdatedAt(item.updatedAt)}`;
                  const avatarChar = item.name.slice(0, 1) || text.defaultPrefixChar;

                  return (
                    <button
                      key={String(item.id)}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 active:scale-[0.99]",
                        active ? "border-blue-100 bg-blue-50/70 shadow-sm" : "border-[#e7edf5] bg-white hover:border-emerald-200 hover:bg-emerald-50/30",
                      )}
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-purple-50 text-sm font-semibold text-purple-600">
                        {avatarChar}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-[#1f2937]">{item.name}</span>
                        <span className="mt-1 block truncate text-xs text-[#94a3b8]">{updatedAtText}</span>
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-[#dbe7ef] bg-white p-4 text-sm text-[#64748b]">{text.emptyList}</div>
              )}
            </div>
          </section>

          {/* ---------- right: detail / form ---------- */}
          <section className="flex min-h-0 flex-col bg-white dark:bg-card">
            <div className="flex items-center justify-between border-b border-[#edf2f7] px-6 py-4 dark:border-white/10">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-[#1f2937] dark:text-foreground">{text.detailTitle}</h3>
                {selectedItem ? (
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#94a3b8]">
                    <span>{selectedItem.isLocalDraft ? text.unsavedStatus : `${text.idLabel}: ${String(selectedItem.id)}`}</span>
                    <span className="max-w-[260px] truncate">{text.folderLabel}: {selectedItemFolderName}</span>
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={handleCloseDialog}
                className="grid size-8 shrink-0 place-items-center rounded-full border border-[#e5edf5] bg-white text-[#64748b] transition-all duration-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-[0.97]"
                aria-label={text.closeDialogAction}
              >
                <X className="size-4" />
              </button>
            </div>

            {selectedItem ? (
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 [&::-webkit-scrollbar-track]:bg-transparent">
                {/* name field – shared */}
                <label className="text-sm font-medium text-[#1f2937] dark:text-foreground">
                  <span className="text-rose-500">*</span> {text.nameLabel}
                </label>
                <div className="relative mt-2">
                  <Input
                    value={draft.name}
                    maxLength={libLimits.nameMaxLength}
                    onChange={(event) => handleDraftChange({ ...draft, name: event.target.value })}
                    placeholder={text.namePlaceholder}
                    className="h-10 rounded-none border-[#e5edf5] bg-white pr-14 shadow-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#64748b]">{draft.name.length}/{libLimits.nameMaxLength}</span>
                </div>

                {isCharacter ? (
                  /* character fields */
                  <>
                    <label className="mt-7 block text-sm font-medium text-[#1f2937] dark:text-foreground">
                      {characterText.genderLabel}
                    </label>
                    <div className="relative mt-2">
                      <Input
                        value={draft.gender}
                        maxLength={EDITOR_CHARACTER_LIBRARY_LIMITS.genderMaxLength}
                        onChange={(event) => handleDraftChange({ ...draft, gender: event.target.value })}
                        placeholder={characterText.genderPlaceholder}
                        className="h-10 rounded-none border-[#e5edf5] bg-white pr-14 shadow-none"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#64748b]">{draft.gender.length}/{EDITOR_CHARACTER_LIBRARY_LIMITS.genderMaxLength}</span>
                    </div>

                    <label className="mt-7 block text-sm font-medium text-[#1f2937] dark:text-foreground">
                      {characterText.personalityLabel}
                    </label>
                    <div className="relative mt-2">
                      <Textarea
                        value={draft.personality}
                        maxLength={EDITOR_CHARACTER_LIBRARY_LIMITS.personalityMaxLength}
                        onChange={(event) => handleDraftChange({ ...draft, personality: event.target.value })}
                        placeholder={characterText.personalityPlaceholder}
                        className="h-32 resize-none rounded-none border-[#e5edf5] bg-white pb-8 shadow-none"
                      />
                      <span className="absolute bottom-2 right-3 text-xs text-[#64748b]">{draft.personality.length}/{EDITOR_CHARACTER_LIBRARY_LIMITS.personalityMaxLength}</span>
                    </div>

                    <label className="mt-7 block text-sm font-medium text-[#1f2937] dark:text-foreground">
                      {characterText.backgroundLabel}
                    </label>
                    <div className="relative mt-2">
                      <Textarea
                        value={draft.background}
                        maxLength={EDITOR_CHARACTER_LIBRARY_LIMITS.backgroundMaxLength}
                        onChange={(event) => handleDraftChange({ ...draft, background: event.target.value })}
                        placeholder={characterText.backgroundPlaceholder}
                        className="h-32 resize-none rounded-none border-[#e5edf5] bg-white pb-8 shadow-none"
                      />
                      <span className="absolute bottom-2 right-3 text-xs text-[#64748b]">{draft.background.length}/{EDITOR_CHARACTER_LIBRARY_LIMITS.backgroundMaxLength}</span>
                    </div>

                    <label className="mt-7 block text-sm font-medium text-[#1f2937] dark:text-foreground">
                      {characterText.appearanceLabel}
                    </label>
                    <div className="relative mt-2">
                      <Textarea
                        value={draft.appearance}
                        maxLength={EDITOR_CHARACTER_LIBRARY_LIMITS.appearanceMaxLength}
                        onChange={(event) => handleDraftChange({ ...draft, appearance: event.target.value })}
                        placeholder={characterText.appearancePlaceholder}
                        className="h-32 resize-none rounded-none border-[#e5edf5] bg-white pb-8 shadow-none"
                      />
                      <span className="absolute bottom-2 right-3 text-xs text-[#64748b]">{draft.appearance.length}/{EDITOR_CHARACTER_LIBRARY_LIMITS.appearanceMaxLength}</span>
                    </div>
                  </>
                ) : (
                  /* glossary fields */
                  <>
                    <label className="mt-7 block text-sm font-medium text-[#1f2937] dark:text-foreground">
                      <span className="text-rose-500">*</span> {(text as typeof EDITOR_RIGHT_PANEL_TEXT.termLibraryDialog).explainLabel}
                    </label>
                    <div className="relative mt-2">
                      <Textarea
                        value={draft.explain}
                        maxLength={EDITOR_TERM_LIBRARY_LIMITS.explainMaxLength}
                        onChange={(event) => handleDraftChange({ ...draft, explain: event.target.value })}
                        placeholder={(text as typeof EDITOR_RIGHT_PANEL_TEXT.termLibraryDialog).explainPlaceholder}
                        className="h-40 resize-none rounded-none border-[#e5edf5] bg-white pb-8 shadow-none"
                      />
                      <span className="absolute bottom-2 right-3 text-xs text-[#64748b]">{draft.explain.length}/{EDITOR_TERM_LIBRARY_LIMITS.explainMaxLength}</span>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <SrcIcon className="size-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#1f2937]">{text.noSelectionTitle}</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#64748b]">{text.noSelectionDescription}</p>
              </div>
            )}

            <div className="flex items-center gap-3 border-t border-[#edf2f7] px-6 py-4 dark:border-white/10">
              <Button type="button" onClick={handleSaveItem} disabled={!selectedItem || saving} className="rounded-full bg-blue-600 px-5 text-white hover:bg-blue-600/90">
                {saving ? text.savingAction : text.saveAction}
              </Button>
              <Button type="button" variant="outline" onClick={handleDeleteItem} disabled={!selectedItem || saving} className="rounded-full border-rose-200 px-5 text-rose-600 hover:bg-rose-50 hover:text-rose-600">
                <Trash2 className="size-4" />
                {text.deleteAction}
              </Button>
              <Button type="button" variant="outline" onClick={handleSecondaryAction} disabled={!selectedItem} className="rounded-full border-[#e5edf5] px-5 text-[#64748b] hover:bg-[#f8fbff]">
                <Search className="size-4" />
                {text.extractAction}
              </Button>
              <span className="ml-auto text-xs text-[#94a3b8]">{activeDirItemCount} {text.itemCountUnit}</span>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}