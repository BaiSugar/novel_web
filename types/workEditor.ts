export interface EditorToolbarAction {
  id: string;
  label: string;
}

export interface EditorQuickAction {
  id: string;
  label: string;
  icon: string;
}

export interface EditorChapterTag {
  id: string;
  label: string;
  tone: "blue" | "green" | "red" | "neutral";
}

export interface EditorChapter {
  id: number;
  title: string;
  words: number;
  createdAt: string;
  content: string[];
  isBookmarked?: boolean;
  tags: EditorChapterTag[];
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
