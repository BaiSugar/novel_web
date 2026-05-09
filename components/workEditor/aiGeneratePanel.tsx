"use client";

import { HelpCircle, Leaf, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { AiGeneratePanelConfig, AiGenerateSection } from "@/types/workEditor";

interface AiGeneratePanelProps {
  config: AiGeneratePanelConfig;
  onClose: () => void;
}

const DEFAULT_MODE = "quick";

function AiGenerateOptionTabs({ section }: { section: AiGenerateSection }) {
  const [activeMode, setActiveMode] = useState(DEFAULT_MODE);
  const activeTemplate = section.templates[0];

  const modes = useMemo(
    () => [
      { id: "quick", label: section.modeLabels.quick },
      { id: "custom", label: section.modeLabels.custom },
      { id: "more", label: section.modeLabels.more },
    ],
    [section.modeLabels],
  );

  return (
    <div className="space-y-1.5">
      <div className="inline-flex rounded-none border border-[#b9ded5] text-[13px] text-[#475569]">
        {modes.map((mode) => {
          const active = activeMode === mode.id;

          return (
            <Button
              key={mode.id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveMode(mode.id)}
              className={cn(
                "h-7 rounded-none border-r border-[#b9ded5] px-3 text-[13px] font-normal text-[#475569] hover:bg-[#eefaf6] hover:text-[#10a37f] last:border-r-0",
                active && "bg-[#d9f3ec] text-[#07866c] shadow-[0_0_0_1px_rgba(16,163,127,0.18),0_6px_16px_rgba(16,163,127,0.22)] hover:bg-[#d9f3ec] hover:text-[#07866c]",
              )}
            >
              {mode.label}
            </Button>
          );
        })}
      </div>

      <Select defaultValue={activeTemplate.id}>
        <SelectTrigger className="h-8 w-full rounded-[2px] border-[#e5e7eb] bg-white px-3 py-1 text-[13px] text-[#4b5563] shadow-none transition-all duration-200 active:scale-[0.97] dark:border-white/10 dark:bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start">
          {section.templates.map((template) => (
            <SelectItem key={template.id} value={template.id}>
              {template.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <p className="text-[13px] leading-5 text-[#d99b3a]">
        {activeTemplate.description}
        <button
          type="button"
          className="ml-2 text-[#4b5563] underline underline-offset-2 transition-colors duration-200 hover:text-[#10a37f]"
        >
          {activeTemplate.detailLabel}
        </button>
      </p>
    </div>
  );
}

export function AiGeneratePanel({ config, onClose }: AiGeneratePanelProps) {
  const [advancedEnabled, setAdvancedEnabled] = useState(false);
  const [model, setModel] = useState(config.modelOptions[0]?.id ?? "");
  const [plot, setPlot] = useState("");
  const plotLength = plot.length;

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-l-[18px] border border-r-0 border-[#e5e7eb] bg-[#fbfbfc] text-[#374151] shadow-[0_14px_38px_rgba(188,201,220,0.2)] dark:border-white/10 dark:bg-card/95 dark:shadow-none">
      <div className="flex min-h-12 items-center justify-between border-b border-[#eef1f5] px-4 py-2.5">
        <h2 className="text-[16px] font-medium text-[#111827] dark:text-foreground">
          {config.title}
          <button
            type="button"
            className="ml-1 text-[13px] font-normal text-[#16a085] transition-colors duration-200 hover:text-[#0f8f74]"
          >
            {config.tutorialLabel}
          </button>
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          className="rounded-full text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#374151]"
          aria-label="关闭 AI 生成面板"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="space-y-4">
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#374151]">
                {config.advancedLabel}
              </span>
              <Switch
                checked={advancedEnabled}
                onCheckedChange={setAdvancedEnabled}
                aria-label={config.advancedLabel}
                className="data-checked:bg-[#10a37f]"
              />
            </div>
            <p className="text-[13px] leading-5 text-[#9ca3af]">
              {config.advancedDescription}
            </p>
          </section>

          <section className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[#374151]">
              {config.modelLabel}
            </label>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger className="h-8 w-full rounded-[2px] border-[#e5e7eb] bg-white px-3 py-1 text-[13px] text-[#4b5563] shadow-none transition-all duration-200 active:scale-[0.97] dark:border-white/10 dark:bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start">
                {config.modelOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </section>

          <section className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1 text-[13px] font-medium text-[#374151]">
              <span>
                {config.plotLabel}({config.plotShortcutHint}
              </span>
              <button
                type="button"
                className="text-[#16a085] underline underline-offset-2 transition-colors duration-200 hover:text-[#0f8f74]"
              >
                {config.quickInputLabel}
              </button>
              <span>打开快捷输入)</span>
              <HelpCircle className="ml-1 size-4 text-[#6b7280]" />
              <span className="text-[#e11d48]">*</span>
            </div>

            <div className="relative">
              <Textarea
                value={plot}
                onChange={(event) => {
                  const nextValue = event.target.value.slice(0, config.maxPlotLength);
                  setPlot(nextValue);
                }}
                placeholder={config.plotPlaceholder}
                aria-invalid={plotLength === 0}
                className="min-h-24 rounded-[2px] border-[#d46a92] bg-white px-3 py-2 text-[13px] leading-5 text-[#374151] shadow-none placeholder:text-[#c7cbd1] focus-visible:border-[#d46a92] focus-visible:ring-[#d46a92]/20 dark:bg-card"
              />
              <span className="absolute bottom-2 right-3 text-[12px] text-[#6b7280]">
                {plotLength}/{config.maxPlotLength}
              </span>
            </div>
            {plotLength === 0 ? (
              <p className="text-[13px] leading-5 text-[#d94676]">
                {config.plotRequiredMessage}
              </p>
            ) : null}
            <p className="text-[13px] leading-5 text-[#374151]">
              {config.plotCharacterCountLabel}
            </p>
          </section>

          {config.sections.map((section) => (
            <section key={section.id} className="space-y-1.5">
              <h3 className="text-[13px] font-medium text-[#374151]">
                {section.title}
              </h3>
              <AiGenerateOptionTabs section={section} />
            </section>
          ))}
        </div>
      </div>

      <div className="flex min-h-14 items-center justify-between border-t border-[#eef1f5] px-4 py-2.5">
        <p className="text-[12px] text-[#6b7280]">{config.disclaimer}</p>
        <Button
          type="button"
          className="h-8 rounded-full bg-[#1d8fe8] px-5 text-[13px] text-white shadow-sm hover:bg-[#167bd0]"
        >
          <Leaf className="size-4" />
          {config.generateLabel}
        </Button>
      </div>
    </div>
  );
}
