"use client";

import {
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock3,
  FilePlus2,
  FileText,
  Folder,
  FolderPlus,
  GripHorizontal,
  Pencil,
  Search,
  Square,
  Trash2,
  Type,
  X,
} from "lucide-react";
import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createMemo,
  createMemoFolder,
  deleteMemo,
  deleteMemoFolder,
  fetchMemoFolders,
  fetchMemos,
  updateMemo,
  updateMemoFolder,
} from "@/lib/api/memo";
import { cn } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import type {
  EditorMemoFolder,
  EditorMemoItem,
  EditorMemoPanelConfig,
  EditorMemoScope,
} from "@/types/workEditor";
import type { MemoFolder, MemoItem, MemoScope } from "@/types/memo";

const MEMO_SCOPE_ORDER: EditorMemoScope[] = ["global", "local"];

interface EditorMemoPanelBaseProps {
  open: boolean;
  config: EditorMemoPanelConfig;
  onOpenChange: (open: boolean) => void;
}

type EditorMemoPanelProps = EditorMemoPanelBaseProps &
  (
    | {
        mode?: "all";
        workId: number;
      }
    | {
        mode: "globalOnly";
        workId?: number;
      }
  );

interface MemoPanelPosition {
  top: number;
  left: number;
}

interface MemoPanelSize {
  width: number;
  height: number;
}

interface MemoPanelDragState {
  pointerId: number;
  startX: number;
  startY: number;
  startTop: number;
  startLeft: number;
}

interface MemoPanelResizeState {
  pointerId: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
}

interface MemoPanelData {
  folders: EditorMemoFolder[];
  items: EditorMemoItem[];
}

interface PendingFolderDraft {
  scope: EditorMemoScope;
  name: string;
  error: string;
}

interface RenamingFolderDraft {
  folderId: string;
  name: string;
  error: string;
}

interface RenamingMemoDraft {
  itemId: string;
  title: string;
  error: string;
}

interface MemoDraftSnapshot {
  itemId: string;
  apiId: number;
  title: string;
  content: string;
  version: number;
}

function formatMemoTime(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function formatMemoTimeValue(value: string | null | undefined) {
  if (!value) return formatMemoTime(new Date());

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return formatMemoTime(date);
}

function countMemoWords(content: string) {
  return Array.from(content.trim().replace(/\s+/g, "")).length;
}

function splitMemoTime(value: string) {
  const [date = value, time = ""] = value.split(" ");
  return { date, time };
}

function toApiMemoScope(scope: EditorMemoScope): MemoScope {
  return scope === "global" ? "GLOBAL" : "NOVEL";
}

function toEditorMemoScope(scope: MemoScope): EditorMemoScope {
  return scope === "GLOBAL" ? "global" : "local";
}

function memoScopeNovelId(scope: EditorMemoScope, workId?: number) {
  return scope === "local" ? workId : undefined;
}

function memoFolderId(scope: EditorMemoScope, apiId: number) {
  return `${scope}-folder-${apiId}`;
}

function memoItemId(scope: EditorMemoScope, apiId: number) {
  return `${scope}-memo-${apiId}`;
}

function flattenMemoFolders(folders: MemoFolder[]): MemoFolder[] {
  return folders
    .slice()
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .flatMap((folder) => [folder, ...flattenMemoFolders(folder.children ?? [])]);
}

function mapMemoFolder(folder: MemoFolder): EditorMemoFolder {
  const scope = toEditorMemoScope(folder.scope);
  return {
    id: memoFolderId(scope, folder.id),
    apiId: folder.id,
    parentId: folder.parentId === null ? null : memoFolderId(scope, folder.parentId),
    parentApiId: folder.parentId,
    name: folder.name,
    scope,
  };
}

function mapMemoItem(item: MemoItem, knownFolderIds: Set<string>): EditorMemoItem {
  const scope = toEditorMemoScope(item.scope);
  const candidateFolderId = item.folderId === null ? null : memoFolderId(scope, item.folderId);
  const folderId = candidateFolderId && knownFolderIds.has(candidateFolderId) ? candidateFolderId : null;

  return {
    id: memoItemId(scope, item.id),
    apiId: item.id,
    folderId,
    folderApiId: item.folderId,
    scope,
    title: item.title,
    content: item.content,
    createdAt: formatMemoTimeValue(item.createdAt),
    updatedAt: formatMemoTimeValue(item.updatedAt),
  };
}

function mapMemoScopeData(
  scope: EditorMemoScope,
  apiFolders: MemoFolder[],
  apiItems: MemoItem[],
): MemoPanelData {
  const folders = flattenMemoFolders(apiFolders).map(mapMemoFolder);
  const folderIds = new Set(folders.map((folder) => folder.id));

  return {
    folders,
    items: apiItems.map((item) => mapMemoItem(item, folderIds)),
  };
}

function buildEmptyMemoPanelData(): MemoPanelData {
  return {
    folders: [],
    items: [],
  };
}

function chooseMemoItem(items: EditorMemoItem[], preferredItemId: string | null) {
  return items.find((item) => item.id === preferredItemId) ?? items[0] ?? null;
}

function syncActiveMemoDraft(item: EditorMemoItem | null) {
  return {
    activeItemId: item?.id ?? null,
    activeFolderId: item?.folderId ?? null,
    activeScope: item?.scope ?? null,
    draftTitle: item?.title ?? "",
    draftContent: item?.content ?? "",
  };
}

function resolveMemoScope(
  candidateScope: EditorMemoScope | null | undefined,
  enabledScopes: EditorMemoScope[],
  defaultScope: EditorMemoScope,
) {
  return candidateScope && enabledScopes.includes(candidateScope) ? candidateScope : defaultScope;
}

export function EditorMemoPanel({
  open,
  workId,
  config,
  mode = "all",
  onOpenChange,
}: EditorMemoPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<MemoPanelDragState | null>(null);
  const resizeStateRef = useRef<MemoPanelResizeState | null>(null);
  const loadRequestIdRef = useRef(0);
  const activeItemIdRef = useRef<string | null>(null);
  const draftRef = useRef({ title: "", content: "" });
  const draftVersionRef = useRef(0);
  const autoSaveTimerRef = useRef<number | null>(null);
  const autoSaveRunnerRef = useRef<() => void>(() => undefined);
  const syncingItemIdsRef = useRef<Set<string>>(new Set());
  const latestFoldersRef = useRef<EditorMemoFolder[]>([]);
  const pendingDraftByItemIdRef = useRef<Map<string, MemoDraftSnapshot>>(new Map());
  const initialMemoData = useMemo(() => buildEmptyMemoPanelData(), []);
  const enabledScopes = useMemo<EditorMemoScope[]>(
    () => (mode === "globalOnly" ? ["global"] : MEMO_SCOPE_ORDER),
    [mode],
  );
  const defaultScope = enabledScopes[0] ?? "global";
  const [position, setPosition] = useState<MemoPanelPosition>(config.defaultPosition);
  const [panelSize, setPanelSize] = useState<MemoPanelSize>(() => {
    if (typeof window === "undefined") {
      return {
        width: config.size.width,
        height: config.size.height,
      };
    }

    return {
      width: Math.max(
        config.size.minWidth,
        Math.min(config.size.width, window.innerWidth - config.size.viewportMargin * 2),
      ),
      height: Math.max(
        config.size.minHeight,
        Math.min(config.size.height, window.innerHeight - config.size.viewportMargin * 2),
      ),
    };
  });
  const [folders, setFolders] = useState<EditorMemoFolder[]>(() => initialMemoData.folders);
  const [items, setItems] = useState<EditorMemoItem[]>(() => initialMemoData.items);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [storedActiveScope, setStoredActiveScope] = useState<EditorMemoScope>(defaultScope);
  const activeScope = resolveMemoScope(storedActiveScope, enabledScopes, defaultScope);
  const [expandedScopes, setExpandedScopes] = useState<Record<EditorMemoScope, boolean>>({
    global: true,
    local: true,
  });
  const [query, setQuery] = useState("");
  const [pendingFolderDraft, setPendingFolderDraft] = useState<PendingFolderDraft | null>(null);
  const [renamingFolderDraft, setRenamingFolderDraft] = useState<RenamingFolderDraft | null>(null);
  const [renamingMemoDraft, setRenamingMemoDraft] = useState<RenamingMemoDraft | null>(null);
  const [batchMode, setBatchMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(() => new Set());
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftUpdatedAt, setDraftUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingItemIds, setSavingItemIds] = useState<Set<string>>(() => new Set());
  const [failedItemIds, setFailedItemIds] = useState<Set<string>>(() => new Set());
  const [deletingItemIds, setDeletingItemIds] = useState<Set<string>>(() => new Set());
  const [deletingFolderIds, setDeletingFolderIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    latestFoldersRef.current = folders;
  }, [folders]);

  useEffect(() => {
    activeItemIdRef.current = activeItemId;
  }, [activeItemId]);

  useEffect(() => {
    draftRef.current = { title: draftTitle, content: draftContent };
  }, [draftContent, draftTitle]);

  const activeItem = useMemo(
    () => items.find((item) => item.id === activeItemId) ?? null,
    [activeItemId, items],
  );

  const activeFolder = useMemo(
    () => folders.find((folder) => folder.id === activeFolderId) ?? null,
    [activeFolderId, folders],
  );

  const activeItemFolder = useMemo(
    () => (activeItem?.folderId ? folders.find((folder) => folder.id === activeItem.folderId) ?? null : null),
    [activeItem, folders],
  );

  const activeMemoLocation = activeItem
    ? activeItemFolder?.name ?? config.sections[activeItem.scope]
    : config.emptyTitle;

  const visibleItems = useMemo(() => {
    const enabledScopeSet = new Set(enabledScopes);
    const scopedItems = items.filter((item) => enabledScopeSet.has(item.scope));
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return scopedItems;
    return scopedItems.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.content.toLowerCase().includes(normalizedQuery),
    );
  }, [enabledScopes, items, query]);

  const visibleFolderlessItemsByScope = useMemo(() => {
    return enabledScopes.reduce<Map<EditorMemoScope, EditorMemoItem[]>>((map, scope) => {
      map.set(
        scope,
        visibleItems.filter((item) => item.scope === scope && item.folderId === null),
      );
      return map;
    }, new Map());
  }, [enabledScopes, visibleItems]);

  const visibleItemsByFolder = useMemo(() => {
    return folders.reduce<Map<string, EditorMemoItem[]>>((map, folder) => {
      map.set(
        folder.id,
        visibleItems.filter((item) => item.folderId === folder.id),
      );
      return map;
    }, new Map());
  }, [folders, visibleItems]);

  const isSavingActiveItem = Boolean(activeItem && savingItemIds.has(activeItem.id));
  const hasActiveSaveFailed = Boolean(activeItem && failedItemIds.has(activeItem.id));
  const memoWordCount = countMemoWords(draftContent);
  const createdMemoTime = splitMemoTime(activeItem?.createdAt ?? activeItem?.updatedAt ?? formatMemoTime(new Date()));
  const updatedMemoTime = splitMemoTime(draftUpdatedAt ?? activeItem?.updatedAt ?? formatMemoTime(new Date()));

  const panelStyle = useMemo<CSSProperties>(() => ({
    top: position.top,
    left: position.left,
    width: panelSize.width,
    height: panelSize.height,
    minWidth: config.size.minWidth,
    minHeight: config.size.minHeight,
    "--memo-sidebar-width": `${config.size.sidebarWidth}px`,
  }) as CSSProperties, [config.size.minHeight, config.size.minWidth, config.size.sidebarWidth, panelSize.height, panelSize.width, position.left, position.top]);

  const clampPanelSize = useCallback((nextSize: MemoPanelSize, nextPosition = position) => {
    if (typeof window === "undefined") return nextSize;

    const maxWidth = Math.max(config.size.minWidth, window.innerWidth - nextPosition.left + config.size.visibleWidthWhenOutOfView);
    const maxHeight = Math.max(config.size.minHeight, window.innerHeight - nextPosition.top - config.size.viewportMargin);
    return {
      width: Math.min(Math.max(nextSize.width, config.size.minWidth), maxWidth),
      height: Math.min(Math.max(nextSize.height, config.size.minHeight), maxHeight),
    };
  }, [config.size.minHeight, config.size.minWidth, config.size.viewportMargin, config.size.visibleWidthWhenOutOfView, position]);

  const clampPosition = useCallback((nextPosition: MemoPanelPosition) => {
    if (typeof window === "undefined") return nextPosition;

    const panelRect = panelRef.current?.getBoundingClientRect();
    const panelWidth = panelRect?.width ?? panelSize.width;
    const minLeft = config.size.visibleWidthWhenOutOfView - panelWidth;
    const maxLeft = window.innerWidth - config.size.visibleWidthWhenOutOfView;
    const maxTop = window.innerHeight - config.size.visibleHeightWhenOutOfView;

    return {
      top: Math.min(Math.max(nextPosition.top, config.size.viewportMargin), maxTop),
      left: Math.min(Math.max(nextPosition.left, minLeft), maxLeft),
    };
  }, [config.size.viewportMargin, config.size.visibleHeightWhenOutOfView, config.size.visibleWidthWhenOutOfView, panelSize.width]);

  const setActiveMemo = useCallback((item: EditorMemoItem | null, fallbackScope: EditorMemoScope = defaultScope, fallbackFolderId?: string | null) => {
    const nextDraft = syncActiveMemoDraft(item);
    const nextScope = resolveMemoScope(nextDraft.activeScope ?? fallbackScope, enabledScopes, defaultScope);
    const nextFolderId = nextDraft.activeScope && nextDraft.activeScope !== nextScope
      ? null
      : nextDraft.activeFolderId ?? fallbackFolderId ?? null;

    setActiveItemId(nextDraft.activeItemId);
    setActiveFolderId(nextFolderId);
    setStoredActiveScope(nextScope);
    setDraftTitle(nextDraft.draftTitle);
    setDraftContent(nextDraft.draftContent);
    setDraftUpdatedAt(item?.updatedAt ?? null);
    if (item) {
      draftRef.current = {
        title: item.title,
        content: item.content,
      };
    }
  }, [defaultScope, enabledScopes]);

  const clearAutoSaveTimer = useCallback(() => {
    if (!autoSaveTimerRef.current) return;
    window.clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = null;
  }, []);

  const queueAutoSave = useCallback(() => {
    clearAutoSaveTimer();
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      autoSaveRunnerRef.current();
    }, config.autoSaveDelayMs);
  }, [clearAutoSaveTimer, config.autoSaveDelayMs]);

  const updateActiveDraft = useCallback((nextDraft: { title?: string; content?: string }) => {
    if (!activeItem || activeItem.apiId === null) return;

    const nextTitle = nextDraft.title ?? draftRef.current.title;
    const nextContent = nextDraft.content ?? draftRef.current.content;
    const nextUpdatedAt = formatMemoTime(new Date());
    const nextVersion = draftVersionRef.current + 1;

    draftVersionRef.current = nextVersion;
    draftRef.current = {
      title: nextTitle,
      content: nextContent,
    };
    pendingDraftByItemIdRef.current.set(activeItem.id, {
      itemId: activeItem.id,
      apiId: activeItem.apiId,
      title: nextTitle,
      content: nextContent,
      version: nextVersion,
    });

    setDraftTitle(nextTitle);
    setDraftContent(nextContent);
    setDraftUpdatedAt(nextUpdatedAt);
    setFailedItemIds((prev) => {
      if (!prev.has(activeItem.id)) return prev;
      const next = new Set(prev);
      next.delete(activeItem.id);
      return next;
    });
    setSavingItemIds((prev) => {
      if (prev.has(activeItem.id)) return prev;
      return new Set(prev).add(activeItem.id);
    });
    setItems((prev) =>
      prev.map((item) =>
        item.id === activeItem.id
          ? {
              ...item,
              title: nextTitle.trim() || config.defaultMemoTitle,
              content: nextContent,
              updatedAt: nextUpdatedAt,
            }
          : item,
      ),
    );
    queueAutoSave();
  }, [activeItem, config.defaultMemoTitle, queueAutoSave]);

  const loadMemoPanelData = useCallback(async (preferredItemId: string | null = activeItemIdRef.current) => {
    const requestId = loadRequestIdRef.current + 1;
    loadRequestIdRef.current = requestId;
    setLoading(true);
    setLoadFailed(false);

    try {
      const scopeDataList = await Promise.all(
        enabledScopes.map(async (scope) => {
          const [foldersResponse, itemsResponse] = await Promise.all([
            fetchMemoFolders({ scope: toApiMemoScope(scope), novelId: memoScopeNovelId(scope, workId) }),
            fetchMemos({
              scope: toApiMemoScope(scope),
              novelId: memoScopeNovelId(scope, workId),
              pageSize: config.pageSize,
            }),
          ]);
          return mapMemoScopeData(scope, foldersResponse.data, itemsResponse.data.items);
        }),
      );

      if (loadRequestIdRef.current !== requestId) return;

      const nextFolders = scopeDataList.flatMap((scopeData) => scopeData.folders);
      const nextItems = scopeDataList.flatMap((scopeData) => scopeData.items);
      const nextActiveItem = chooseMemoItem(nextItems, preferredItemId);

      setFolders(nextFolders);
      setItems(nextItems);
      pendingDraftByItemIdRef.current.clear();
      setFailedItemIds(new Set());
      setActiveMemo(nextActiveItem, nextActiveItem?.scope ?? defaultScope);
      setSelectedItemIds(new Set());
      setRenamingMemoDraft(null);
      setRenamingFolderDraft(null);
      setPendingFolderDraft(null);
    } catch {
      if (loadRequestIdRef.current !== requestId) return;
      setLoadFailed(true);
      appMessage.error(config.statusText.loadFailed);
    } finally {
      if (loadRequestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }, [config, defaultScope, enabledScopes, setActiveMemo, workId]);

  const syncMemoDraft = useCallback(async (snapshot: MemoDraftSnapshot) => {
    if (syncingItemIdsRef.current.has(snapshot.itemId)) return;

    syncingItemIdsRef.current.add(snapshot.itemId);
    setSavingItemIds((prev) => new Set(prev).add(snapshot.itemId));

    try {
      const title = snapshot.title.trim() || config.defaultMemoTitle;
      const response = await updateMemo(snapshot.apiId, { title, content: snapshot.content });
      const updatedItem = mapMemoItem(
        response.data,
        new Set(latestFoldersRef.current.map((folder) => folder.id)),
      );
      const latestPendingDraft = pendingDraftByItemIdRef.current.get(snapshot.itemId);
      const canReconcileResponse = Boolean(latestPendingDraft && latestPendingDraft.version === snapshot.version);

      if (canReconcileResponse) {
        pendingDraftByItemIdRef.current.delete(snapshot.itemId);
      }

      setFailedItemIds((prev) => {
        if (!prev.has(snapshot.itemId)) return prev;
        const next = new Set(prev);
        next.delete(snapshot.itemId);
        return next;
      });
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== snapshot.itemId || !canReconcileResponse) return item;
          return {
            ...updatedItem,
            folderId: item.folderId,
          };
        }),
      );

      if (canReconcileResponse && activeItemIdRef.current === snapshot.itemId) {
        draftRef.current = {
          title: updatedItem.title,
          content: updatedItem.content,
        };
        setDraftTitle(updatedItem.title);
        setDraftContent(updatedItem.content);
        setDraftUpdatedAt(updatedItem.updatedAt);
      }
    } catch {
      const latestPendingDraft = pendingDraftByItemIdRef.current.get(snapshot.itemId);
      if (latestPendingDraft?.version === snapshot.version) {
        setFailedItemIds((prev) => new Set(prev).add(snapshot.itemId));
        appMessage.error(config.statusText.saveFailed);
      }
    } finally {
      syncingItemIdsRef.current.delete(snapshot.itemId);
      const latestPendingDraft = pendingDraftByItemIdRef.current.get(snapshot.itemId);
      if (latestPendingDraft && latestPendingDraft.version > snapshot.version) {
        queueAutoSave();
        return;
      }

      setSavingItemIds((prev) => {
        const next = new Set(prev);
        next.delete(snapshot.itemId);
        return next;
      });
    }
  }, [config.defaultMemoTitle, config.statusText.saveFailed, queueAutoSave]);

  const commitActiveDraft = useCallback(async () => {
    clearAutoSaveTimer();
    const activeItemId = activeItemIdRef.current;
    const snapshots = Array.from(pendingDraftByItemIdRef.current.values()).sort((left, right) => {
      if (left.itemId === activeItemId) return -1;
      if (right.itemId === activeItemId) return 1;
      return 0;
    });
    if (!snapshots.length) return;
    await Promise.all(snapshots.map((snapshot) => syncMemoDraft(snapshot)));
  }, [clearAutoSaveTimer, syncMemoDraft]);

  useEffect(() => {
    autoSaveRunnerRef.current = () => {
      const snapshots = Array.from(pendingDraftByItemIdRef.current.values());
      snapshots.forEach((snapshot) => {
        void syncMemoDraft(snapshot);
      });
    };
  }, [syncMemoDraft]);

  useEffect(() => {
    return () => {
      clearAutoSaveTimer();
      autoSaveRunnerRef.current();
    };
  }, [clearAutoSaveTimer]);

  const validateFolderName = useCallback((name: string, scope: EditorMemoScope, excludedFolderId?: string) => {
    const normalizedName = name.trim();
    if (!normalizedName) return config.folderName.emptyError;

    const hasDuplicate = folders.some(
      (folder) =>
        folder.scope === scope &&
        folder.id !== excludedFolderId &&
        folder.name.trim().toLowerCase() === normalizedName.toLowerCase(),
    );
    return hasDuplicate ? config.folderName.duplicateError : "";
  }, [config.folderName.duplicateError, config.folderName.emptyError, folders]);

  const validateMemoTitle = useCallback((title: string) => {
    return title.trim() ? "" : config.memoTitle.emptyError;
  }, [config.memoTitle.emptyError]);

  useEffect(() => {
    const handleResize = () => {
      setPanelSize((currentSize) => clampPanelSize(currentSize));
      setPosition((currentPosition) => clampPosition(currentPosition));
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [clampPanelSize, clampPosition]);

  useEffect(() => {
    if (!open) {
      clearAutoSaveTimer();
      autoSaveRunnerRef.current();
      return;
    }

    const timer = window.setTimeout(() => {
      void loadMemoPanelData(null);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [clearAutoSaveTimer, loadMemoPanelData, open]);

  const handleHeaderPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("button,input,textarea,select,[role='button']")) return;

    event.preventDefault();
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTop: position.top,
      startLeft: position.left,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const dragState = dragStateRef.current;
      if (!dragState || dragState.pointerId !== moveEvent.pointerId) return;

      const nextPosition = clampPosition({
        top: dragState.startTop + moveEvent.clientY - dragState.startY,
        left: dragState.startLeft + moveEvent.clientX - dragState.startX,
      });
      setPosition(nextPosition);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      const dragState = dragStateRef.current;
      if (!dragState || dragState.pointerId !== upEvent.pointerId) return;
      dragStateRef.current = null;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const handleResizePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    resizeStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: panelSize.width,
      startHeight: panelSize.height,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const resizeState = resizeStateRef.current;
      if (!resizeState || resizeState.pointerId !== moveEvent.pointerId) return;

      setPanelSize(clampPanelSize({
        width: resizeState.startWidth + moveEvent.clientX - resizeState.startX,
        height: resizeState.startHeight + moveEvent.clientY - resizeState.startY,
      }));
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      const resizeState = resizeStateRef.current;
      if (!resizeState || resizeState.pointerId !== upEvent.pointerId) return;
      resizeStateRef.current = null;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const handleSelectItem = (item: EditorMemoItem) => {
    void commitActiveDraft();
    setRenamingMemoDraft(null);
    setActiveMemo(item);
  };

  const handleToggleScope = (scope: EditorMemoScope) => {
    if (!enabledScopes.includes(scope)) return;

    setStoredActiveScope(scope);
    setActiveFolderId(null);
    setExpandedScopes((prev) => ({
      ...prev,
      [scope]: !prev[scope],
    }));
  };

  const handleToggleSelectedItem = (itemId: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const handleCreateFolder = () => {
    void commitActiveDraft();
    const scope = resolveMemoScope(activeFolder?.scope ?? activeScope, enabledScopes, defaultScope);
    setPendingFolderDraft({
      scope,
      name: "",
      error: "",
    });
    setRenamingFolderDraft(null);
    setRenamingMemoDraft(null);
    setExpandedScopes((prev) => ({ ...prev, [scope]: true }));
  };

  const handleConfirmCreateFolder = async () => {
    if (!pendingFolderDraft) return;

    const name = pendingFolderDraft.name.trim();
    const error = validateFolderName(name, pendingFolderDraft.scope);
    if (error) {
      setPendingFolderDraft((prev) => (prev ? { ...prev, error } : prev));
      return;
    }

    const scope = pendingFolderDraft.scope;

    try {
      const response = await createMemoFolder({
        scope: toApiMemoScope(scope),
        novelId: memoScopeNovelId(scope, workId),
        parentId: null,
        name,
      });
      const folder = mapMemoFolder(response.data);

      setFolders((prev) => [...prev, folder]);
      setActiveFolderId(folder.id);
      setStoredActiveScope(folder.scope);
      setPendingFolderDraft(null);
      setExpandedScopes((prev) => ({ ...prev, [folder.scope]: true }));
    } catch {
      appMessage.error(config.statusText.folderCreateFailed);
    }
  };

  const handleStartRenameFolder = (folder: EditorMemoFolder) => {
    if (folder.apiId === null) return;

    void commitActiveDraft();
    setRenamingFolderDraft({
      folderId: folder.id,
      name: folder.name,
      error: "",
    });
    setPendingFolderDraft(null);
    setRenamingMemoDraft(null);
    setActiveFolderId(folder.id);
    setStoredActiveScope(folder.scope);
    setExpandedScopes((prev) => ({ ...prev, [folder.scope]: true }));
  };

  const handleConfirmRenameFolder = async () => {
    if (!renamingFolderDraft) return;

    const targetFolder = folders.find((folder) => folder.id === renamingFolderDraft.folderId);
    if (!targetFolder) {
      setRenamingFolderDraft(null);
      return;
    }

    const name = renamingFolderDraft.name.trim();
    const error = validateFolderName(name, targetFolder.scope, targetFolder.id);
    if (error) {
      setRenamingFolderDraft((prev) => (prev ? { ...prev, error } : prev));
      return;
    }

    if (targetFolder.apiId === null) {
      setRenamingFolderDraft(null);
      return;
    }

    try {
      const response = await updateMemoFolder(targetFolder.apiId, { name });
      const updatedFolder = mapMemoFolder(response.data);

      setFolders((prev) =>
        prev.map((folder) =>
          folder.id === targetFolder.id
            ? {
                ...folder,
                name: updatedFolder.name,
              }
            : folder,
        ),
      );
      setRenamingFolderDraft(null);
    } catch {
      appMessage.error(config.statusText.folderRenameFailed);
    }
  };

  const handleDeleteFolder = async (folder: EditorMemoFolder) => {
    if (folder.apiId === null || deletingFolderIds.has(folder.id)) return;

    void commitActiveDraft();
    setDeletingFolderIds((prev) => new Set(prev).add(folder.id));

    try {
      await deleteMemoFolder(folder.apiId);
      const fallbackFolderId = folder.parentId ?? null;

      setFolders((prev) =>
        prev
          .filter((currentFolder) => currentFolder.id !== folder.id)
          .map((currentFolder) =>
            currentFolder.parentId === folder.id
              ? {
                  ...currentFolder,
                  parentId: fallbackFolderId,
                  parentApiId: folder.parentApiId,
                }
              : currentFolder,
          ),
      );
      setItems((prev) =>
        prev.map((item) =>
          item.folderId === folder.id
            ? {
                ...item,
                folderId: fallbackFolderId,
                folderApiId: folder.parentApiId,
              }
            : item,
        ),
      );
      setActiveFolderId((currentFolderId) => (currentFolderId === folder.id ? fallbackFolderId : currentFolderId));
      setRenamingFolderDraft((prev) => (prev?.folderId === folder.id ? null : prev));
    } catch {
      appMessage.error(config.statusText.folderDeleteFailed);
    } finally {
      setDeletingFolderIds((prev) => {
        const next = new Set(prev);
        next.delete(folder.id);
        return next;
      });
    }
  };

  const handleCancelFolderNaming = () => {
    setPendingFolderDraft(null);
    setRenamingFolderDraft(null);
  };

  const handleCancelMemoRenaming = () => {
    setRenamingMemoDraft(null);
  };

  const handleStartRenameMemo = (item: EditorMemoItem) => {
    const currentTitle = item.id === activeItemId ? draftTitle.trim() || config.defaultMemoTitle : item.title;
    const currentContent = item.id === activeItemId ? draftContent : item.content;

    void commitActiveDraft();
    setRenamingMemoDraft({
      itemId: item.id,
      title: currentTitle,
      error: "",
    });
    setPendingFolderDraft(null);
    setRenamingFolderDraft(null);
    setActiveItemId(item.id);
    setActiveFolderId(item.folderId);
    setStoredActiveScope(item.scope);
    draftRef.current = {
      title: currentTitle,
      content: currentContent,
    };
    setDraftTitle(currentTitle);
    setDraftContent(currentContent);
  };

  const handleConfirmRenameMemo = async () => {
    if (!renamingMemoDraft) return;

    const title = renamingMemoDraft.title.trim();
    const error = validateMemoTitle(title);
    if (error) {
      setRenamingMemoDraft((prev) => (prev ? { ...prev, error } : prev));
      return;
    }

    const targetItem = items.find((item) => item.id === renamingMemoDraft.itemId);
    if (!targetItem || targetItem.apiId === null) {
      setRenamingMemoDraft(null);
      return;
    }

    if (targetItem.id === activeItemId) {
      updateActiveDraft({ title });
    } else {
      const nextUpdatedAt = formatMemoTime(new Date());
      const nextVersion = draftVersionRef.current + 1;
      draftVersionRef.current = nextVersion;
      pendingDraftByItemIdRef.current.set(targetItem.id, {
        itemId: targetItem.id,
        apiId: targetItem.apiId,
        title,
        content: targetItem.content,
        version: nextVersion,
      });
      setItems((prev) =>
        prev.map((item) =>
          item.id === targetItem.id
            ? {
                ...item,
                title,
                updatedAt: nextUpdatedAt,
              }
            : item,
        ),
      );
      queueAutoSave();
    }

    setRenamingMemoDraft(null);
  };

  const handleMemoTitleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void handleConfirmRenameMemo();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      handleCancelMemoRenaming();
    }
  };

  const handleFolderNameKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>, mode: "create" | "rename") => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (mode === "create") {
        void handleConfirmCreateFolder();
        return;
      }
      void handleConfirmRenameFolder();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      handleCancelFolderNaming();
    }
  };

  const handleCreateMemo = async () => {
    void commitActiveDraft();
    const targetScope = resolveMemoScope(activeFolder?.scope ?? activeScope, enabledScopes, defaultScope);
    const targetFolderId = activeFolder?.scope === targetScope ? activeFolder.apiId : null;

    const memoPayload = {
      scope: toApiMemoScope(targetScope),
      novelId: memoScopeNovelId(targetScope, workId),
      title: config.defaultMemoTitle,
      content: "",
      ...(targetFolderId === null ? {} : { folderId: targetFolderId }),
    };

    try {
      const response = await createMemo(memoPayload);
      const memo = mapMemoItem(response.data, new Set(folders.map((folder) => folder.id)));

      setItems((prev) => [...prev, memo]);
      setRenamingMemoDraft(null);
      setActiveMemo(memo, targetScope, activeFolder?.id ?? null);
      setExpandedScopes((prev) => ({ ...prev, [targetScope]: true }));
    } catch {
      appMessage.error(config.statusText.createFailed);
    }
  };

  const handleDeleteMemoItem = async (targetItem: EditorMemoItem) => {
    if (targetItem.apiId === null || deletingItemIds.has(targetItem.id)) return;

    setDeletingItemIds((prev) => new Set(prev).add(targetItem.id));

    try {
      await deleteMemo(targetItem.apiId);
      const nextItems = items.filter((item) => item.id !== targetItem.id);
      const nextItem = activeItemId === targetItem.id ? chooseMemoItem(nextItems, null) : activeItem;

      setItems(nextItems);
      pendingDraftByItemIdRef.current.delete(targetItem.id);
      setFailedItemIds((prev) => {
        if (!prev.has(targetItem.id)) return prev;
        const next = new Set(prev);
        next.delete(targetItem.id);
        return next;
      });
      setSelectedItemIds((prev) => {
        const next = new Set(prev);
        next.delete(targetItem.id);
        return next;
      });
      if (activeItemId === targetItem.id) {
        setActiveMemo(nextItem, targetItem.scope, targetItem.folderId);
      }
      setRenamingMemoDraft((prev) => (prev?.itemId === targetItem.id ? null : prev));
    } catch {
      appMessage.error(config.statusText.deleteFailed);
    } finally {
      setDeletingItemIds((prev) => {
        const next = new Set(prev);
        next.delete(targetItem.id);
        return next;
      });
    }
  };

  const handleBatchDelete = async () => {
    if (!selectedItemIds.size) return;

    const targetItems = items.filter((item) => selectedItemIds.has(item.id) && item.apiId !== null);
    if (!targetItems.length) return;

    setDeletingItemIds((prev) => {
      const next = new Set(prev);
      targetItems.forEach((item) => next.add(item.id));
      return next;
    });

    try {
      const results = await Promise.allSettled(
        targetItems.map(async (item) => {
          await deleteMemo(item.apiId as number);
          return item.id;
        }),
      );
      const deletedIds = new Set(
        results
          .filter((result): result is PromiseFulfilledResult<string> => result.status === "fulfilled")
          .map((result) => result.value),
      );
      const hasFailed = results.some((result) => result.status === "rejected");

      if (deletedIds.size) {
        const nextItems = items.filter((item) => !deletedIds.has(item.id));
        const nextActiveFallbackScope = resolveMemoScope(activeItem?.scope ?? activeScope, enabledScopes, defaultScope);
        setItems(nextItems);
        deletedIds.forEach((itemId) => pendingDraftByItemIdRef.current.delete(itemId));
        setFailedItemIds((prev) => new Set([...prev].filter((itemId) => !deletedIds.has(itemId))));
        setSelectedItemIds((prev) => new Set([...prev].filter((itemId) => !deletedIds.has(itemId))));

        if (activeItemId && deletedIds.has(activeItemId)) {
          setActiveMemo(chooseMemoItem(nextItems, null), nextActiveFallbackScope, activeFolderId);
        }
        setRenamingMemoDraft((prev) => (prev && deletedIds.has(prev.itemId) ? null : prev));
      }

      if (hasFailed) {
        appMessage.error(config.statusText.deleteFailed);
      }
    } finally {
      setDeletingItemIds((prev) => {
        const next = new Set(prev);
        targetItems.forEach((item) => next.delete(item.id));
        return next;
      });
    }
  };

  const renderMemoItem = (item: EditorMemoItem) => {
    const selected = selectedItemIds.has(item.id);
    const displayTitle = item.id === activeItemId
      ? draftTitle.trim() || config.defaultMemoTitle
      : item.title || config.defaultMemoTitle;
    const memoRenameDraft = renamingMemoDraft?.itemId === item.id ? renamingMemoDraft : null;

    if (memoRenameDraft) {
      return (
        <div
          key={item.id}
          className="rounded-xl border border-emerald-100 bg-white/90 px-2 py-2 shadow-sm dark:border-white/10 dark:bg-white/10"
        >
          <div className="flex items-center gap-1.5">
            <FileText className="size-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
            <Input
              value={memoRenameDraft.title}
              autoFocus
              maxLength={config.memoTitle.maxLength}
              placeholder={config.memoTitle.renamePlaceholder}
              className="h-7 min-w-0 flex-1 rounded-lg border-[#dbe8e2] bg-white px-2 text-xs shadow-none focus-visible:ring-1 focus-visible:ring-emerald-200 dark:bg-card"
              onChange={(event) =>
                setRenamingMemoDraft((prev) =>
                  prev ? { ...prev, title: event.target.value, error: "" } : prev,
                )
              }
              onKeyDown={handleMemoTitleKeyDown}
            />
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="size-7 shrink-0 rounded-lg text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
              aria-label={config.actions.confirmMemoTitle}
              onClick={() => void handleConfirmRenameMemo()}
            >
              <Check className="size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="size-7 shrink-0 rounded-lg text-[#94a3b8] hover:bg-slate-50 hover:text-[#475569]"
              aria-label={config.actions.cancelMemoTitle}
              onClick={handleCancelMemoRenaming}
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
          {memoRenameDraft.error ? (
            <p className="mt-1 pl-5 text-[11px] leading-4 text-rose-500">
              {memoRenameDraft.error}
            </p>
          ) : null}
        </div>
      );
    }

    return (
      <div
        key={item.id}
        className={cn(
          "group flex w-full items-start gap-1 rounded-xl transition-all duration-200 hover:bg-white/90 hover:shadow-sm dark:hover:bg-white/10",
          activeItemId === item.id && "bg-white shadow-sm ring-1 ring-emerald-100 dark:bg-white/10 dark:ring-white/10",
        )}
      >
        <button
          type="button"
          className={cn(
            "flex min-w-0 flex-1 items-start rounded-xl px-2 py-2 text-left",
            batchMode && "gap-2",
          )}
          onClick={() => {
            if (batchMode) {
              handleToggleSelectedItem(item.id);
              return;
            }
            handleSelectItem(item);
          }}
        >
          {batchMode ? (
            selected ? <CheckSquare className="mt-0.5 size-4 text-[#2563eb]" /> : <Square className="mt-0.5 size-4 text-[#94a3b8]" />
          ) : null}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-[#334155] dark:text-foreground">
              {displayTitle}
            </span>
          </span>
        </button>
        {!batchMode ? (
          <div className="mr-1 mt-1 flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              className="pointer-events-none grid size-6 place-items-center rounded-lg text-[#94a3b8] opacity-0 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-600 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 active:scale-[0.97] disabled:hidden"
              aria-label={config.actions.renameMemo}
              disabled={item.apiId === null || savingItemIds.has(item.id) || deletingItemIds.has(item.id)}
              onClick={() => handleStartRenameMemo(item)}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pointer-events-none grid size-6 place-items-center rounded-lg text-[#94a3b8] opacity-0 transition-all duration-200 hover:bg-rose-50 hover:text-rose-600 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 active:scale-[0.97] disabled:hidden"
              aria-label={config.actions.delete}
              disabled={item.apiId === null || deletingItemIds.has(item.id)}
              onClick={() => void handleDeleteMemoItem(item)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  const handleClose = () => {
    void commitActiveDraft();
    onOpenChange(false);
  };

  if (!open) return null;

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-label={config.title}
      aria-modal="false"
      className="fixed z-50 flex overflow-hidden rounded-[20px] border border-[#e5ebf3] bg-white text-[#1f2937] shadow-[0_26px_70px_rgba(15,23,42,0.18)] ring-1 ring-white/70 dark:border-white/10 dark:bg-card dark:text-foreground dark:ring-white/5"
      style={panelStyle}
    >
      <aside className="flex w-[var(--memo-sidebar-width)] shrink-0 flex-col border-r border-[#edf1f7] bg-[linear-gradient(180deg,#fff9ea_0%,#f8fafc_34%,#f7fbf8_100%)] dark:border-white/10 dark:bg-background/80">
        <header
          className="flex min-h-11 cursor-move items-center gap-2 border-b border-[#f1e6d0] bg-[#fff6df]/90 px-3 text-[#64748b] dark:border-white/10 dark:bg-[#f59e0b]/10"
          onPointerDown={handleHeaderPointerDown}
        >
          <GripHorizontal className="size-4 text-[#d6a94b]" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#334155] dark:text-foreground">
            {config.title}
          </span>
        </header>

        <div className="px-4 py-3">
          <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)_minmax(0,0.8fr)] gap-2 rounded-2xl border border-[#e8f1ec] bg-[#f8fcfa]/80 p-1.5 shadow-sm ring-1 ring-white/80 dark:border-white/10 dark:bg-white/5 dark:ring-white/5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 justify-start rounded-xl px-2.5 text-xs font-semibold text-[#d97706] shadow-none hover:bg-[#fff4da] hover:text-[#b45309]"
              disabled={loading || loadFailed}
              onClick={handleCreateFolder}
            >
              <FolderPlus className="size-3.5" />
              <span className="min-w-0 truncate">{config.actions.newFolder}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 justify-start rounded-xl px-2.5 text-xs font-semibold text-emerald-600 shadow-none hover:bg-emerald-50 hover:text-emerald-700"
              disabled={loading || loadFailed}
              onClick={() => void handleCreateMemo()}
            >
              <FilePlus2 className="size-3.5" />
              <span className="min-w-0 truncate">{config.actions.newMemo}</span>
            </Button>
            <button
              type="button"
              className={cn(
                "flex h-8 min-w-0 items-center justify-between gap-1 rounded-xl px-2.5 text-xs font-medium text-[#64748b] transition-all duration-200 hover:bg-white/90 hover:text-[#475569] active:scale-[0.97] dark:hover:bg-white/10",
                batchMode && "bg-[#eef6ff] text-[#2563eb] ring-1 ring-[#cfe2ff] dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-400/20",
              )}
              disabled={loading || loadFailed || deletingItemIds.size > 0}
              onClick={() => {
                setBatchMode((prev) => !prev);
                setSelectedItemIds(new Set());
              }}
            >
              <span className="min-w-0 truncate">{batchMode ? config.actions.exitBatch : config.actions.batch}</span>
              <span className="shrink-0 rounded-full bg-white/80 px-1.5 py-0.5 text-[11px] leading-none text-[#94a3b8] shadow-sm dark:bg-white/10">
                {selectedItemIds.size}
              </span>
            </button>
          </div>
        </div>

        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={config.searchPlaceholder}
              className="h-9 rounded-xl border-[#e5ebf3] bg-white/95 pl-9 text-sm shadow-sm placeholder:text-[#cbd5e1] dark:bg-card"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,0.35)_transparent]">
          {enabledScopes.map((scope) => {
            const scopeFolders = folders.filter((folder) => folder.scope === scope);
            const folderlessItems = visibleFolderlessItemsByScope.get(scope) ?? [];
            const scopeItemCount = scopeFolders.reduce(
              (total, folder) => total + (visibleItemsByFolder.get(folder.id)?.length ?? 0),
              folderlessItems.length,
            );

            return (
              <div key={scope} className="mb-2">
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-semibold text-[#334155] transition-all duration-200 hover:bg-white/80 dark:text-foreground dark:hover:bg-white/10",
                    activeScope === scope && activeFolderId === null && "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100 dark:bg-white/10",
                  )}
                  onClick={() => handleToggleScope(scope)}
                >
                  {expandedScopes[scope] ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                  <span className="min-w-0 flex-1 truncate">{config.sections[scope]}</span>
                  <span className="text-xs font-medium text-[#94a3b8]">
                    {scopeItemCount} {config.itemCountUnit}
                  </span>
                </button>

                {expandedScopes[scope] ? (
                  <div className="space-y-1 pl-1">
                    {pendingFolderDraft?.scope === scope ? (
                      <div className="rounded-xl border border-emerald-100 bg-white/90 px-2 py-2 shadow-sm dark:border-white/10 dark:bg-white/10">
                        <div className="flex items-center gap-1.5">
                          <FolderPlus className="size-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                          <Input
                            value={pendingFolderDraft.name}
                            autoFocus
                            maxLength={config.folderName.maxLength}
                            placeholder={config.folderName.createPlaceholder}
                            className="h-7 min-w-0 flex-1 rounded-lg border-[#dbe8e2] bg-white px-2 text-xs shadow-none focus-visible:ring-1 focus-visible:ring-emerald-200 dark:bg-card"
                            onChange={(event) =>
                              setPendingFolderDraft((prev) =>
                                prev ? { ...prev, name: event.target.value, error: "" } : prev,
                              )
                            }
                            onKeyDown={(event) => handleFolderNameKeyDown(event, "create")}
                          />
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            className="size-7 shrink-0 rounded-lg text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                            aria-label={config.actions.confirmFolderName}
                            onClick={() => void handleConfirmCreateFolder()}
                          >
                            <Check className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            className="size-7 shrink-0 rounded-lg text-[#94a3b8] hover:bg-slate-50 hover:text-[#475569]"
                            aria-label={config.actions.cancelFolderName}
                            onClick={handleCancelFolderNaming}
                          >
                            <X className="size-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                        {pendingFolderDraft.error ? (
                          <p className="mt-1 pl-5 text-[11px] leading-4 text-rose-500">
                            {pendingFolderDraft.error}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {folderlessItems.length ? (
                      <div className="space-y-1 px-1">
                        {folderlessItems.map(renderMemoItem)}
                      </div>
                    ) : null}

                    {scopeFolders.map((folder) => {
                      const folderItems = visibleItemsByFolder.get(folder.id) ?? [];
                      const folderRenameDraft = renamingFolderDraft?.folderId === folder.id ? renamingFolderDraft : null;
                      const isDeletingFolder = deletingFolderIds.has(folder.id);
                      return (
                        <div key={folder.id} className="rounded-xl px-1 py-1">
                          {folderRenameDraft ? (
                            <div className="rounded-xl border border-emerald-100 bg-white/90 px-2 py-2 shadow-sm dark:border-white/10 dark:bg-white/10">
                              <div className="flex items-center gap-1.5">
                                <Folder className="size-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                                <Input
                                  value={folderRenameDraft.name}
                                  autoFocus
                                  maxLength={config.folderName.maxLength}
                                  placeholder={config.folderName.renamePlaceholder}
                                  className="h-7 min-w-0 flex-1 rounded-lg border-[#dbe8e2] bg-white px-2 text-xs shadow-none focus-visible:ring-1 focus-visible:ring-emerald-200 dark:bg-card"
                                  onChange={(event) =>
                                    setRenamingFolderDraft((prev) =>
                                      prev ? { ...prev, name: event.target.value, error: "" } : prev,
                                    )
                                  }
                                  onKeyDown={(event) => handleFolderNameKeyDown(event, "rename")}
                                />
                                <Button
                                  type="button"
                                  size="icon-sm"
                                  variant="ghost"
                                  className="size-7 shrink-0 rounded-lg text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                                  aria-label={config.actions.confirmFolderName}
                                  onClick={() => void handleConfirmRenameFolder()}
                                >
                                  <Check className="size-3.5" aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon-sm"
                                  variant="ghost"
                                  className="size-7 shrink-0 rounded-lg text-[#94a3b8] hover:bg-slate-50 hover:text-[#475569]"
                                  aria-label={config.actions.cancelFolderName}
                                  onClick={handleCancelFolderNaming}
                                >
                                  <X className="size-3.5" aria-hidden="true" />
                                </Button>
                              </div>
                              {folderRenameDraft.error ? (
                                <p className="mt-1 pl-5 text-[11px] leading-4 text-rose-500">
                                  {folderRenameDraft.error}
                                </p>
                              ) : null}
                            </div>
                          ) : (
                            <div
                              className={cn(
                                "group flex w-full items-center gap-1 rounded-xl text-xs font-medium text-[#64748b] transition-all duration-200 hover:bg-white/90 dark:hover:bg-white/10",
                                activeFolderId === folder.id && "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-100 dark:bg-white/10",
                              )}
                            >
                              <button
                                type="button"
                                className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-1.5 text-left"
                                onClick={() => {
                                  setActiveFolderId(folder.id);
                                  setStoredActiveScope(folder.scope);
                                }}
                              >
                                <Folder className="size-3.5 shrink-0" aria-hidden="true" />
                                <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                                <span className="text-[#94a3b8]">{folderItems.length}</span>
                              </button>
                              <button
                                type="button"
                                className="pointer-events-none grid size-6 shrink-0 place-items-center rounded-lg text-[#94a3b8] opacity-0 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-600 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 active:scale-[0.97] disabled:hidden"
                                aria-label={config.actions.renameFolder}
                                disabled={folder.apiId === null || isDeletingFolder}
                                onClick={() => handleStartRenameFolder(folder)}
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="pointer-events-none mr-1 grid size-6 shrink-0 place-items-center rounded-lg text-[#94a3b8] opacity-0 transition-all duration-200 hover:bg-rose-50 hover:text-rose-600 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 active:scale-[0.97] disabled:hidden"
                                aria-label={config.actions.deleteFolder}
                                disabled={folder.apiId === null || isDeletingFolder}
                                onClick={() => void handleDeleteFolder(folder)}
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          )}

                          <div className="mt-1 space-y-1 pl-3">
                            {folderItems.length ? folderItems.map(renderMemoItem) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {batchMode ? (
          <div className="border-t border-[#edf1f7] p-3 dark:border-white/10">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="w-full rounded-xl"
              disabled={!selectedItemIds.size || deletingItemIds.size > 0}
              onClick={() => void handleBatchDelete()}
            >
              <Trash2 className="size-4" />
              {config.actions.batchDelete}
            </Button>
          </div>
        ) : null}
      </aside>

      <main className="flex min-w-0 flex-1 flex-col bg-white dark:bg-card">
        <header
          className="flex min-h-11 cursor-move items-center justify-between gap-3 border-b border-[#edf1f7] bg-[linear-gradient(180deg,#fffdf8_0%,#ffffff_100%)] px-4 dark:border-white/10 dark:bg-[#f59e0b]/10"
          onPointerDown={handleHeaderPointerDown}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#334155] dark:text-foreground">
              {activeMemoLocation}
            </p>
            <p className="text-xs text-[#94a3b8]">
              {activeItem
                ? isSavingActiveItem
                  ? config.statusText.saving
                  : hasActiveSaveFailed
                    ? config.statusText.saveFailed
                    : config.savedStatus
                : loadFailed
                  ? config.statusText.loadFailed
                  : loading
                    ? config.statusText.loading
                    : config.emptyDescription}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="rounded-full text-[#64748b] hover:bg-white hover:text-[#334155] dark:hover:bg-white/10"
              onClick={handleClose}
              aria-label={config.actions.close}
            >
              <X className="size-4" />
            </Button>
          </div>
        </header>

        {loadFailed ? (
          <div className="flex min-h-0 flex-1 items-center justify-center bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] px-8 py-10 text-center dark:bg-card">
            <div className="rounded-[24px] border border-rose-100 bg-white/90 px-8 py-7 shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:border-rose-400/20 dark:bg-white/5">
              <p className="text-base font-semibold text-[#334155] dark:text-foreground">
                {config.statusText.loadFailed}
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-5 rounded-full bg-emerald-500 px-5 text-white shadow-sm hover:bg-emerald-600"
                onClick={() => void loadMemoPanelData(activeItemIdRef.current)}
              >
                {config.statusText.retry}
              </Button>
            </div>
          </div>
        ) : loading && !items.length ? (
          <div className="flex min-h-0 flex-1 items-center justify-center bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] px-8 py-10 text-center dark:bg-card">
            <p className="rounded-full border border-emerald-100 bg-white/90 px-5 py-2 text-sm font-medium text-emerald-600 shadow-sm dark:border-emerald-400/20 dark:bg-white/5">
              {config.statusText.loading}
            </p>
          </div>
        ) : activeItem ? (
          <div className="flex min-h-0 flex-1 flex-col bg-white dark:bg-card">
            <div className="border-b border-[#f1f5f9] px-7 py-2 dark:border-white/10">
              <Input
                value={draftTitle}
                onChange={(event) => updateActiveDraft({ title: event.target.value })}
                placeholder={config.fields.titlePlaceholder}
                className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-xl font-bold leading-tight text-[#1f2937] shadow-none outline-none placeholder:text-[#cbd5e1] focus-visible:ring-0 md:text-xl dark:text-foreground"
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#9aa5b1]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  {config.metaLabels.createdAt} {createdMemoTime.date} {createdMemoTime.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  {config.metaLabels.updatedAt} {updatedMemoTime.date} {updatedMemoTime.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Type className="size-3.5" aria-hidden="true" />
                  {memoWordCount} {config.metaLabels.wordCount}
                </span>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4 pt-4">
              <Textarea
                value={draftContent}
                onChange={(event) => updateActiveDraft({ content: event.target.value })}
                placeholder={config.fields.contentPlaceholder}
                className="h-full min-h-full resize-none overflow-y-auto rounded-none border-0 bg-transparent px-0 py-0 text-base leading-8 text-[#334155] shadow-none outline-none placeholder:text-[#cbd5e1] focus-visible:ring-0 [scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,0.28)_transparent] dark:text-foreground"
              />
            </div>
          </div>
        ) : (
          <div className="relative min-h-0 flex-1 overflow-hidden bg-[linear-gradient(180deg,#ffffff_0%,#f7fbf9_100%)] px-8 py-10 text-center dark:bg-card">
            <div className="pointer-events-none absolute inset-x-10 top-10 h-40 rounded-full bg-emerald-100/35 blur-3xl dark:bg-emerald-400/10" aria-hidden="true" />
            <div className="relative mx-auto flex h-full max-w-3xl flex-col items-center justify-center">
              <div className="w-full rounded-[28px] border border-[#e8f1ec] bg-white/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)] ring-1 ring-white/90 backdrop-blur dark:border-white/10 dark:bg-white/5 dark:ring-white/5">
                <div className="rounded-[22px] border border-dashed border-emerald-100 bg-[linear-gradient(180deg,#f8fffb_0%,#f8fafc_100%)] px-8 py-12 dark:border-white/10 dark:bg-background/60">
                  <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-500 shadow-inner ring-1 ring-emerald-100 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20">
                    <FileText className="size-8" aria-hidden="true" />
                  </div>
                  <p className="mt-5 text-base font-semibold text-[#334155] dark:text-foreground">
                    {config.emptyTitle}
                  </p>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#94a3b8]">
                    {config.emptyDescription}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-full bg-emerald-500 px-5 text-white shadow-sm hover:bg-emerald-600"
                      disabled={loading || loadFailed}
                      onClick={() => void handleCreateMemo()}
                    >
                      <FilePlus2 className="size-4" aria-hidden="true" />
                      {config.actions.newMemo}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-full border-emerald-100 bg-white/90 px-5 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:border-emerald-400/20 dark:bg-white/5"
                      disabled={loading || loadFailed}
                      onClick={handleCreateFolder}
                    >
                      <FolderPlus className="size-4" aria-hidden="true" />
                      {config.actions.newFolder}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <button
        type="button"
        className="absolute bottom-1 right-1 z-10 size-5 cursor-nwse-resize rounded-br-[16px] text-[#cbd5e1] transition-all duration-200 hover:text-emerald-500 active:scale-[0.97]"
        aria-label={config.actions.resize}
        onPointerDown={handleResizePointerDown}
      >
        <span className="absolute bottom-1 right-1 block size-3 border-b-2 border-r-2 border-current" aria-hidden="true" />
        <span className="absolute bottom-1 right-1 block size-1.5 border-b-2 border-r-2 border-current" aria-hidden="true" />
      </button>
    </section>
  );
}