import { AI_CONTEXT_ASSOCIATION_GROUP_KEYS, EDITOR_SMART_FORMAT } from "./config/constants"
import type { AiContextAssociationOption, AiContextAssociationSourceKey } from "@/types/ai"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function countTextWords(content: string | string[]) {
  const text = Array.isArray(content) ? content.join("") : content;
  return text.replace(/\s/g, "").length;
}

export function isAiChapterContentAvailable(option: AiContextAssociationOption) {
  return option.hasContent ?? true;
}

export function isAiChapterSummaryAvailable(option: AiContextAssociationOption) {
  return option.hasSummary ?? option.description.trim().length > 0;
}

export function isAiChapterContextSelectable(option: AiContextAssociationOption) {
  return isAiChapterContentAvailable(option) || isAiChapterSummaryAvailable(option);
}

function uniqueNumberIds(ids: number[]) {
  return Array.from(new Set(ids));
}

export function resolveAiChapterGenerationContext({
  chapterIds,
  chapterSummaryIds,
}: {
  chapterIds: number[];
  chapterSummaryIds: number[];
}) {
  return {
    chapterIds: uniqueNumberIds(chapterIds),
    chapterSummaryIds: uniqueNumberIds(chapterSummaryIds),
  };
}

export function splitSelectedAiContextAssociations(selectedIdsBySource: Partial<Record<AiContextAssociationSourceKey, number[]>>) {
  const contextItemIds: number[] = [];
  const chapterIds: number[] = [];
  const chapterSummaryIds: number[] = [];

  for (const [sourceKey, ids = []] of Object.entries(selectedIdsBySource) as Array<[AiContextAssociationSourceKey, number[] | undefined]>) {
    if (sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapter) {
      chapterIds.push(...ids);
      continue;
    }

    if (sourceKey === AI_CONTEXT_ASSOCIATION_GROUP_KEYS.chapterSummary) {
      chapterSummaryIds.push(...ids);
      continue;
    }

    contextItemIds.push(...ids);
  }

  return {
    contextItemIds: uniqueNumberIds(contextItemIds),
    chapterIds: uniqueNumberIds(chapterIds),
    chapterSummaryIds: uniqueNumberIds(chapterSummaryIds),
  };
}

export function serializeEditorContent(content: string | string[]) {
  return Array.isArray(content) ? content.join("\n") : content;
}

export function parseEditorContent(content: string) {
  return content ? content.split(/\r?\n/) : [];
}

type SmartFormatOptions = {
  smartLineBreak?: boolean;
  phraseSpace?: string;
  emptyLines?: number;
  highlightMinLength?: number;
}

type RichEditorTextMark = {
  type?: string;
  attrs?: Record<string, unknown>;
}

type RichEditorNode = {
  type?: string;
  text?: string;
  marks?: RichEditorTextMark[];
  content?: RichEditorNode[];
}

export type RichEditorDocument = {
  type: "doc";
  content: RichEditorNode[];
}

type HighlightSegment = {
  text: string;
  color: string;
}

const CLOSING_PUNCTUATIONS = new Set(["”", "’", "」", "』", "）", ")", "】", "]", "》", "〉", "、", "，", "。", "！", "？", "!", "?", "…", "—"]);
const OPENING_WRAPPERS = new Set(["“", "‘", "「", "『", "（", "(", "【", "[", "《", "〈"]);
const CLOSING_WRAPPERS = new Set(["”", "’", "」", "』", "）", ")", "】", "]", "》", "〉"]);
const SENTENCE_ENDINGS = new Set(["。", "！", "？", "!", "?"]);

function shouldSkipSmartBreak(nextChar: string | undefined) {
  return !nextChar || CLOSING_PUNCTUATIONS.has(nextChar) || nextChar === "\n";
}

function normalizeSmartLineBreaks(text: string) {
  const normalized = text
    .replace(/\r\n?/g, "\n")
    .replace(/\n+([”’」』）)】\]》〉])/g, "$1");
  const wrapperStack: string[] = [];
  let result = "";

  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index];
    const nextChar = normalized[index + 1];

    if (OPENING_WRAPPERS.has(char)) {
      wrapperStack.push(char);
    } else if (CLOSING_WRAPPERS.has(char)) {
      wrapperStack.pop();
    }

    result += char;

    if (SENTENCE_ENDINGS.has(char) && wrapperStack.length === 0 && !shouldSkipSmartBreak(nextChar)) {
      result += "\n";
      continue;
    }

    if (SENTENCE_ENDINGS.has(char) && CLOSING_WRAPPERS.has(nextChar) && normalized[index + 2] && !shouldSkipSmartBreak(normalized[index + 2])) {
      result += nextChar;
      index += 1;
      result += "\n";
    }
  }

  return result.replace(/\n{2,}/g, "\n");
}

function formatSmartText(content: string | string[], options: SmartFormatOptions = {}) {
  const smartLineBreak = options.smartLineBreak ?? EDITOR_SMART_FORMAT.smartLineBreak;
  const phraseSpace = options.phraseSpace ?? EDITOR_SMART_FORMAT.phraseSpace;
  const emptyLines = options.emptyLines ?? EDITOR_SMART_FORMAT.emptyLines;
  const paragraphJoiner = "\n".repeat(Math.max(1, emptyLines + 1));
  const sourceText = Array.isArray(content) ? content.join("\n") : content;

  return (smartLineBreak ? normalizeSmartLineBreaks(sourceText) : sourceText)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `${phraseSpace}${line.replace(/^\s+/, "")}`)
    .join(paragraphJoiner);
}

function getMarkColor(marks?: RichEditorTextMark[]) {
  if (!marks?.length) return null;

  for (const mark of marks) {
    const color = mark.attrs?.color;
    if (typeof color === "string" && color.trim()) return color.trim();

    const style = mark.attrs?.style;
    if (typeof style === "string") {
      const match = style.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
      if (match?.[1]?.trim()) return match[1].trim();
    }
  }

  return null;
}

function collectTextFromNodes(nodes: RichEditorNode[] | undefined, highlights: HighlightSegment[], highlightMinLength: number) {
  let text = "";
  let highlightText = "";
  let highlightColor: string | null = null;

  const flushHighlight = () => {
    const normalizedText = highlightText.trim();
    if (highlightColor && normalizedText.replace(/\s/g, "").length >= highlightMinLength) {
      highlights.push({ text: normalizedText, color: highlightColor });
    }
    highlightText = "";
    highlightColor = null;
  };

  const appendText = (value: string, color: string | null) => {
    text += value;

    if (!color) {
      flushHighlight();
      return;
    }

    if (highlightColor !== color) {
      flushHighlight();
      highlightColor = color;
    }
    highlightText += value;
  };

  const visit = (node: RichEditorNode) => {
    if (typeof node.text === "string") {
      appendText(node.text, getMarkColor(node.marks));
      return;
    }

    node.content?.forEach(visit);
  };

  nodes?.forEach(visit);
  flushHighlight();

  return text;
}

function extractRichEditorTextAndHighlights(document: RichEditorDocument, highlightMinLength: number) {
  const highlights: HighlightSegment[] = [];
  const paragraphs = document.content
    .filter((node) => node.type === "paragraph")
    .map((node) => collectTextFromNodes(node.content, highlights, highlightMinLength));

  return {
    text: paragraphs.join("\n"),
    highlights,
  };
}

function buildNormalizedTextIndex(text: string) {
  let normalized = "";
  const indexes: number[] = [];

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (/\s/.test(char)) continue;

    normalized += char;
    indexes.push(index);
  }

  return { normalized, indexes };
}

function collectFormattedColorMap(formattedText: string, highlights: HighlightSegment[]) {
  const colorByIndex = new Map<number, string>();
  const formattedIndex = buildNormalizedTextIndex(formattedText);
  let searchStart = 0;

  for (const highlight of highlights) {
    const target = highlight.text.replace(/\s/g, "");
    if (!target) continue;

    const targetStart = formattedIndex.normalized.indexOf(target, searchStart);
    if (targetStart < 0) continue;

    for (let index = targetStart; index < targetStart + target.length; index += 1) {
      const originalIndex = formattedIndex.indexes[index];
      if (originalIndex !== undefined) {
        colorByIndex.set(originalIndex, highlight.color);
      }
    }
    searchStart = targetStart + target.length;
  }

  return colorByIndex;
}

function createTextStyleMark(color: string): RichEditorTextMark[] {
  return [
    {
      type: "textStyle",
      attrs: { color },
    },
  ];
}

function buildRichEditorDocumentFromFormattedText(formattedText: string, highlights: HighlightSegment[]): RichEditorDocument {
  const colorByIndex = collectFormattedColorMap(formattedText, highlights);
  const paragraphs: RichEditorNode[] = [];
  let paragraphStart = 0;

  for (const paragraphText of formattedText.split("\n")) {
    const content: RichEditorNode[] = [];
    let buffer = "";
    let bufferColor: string | null = null;

    const flushBuffer = () => {
      if (!buffer) return;
      content.push({
        type: "text",
        text: buffer,
        ...(bufferColor ? { marks: createTextStyleMark(bufferColor) } : {}),
      });
      buffer = "";
    };

    for (let index = 0; index < paragraphText.length; index += 1) {
      const absoluteIndex = paragraphStart + index;
      const color = colorByIndex.get(absoluteIndex) ?? null;

      if (color !== bufferColor) {
        flushBuffer();
        bufferColor = color;
      }
      buffer += paragraphText[index];
    }
    flushBuffer();

    paragraphs.push({
      type: "paragraph",
      ...(content.length > 0 ? { content } : {}),
    });
    paragraphStart += paragraphText.length + 1;
  }

  return {
    type: "doc",
    content: paragraphs.length > 0 ? paragraphs : [{ type: "paragraph" }],
  };
}

export function smartFormatEditorContent(content: string | string[], options: SmartFormatOptions = {}) {
  return parseEditorContent(formatSmartText(content, options));
}

export function smartFormatRichEditorDocument(document: RichEditorDocument, options: SmartFormatOptions = {}) {
  const highlightMinLength = options.highlightMinLength ?? EDITOR_SMART_FORMAT.highlightMinLength;
  const source = extractRichEditorTextAndHighlights(document, highlightMinLength);
  const formattedText = formatSmartText(source.text, options);

  return {
    document: buildRichEditorDocumentFromFormattedText(formattedText, source.highlights),
    paragraphs: parseEditorContent(formattedText),
  };
}

export { appMessage, clearAppMessages, hideAppMessage, showAppMessage, subscribeAppMessage } from "./utils/message";
export type { AppMessageOptions, AppMessageState, AppMessageType } from "./utils/message";
