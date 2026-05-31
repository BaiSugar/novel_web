"use client";

import { Braces, Eye, Plus, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { PromptPreviewDialog } from "@/components/home/prompts/promptPreviewDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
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
import { Textarea } from "@/components/ui/textarea";
import { createPrompt, updatePrompt } from "@/lib/api/prompt";
import { appMessage } from "@/lib/utils/message";
import type { PresetOption, PresetOptionType, PromptCategory, PromptPrivacy, PromptTemplate } from "@/types/prompt";

const PRIVACY_OPTIONS: { label: string; description: string; value: PromptPrivacy }[] = [
  { label: "私有", description: "提示词仅供您个人使用，私密安全", value: "PRIVATE" },
  { label: "公开共享", description: "提示词通过审核后，其他用户可搜索并使用您的提示词", value: "SHARED" },
  { label: "授权访问", description: "提示词通过审核后，可指定用户访问，支持时效性分享链接", value: "AUTHORIZED" },
];

const FORM_LIMITS = {
  promptNameMaxLength: 255,
  descriptionMaxLength: 500,
  usageGuideMaxLength: 50,
  presetOptionMaxCount: 10,
};

const PRESET_OPTION_TYPES: { label: string; value: PresetOptionType }[] = [
  { label: "文本", value: "text" },
  { label: "选项", value: "select" },
];

const DIALOG_TEXT = {
  createTitle: "创建提示词",
  editTitle: "修改提示词",
  allCategorySubtitle: "创建一个新的提示词并选择所属分类",
  editSubtitle: "更新提示词内容、介绍和填写项设置。",
  lockedCategorySubtitle: (categoryName: string) => `将自动归入“${categoryName}”分类`,
  privateStatus: "仅自己可见",
  sharedStatus: "可共享使用",
  nameLabel: "提示词名称",
  nameHelp: "给提示词设置清晰名称，便于后续检索和复用。",
  namePlaceholder: "例如：黄金开篇爽点模板",
  privacyLabel: "可见范围",
  privacyHelp: "控制提示词保存后的访问范围。",
  categoryLabel: "所属分类",
  categoryHelp: "请选择该提示词归属的业务分类。",
  categoryPlaceholder: "请选择分类",
  lockedCategoryLabel: (categoryName: string) => `已锁定分类：${categoryName}`,
  contentLabel: "提示词内容",
  contentHelp: "需要用户填写的内容，用 {{填写项}} 标出来，例如 {{主角}}、{{字数}}。",
  contentHelpNoVars: "直接编写提示词内容，该分类支持纯文本，无需使用填写项标记。",
  contentPlaceholder: "例如：请根据以下设定生成小说开篇：\n世界观：{{世界观}}\n主角：{{主角}}\n字数：{{字数}}",
  contentPlaceholderNoVars: "例如：请使用古风玄幻风格，语言细腻优美，注重意境营造与情感表达。",
  descriptionLabel: "提示词介绍",
  descriptionHelp: "说明提示词用途、适用场景和核心效果。",
  descriptionPlaceholder: "例如：用于生成强冲突、强钩子的小说开篇提示词",
  usageGuideLabel: "使用方法",
  usageGuideHelp: "告诉使用者应该怎么填写这些内容。",
  usageGuidePlaceholder: "例如：填写世界观、主角类型和目标字数后直接生成正文",
  presetOptionsLabel: "填写项设置",
  presetOptionsHelp: "这里决定使用者实际要填写哪些内容。先在正文里写 {{主角}} 这类标记，再点击识别填写项即可。",
  syncDetectedVariablesAction: "识别填写项",
  configuredStatus: "已设置",
  pendingStatus: "待设置",
  detectedVariablesLabel: "正文里发现的填写项",
  noDetectedVariables: "正文中还没有发现填写项。可以在提示词内容里写 {{主角}}、{{世界观}}、{{字数}} 这类标记。",
  optionCardTitle: (index: number) => `填写项 ${index + 1}`,
  optionCardHelp: "设置使用者看到的名称、填写方式、提示语和默认内容。",
  optionMissingInContent: "正文里还没用到",
  optionLabelLabel: "填写项名称",
  optionTypeLabel: "填写类型",
  optionPlaceholderLabel: "填写提示",
  optionSelectValuesLabel: "可选项",
  optionDefaultValueLabel: "默认内容",
  optionSelectValuesHelp: "多个选项用逗号隔开，例如：落魄贵族, 流浪佣兵, 学院新生。",
  presetOptionKeyPlaceholder: "主角",
  presetOptionLabelPlaceholder: "主角类型",
  presetOptionPlaceholderPlaceholder: "请选择或输入主角类型",
  presetOptionValuesPlaceholder: "落魄贵族, 流浪佣兵, 学院新生, 隐居强者",
  presetOptionDefaultValuePlaceholder: "不填也可以",
  requiredLabel: "必填",
  missingNameError: "请输入提示词名称",
  missingContentError: "请输入提示词内容",
  missingCategoryError: "请选择分类",
  maxPresetOptionsError: `最多添加 ${FORM_LIMITS.presetOptionMaxCount} 个填写项`,
  incompletePresetOptionError: "请填写填写项名称",
  invalidVariableKeyError: "正文标记不能包含空格、逗号或括号，建议使用中文词语或英文单词",
  duplicateVariableKeyError: "填写项不能重复",
  invalidSelectOptionError: "选择题至少需要填写一个可选项",
  invalidSelectDefaultValueError: "默认内容必须是已有可选项之一",
  createSuccessMessage: "提示词创建成功",
  updateSuccessMessage: "提示词修改成功",
  createFailureMessage: "创建提示词失败，请稍后重试",
  updateFailureMessage: "修改提示词失败，请稍后重试",
  previewAction: "预览",
  defaultAuthor: "当前用户",
  defaultUpdatedAt: "刚刚",
  cancelAction: "取消",
  creatingAction: "创建中...",
  updatingAction: "修改中...",
  createSubmitAction: "保存提示词",
  updateSubmitAction: "保存修改",
};

interface CreatePromptDialogProps {
  categories: PromptCategory[];
  activeCategoryId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  editingPrompt?: PromptTemplate | null;
}

const INITIAL_FORM = {
  name: "",
  description: "",
  usageGuide: "",
  content: "",
  privacy: "PRIVATE" as PromptPrivacy,
};

type PromptFormState = typeof INITIAL_FORM;

function createPromptFormState(prompt?: PromptTemplate | null): PromptFormState {
  if (!prompt) return INITIAL_FORM;

  return {
    name: prompt.name,
    description: prompt.description ?? "",
    usageGuide: prompt.usageGuide ?? "",
    content: prompt.content ?? "",
    privacy: prompt.privacy,
  };
}

function clonePresetOptions(options?: PresetOption[]) {
  return (options ?? []).map((option) => ({
    ...option,
    options: option.options ? [...option.options] : undefined,
  }));
}

const FIELD_KEY_PATTERN = /^[^{}\s,，]+$/;
const MAX_TEXTAREA_VISIBLE_ROWS = 20;

function getTextareaRows(value: string, minRows: number) {
  return Math.min(MAX_TEXTAREA_VISIBLE_ROWS, Math.max(minRows, value.split("\n").length));
}

function createEmptyPresetOption(key = ""): PresetOption {
  return {
    key,
    label: key,
    type: "text",
    options: undefined,
    placeholder: "",
    required: false,
    defaultValue: "",
  };
}

function extractPromptVariables(content: string) {
  const matches = content.matchAll(/\{\{\s*([^{}\s,，]+)\s*\}\}/g);
  return Array.from(new Set(Array.from(matches, (match) => match[1])));
}

function toSelectOptions(value: string) {
  return value
    .split(",")
    .map((option) => option.trim())
    .filter(Boolean);
}

function normalizePresetOptions(options: PresetOption[]) {
  return options
    .map((option) => {
      const key = option.key.trim();
      const label = option.label.trim();
      const placeholder = option.placeholder?.trim() || null;
      const defaultValue = option.defaultValue?.trim() || null;
      const selectOptions = option.options?.map((value) => value.trim()).filter(Boolean);

      return {
        key,
        label,
        type: option.type,
        options: option.type === "select" && selectOptions?.length ? selectOptions : undefined,
        placeholder,
        required: option.required,
        defaultValue,
      } satisfies PresetOption;
    })
    .filter((option) => option.key && option.label);
}

export function CreatePromptDialog({
  categories,
  activeCategoryId,
  open,
  onOpenChange,
  onCreated,
  editingPrompt = null,
}: CreatePromptDialogProps) {
  const [form, setForm] = useState(() => createPromptFormState(editingPrompt));
  const [presetOptions, setPresetOptions] = useState<PresetOption[]>(() => clonePresetOptions(editingPrompt?.presetOptions));
  const [categoryId, setCategoryId] = useState<number>(() => editingPrompt?.categoryId ?? activeCategoryId);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const detectedVariables = useMemo(() => extractPromptVariables(form.content), [form.content]);
  const configuredKeys = useMemo(
    () => new Set(presetOptions.map((option) => option.key.trim()).filter(Boolean)),
    [presetOptions],
  );
  const missingVariableKeys = detectedVariables.filter((key) => !configuredKeys.has(key));
  const isAllCategory = activeCategoryId === 0;
  const categoryName = categories.find((c) => c.id === (isAllCategory ? categoryId : activeCategoryId))?.name ?? "";
  const isStyleOrRequirementCategory = categoryName === "写作风格" || categoryName === "写作要求";
  const isEditMode = Boolean(editingPrompt);
  const selectedPrivacyLabel = PRIVACY_OPTIONS.find((opt) => opt.value === form.privacy)?.label ?? "";
  const previewType = isAllCategory ? categoryName || DIALOG_TEXT.categoryPlaceholder : categoryName;
  const dialogTitle = isEditMode ? DIALOG_TEXT.editTitle : DIALOG_TEXT.createTitle;
  const dialogSubtitle = isEditMode
    ? DIALOG_TEXT.editSubtitle
    : isAllCategory
      ? DIALOG_TEXT.allCategorySubtitle
      : DIALOG_TEXT.lockedCategorySubtitle(categoryName);

  const reset = useCallback(() => {
    setForm(createPromptFormState(editingPrompt));
    setPresetOptions(clonePresetOptions(editingPrompt?.presetOptions));
    setPreviewOpen(false);
    setCategoryId(editingPrompt?.categoryId ?? (isAllCategory ? 0 : activeCategoryId));
    setSubmitting(false);
  }, [activeCategoryId, editingPrompt, isAllCategory]);

  useEffect(() => {
    if (!open) return;

    reset();
  }, [open, reset]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPreviewOpen(false);
    }
    onOpenChange(nextOpen);
  };

  const updatePresetOption = (index: number, updater: (option: PresetOption) => PresetOption) => {
    setPresetOptions((prev) => prev.map((option, currentIndex) => (currentIndex === index ? updater(option) : option)));
  };

  const addPresetOption = (key = "") => {
    setPresetOptions((prev) => {
      if (prev.length >= FORM_LIMITS.presetOptionMaxCount) {
        appMessage.error(DIALOG_TEXT.maxPresetOptionsError);
        return prev;
      }

      if (key && prev.some((option) => option.key.trim() === key)) {
        return prev;
      }

      return [...prev, createEmptyPresetOption(key)];
    });
  };

  const syncDetectedVariables = () => {
    setPresetOptions((prev) => {
      if (prev.length >= FORM_LIMITS.presetOptionMaxCount || missingVariableKeys.length === 0) {
        return prev;
      }

      const remainingSlots = FORM_LIMITS.presetOptionMaxCount - prev.length;
      return [
        ...prev,
        ...missingVariableKeys.slice(0, remainingSlots).map((key) => createEmptyPresetOption(key)),
      ];
    });
  };

  const removePresetOption = (index: number) => {
    setPresetOptions((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      appMessage.error(DIALOG_TEXT.missingNameError);
      return;
    }
    if (!form.content.trim()) {
      appMessage.error(DIALOG_TEXT.missingContentError);
      return;
    }
    if (isAllCategory && categoryId === 0) {
      appMessage.error(DIALOG_TEXT.missingCategoryError);
      return;
    }

    const normalizedPresetOptions = normalizePresetOptions(presetOptions);
    const filledPresetOptions = presetOptions.filter((option) => option.key.trim() || option.label.trim());
    const hasIncompletePresetOption = normalizedPresetOptions.length !== filledPresetOptions.length;
    const normalizedKeys = normalizedPresetOptions.map((option) => option.key);
    const hasInvalidVariableKey = normalizedKeys.some((key) => !FIELD_KEY_PATTERN.test(key));
    const hasDuplicateVariableKey = new Set(normalizedKeys).size !== normalizedKeys.length;

    const hasInvalidSelectOption = normalizedPresetOptions.some(
      (option) => option.type === "select" && (!option.options || option.options.length === 0),
    );
    const hasInvalidSelectDefaultValue = normalizedPresetOptions.some(
      (option) => option.type === "select"
        && option.defaultValue
        && option.options
        && !option.options.includes(option.defaultValue),
    );

    if (hasIncompletePresetOption) {
      appMessage.error(DIALOG_TEXT.incompletePresetOptionError);
      return;
    }

    if (hasInvalidVariableKey) {
      appMessage.error(DIALOG_TEXT.invalidVariableKeyError);
      return;
    }

    if (hasDuplicateVariableKey) {
      appMessage.error(DIALOG_TEXT.duplicateVariableKeyError);
      return;
    }

    if (hasInvalidSelectOption) {
      appMessage.error(DIALOG_TEXT.invalidSelectOptionError);
      return;
    }

    if (hasInvalidSelectDefaultValue) {
      appMessage.error(DIALOG_TEXT.invalidSelectDefaultValueError);
      return;
    }

    setSubmitting(true);
    const selectedCategoryId = isAllCategory ? categoryId : activeCategoryId;
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      usageGuide: form.usageGuide.trim() || undefined,
      content: form.content.trim(),
      categoryId: selectedCategoryId,
      presetOptions: normalizedPresetOptions.length ? normalizedPresetOptions : undefined,
      privacy: form.privacy,
    };

    try {
      if (editingPrompt) {
        await updatePrompt(editingPrompt.id, payload);
        appMessage.success(DIALOG_TEXT.updateSuccessMessage);
      } else {
        await createPrompt(payload);
        appMessage.success(DIALOG_TEXT.createSuccessMessage);
      }
      onOpenChange(false);
      onCreated();
    } catch {
      appMessage.error(editingPrompt ? DIALOG_TEXT.updateFailureMessage : DIALOG_TEXT.createFailureMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="grid max-h-[94dvh] w-[calc(100vw-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-[24px] border border-emerald-100/80 bg-[#f6fffb] p-0 shadow-[0_20px_60px_rgba(45,120,98,0.18)] dark:border-white/10 dark:bg-card sm:!max-w-[1040px] sm:rounded-[24px]">
        <div className="flex items-start justify-between gap-4 border-b border-emerald-100/80 bg-white/80 px-6 py-4 dark:border-white/10 dark:bg-card/80 sm:px-8">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm dark:bg-emerald-500">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold tracking-tight text-[#1f2937] dark:text-foreground">
                {dialogTitle}
              </DialogTitle>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                {dialogSubtitle}
              </p>
            </div>
          </div>
          <div className="mr-10 rounded-md border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            {form.privacy === "PRIVATE" ? DIALOG_TEXT.privateStatus : DIALOG_TEXT.sharedStatus}
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto bg-[#eef8f6] px-6 py-5 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] dark:bg-background/30 sm:px-8 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent">
          <div className="space-y-5 rounded-[20px] border border-emerald-100/80 bg-white p-5 shadow-[0_8px_22px_rgba(45,120,98,0.08)] dark:border-white/10 dark:bg-card/80 sm:p-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                <span className="h-4 w-1 rounded-full bg-emerald-500" />
                {DIALOG_TEXT.nameLabel}
                <span className="text-rose-500">*</span>
              </Label>
              <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.nameHelp}</p>
              <div className="relative">
                <Input
                  id="name"
                  maxLength={FORM_LIMITS.promptNameMaxLength}
                  placeholder={DIALOG_TEXT.namePlaceholder}
                  className="h-11 rounded-lg border-emerald-100 bg-white pr-14 text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                  {form.name.length}/{FORM_LIMITS.promptNameMaxLength}
                </span>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_16rem]">
              {isAllCategory ? (
                <div className="space-y-2">
                  <Label htmlFor="category" className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                    <span className="h-4 w-1 rounded-full bg-emerald-500" />
                    {DIALOG_TEXT.categoryLabel}
                    <span className="text-rose-500">*</span>
                  </Label>
                  <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.categoryHelp}</p>
                  <Select
                    value={categoryId === 0 ? "" : String(categoryId)}
                    onValueChange={(v) => setCategoryId(Number(v))}
                  >
                    <SelectTrigger
                      id="category"
                      className="!h-11 !w-full rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 hover:border-emerald-200 focus:border-emerald-300 dark:border-white/10 dark:bg-white/5"
                    >
                      <SelectValue placeholder={DIALOG_TEXT.categoryPlaceholder} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories
                        .filter((c) => c.id !== 0)
                        .map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                    <span className="h-4 w-1 rounded-full bg-emerald-500" />
                    {DIALOG_TEXT.categoryLabel}
                  </Label>
                  <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.categoryHelp}</p>
                  <div className="flex h-11 items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/70 px-4 text-sm text-emerald-700 shadow-sm dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
                    {DIALOG_TEXT.lockedCategoryLabel(categoryName)}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="privacy" className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                  <span className="h-4 w-1 rounded-full bg-emerald-500" />
                  {DIALOG_TEXT.privacyLabel}
                </Label>
                <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.privacyHelp}</p>
                <Select
                  value={form.privacy}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, privacy: v as PromptPrivacy }))}
                >
                  <SelectTrigger
                    id="privacy"
                    className="!h-11 !w-full rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 hover:border-emerald-200 focus:border-emerald-300 dark:border-white/10 dark:bg-white/5"
                  >
                    <SelectValue>{selectedPrivacyLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="w-[var(--radix-select-trigger-width)] rounded-xl border border-emerald-100 bg-white p-1 shadow-[0_12px_28px_rgba(45,120,98,0.14)] dark:border-white/10 dark:bg-card">
                    {PRIVACY_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        textValue={opt.label}
                        className="rounded-lg py-2.5 pl-3 pr-8 focus:bg-emerald-50 focus:text-slate-900 dark:focus:bg-emerald-500/10 dark:focus:text-foreground"
                      >
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold text-slate-800 dark:text-foreground">{opt.label}</div>
                          <div className="text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                            {opt.description}
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="content" className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                <span className="h-4 w-1 rounded-full bg-emerald-500" />
                {DIALOG_TEXT.contentLabel}
                <span className="text-rose-500">*</span>
              </Label>
              <p className="text-xs text-slate-500 dark:text-muted-foreground">
                {isStyleOrRequirementCategory ? DIALOG_TEXT.contentHelpNoVars : DIALOG_TEXT.contentHelp}
              </p>
              <div className="relative">
                <Textarea
                  id="content"
                  placeholder={isStyleOrRequirementCategory ? DIALOG_TEXT.contentPlaceholderNoVars : DIALOG_TEXT.contentPlaceholder}
                  rows={getTextareaRows(form.content, 9)}
                  className="max-h-[30rem] min-h-56 resize-none overflow-y-auto rounded-lg border-emerald-100 bg-white pb-8 text-sm leading-6 shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] dark:border-white/10 dark:bg-white/5 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent"
                  value={form.content}
                  onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                />
                <span className="pointer-events-none absolute bottom-3 right-3 text-xs text-slate-400">
                  {form.content.length}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="desc" className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                <span className="h-4 w-1 rounded-full bg-amber-500" />
                {DIALOG_TEXT.descriptionLabel}
              </Label>
              <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.descriptionHelp}</p>
              <div className="relative">
                <Textarea
                  id="desc"
                  maxLength={FORM_LIMITS.descriptionMaxLength}
                  placeholder={DIALOG_TEXT.descriptionPlaceholder}
                  rows={getTextareaRows(form.description, 3)}
                  className="max-h-[30rem] min-h-24 resize-none overflow-y-auto rounded-lg border-emerald-100 bg-white pr-14 text-sm leading-6 shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] hover:[scrollbar-color:rgba(16,185,129,0.38)_transparent] dark:border-white/10 dark:bg-white/5 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-emerald-300/25 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400/40 [&::-webkit-scrollbar-track]:bg-transparent"
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
                <span className="pointer-events-none absolute bottom-3 right-3 text-xs text-slate-400">
                  {form.description.length}/{FORM_LIMITS.descriptionMaxLength}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="usageGuide" className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                <span className="h-4 w-1 rounded-full bg-amber-500" />
                {DIALOG_TEXT.usageGuideLabel}
              </Label>
              <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.usageGuideHelp}</p>
              <div className="relative">
                <Input
                  id="usageGuide"
                  maxLength={FORM_LIMITS.usageGuideMaxLength}
                  placeholder={DIALOG_TEXT.usageGuidePlaceholder}
                  className="h-11 rounded-lg border-emerald-100 bg-white pr-14 text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                  value={form.usageGuide}
                  onChange={(e) => setForm((prev) => ({ ...prev, usageGuide: e.target.value }))}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                  {form.usageGuide.length}/{FORM_LIMITS.usageGuideMaxLength}
                </span>
              </div>
            </div>

            {!isStyleOrRequirementCategory && (
            <div className="space-y-4 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-1">
                  <Label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                    <span className="h-4 w-1 rounded-full bg-emerald-500" />
                    {DIALOG_TEXT.presetOptionsLabel}
                  </Label>
                  <p className="max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                    {DIALOG_TEXT.presetOptionsHelp}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-md border-emerald-100 bg-white px-3 text-xs text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/20 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                    onClick={syncDetectedVariables}
                    disabled={missingVariableKeys.length === 0}
                  >
                    <Braces className="mr-1 size-3.5" />
                    {DIALOG_TEXT.syncDetectedVariablesAction}
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-white/80 p-3 dark:border-white/10 dark:bg-card/60">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-700 dark:text-foreground">
                    {DIALOG_TEXT.detectedVariablesLabel}
                  </span>
                  <span className="text-xs text-slate-400">
                    {detectedVariables.length}/{FORM_LIMITS.presetOptionMaxCount}
                  </span>
                </div>
                {detectedVariables.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {detectedVariables.map((key) => {
                      const isConfigured = configuredKeys.has(key);

                      return (
                        <button
                          key={key}
                          type="button"
                          className={isConfigured
                            ? "rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 transition-all duration-200 active:scale-[0.97] dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                            : "rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 transition-all duration-200 hover:bg-amber-100 active:scale-[0.97] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                          }
                          onClick={() => addPresetOption(key)}
                        >
                          {`{{${key}}}`}{isConfigured ? ` · ${DIALOG_TEXT.configuredStatus}` : ` · ${DIALOG_TEXT.pendingStatus}`}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                    {DIALOG_TEXT.noDetectedVariables}
                  </p>
                )}
              </div>

              {presetOptions.length > 0 ? (
                <div className="space-y-3">
                  {presetOptions.map((option, index) => {
                    const key = option.key.trim();
                    const isMissingInContent = key.length > 0 && !detectedVariables.includes(key);

                    return (
                      <div key={index} className="overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-sm dark:border-white/10 dark:bg-card/80">
                        <div className="flex flex-col gap-3 border-b border-emerald-100/70 bg-gradient-to-r from-white to-emerald-50/70 px-4 py-3 dark:border-white/10 dark:from-card dark:to-emerald-500/10 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-800 dark:text-foreground">
                                {DIALOG_TEXT.optionCardTitle(index)}
                              </span>
                              {key ? (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600 dark:bg-white/10 dark:text-muted-foreground">
                                  {`{{${key}}}`}
                                </span>
                              ) : null}
                              {isMissingInContent ? (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                  {DIALOG_TEXT.optionMissingInContent}
                                </span>
                              ) : null}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-muted-foreground">
                              {DIALOG_TEXT.optionCardHelp}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
                            <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-100 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-600 transition-all duration-200 hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-white/5 dark:text-muted-foreground dark:hover:bg-emerald-500/10">
                              <Checkbox
                                checked={option.required}
                                onCheckedChange={(checked) => updatePresetOption(index, (prev) => ({
                                  ...prev,
                                  required: checked === true,
                                }))}
                                className="size-3.5 border-emerald-300 data-checked:border-emerald-600 data-checked:bg-emerald-600 dark:border-emerald-500/40 dark:data-checked:bg-emerald-500"
                              />
                              {DIALOG_TEXT.requiredLabel}
                            </label>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="h-8 w-8 rounded-lg text-slate-400 transition-all duration-200 hover:bg-rose-50 hover:text-rose-500 active:scale-[0.97] dark:hover:bg-rose-500/10"
                              onClick={() => removePresetOption(index)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="grid gap-3 p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem]">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-slate-600 dark:text-muted-foreground">
                              {DIALOG_TEXT.optionLabelLabel}
                            </Label>
                            <Input
                              placeholder={DIALOG_TEXT.presetOptionLabelPlaceholder}
                              className="h-10 rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                              value={option.label}
                              onChange={(e) => updatePresetOption(index, (prev) => ({ ...prev, label: e.target.value }))}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-slate-600 dark:text-muted-foreground">
                              {DIALOG_TEXT.optionPlaceholderLabel}
                            </Label>
                            <Input
                              placeholder={DIALOG_TEXT.presetOptionPlaceholderPlaceholder}
                              className="h-10 rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                              value={option.placeholder ?? ""}
                              onChange={(e) => updatePresetOption(index, (prev) => ({ ...prev, placeholder: e.target.value }))}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-slate-600 dark:text-muted-foreground">
                              {DIALOG_TEXT.optionTypeLabel}
                            </Label>
                            <Select
                              value={option.type}
                              onValueChange={(value) => updatePresetOption(index, (prev) => ({
                                ...prev,
                                type: value as PresetOptionType,
                                options: value === "select" ? prev.options ?? [] : undefined,
                              }))}
                            >
                              <SelectTrigger className="!h-10 !w-full rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 hover:border-emerald-200 focus:border-emerald-300 dark:border-white/10 dark:bg-white/5">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PRESET_OPTION_TYPES.map((type) => (
                                  <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5 xl:col-span-3">
                            <Label className="text-xs font-medium text-slate-600 dark:text-muted-foreground">
                              {option.type === "select" ? DIALOG_TEXT.optionSelectValuesLabel : DIALOG_TEXT.optionDefaultValueLabel}
                            </Label>
                            <Textarea
                              placeholder={option.type === "select" ? DIALOG_TEXT.presetOptionValuesPlaceholder : DIALOG_TEXT.presetOptionDefaultValuePlaceholder}
                              rows={2}
                              className="max-h-[7.5rem] min-h-20 resize-y overflow-y-auto rounded-lg border-emerald-100 bg-white text-sm leading-6 shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                              value={option.type === "select" ? option.options?.join(", ") ?? "" : option.defaultValue ?? ""}
                              onChange={(e) => updatePresetOption(index, (prev) => {
                                if (prev.type === "select") {
                                  return { ...prev, options: toSelectOptions(e.target.value) };
                                }

                                return { ...prev, defaultValue: e.target.value };
                              })}
                            />
                            {option.type === "select" ? (
                              <p className="text-xs text-amber-500 dark:text-amber-300">
                                {DIALOG_TEXT.optionSelectValuesHelp}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
            )}

          </div>
        </div>

        <DialogFooter className="flex-row items-center justify-between gap-3 border-t border-emerald-100/80 bg-white/90 px-6 py-6 dark:border-white/10 dark:bg-card sm:px-8">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-md border-emerald-100 bg-white px-5 text-sm text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/20 dark:bg-white/5 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              onClick={() => setPreviewOpen(true)}
              disabled={submitting}
            >
              <Eye className="mr-1.5 size-4" />
              {DIALOG_TEXT.previewAction}
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 rounded-md px-5 text-sm text-slate-600 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              {DIALOG_TEXT.cancelAction}
            </Button>
            <Button
              size="sm"
              className="h-9 rounded-md bg-emerald-600 px-6 text-sm text-white shadow-sm transition-all duration-200 hover:bg-emerald-700 hover:shadow-[0_8px_18px_rgba(16,185,129,0.24)] active:scale-[0.97] dark:bg-emerald-500 dark:hover:bg-emerald-600"
              onClick={handleSubmit}
              disabled={submitting}
            >
              <Plus className="mr-1.5 size-4" />
              {submitting
                ? isEditMode ? DIALOG_TEXT.updatingAction : DIALOG_TEXT.creatingAction
                : isEditMode ? DIALOG_TEXT.updateSubmitAction : DIALOG_TEXT.createSubmitAction}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>

      <PromptPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={form.name.trim() || DIALOG_TEXT.namePlaceholder}
        type={previewType}
        author={DIALOG_TEXT.defaultAuthor}
        updatedAt={DIALOG_TEXT.defaultUpdatedAt}
        description={form.description}
      />
    </>
  );
}