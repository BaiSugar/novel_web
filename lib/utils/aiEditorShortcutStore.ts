import {
  EDITOR_AI_QUICK_ACTION_LIMITS,
  EDITOR_AI_QUICK_ACTIONS,
  EDITOR_AI_QUICK_ACTION_DEFAULT_SETTINGS,
} from "@/lib/config/constants";
import type {
  EditorAiQuickActionId,
  EditorAiQuickActionPreferenceSetting,
  EditorAiQuickActionSetting,
  EditorAiQuickContextMode,
  EditorAiQuickPromptMode,
  EditorAiShortcutBinding,
  EditorAiShortcutConfig,
  EditorAiShortcutConfigRequest,
} from "@/types/workEditor";

export interface EditorAiShortcutConfigSource {
  version?: unknown;
  bindings?: unknown;
  actionSettings?: unknown;
  settings?: unknown;
  actions?: unknown;
  updatedAt?: unknown;
}

export type EditorAiShortcutKeyEvent = Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey"> & {
  isComposing?: boolean;
};

const MODIFIER_KEYS = new Set(["Alt", "AltGraph", "Control", "Meta", "Shift"]);
const PROMPT_MODES = new Set<EditorAiQuickPromptMode>(["default", "custom"]);
const CONTEXT_MODES = new Set<EditorAiQuickContextMode>(["auto", "cursorWindow", "fullChapter"]);
const NAMED_KEY_ALIASES: Record<string, string> = {
  " ": "Space",
  Esc: "Escape",
  Cmd: "Meta",
  Command: "Meta",
  Control: "Ctrl",
  Option: "Alt",
  Return: "Enter",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isEditorAiQuickActionId(value: unknown): value is EditorAiQuickActionId {
  return EDITOR_AI_QUICK_ACTIONS.some((action) => action.id === value);
}

function isEditorAiQuickPromptMode(value: unknown): value is EditorAiQuickPromptMode {
  return typeof value === "string" && PROMPT_MODES.has(value as EditorAiQuickPromptMode);
}

function isEditorAiQuickContextMode(value: unknown): value is EditorAiQuickContextMode {
  return typeof value === "string" && CONTEXT_MODES.has(value as EditorAiQuickContextMode);
}

function clampEditorAiContextLength(value: unknown, fallback: number) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(
    Math.max(Math.round(numeric), EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMin),
    EDITOR_AI_QUICK_ACTION_LIMITS.contextLengthMax,
  );
}

function clampEditorAiChapterFullTextCount(value: unknown, fallback: number) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(
    Math.max(Math.round(numeric), EDITOR_AI_QUICK_ACTION_LIMITS.chapterFullTextCountMin),
    EDITOR_AI_QUICK_ACTION_LIMITS.chapterFullTextCountMax,
  );
}

function normalizeEditorAiPromptTemplateId(value: unknown) {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
}

function normalizeEditorAiPromptCategoryId(value: unknown) {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
}

function normalizeEditorAiPromptCategoryName(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeEditorAiPromptTemplateLabel(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getDefaultEditorAiQuickActionSettings(): EditorAiQuickActionSetting[] {
  return EDITOR_AI_QUICK_ACTION_DEFAULT_SETTINGS.map((setting) => ({ ...setting }));
}

function resolveDefaultEditorAiQuickActionSetting(actionId: EditorAiQuickActionId) {
  return getDefaultEditorAiQuickActionSettings().find((setting) => setting.actionId === actionId) ?? null;
}

function normalizeEditorAiQuickActionSetting(setting: EditorAiQuickActionSetting): EditorAiQuickActionSetting {
  const defaults = resolveDefaultEditorAiQuickActionSetting(setting.actionId);
  const promptMode = isEditorAiQuickPromptMode(setting.promptMode) ? setting.promptMode : defaults?.promptMode ?? "default";

  return {
    actionId: setting.actionId,
    promptMode,
    promptCategoryId: promptMode === "custom" ? null : normalizeEditorAiPromptCategoryId(setting.promptCategoryId),
    promptCategoryName: promptMode === "custom" ? null : normalizeEditorAiPromptCategoryName(setting.promptCategoryName),
    promptTemplateId: promptMode === "custom" ? null : normalizeEditorAiPromptTemplateId(setting.promptTemplateId),
    promptTemplateLabel: promptMode === "custom" ? null : normalizeEditorAiPromptTemplateLabel(setting.promptTemplateLabel),
    customPrompt: setting.customPrompt.slice(0, EDITOR_AI_QUICK_ACTION_LIMITS.customPromptMaxLength),
    contextMode: isEditorAiQuickContextMode(setting.contextMode) ? setting.contextMode : defaults?.contextMode ?? "auto",
    contextBeforeMaxLength: clampEditorAiContextLength(setting.contextBeforeMaxLength, defaults?.contextBeforeMaxLength ?? EDITOR_AI_QUICK_ACTION_LIMITS.contextBeforeMaxLength),
    contextAfterMaxLength: clampEditorAiContextLength(setting.contextAfterMaxLength, defaults?.contextAfterMaxLength ?? EDITOR_AI_QUICK_ACTION_LIMITS.contextAfterMaxLength),
    chapterFullTextCount: clampEditorAiChapterFullTextCount(setting.chapterFullTextCount, defaults?.chapterFullTextCount ?? EDITOR_AI_QUICK_ACTION_LIMITS.chapterFullTextCount),
  };
}

function parseStoredActionSetting(value: unknown): EditorAiQuickActionSetting | null {
  if (!isRecord(value)) return null;
  if (!isEditorAiQuickActionId(value.actionId)) return null;

  const fallback = resolveDefaultEditorAiQuickActionSetting(value.actionId);
  if (!fallback) return null;

  return normalizeEditorAiQuickActionSetting({
    actionId: value.actionId,
    promptMode: isEditorAiQuickPromptMode(value.promptMode) ? value.promptMode : fallback.promptMode,
    promptCategoryId: normalizeEditorAiPromptCategoryId(value.promptCategoryId),
    promptCategoryName: normalizeEditorAiPromptCategoryName(value.promptCategoryName),
    promptTemplateId: normalizeEditorAiPromptTemplateId(value.promptTemplateId),
    promptTemplateLabel: normalizeEditorAiPromptTemplateLabel(value.promptTemplateLabel),
    customPrompt: typeof value.customPrompt === "string" ? value.customPrompt : fallback.customPrompt,
    contextMode: isEditorAiQuickContextMode(value.contextMode) ? value.contextMode : fallback.contextMode,
    contextBeforeMaxLength: clampEditorAiContextLength(value.contextBeforeMaxLength ?? value.contextBeforeLength, fallback.contextBeforeMaxLength),
    contextAfterMaxLength: clampEditorAiContextLength(value.contextAfterMaxLength ?? value.contextAfterLength, fallback.contextAfterMaxLength),
    chapterFullTextCount: clampEditorAiChapterFullTextCount(value.chapterFullTextCount, fallback.chapterFullTextCount),
  });
}

function normalizePrimaryKey(key: string) {
  const trimmed = key.trim();
  if (!trimmed) return "";
  const alias = NAMED_KEY_ALIASES[trimmed] ?? trimmed;
  if (alias.length === 1) return alias.toUpperCase();
  if (/^f\d{1,2}$/i.test(alias)) return alias.toUpperCase();
  return alias;
}

export function normalizeEditorAiShortcutKey(shortcutKey: string) {
  const parts = shortcutKey
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) return "";

  const modifierSet = new Set<string>();
  let primaryKey = "";

  parts.forEach((part) => {
    const normalized = normalizePrimaryKey(part);
    if (normalized === "Ctrl") modifierSet.add("Ctrl");
    else if (normalized === "Alt") modifierSet.add("Alt");
    else if (normalized === "Shift") modifierSet.add("Shift");
    else if (normalized === "Meta") modifierSet.add("Meta");
    else primaryKey = normalized;
  });

  if (!primaryKey) return "";
  return ["Ctrl", "Alt", "Shift", "Meta"]
    .filter((modifier) => modifierSet.has(modifier))
    .concat(primaryKey)
    .join("+");
}

export function getEditorAiShortcutKeyFromEvent(event: EditorAiShortcutKeyEvent) {
  if (event.isComposing || MODIFIER_KEYS.has(event.key)) return "";

  const primaryKey = normalizePrimaryKey(event.key);
  if (!primaryKey) return "";

  return [
    event.ctrlKey ? "Ctrl" : null,
    event.altKey ? "Alt" : null,
    event.shiftKey ? "Shift" : null,
    event.metaKey ? "Meta" : null,
    primaryKey,
  ].filter((part): part is string => Boolean(part)).join("+");
}

export function isEditorAiShortcutKeyValid(shortcutKey: string) {
  const normalized = normalizeEditorAiShortcutKey(shortcutKey);
  if (!normalized) return false;
  const parts = normalized.split("+");
  const primaryKey = parts.at(-1) ?? "";
  const hasModifier = parts.length > 1;
  const isFunctionKey = /^F\d{1,2}$/.test(primaryKey);
  return hasModifier || isFunctionKey;
}

export function formatEditorAiShortcutKey(shortcutKey: string) {
  return normalizeEditorAiShortcutKey(shortcutKey)
    .replace(/Ctrl/g, "Ctrl")
    .replace(/Alt/g, "Alt")
    .replace(/Shift/g, "Shift")
    .replace(/Meta/g, "⌘");
}

export function getDefaultEditorAiShortcutConfig(): EditorAiShortcutConfig {
  return {
    version: EDITOR_AI_QUICK_ACTION_LIMITS.shortcutConfigVersion,
    bindings: EDITOR_AI_QUICK_ACTIONS.map((action) => ({
      actionId: action.id,
      key: normalizeEditorAiShortcutKey(action.defaultKey),
      enabled: true,
    })),
    actionSettings: getDefaultEditorAiQuickActionSettings(),
    updatedAt: new Date().toISOString(),
  };
}

function normalizeBinding(binding: EditorAiShortcutBinding): EditorAiShortcutBinding {
  return {
    actionId: binding.actionId,
    key: normalizeEditorAiShortcutKey(binding.key).slice(0, EDITOR_AI_QUICK_ACTION_LIMITS.shortcutKeyMaxLength),
    enabled: binding.enabled,
  };
}

function parseStoredBinding(value: unknown): EditorAiShortcutBinding | null {
  if (!isRecord(value)) return null;
  if (!isEditorAiQuickActionId(value.actionId)) return null;
  if (typeof value.key !== "string") return null;

  return normalizeBinding({
    actionId: value.actionId,
    key: value.key,
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
  });
}

export function normalizeEditorAiShortcutConfig(config: EditorAiShortcutConfigSource | null): EditorAiShortcutConfig {
  const defaults = getDefaultEditorAiShortcutConfig();
  const storedBindings = Array.isArray(config?.bindings)
    ? config.bindings.map(parseStoredBinding).filter((binding): binding is EditorAiShortcutBinding => Boolean(binding))
    : [];
  const bindingByActionId = new Map(storedBindings.map((binding) => [binding.actionId, binding]));
  const storedSettingsSource = config?.actionSettings ?? config?.settings ?? config?.actions;
  const storedSettings = Array.isArray(storedSettingsSource)
    ? storedSettingsSource.map(parseStoredActionSetting).filter((setting): setting is EditorAiQuickActionSetting => Boolean(setting))
    : [];
  const settingByActionId = new Map(storedSettings.map((setting) => [setting.actionId, setting]));

  return {
    version: EDITOR_AI_QUICK_ACTION_LIMITS.shortcutConfigVersion,
    bindings: defaults.bindings.map((binding) => bindingByActionId.get(binding.actionId) ?? binding),
    actionSettings: defaults.actionSettings.map((setting) => settingByActionId.get(setting.actionId) ?? setting),
    updatedAt: config?.updatedAt === null || typeof config?.updatedAt === "string" ? config.updatedAt : defaults.updatedAt,
  };
}

function createEditorAiQuickActionPreferenceSetting(setting: EditorAiQuickActionSetting): EditorAiQuickActionPreferenceSetting {
  return {
    actionId: setting.actionId,
    contextMode: setting.contextMode,
    contextBeforeLength: setting.contextBeforeMaxLength,
    contextAfterLength: setting.contextAfterMaxLength,
    chapterFullTextCount: setting.chapterFullTextCount,
    promptMode: setting.promptMode,
    promptCategoryId: setting.promptCategoryId,
    promptCategoryName: setting.promptCategoryName,
    promptTemplateId: setting.promptTemplateId,
    promptTemplateLabel: setting.promptTemplateLabel,
    customPrompt: setting.customPrompt,
  };
}

export function mergeEditorAiShortcutConfig(
  baseConfig: EditorAiShortcutConfig,
  incomingConfig: EditorAiShortcutConfigSource | null,
): EditorAiShortcutConfig {
  const normalizedBase = normalizeEditorAiShortcutConfig(baseConfig);
  if (!incomingConfig) return normalizedBase;

  return normalizeEditorAiShortcutConfig({
    ...normalizedBase,
    ...incomingConfig,
    bindings: incomingConfig.bindings ?? normalizedBase.bindings,
    actionSettings: incomingConfig.actionSettings ?? incomingConfig.settings ?? incomingConfig.actions ?? normalizedBase.actionSettings,
    updatedAt: incomingConfig.updatedAt ?? normalizedBase.updatedAt,
  });
}

export function createEditorAiShortcutConfigRequest(config: EditorAiShortcutConfig): EditorAiShortcutConfigRequest {
  const normalized = normalizeEditorAiShortcutConfig(config);
  return {
    version: normalized.version,
    bindings: normalized.bindings,
    actionSettings: normalized.actionSettings.map(createEditorAiQuickActionPreferenceSetting),
  };
}

export function getEditorAiShortcutConflicts(bindings: EditorAiShortcutBinding[]) {
  const seen = new Map<string, EditorAiQuickActionId>();
  const conflicts = new Set<EditorAiQuickActionId>();

  bindings.forEach((binding) => {
    if (!binding.enabled) return;
    const key = normalizeEditorAiShortcutKey(binding.key);
    if (!key) return;
    const existingActionId = seen.get(key);
    if (existingActionId) {
      conflicts.add(existingActionId);
      conflicts.add(binding.actionId);
      return;
    }
    seen.set(key, binding.actionId);
  });

  return conflicts;
}

export function resolveEditorAiShortcutAction(
  event: EditorAiShortcutKeyEvent,
  bindings: EditorAiShortcutBinding[],
): EditorAiQuickActionId | null {
  const shortcutKey = getEditorAiShortcutKeyFromEvent(event);
  if (!shortcutKey) return null;

  const normalizedKey = normalizeEditorAiShortcutKey(shortcutKey);
  const matchedBinding = bindings.find((binding) => (
    binding.enabled && normalizeEditorAiShortcutKey(binding.key) === normalizedKey
  ));

  return matchedBinding?.actionId ?? null;
}