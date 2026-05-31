import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { EDITOR_AI_QUICK_ACTION_TEXT } from "@/lib/config/constants";
import type { EditorInlineCompletionState } from "@/types/workEditor";

export type EditorAiInlineCompletionMeta =
  | { type: "set"; state: EditorInlineCompletionState }
  | { type: "clear" };

export const editorAiInlineCompletionPluginKey = new PluginKey<EditorInlineCompletionState | null>(
  "editorAiInlineCompletion",
);

function createInlineCompletionWidget(state: EditorInlineCompletionState) {
  const container = document.createElement("span");
  container.className = "editor-ai-inline-completion pointer-events-none mt-2 block w-full select-none rounded-lg border border-sky-200/70 bg-sky-50/70 px-3 py-2 text-[#8aa0bd] shadow-sm dark:border-sky-500/25 dark:bg-sky-950/20 dark:text-muted-foreground/75";
  container.setAttribute("aria-hidden", "true");

  const content = document.createElement("span");
  content.className = "block whitespace-pre-wrap";
  content.textContent = (state.displayText ?? state.text).replace(/^(?:\r?\n)+/, "");
  container.appendChild(content);

  const hintRow = document.createElement("span");
  hintRow.className = "mt-2 flex justify-end";

  const hint = document.createElement("span");
  hint.className = "inline-flex items-center rounded-full border border-sky-200 bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-sky-700 shadow-sm dark:border-sky-500/30 dark:bg-sky-950/60 dark:text-sky-200";
  hint.textContent = state.text.trim()
    ? EDITOR_AI_QUICK_ACTION_TEXT.continueHint
    : EDITOR_AI_QUICK_ACTION_TEXT.continueWaitingHint;
  hintRow.appendChild(hint);
  container.appendChild(hintRow);

  return container;
}

export function getEditorAiInlineCompletionState(state: EditorState) {
  return editorAiInlineCompletionPluginKey.getState(state) ?? null;
}

export function createSetEditorAiInlineCompletionMeta(state: EditorInlineCompletionState): EditorAiInlineCompletionMeta {
  return { type: "set", state };
}

export function createClearEditorAiInlineCompletionMeta(): EditorAiInlineCompletionMeta {
  return { type: "clear" };
}

export const EditorAiInlineCompletion = Extension.create({
  name: "editorAiInlineCompletion",

  addProseMirrorPlugins() {
    return [
      new Plugin<EditorInlineCompletionState | null>({
        key: editorAiInlineCompletionPluginKey,
        state: {
          init: () => null,
          apply(transaction, value, _oldState, newState) {
            const meta = transaction.getMeta(editorAiInlineCompletionPluginKey) as EditorAiInlineCompletionMeta | undefined;

            if (meta?.type === "clear") {
              return null;
            }

            if (meta?.type === "set") {
              const text = meta.state.text.trim();
              const displayText = meta.state.displayText ?? meta.state.text;
              if (!text && !displayText.trim()) return null;
              const anchor = Math.min(Math.max(meta.state.anchor, 0), newState.doc.content.size);
              return {
                ...meta.state,
                text,
                displayText,
                anchor,
              };
            }

            if (!value) return null;
            if (transaction.docChanged) return null;

            const anchor = Math.min(Math.max(transaction.mapping.map(value.anchor), 0), newState.doc.content.size);

            return {
              ...value,
              anchor,
            };
          },
        },
        props: {
          decorations(state) {
            const inlineCompletion = getEditorAiInlineCompletionState(state);
            if (!inlineCompletion) return DecorationSet.empty;
            if (inlineCompletion.anchor > state.doc.content.size) return DecorationSet.empty;

            return DecorationSet.create(state.doc, [
              Decoration.widget(
                inlineCompletion.anchor,
                () => createInlineCompletionWidget(inlineCompletion),
                {
                  key: `${inlineCompletion.chapterId}:${inlineCompletion.anchor}:${inlineCompletion.createdAt}`,
                  side: 1,
                },
              ),
            ]);
          },
        },
      }),
    ];
  },
});