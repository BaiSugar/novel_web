"use client";

import type { CSSProperties, ReactNode } from "react";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import { Sparkles } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Extension } from "@tiptap/core";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, type Content, type Editor, useEditor } from "@tiptap/react";
import { Fragment, Slice } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

import {
  createClearEditorAiInlineCompletionMeta,
  createSetEditorAiInlineCompletionMeta,
  EditorAiInlineCompletion,
  editorAiInlineCompletionPluginKey,
  getEditorAiInlineCompletionState,
} from "@/components/workEditor/editorAiInlineCompletion";
import { EditorCanvasToolbar, type EditorToolbarActionId } from "@/components/workEditor/editorCanvasToolbar";
import { EditorCanvasEmptyState } from "@/components/workEditor/editorCanvasEmptyState";
import { EditorSelectionMenu } from "@/components/workEditor/editorSelectionMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EDITOR_AI_CHAT_PANEL_TEXT, EDITOR_AI_QUICK_ACTION_TEXT, EDITOR_LAYOUT, EDITOR_SAVE_STATUS_TEXT, EDITOR_UI_TEXT, type EditorLayoutSettings } from "@/lib/config/constants";
import { cn, countTextWords, smartFormatRichEditorDocument } from "@/lib/utils";
import { appMessage } from "@/lib/utils/message";
import { resolveEditorAiShortcutAction } from "@/lib/utils/aiEditorShortcutStore";
import type {
  EditorAiQuickActionId,
  EditorAiShortcutBinding,
  EditorCanvasDiffPreview,
  EditorCanvasDiffPreviewOperation,
  EditorCanvasDiffSnapshot,
  EditorCanvasHandle,
  EditorChapter,
  EditorDiffTextRange,
  EditorInlineCompletionState,
  EditorSaveStatus,
  EditorTextRange,
} from "@/types/workEditor";

function createEditorDocument(content: string[]) {
  return {
    type: "doc",
    content:
      content.length > 0
        ? content.map((paragraph) => ({
            type: "paragraph",
            content: paragraph
              ? [
                  {
                    type: "text",
                    text: paragraph,
                  },
                ]
              : [],
          }))
        : [
            {
              type: "paragraph",
            },
          ],
  };
}

function extractParagraphsFromDoc(doc: unknown): string[] {
  if (!doc || typeof doc !== "object") return [];
  const d = doc as { content?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }> };
  if (!Array.isArray(d.content)) return [];
  return d.content
    .filter((node) => node.type === "paragraph")
    .map((node) => {
      if (!Array.isArray(node.content)) return "";
      return node.content
        .filter((child) => child.type === "text")
        .map((child) => child.text ?? "")
        .join("");
    });
}

function editorContentEqual(a: string[], b: string[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function createPlainTextPasteSlice(text: string, schema: import("@tiptap/pm/model").Schema) {
  const paragraphs = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => schema.nodes.paragraph.create(null, line ? schema.text(line) : undefined));

  return new Slice(Fragment.fromArray(paragraphs), 0, 0);
}

function replacePlainTextRange(
  transaction: Transaction,
  from: number,
  to: number,
  text: string,
  schema: import("@tiptap/pm/model").Schema,
) {
  const normalizedText = text.replace(/\r\n?/g, "\n");
  if (!normalizedText.includes("\n")) {
    return transaction.insertText(normalizedText, from, to);
  }

  return transaction.replaceRange(from, to, createPlainTextPasteSlice(normalizedText, schema));
}

function replacePlainTextSelection(
  transaction: Transaction,
  text: string,
  schema: import("@tiptap/pm/model").Schema,
) {
  const normalizedText = text.replace(/\r\n?/g, "\n");
  if (!normalizedText.includes("\n")) {
    return transaction.insertText(normalizedText);
  }

  return transaction.replaceSelection(createPlainTextPasteSlice(normalizedText, schema));
}

function getEditorDocument(editor: Editor) {
  return editor.getJSON() as ReturnType<typeof smartFormatRichEditorDocument>["document"];
}

function getEditorSelectedText(editor: Editor) {
  const { from, to, empty } = editor.state.selection;
  if (empty) return "";
  return editor.state.doc.textBetween(from, to, "\n").trim();
}

function getEditorSnapshot(editor: Editor, chapterId: number) {
  const { from, to, empty } = editor.state.selection;
  const plainText = editor.state.doc.textBetween(0, editor.state.doc.content.size, "\n");
  const beforeCursor = editor.state.doc.textBetween(0, from, "\n");
  const afterCursor = editor.state.doc.textBetween(to, editor.state.doc.content.size, "\n");

  return {
    chapterId,
    plainText,
    beforeCursor,
    afterCursor,
    selectedText: getEditorSelectedText(editor),
    canReplaceSelection: !empty && to > from,
    cursorPosition: from,
    selectionRange: { from, to },
  };
}

function getTextOffsetAtPosition(editor: Editor, position: number) {
  const resolvedPosition = Math.min(Math.max(position, 0), editor.state.doc.content.size);
  return editor.state.doc.textBetween(0, resolvedPosition, "\n").length;
}

function getEditorDiffSnapshot(editor: Editor, chapterId: number, docVersion?: string): EditorCanvasDiffSnapshot {
  const { from, to } = editor.state.selection;
  const plainText = editor.state.doc.textBetween(0, editor.state.doc.content.size, "\n");

  return {
    chapterId,
    plainText,
    documentId: `chapter-${chapterId}`,
    ...(docVersion ? { docVersion } : {}),
    caretOffset: getTextOffsetAtPosition(editor, from),
    selection: {
      start: getTextOffsetAtPosition(editor, from),
      end: getTextOffsetAtPosition(editor, to),
    },
  };
}

function getEditorPositionAtTextOffset(editor: Editor, offset: number) {
  return getEditorPositionAtTextOffsetFromState(editor.state, offset);
}

function mapTextRangeToEditorRange(editor: Editor, range: { from: number; to: number }): EditorTextRange {
  return {
    from: getEditorPositionAtTextOffset(editor, range.from),
    to: getEditorPositionAtTextOffset(editor, range.to),
  };
}

function revealEditorTextRange(editor: Editor, range: EditorDiffTextRange) {
  const mappedRange = mapTextRangeToEditorRange(editor, { from: range.start, to: range.end });
  const from = Math.min(Math.max(mappedRange.from, 0), editor.state.doc.content.size);
  const to = Math.min(Math.max(mappedRange.to, from), editor.state.doc.content.size);
  return editor.chain().focus().setTextSelection({ from, to }).scrollIntoView().run();
}

function dispatchEditorPlainTextReplace(editor: Editor, range: EditorTextRange | null, content: string) {
  const text = content.trim();
  if (!text) return false;

  const transaction = range
    ? replacePlainTextRange(editor.state.tr, range.from, range.to, text, editor.state.schema)
    : replacePlainTextSelection(editor.state.tr, text, editor.state.schema);

  editor.view.dispatch(transaction.scrollIntoView());
  editor.commands.focus();
  return true;
}

function clearEditorInlineCompletion(view: EditorView) {
  view.dispatch(
    view.state.tr.setMeta(
      editorAiInlineCompletionPluginKey,
      createClearEditorAiInlineCompletionMeta(),
    ),
  );
}

function setEditorInlineCompletion(view: EditorView, state: EditorInlineCompletionState) {
  view.dispatch(
    view.state.tr.setMeta(
      editorAiInlineCompletionPluginKey,
      createSetEditorAiInlineCompletionMeta(state),
    ),
  );
}

const editorDiffPreviewPluginKey = new PluginKey<EditorDiffPreviewPluginState>("editorDiffPreview");

type EditorDiffPreviewPluginState = {
  preview: EditorCanvasDiffPreview;
  applied: boolean;
} | null;

type EditorDiffPreviewMeta =
  | { type: "set"; preview: EditorCanvasDiffPreview }
  | { type: "retain" }
  | { type: "clear" };

type EditorDiffPreviewOperationState = "pending" | "applied";

type VisibleEditorDiffPreviewOperation = EditorCanvasDiffPreviewOperation & {
  previewState: EditorDiffPreviewOperationState;
  rangeFrom: number;
  rangeTo: number;
};

const EDITOR_DIFF_PREVIEW_OLD_CLASS =
  "editor-diff-preview-old rounded-[2px] bg-rose-100/75 text-rose-700 line-through decoration-rose-500/60 decoration-1 dark:bg-rose-500/15 dark:text-rose-200";
const EDITOR_DIFF_PREVIEW_NEW_CLASS =
  "editor-diff-preview-new pointer-events-none select-none break-words text-emerald-800 dark:text-emerald-200";
const EDITOR_DIFF_PREVIEW_NEW_LINE_CLASS =
  "editor-diff-preview-new-line whitespace-pre-wrap rounded-[2px] bg-emerald-100/75 px-1 dark:bg-emerald-500/15";
const EDITOR_DIFF_PREVIEW_APPLIED_CLASS =
  "editor-diff-preview-applied rounded-[2px] bg-emerald-100/75 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200";
const EDITOR_DIFF_PREVIEW_APPLIED_DELETE_CLASS =
  "editor-diff-preview-applied-delete pointer-events-none select-none rounded-[2px] bg-emerald-100/75 px-1 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200";

function getEditorPlainTextFromState(state: EditorState) {
  return state.doc.textBetween(0, state.doc.content.size, "\n");
}

function getEditorDiffPreviewOperationAppliedRange(
  plainText: string,
  operation: EditorCanvasDiffPreviewOperation,
  appliedStart: number,
): { start: number; end: number } | null {
  const appliedEnd = appliedStart + operation.newText.length;
  const hasValidAppliedRange = Number.isInteger(appliedStart)
    && Number.isInteger(appliedEnd)
    && appliedStart >= 0
    && appliedEnd >= appliedStart
    && appliedEnd <= plainText.length;
  if (!hasValidAppliedRange) return null;
  if (!operation.newText) return { start: appliedStart, end: appliedEnd };
  return plainText.slice(appliedStart, appliedEnd) === operation.newText
    ? { start: appliedStart, end: appliedEnd }
    : null;
}

function getEditorDiffPreviewOperationPendingRange(
  plainText: string,
  operation: EditorCanvasDiffPreviewOperation,
): { start: number; end: number } | null {
  const { start, end } = operation.range;
  const hasValidRange = Number.isInteger(start)
    && Number.isInteger(end)
    && start >= 0
    && end >= start
    && end <= plainText.length;
  if (!hasValidRange) return null;

  if (!operation.oldText) return start === end ? { start, end } : null;
  return plainText.slice(start, end) === operation.oldText ? { start, end } : null;
}

function getVisibleEditorDiffPreviewOperations(
  state: EditorState,
  preview: EditorCanvasDiffPreview,
  showAppliedOperations: boolean,
): VisibleEditorDiffPreviewOperation[] {
  const plainText = getEditorPlainTextFromState(state);
  const operations = preview.operations.slice().sort((a, b) => a.range.start - b.range.start || a.range.end - b.range.end);
  let cumulativeDelta = 0;

  return operations.flatMap((operation) => {
    const appliedStart = operation.range.start + cumulativeDelta;
    cumulativeDelta += operation.newText.length - (operation.range.end - operation.range.start);

    const appliedRange = showAppliedOperations
      ? getEditorDiffPreviewOperationAppliedRange(plainText, operation, appliedStart)
      : null;
    const pendingRange = getEditorDiffPreviewOperationPendingRange(plainText, operation);
    const visibleState: EditorDiffPreviewOperationState | null = operation.oldText
      ? (pendingRange ? "pending" : appliedRange ? "applied" : null)
      : (appliedRange ? "applied" : pendingRange ? "pending" : null);
    const visibleRange = visibleState === "applied" ? appliedRange : pendingRange;
    if (!visibleState || !visibleRange) return [];

    return [{
      ...operation,
      previewState: visibleState,
      rangeFrom: getEditorPositionAtTextOffsetFromState(state, visibleRange.start),
      rangeTo: getEditorPositionAtTextOffsetFromState(state, visibleRange.end),
    }];
  });
}

function getEditorDiffPreviewInsertedLines(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => `+ ${line}`);
}

function appendEditorDiffPreviewInsertedLine(container: HTMLSpanElement, line: string, index: number) {
  if (index > 0) {
    container.appendChild(document.createElement("br"));
  }

  const lineElement = document.createElement("span");
  lineElement.className = EDITOR_DIFF_PREVIEW_NEW_LINE_CLASS;
  lineElement.setAttribute("data-editor-diff-preview", "new-line");
  lineElement.style.font = "inherit";
  lineElement.style.lineHeight = "inherit";
  lineElement.textContent = line;
  container.appendChild(lineElement);
}

function createEditorDiffPreviewWidget(operation: EditorCanvasDiffPreviewOperation) {
  const container = document.createElement("span");
  container.className = EDITOR_DIFF_PREVIEW_NEW_CLASS;
  container.contentEditable = "false";
  container.setAttribute("data-editor-diff-preview", "new");
  container.setAttribute("aria-hidden", "true");
  container.style.font = "inherit";
  container.style.lineHeight = "inherit";

  getEditorDiffPreviewInsertedLines(operation.newText).forEach((line, index) => {
    appendEditorDiffPreviewInsertedLine(container, line, index);
  });

  return container;
}

function createEditorDiffPreviewAppliedDeleteWidget() {
  const container = document.createElement("span");
  container.className = EDITOR_DIFF_PREVIEW_APPLIED_DELETE_CLASS;
  container.contentEditable = "false";
  container.setAttribute("data-editor-diff-preview", "applied-delete");
  container.setAttribute("aria-hidden", "true");
  container.style.font = "inherit";
  container.style.lineHeight = "inherit";
  container.textContent = `+ ${EDITOR_AI_CHAT_PANEL_TEXT.diffProposalDeletedLabel}`;
  return container;
}

function getEditorDiffPreviewInsertionOffset(operation: EditorCanvasDiffPreviewOperation) {
  return operation.range.start === operation.range.end ? operation.range.start : operation.range.end;
}

function createEditorDiffPreviewDecorations(
  state: EditorState,
  preview: EditorCanvasDiffPreview,
  showAppliedOperations: boolean,
) {
  const visibleOperations = getVisibleEditorDiffPreviewOperations(state, preview, showAppliedOperations);
  if (visibleOperations.length === 0) return DecorationSet.empty;

  const decorations: Decoration[] = [];

  visibleOperations.forEach((operation) => {
    if (operation.previewState === "applied") {
      if (operation.newText.length > 0 && operation.rangeTo > operation.rangeFrom) {
        decorations.push(
          Decoration.inline(operation.rangeFrom, operation.rangeTo, {
            class: EDITOR_DIFF_PREVIEW_APPLIED_CLASS,
            "data-editor-diff-preview": "applied",
          }),
        );
        return;
      }

      decorations.push(
        Decoration.widget(
          operation.rangeFrom,
          () => createEditorDiffPreviewAppliedDeleteWidget(),
          {
            key: `${preview.id}-${operation.id}-applied-delete`,
            side: 0,
          },
        ),
      );
      return;
    }

    if (operation.oldText && operation.range.end > operation.range.start && operation.rangeTo > operation.rangeFrom) {
      decorations.push(
        Decoration.inline(operation.rangeFrom, operation.rangeTo, {
          class: EDITOR_DIFF_PREVIEW_OLD_CLASS,
          "data-editor-diff-preview": "old",
        }),
      );
    }

    if (operation.newText.length > 0) {
      const insertionPosition = getEditorPositionAtTextOffsetFromState(
        state,
        getEditorDiffPreviewInsertionOffset(operation),
      );
      decorations.push(
        Decoration.widget(
          insertionPosition,
          () => createEditorDiffPreviewWidget(operation),
          {
            key: `${preview.id}-${operation.id}-new`,
            side: operation.range.start === operation.range.end ? 0 : 1,
          },
        ),
      );
    }
  });

  return DecorationSet.create(state.doc, decorations);
}

function setEditorDiffPreview(view: EditorView, preview: EditorCanvasDiffPreview) {
  view.dispatch(view.state.tr.setMeta(editorDiffPreviewPluginKey, { type: "set", preview } satisfies EditorDiffPreviewMeta));
}

function clearEditorDiffPreview(view: EditorView) {
  view.dispatch(view.state.tr.setMeta(editorDiffPreviewPluginKey, { type: "clear" } satisfies EditorDiffPreviewMeta));
}

function createEditorDiffPreviewExtension() {
  return Extension.create({
    name: "editorDiffPreview",

    addProseMirrorPlugins() {
      return [
        new Plugin<EditorDiffPreviewPluginState>({
          key: editorDiffPreviewPluginKey,
          state: {
            init: () => null,
            apply(transaction, value) {
              const meta = transaction.getMeta(editorDiffPreviewPluginKey) as EditorDiffPreviewMeta | undefined;
              if (meta?.type === "clear") return null;
              if (meta?.type === "set") return { preview: meta.preview, applied: false };
              if (meta?.type === "retain") return value ? { ...value, applied: true } : value;
              if (transaction.docChanged) return null;
              return value;
            },
          },
          props: {
            decorations(state: EditorState) {
              const previewState = editorDiffPreviewPluginKey.getState(state);
              if (!previewState) return DecorationSet.empty;
              return createEditorDiffPreviewDecorations(state, previewState.preview, previewState.applied);
            },
          },
        }),
      ];
    },
  });
}

function getEditorPositionAtTextOffsetFromState(state: EditorState, offset: number) {
  const targetOffset = Math.min(Math.max(offset, 0), state.doc.textBetween(0, state.doc.content.size, "\n").length);
  let currentOffset = 0;
  let resolvedPosition: number | null = null;

  state.doc.descendants((node, position) => {
    if (resolvedPosition !== null) return false;
    if (!node.isBlock) return true;

    const blockTextLength = node.textContent.length;
    const blockStart = currentOffset;
    const blockEnd = blockStart + blockTextLength;

    if (targetOffset >= blockStart && targetOffset <= blockEnd) {
      if (blockTextLength === 0) {
        resolvedPosition = position + 1;
        return false;
      }

      resolvedPosition = position + 1 + (targetOffset - blockStart);
      return false;
    }

    currentOffset = blockEnd + 1;
    return false;
  });

  return Math.min(Math.max(resolvedPosition ?? state.doc.content.size, 0), state.doc.content.size);
}

interface EditorCanvasProps {
  chapter: EditorChapter | null;
  onTitleChange: (value: string) => void;
  onContentCountChange: (count: number) => void;
  layout?: "single" | "split";
  headerContent?: ReactNode;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  emptyStateActionLabel?: string;
  syncContent?: string[] | null;
  saveStatus?: EditorSaveStatus;
  diffPreview?: EditorCanvasDiffPreview | null;
  onContentChange?: (content: string[]) => void;
  onContentCommit?: (content: string[]) => void;
  aiShortcutBindings?: EditorAiShortcutBinding[];
  onAiQuickAction?: (actionId: EditorAiQuickActionId) => void;
  onAiQuickInlineCancel?: () => void;
  onSelectionTextChange?: (selectedText: string) => void;
  onPolishSelection?: (selectedText: string) => void;
  onCanvasClick?: () => void;
}

function getEditorLayoutStyles(settings: EditorLayoutSettings): CSSProperties {
  return {
    "--editor-title-font-size": `${settings.titleFontSizePx}px`,
    "--editor-title-line-height": `${settings.titleLineHeightPx}px`,
    "--editor-content-font-size": `${settings.contentFontSizePx}px`,
    "--editor-content-line-height": String(settings.contentLineHeight),
    "--editor-paragraph-spacing": `${settings.paragraphSpacingPx}px`,
  } as CSSProperties;
}

function ChapterTitleBar({
  titleValue,
  onTitleChange,
}: {
  titleValue: string;
  onTitleChange: (value: string) => void;
}) {
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        className="size-9 shrink-0 rounded-md border-0 bg-transparent text-[#64748b] shadow-none transition-all duration-200 hover:bg-[#f8fbff] hover:text-[#475569] active:scale-[0.97] dark:text-muted-foreground dark:hover:bg-white/[0.03]"
      >
        <Sparkles className="size-4" />
      </Button>

      <div className="min-w-0 flex-1 self-stretch flex items-center">
        <Input
          value={titleValue}
          onChange={(event) => onTitleChange(event.target.value)}
          aria-label="章节标题"
          maxLength={35}
          className="h-full rounded-none border-0 bg-transparent px-0 py-0 text-[length:var(--editor-title-font-size)] leading-[var(--editor-title-line-height)] font-semibold text-[#1f2937] shadow-none focus-visible:ring-0 md:text-[length:var(--editor-title-font-size)] dark:text-foreground"
        />
      </div>

      <span className="shrink-0 text-sm font-medium text-[#64748b]">
        {titleValue.length} / 35
      </span>
    </>
  );
}

export const EditorCanvas = forwardRef<EditorCanvasHandle, EditorCanvasProps>(function EditorCanvas({
  chapter,
  onTitleChange,
  onContentCountChange,
  layout = "single",
  headerContent,
  emptyStateTitle,
  emptyStateDescription,
  emptyStateActionLabel,
  syncContent,
  saveStatus = "idle",
  diffPreview,
  onContentChange,
  onContentCommit,
  aiShortcutBindings,
  onAiQuickAction,
  onAiQuickInlineCancel,
  onSelectionTextChange,
  onPolishSelection,
  onCanvasClick,
}: EditorCanvasProps, ref) {
  const editorDocument = useMemo(() => createEditorDocument(chapter?.content ?? []), [chapter?.content]);
  const [contentCount, setContentCount] = useState(chapter ? countTextWords(chapter.content) : 0);
  const [selectionCount, setSelectionCount] = useState(0);
  const isSplitLayout = layout === "split";
  const internalChangeRef = useRef(false);
  const programmaticUpdateRef = useRef(false);
  const commitNextContentChangeRef = useRef(false);
  const aiShortcutBindingsRef = useRef<EditorAiShortcutBinding[]>(aiShortcutBindings ?? []);
  const onAiQuickActionRef = useRef<typeof onAiQuickAction>(onAiQuickAction);
  const onAiQuickInlineCancelRef = useRef<typeof onAiQuickInlineCancel>(onAiQuickInlineCancel);
  const editorLayoutStyles = useMemo(() => getEditorLayoutStyles(EDITOR_LAYOUT), []);

  useEffect(() => {
    aiShortcutBindingsRef.current = aiShortcutBindings ?? [];
  }, [aiShortcutBindings]);

  useEffect(() => {
    onAiQuickActionRef.current = onAiQuickAction;
  }, [onAiQuickAction]);

  useEffect(() => {
    onAiQuickInlineCancelRef.current = onAiQuickInlineCancel;
  }, [onAiQuickInlineCancel]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      TextStyle,
      Color,
      StarterKit.configure({
        // @ts-expect-error -- doc extension configuration is valid at runtime but not typed in StarterKitOptions
        doc: {
          HTMLAttributes: {
            style:
              "font-size: var(--editor-content-font-size); line-height: var(--editor-content-line-height);",
          },
        },
      }),
      Placeholder.configure({
        placeholder: "开始输入正文内容",
      }),
      EditorAiInlineCompletion,
      createEditorDiffPreviewExtension(),
    ],
    content: editorDocument,
    editorProps: {
      attributes: {
        class:
          "chapter-rich-editor px-1 py-2 text-[#374151] focus:outline-none dark:text-foreground/95 md:px-2 md:py-4",
        style:
          "font-size: var(--editor-content-font-size); line-height: var(--editor-content-line-height);",
      },
      handlePaste: (view, event) => {
        const plainText = event.clipboardData?.getData("text/plain");
        if (plainText === undefined) return false;

        event.preventDefault();
        programmaticUpdateRef.current = false;
        const transaction = view.state.tr.replaceSelection(createPlainTextPasteSlice(plainText, view.state.schema));
        view.dispatch(transaction.scrollIntoView());
        return true;
      },
      handleKeyDown: (view, event) => {
        const inlineCompletion = getEditorAiInlineCompletionState(view.state);

        if (event.key === "Tab" && inlineCompletion) {
          event.preventDefault();
          const text = inlineCompletion.text.trim();
          const canInsert = inlineCompletion.displayKind !== "progress" && Boolean(text);
          if (!canInsert) {
            appMessage.info(EDITOR_AI_QUICK_ACTION_TEXT.continueWaitingHint);
            return true;
          }
          onAiQuickInlineCancelRef.current?.();
          programmaticUpdateRef.current = false;
          commitNextContentChangeRef.current = true;
          const transaction = replacePlainTextRange(
            view.state.tr,
            inlineCompletion.anchor,
            inlineCompletion.anchor,
            text,
            view.state.schema,
          );
          view.dispatch(transaction.scrollIntoView());
          appMessage.success(EDITOR_AI_QUICK_ACTION_TEXT.continueAcceptedMessage);
          return true;
        }

        if (event.key === "Escape" && inlineCompletion) {
          event.preventDefault();
          clearEditorInlineCompletion(view);
          onAiQuickInlineCancelRef.current?.();
          return true;
        }

        const actionId = resolveEditorAiShortcutAction(event, aiShortcutBindingsRef.current);
        if (!actionId) return false;

        event.preventDefault();
        onAiQuickActionRef.current?.(actionId);
        return true;
      },
    },
    onCreate: ({ editor: currentEditor }) => {
      const count = countTextWords(currentEditor.getText());
      setContentCount(count);
      onContentCountChange(count);
    },
    onUpdate: ({ editor: currentEditor }) => {
      const count = countTextWords(currentEditor.getText());
      setContentCount(count);
      onContentCountChange(count);
      if (programmaticUpdateRef.current) {
        programmaticUpdateRef.current = false;
        return;
      }
      internalChangeRef.current = true;
      const nextContent = extractParagraphsFromDoc(currentEditor.getJSON());
      const shouldCommitContent = commitNextContentChangeRef.current;
      commitNextContentChangeRef.current = false;
      if (shouldCommitContent && onContentCommit) {
        onContentCommit(nextContent);
        return;
      }
      onContentChange?.(nextContent);
    },
    onSelectionUpdate: ({ editor: currentEditor }) => {
      const selectedText = getEditorSelectedText(currentEditor);
      setSelectionCount(selectedText.replace(/\s/g, "").length);
      onSelectionTextChange?.(selectedText);
    },
  });

  useImperativeHandle(ref, () => ({
    insertTextAtSelection: (content: string) => {
      if (!editor || !chapter) return false;
      return dispatchEditorPlainTextReplace(editor, null, content);
    },
    insertTextAtPosition: (position: number, content: string) => {
      if (!editor || !chapter) return false;
      const resolvedPosition = Math.min(Math.max(position, 0), editor.state.doc.content.size);
      return dispatchEditorPlainTextReplace(editor, { from: resolvedPosition, to: resolvedPosition }, content);
    },
    insertTextAtEnd: (content: string) => {
      if (!editor || !chapter) return false;
      return dispatchEditorPlainTextReplace(editor, { from: editor.state.doc.content.size, to: editor.state.doc.content.size }, content);
    },
    replaceTextRange: (range: EditorTextRange, content: string) => {
      if (!editor || !chapter) return false;
      const from = Math.min(Math.max(range.from, 0), editor.state.doc.content.size);
      const to = Math.min(Math.max(range.to, from), editor.state.doc.content.size);
      return dispatchEditorPlainTextReplace(editor, { from, to }, content);
    },
    replaceTextRanges: (operations: Array<{ range: EditorTextRange; content: string }>) => {
      if (!editor || !chapter || operations.length === 0) return false;
      let transaction = editor.state.tr;

      for (const operation of operations) {
        const mappedRange = mapTextRangeToEditorRange(editor, operation.range);
        const from = Math.min(Math.max(mappedRange.from, 0), editor.state.doc.content.size);
        const to = Math.min(Math.max(mappedRange.to, from), editor.state.doc.content.size);
        transaction = operation.content
          ? replacePlainTextRange(transaction, from, to, operation.content, editor.state.schema)
          : transaction.delete(from, to);
      }

      if (!transaction.docChanged) return false;
      transaction = transaction.setMeta(editorDiffPreviewPluginKey, { type: "retain" } satisfies EditorDiffPreviewMeta);
      editor.view.dispatch(transaction.scrollIntoView());
      editor.commands.focus();
      return true;
    },
    revealTextRange: (range: EditorDiffTextRange) => {
      if (!editor || !chapter) return false;
      return revealEditorTextRange(editor, range);
    },
    getSnapshot: () => {
      if (!editor || !chapter) return null;
      return getEditorSnapshot(editor, chapter.id);
    },
    getDiffSnapshot: (docVersion?: string) => {
      if (!editor || !chapter) return null;
      return getEditorDiffSnapshot(editor, chapter.id, docVersion);
    },
    setInlineCompletion: (state: EditorInlineCompletionState) => {
      const displayText = state.displayText ?? state.text;
      if (!editor || !chapter || state.chapterId !== chapter.id || (!state.text.trim() && !displayText.trim())) return false;
      setEditorInlineCompletion(editor.view, state);
      return getEditorAiInlineCompletionState(editor.state)?.createdAt === state.createdAt;
    },
    clearInlineCompletion: () => {
      if (!editor) return;
      clearEditorInlineCompletion(editor.view);
    },
    acceptInlineCompletion: () => {
      if (!editor || !chapter) return false;
      const inlineCompletion = getEditorAiInlineCompletionState(editor.state);
      if (!inlineCompletion || inlineCompletion.displayKind === "progress") return false;
      commitNextContentChangeRef.current = true;
      return dispatchEditorPlainTextReplace(
        editor,
        { from: inlineCompletion.anchor, to: inlineCompletion.anchor },
        inlineCompletion.text,
      );
    },
  }), [chapter, editor]);

  useEffect(() => {
    if (!editor) return;
    programmaticUpdateRef.current = true;
    editor.commands.setContent(editorDocument);
    queueMicrotask(() => {
      programmaticUpdateRef.current = false;
    });
  }, [chapter?.id, editor, editorDocument]);

  useEffect(() => {
    if (!editor || !syncContent) return;
    if (internalChangeRef.current) {
      internalChangeRef.current = false;
      return;
    }
    const currentContent = extractParagraphsFromDoc(editor.getJSON());
    if (!editorContentEqual(currentContent, syncContent)) {
      programmaticUpdateRef.current = true;
      editor.commands.setContent(createEditorDocument(syncContent));
      queueMicrotask(() => {
        programmaticUpdateRef.current = false;
      });
    }
  }, [syncContent, editor]);

  useEffect(() => {
    if (!editor) return;
    if (diffPreview && chapter && diffPreview.chapterId === chapter.id) {
      setEditorDiffPreview(editor.view, diffPreview);
      return;
    }
    clearEditorDiffPreview(editor.view);
  }, [chapter, diffPreview, editor]);

  const handleToolbarAction = async (actionId: EditorToolbarActionId) => {
    if (!editor) return;

    switch (actionId) {
      case "undo":
        editor.chain().focus().undo().run();
        break;
      case "redo":
        editor.chain().focus().redo().run();
        break;
      case "copy":
        await navigator.clipboard.writeText(editor.getText());
        break;
      case "focus":
        editor.chain().focus("end").run();
        break;
      case "smartFormat": {
        const currentParagraphs = extractParagraphsFromDoc(editor.getJSON());
        if (countTextWords(currentParagraphs) === 0) {
          appMessage.info(EDITOR_UI_TEXT.smartFormatEmpty);
          break;
        }

        // if (!window.confirm(EDITOR_UI_TEXT.smartFormatConfirm)) {
        //   break;
        // }

        const formattedContent = smartFormatRichEditorDocument(getEditorDocument(editor));
        if (editorContentEqual(currentParagraphs, formattedContent.paragraphs)) {
          appMessage.info(EDITOR_UI_TEXT.smartFormatNoChange);
          break;
        }

        programmaticUpdateRef.current = true;
        editor.commands.setContent(formattedContent.document as Content);
        onContentChange?.(formattedContent.paragraphs);
        appMessage.success(EDITOR_UI_TEXT.smartFormatSuccess);
        queueMicrotask(() => {
          programmaticUpdateRef.current = false;
        });
        editor.chain().focus("end").run();
        break;
      }
      default:
        editor.chain().focus().run();
        break;
    }
  };

  return (
    <section
      style={editorLayoutStyles}
      className={cn(
        "relative flex h-full min-w-0 flex-1 flex-col overflow-hidden border border-[#e7edf5] bg-white/98 dark:border-white/10 dark:bg-card/95",
        isSplitLayout
          ? "rounded-none shadow-none"
          : "rounded-[24px] shadow-[0_10px_24px_rgba(188,201,220,0.14)] dark:shadow-none",
      )}
    >
      <div className={cn("flex items-center gap-1 border-b border-[#edf2f7] px-3 py-2 dark:border-white/10", isSplitLayout && "min-h-12")}>
        <EditorCanvasToolbar disabled={!chapter} onAction={handleToolbarAction} />
      </div>

      {chapter ? (
        <div
          className={cn(
            "flex items-center gap-2 border-b border-[#edf2f7] bg-white px-4 py-0 dark:border-white/10 dark:bg-card",
            isSplitLayout ? "md:px-4" : "md:px-6",
          )}
        >
          <ChapterTitleBar key={chapter.id} titleValue={chapter.title} onTitleChange={onTitleChange} />
        </div>
      ) : headerContent ? (
        <div
          className={cn(
            "flex items-center justify-between gap-3 border-b border-[#edf2f7] bg-white px-4 py-2 dark:border-white/10 dark:bg-card",
            isSplitLayout ? "md:px-4" : "md:px-6",
          )}
        >
          {headerContent}
        </div>
      ) : null}

      <div
        className={cn(
          "editor-canvas-scroll relative min-h-0 flex-1 overflow-y-auto bg-[radial-gradient(circle_at_center,rgba(241,245,249,0.8)_0%,rgba(244,247,252,0.62)_26%,rgba(248,250,252,0.2)_56%,rgba(255,255,255,0)_72%)] px-0",
          chapter && "cursor-text",
        )}
        onClick={(event) => {
          if (!chapter || !editor) {
            onCanvasClick?.();
            return;
          }

          const target = event.target as HTMLElement;
          if (target.closest("button,a,input,textarea,select,[role='button'],[data-editor-diff-preview='true']")) return;
          if (target.closest(".ProseMirror")) return;

          editor.chain().focus("end").run();
        }}
      >
        {chapter ? (
          <>
            {editor ? (
              <EditorSelectionMenu
                editor={editor}
                selectionCount={selectionCount}
                onPolishSelection={onPolishSelection}
              />
            ) : null}

            <EditorContent
              key={chapter.id}
              editor={editor}
              className={cn("pt-0", !editor && "opacity-0")}
            />
          </>
        ) : (
          <EditorCanvasEmptyState
            title={emptyStateTitle}
            description={emptyStateDescription}
            actionLabel={emptyStateActionLabel}
          />
        )}
      </div>

      {chapter ? (
        <div className="pointer-events-none absolute bottom-2 right-3 z-50 flex items-center gap-2 text-sm text-[rgb(51,54,57)] dark:text-[rgba(255,255,255,0.82)]">
          {saveStatus !== "idle" && saveStatus !== "saved" ? (
            <span
              className={cn(
                "text-xs text-[#64748b] dark:text-muted-foreground",
                saveStatus === "failed" && "text-[#dc2626] dark:text-[#f87171]",
              )}
            >
              {EDITOR_SAVE_STATUS_TEXT[saveStatus]}
            </span>
          ) : null}
          <span>{contentCount}</span>
        </div>
      ) : null}
    </section>
  );
});
