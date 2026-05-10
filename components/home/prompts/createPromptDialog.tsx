"use client";

import { Plus, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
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
import { createPrompt } from "@/lib/api/prompt";
import { appMessage } from "@/lib/utils/message";
import type { PresetOption, PresetOptionType, PromptCategory, PromptPrivacy } from "@/types/prompt";

const PRIVACY_OPTIONS: { label: string; description: string; value: PromptPrivacy }[] = [
  { label: "私有", description: "提示词仅供您个人使用，私密安全", value: "PRIVATE" },
  { label: "公开共享", description: "提示词通过审核后，其他用户可搜索并使用您的提示词", value: "SHARED" },
  { label: "授权访问", description: "提示词通过审核后，可指定用户访问，支持时效性分享链接", value: "AUTHORIZED" },
];

const FORM_LIMITS = {
  promptNameMaxLength: 255,
  descriptionMaxLength: 500,
  usageGuideMaxLength: 200,
  presetOptionMaxCount: 10,
};

const PRESET_OPTION_TYPES: { label: string; value: PresetOptionType }[] = [
  { label: "单行文本", value: "text" },
  { label: "多行文本", value: "textarea" },
  { label: "下拉选择", value: "select" },
];

const DIALOG_TEXT = {
  title: "创建提示词",
  allCategorySubtitle: "创建一个新的提示词并选择所属分类",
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
  contentHelp: "在这里输入规则、目标、风格和输出要求。",
  contentPlaceholder: "在这里输入提示词正文内容...",
  descriptionLabel: "提示词介绍",
  descriptionHelp: "说明提示词用途、适用场景和核心效果。",
  descriptionPlaceholder: "例如：用于生成强冲突、强钩子的小说开篇提示词",
  usageGuideLabel: "使用方法",
  usageGuideHelp: "简短说明如何填写变量或使用该提示词。",
  usageGuidePlaceholder: "例如：替换主角名、题材和世界观后直接生成正文",
  presetOptionsLabel: "预制输入选项",
  presetOptionsHelp: "为 {{变量}} 配置用户填写项，最多 10 个。",
  addPresetOptionAction: "添加选项",
  presetOptionKeyPlaceholder: "变量名，如 protagonist",
  presetOptionLabelPlaceholder: "显示名称，如 主角名",
  presetOptionPlaceholderPlaceholder: "输入提示，如 请输入主角名",
  presetOptionValuesPlaceholder: "选项值，用英文逗号分隔",
  requiredLabel: "必填",
  privacyNotice: "私有提示词不会被其他用户访问；共享或授权前请确认内容不包含敏感信息。",
  cancelAction: "取消",
  submittingAction: "创建中...",
  submitAction: "保存提示词",
};

interface CreatePromptDialogProps {
  categories: PromptCategory[];
  activeCategoryId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

const INITIAL_FORM = {
  name: "",
  description: "",
  usageGuide: "",
  content: "",
  privacy: "PRIVATE" as PromptPrivacy,
};

function createEmptyPresetOption(): PresetOption {
  return {
    key: "",
    label: "",
    type: "text",
    options: undefined,
    placeholder: "",
    required: false,
    defaultValue: "",
  };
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
}: CreatePromptDialogProps) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [presetOptions, setPresetOptions] = useState<PresetOption[]>([]);
  const [categoryId, setCategoryId] = useState<number>(activeCategoryId);
  const [submitting, setSubmitting] = useState(false);
  const isAllCategory = activeCategoryId === 0;
  const categoryName = categories.find((c) => c.id === (isAllCategory ? categoryId : activeCategoryId))?.name ?? "";
  const selectedPrivacyLabel = PRIVACY_OPTIONS.find((opt) => opt.value === form.privacy)?.label ?? "";

  const reset = useCallback(() => {
    setForm(INITIAL_FORM);
    setPresetOptions([]);
    setCategoryId(isAllCategory ? 0 : activeCategoryId);
    setSubmitting(false);
  }, [activeCategoryId, isAllCategory]);

  useEffect(() => {
    if (open) {
      reset();
    }
  }, [open, reset]);

  const updatePresetOption = (index: number, updater: (option: PresetOption) => PresetOption) => {
    setPresetOptions((prev) => prev.map((option, currentIndex) => (currentIndex === index ? updater(option) : option)));
  };

  const addPresetOption = () => {
    setPresetOptions((prev) => {
      if (prev.length >= FORM_LIMITS.presetOptionMaxCount) {
        appMessage.error(`最多添加 ${FORM_LIMITS.presetOptionMaxCount} 个预制输入选项`);
        return prev;
      }
      return [...prev, createEmptyPresetOption()];
    });
  };

  const removePresetOption = (index: number) => {
    setPresetOptions((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      appMessage.error("请输入提示词名称");
      return;
    }
    if (!form.content.trim()) {
      appMessage.error("请输入提示词内容");
      return;
    }
    if (isAllCategory && categoryId === 0) {
      appMessage.error("请选择分类");
      return;
    }

    const normalizedPresetOptions = normalizePresetOptions(presetOptions);
    const hasIncompletePresetOption = presetOptions.some((option) => option.key.trim() || option.label.trim())
      && normalizedPresetOptions.length !== presetOptions.filter((option) => option.key.trim() || option.label.trim()).length;

    const hasInvalidSelectOption = normalizedPresetOptions.some(
      (option) => option.type === "select" && (!option.options || option.options.length === 0),
    );

    if (hasIncompletePresetOption) {
      appMessage.error("请补全预制输入选项的变量名和显示名称");
      return;
    }

    if (hasInvalidSelectOption) {
      appMessage.error("下拉类型的预制输入选项必须填写选项值");
      return;
    }

    setSubmitting(true);
    try {
      await createPrompt({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        usageGuide: form.usageGuide.trim() || undefined,
        content: form.content.trim(),
        categoryId: isAllCategory ? categoryId : activeCategoryId,
        presetOptions: normalizedPresetOptions.length ? normalizedPresetOptions : undefined,
        privacy: form.privacy,
      });
      appMessage.success("提示词创建成功");
      onOpenChange(false);
      onCreated();
    } catch {
      appMessage.error("创建提示词失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[94dvh] w-[calc(100vw-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-[24px] border border-emerald-100/80 bg-[#f6fffb] p-0 shadow-[0_20px_60px_rgba(45,120,98,0.18)] dark:border-white/10 dark:bg-card sm:!max-w-[1040px] sm:rounded-[24px]">
        <div className="flex items-start justify-between gap-4 border-b border-emerald-100/80 bg-white/80 px-6 py-4 dark:border-white/10 dark:bg-card/80 sm:px-8">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm dark:bg-emerald-500">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold tracking-tight text-[#1f2937] dark:text-foreground">
                {DIALOG_TEXT.title}
              </DialogTitle>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                {isAllCategory
                  ? DIALOG_TEXT.allCategorySubtitle
                  : DIALOG_TEXT.lockedCategorySubtitle(categoryName)}
              </p>
            </div>
          </div>
          <div className="mr-10 rounded-md border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            {form.privacy === "PRIVATE" ? DIALOG_TEXT.privateStatus : DIALOG_TEXT.sharedStatus}
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto bg-[#eef8f6] px-6 py-5 dark:bg-background/30 sm:px-8">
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
              <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.contentHelp}</p>
              <div className="relative">
                <Textarea
                  id="content"
                  placeholder={DIALOG_TEXT.contentPlaceholder}
                  rows={9}
                  className="min-h-56 resize-none rounded-lg border-emerald-100 bg-white pb-8 text-sm leading-6 shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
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
                  rows={3}
                  className="min-h-24 resize-none rounded-lg border-emerald-100 bg-white pr-14 text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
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

            <div className="space-y-3 rounded-xl border border-emerald-100 bg-emerald-50/30 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <Label className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-foreground">
                    <span className="h-4 w-1 rounded-full bg-emerald-500" />
                    {DIALOG_TEXT.presetOptionsLabel}
                  </Label>
                  <p className="text-xs text-slate-500 dark:text-muted-foreground">{DIALOG_TEXT.presetOptionsHelp}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 shrink-0 rounded-md border-emerald-100 px-3 text-xs text-emerald-700 transition-all duration-200 hover:bg-emerald-50 active:scale-[0.97] dark:border-emerald-500/20 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                  onClick={addPresetOption}
                >
                  <Plus className="mr-1 size-3.5" />
                  {DIALOG_TEXT.addPresetOptionAction}
                </Button>
              </div>

              {presetOptions.length > 0 && (
                <div className="space-y-3">
                  {presetOptions.map((option, index) => (
                    <div key={index} className="space-y-3 rounded-lg border border-emerald-100 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-card/80">
                      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem_auto]">
                        <Input
                          placeholder={DIALOG_TEXT.presetOptionKeyPlaceholder}
                          className="h-10 rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                          value={option.key}
                          onChange={(e) => updatePresetOption(index, (prev) => ({ ...prev, key: e.target.value }))}
                        />
                        <Input
                          placeholder={DIALOG_TEXT.presetOptionLabelPlaceholder}
                          className="h-10 rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                          value={option.label}
                          onChange={(e) => updatePresetOption(index, (prev) => ({ ...prev, label: e.target.value }))}
                        />
                        <Select
                          value={option.type}
                          onValueChange={(value) => updatePresetOption(index, (prev) => ({ ...prev, type: value as PresetOptionType }))}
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
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="h-10 w-10 rounded-lg text-slate-400 transition-all duration-200 hover:bg-rose-50 hover:text-rose-500 active:scale-[0.97] dark:hover:bg-rose-500/10"
                          onClick={() => removePresetOption(index)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem]">
                        <Input
                          placeholder={DIALOG_TEXT.presetOptionPlaceholderPlaceholder}
                          className="h-10 rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                          value={option.placeholder ?? ""}
                          onChange={(e) => updatePresetOption(index, (prev) => ({ ...prev, placeholder: e.target.value }))}
                        />
                        <Input
                          placeholder={option.type === "select" ? DIALOG_TEXT.presetOptionValuesPlaceholder : "默认值"}
                          className="h-10 rounded-lg border-emerald-100 bg-white text-sm shadow-sm transition-colors duration-200 placeholder:text-slate-400 hover:border-emerald-200 focus-visible:border-emerald-300 focus-visible:ring-emerald-100 dark:border-white/10 dark:bg-white/5"
                          value={option.type === "select" ? option.options?.join(", ") ?? "" : option.defaultValue ?? ""}
                          onChange={(e) => updatePresetOption(index, (prev) => (
                            prev.type === "select"
                              ? { ...prev, options: e.target.value.split(",") }
                              : { ...prev, defaultValue: e.target.value }
                          ))}
                        />
                        <button
                          type="button"
                          className="flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-100 bg-white px-3 text-xs text-slate-600 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.97] dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground dark:hover:bg-emerald-500/10"
                          onClick={() => updatePresetOption(index, (prev) => ({ ...prev, required: !prev.required }))}
                        >
                          <span className={option.required ? "size-2 rounded-full bg-emerald-500" : "size-2 rounded-full bg-slate-300"} />
                          {DIALOG_TEXT.requiredLabel}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

        <DialogFooter className="flex-row items-center justify-between gap-3 border-t border-emerald-100/80 bg-white/90 px-6 py-6 dark:border-white/10 dark:bg-card sm:px-8">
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
            {submitting ? DIALOG_TEXT.submittingAction : DIALOG_TEXT.submitAction}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}