export type EditorSaveStatus = "idle" | "saving" | "saved" | "failed";

export interface EditorToolbarAction {
  id: string;
  label: string;
}

export interface AiGenerateOption {
  id: string;
  label: string;
}

export interface AiGenerateTemplate {
  id: string;
  label: string;
  description: string;
  usage: string;
  detailLabel: string;
}

export interface AiGenerateSection {
  id: "plot" | "requirement";
  title: string;
  modeLabels: {
    quick: string;
    custom: string;
    more: string;
  };
  templates: AiGenerateTemplate[];
}

export interface AiGeneratePanelConfig {
  title: string;
  tutorialLabel: string;
  advancedLabel: string;
  advancedDescription: string;
  modelLabel: string;
  modelOptions: AiGenerateOption[];
  plotLabel: string;
  plotShortcutHint: string;
  quickInputLabel: string;
  plotPlaceholder: string;
  plotRequiredMessage: string;
  plotCharacterCountLabel: string;
  sectionDescription: string;
  sections: AiGenerateSection[];
  disclaimer: string;
  generateLabel: string;
  maxPlotLength: number;
}

export interface EditorQuickAction {
  id: string;
  label: string;
  icon: string;
}

export interface EditorChapter {
  id: number;
  title: string;
  words: number;
  order: number;
  createdAt: string;
  content: string[];
  isBookmarked?: boolean;
}

export interface EditorInfoItem {
  id: string;
  label: string;
  value: string;
}

export interface EditorInsightSection {
  id: string;
  title: string;
  description: string;
  items: string[];
}

export interface WorkEditorDocument {
  workId: number;
  title: string;
  genre: string;
  saveTime: string;
  totalPages: number;
  activePage: number;
  chapterLabel: string;
  chapterTools: EditorQuickAction[];
  toolbarActions: EditorToolbarAction[];
  chapters: EditorChapter[];
  insights: EditorInsightSection[];
  meta: EditorInfoItem[];
}
