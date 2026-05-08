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

export interface HomePageContent {
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    ctas: CtaLink[];
  };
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