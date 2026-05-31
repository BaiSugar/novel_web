export type NovelGenre = "fantasy" | "urban" | "suspense" | "sci-fi" | "romance";

export interface FeatureItem {
  label: string;
  title: string;
  description: string;
}

export interface WorkflowStep {
  title: string;
  description: string;
}

export interface SamplePrompt {
  title: string;
  content: string;
}

export interface PromptLibraryMetric {
  label: string;
  value: string;
}

export interface PromptLibraryCategory {
  label: string;
  value: string;
  count: number;
}

export interface PromptTemplatePreview {
  id: number;
  userId: number;
  title: string;
  summary: string;
  author: string;
  category: string;
  categoryId: number | null;
  favoriteCount: string;
  updatedAt: string;
  tags: string[];
  isFeatured?: boolean;
}

export interface PromptLibraryContent {
  title: string;
  eyebrow: string;
  description: string;
  searchPlaceholder: string;
  primaryActionLabel: string;
  secondaryActionLabel: string;
  categoryTitle: string;
  categories: PromptLibraryCategory[];
  activeCategory: string;
  sortTitle: string;
  sortOptions: string[];
  activeSort: string;
  metrics: PromptLibraryMetric[];
  guideTitle: string;
  guideItems: string[];
  featuredLabel: string;
  templateActionLabel: string;
  templates: PromptTemplatePreview[];
}

export interface GeneratorFieldOption {
  label: string;
  value: string;
}

export interface GeneratorTextField {
  id: string;
  label: string;
  value: string;
  placeholder: string;
}

export interface GeneratorSelectField {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  options: GeneratorFieldOption[];
}

export interface GeneratorOutputSection {
  title: string;
  items: string[];
}

export interface GeneratorDemoContent {
  badge: string;
  title: string;
  description: string;
  formTitle: string;
  formDescription: string;
  submitLabel: string;
  textFields: GeneratorTextField[];
  selectFields: GeneratorSelectField[];
  promptField: GeneratorTextField;
  outputTitle: string;
  outputDescription: string;
  outputSections: GeneratorOutputSection[];
  statusItems: FeatureItem[];
}

export interface CtaLink {
  label: string;
  href: string;
  variant: "default" | "outline";
}

export type CreativeToolIcon =
  | "sparkles"
  | "book"
  | "badge"
  | "file"
  | "list"
  | "triangle"
  | "gem"
  | "paperclip"
  | "user"
  | "mask"
  | "globe"
  | "lines"
  | "image";

export interface CreativeToolItem {
  title: string;
  description: string;
  icon: CreativeToolIcon;
  isNew?: boolean;
}

export interface CreativeToolboxContent {
  title: string;
  modeLabel: string;
  smartLabel: string;
  description: string;
  tools: CreativeToolItem[];
}

export interface HomePageContent {
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    ctas: CtaLink[];
  };
  creativeToolbox: CreativeToolboxContent;
  promptLibrary: PromptLibraryContent;
  generatorDemo: GeneratorDemoContent;
  sections: {
    workflowEyebrow: string;
    workflowTitle: string;
    promptsTitle: string;
  };
  backend: {
    title: string;
    description: string;
    items: FeatureItem[];
  };
  features: FeatureItem[];
  workflowSteps: WorkflowStep[];
  samplePrompts: SamplePrompt[];
}

/** 创意工具 API 返回项 */
export interface CreativeToolApiItem {
  id: number;
  name: string;
  description: string;
  icon: CreativeToolIcon;
  categoryId: number | null;
  category: string | null;
  isNew?: boolean;
}