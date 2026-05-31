"use client";

import { Fragment, type ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AiMarkdownBlockActionPayload {
  text: string;
  index: number;
}

interface AiMarkdownContentProps {
  content: string;
  className?: string;
  renderBlockActions?: (payload: AiMarkdownBlockActionPayload) => ReactNode;
}

function renderAiMarkdownInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)]\((https?:\/\/[^\s)]+)\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      nodes.push(text.slice(lastIndex, matchIndex));
    }

    if (match[2]) {
      nodes.push(<strong key={`strong-${matchIndex}`}>{match[2]}</strong>);
    } else if (match[3]) {
      nodes.push(<em key={`em-${matchIndex}`}>{match[3]}</em>);
    } else if (match[4]) {
      nodes.push(
        <code key={`code-${matchIndex}`} className="rounded bg-emerald-50 px-1 py-0.5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          {match[4]}
        </code>,
      );
    } else if (match[5] && match[6]) {
      nodes.push(
        <a key={`link-${matchIndex}`} href={match[6]} target="_blank" rel="noreferrer" className="text-emerald-600 underline underline-offset-4 dark:text-emerald-300">
          {match[5]}
        </a>,
      );
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function AiMarkdownContent({ content, className, renderBlockActions }: AiMarkdownContentProps) {
  const lines = content.trim().replace(/\r\n?/g, "\n").split("\n");
  const nodes: ReactNode[] = [];
  let codeLines: string[] | null = null;
  let codeStartIndex = 0;

  const wrapBlock = (node: ReactNode, text: string, key: string) => {
    const actions = renderBlockActions?.({ text, index: nodes.length });
    if (!actions) return node;

    return (
      <div key={key} className="group/ai-markdown-block relative rounded-lg transition-colors duration-200 hover:bg-emerald-50/35 dark:hover:bg-emerald-500/5">
        {node}
        {actions}
      </div>
    );
  };

  const pushCodeBlock = (key: string) => {
    const codeText = codeLines?.join("\n") ?? "";
    nodes.push(
      wrapBlock(
        <pre className="my-3 overflow-x-auto rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs leading-6 text-slate-700 [scrollbar-color:rgba(16,185,129,0.22)_transparent] [scrollbar-width:thin] dark:border-white/10 dark:bg-white/5 dark:text-muted-foreground">
          <code>{codeText}</code>
        </pre>,
        codeText,
        key,
      ),
    );
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      if (codeLines) {
        pushCodeBlock(`code-${codeStartIndex}`);
        codeLines = null;
        return;
      }

      codeLines = [];
      codeStartIndex = index;
      return;
    }

    if (codeLines) {
      codeLines.push(line);
      return;
    }

    if (!trimmed) {
      nodes.push(<div key={`space-${index}`} className="h-3" />);
      return;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      nodes.push(<hr key={`hr-${index}`} className="my-4 border-emerald-100 dark:border-white/10" />);
      return;
    }

    if (trimmed.startsWith("### ")) {
      const text = trimmed.slice(4);
      nodes.push(wrapBlock(<h4 className="pt-3 text-sm font-bold text-slate-900 dark:text-foreground">{renderAiMarkdownInline(text)}</h4>, text, `heading-3-${index}`));
      return;
    }

    if (trimmed.startsWith("## ")) {
      const text = trimmed.slice(3);
      nodes.push(wrapBlock(<h3 className="pt-4 text-base font-bold text-slate-900 dark:text-foreground">{renderAiMarkdownInline(text)}</h3>, text, `heading-2-${index}`));
      return;
    }

    if (trimmed.startsWith("# ")) {
      const text = trimmed.slice(2);
      nodes.push(wrapBlock(<h2 className="pt-4 text-lg font-bold text-slate-900 dark:text-foreground">{renderAiMarkdownInline(text)}</h2>, text, `heading-1-${index}`));
      return;
    }

    if (trimmed.startsWith("> ")) {
      const text = trimmed.slice(2);
      nodes.push(
        wrapBlock(
          <blockquote className="border-l-2 border-emerald-300 pl-3 text-slate-500 dark:border-emerald-500/50 dark:text-muted-foreground">
            {renderAiMarkdownInline(text)}
          </blockquote>,
          text,
          `blockquote-${index}`,
        ),
      );
      return;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const text = trimmed.replace(/^[-*]\s+/, "");
      nodes.push(wrapBlock(<p className="pl-4 before:mr-2 before:text-emerald-500 before:content-['•']">{renderAiMarkdownInline(text)}</p>, text, `list-${index}`));
      return;
    }

    const orderedMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
    if (orderedMatch) {
      const text = orderedMatch[2];
      nodes.push(
        wrapBlock(
          <p className="pl-4">
            <span className="mr-2 text-emerald-600 dark:text-emerald-300">{orderedMatch[1]}.</span>
            {renderAiMarkdownInline(text)}
          </p>,
          text,
          `ordered-${index}`,
        ),
      );
      return;
    }

    nodes.push(wrapBlock(<p>{renderAiMarkdownInline(trimmed)}</p>, trimmed, `paragraph-${index}`));
  });

  if (codeLines) {
    pushCodeBlock(`code-${codeStartIndex}`);
  }

  return (
    <div className={cn("space-y-1.5 break-words", className)}>
      {nodes.map((node, index) => (
        <Fragment key={index}>{node}</Fragment>
      ))}
    </div>
  );
}