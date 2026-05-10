import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function countTextWords(content: string | string[]) {
  const text = Array.isArray(content) ? content.join("") : content;
  return text.replace(/\s/g, "").length;
}

export function serializeEditorContent(content: string | string[]) {
  return Array.isArray(content) ? content.join("\n") : content;
}

export function parseEditorContent(content: string) {
  return content ? content.split(/\r?\n/) : [];
}

export { appMessage, clearAppMessages, hideAppMessage, showAppMessage, subscribeAppMessage } from "./utils/message";
export type { AppMessageOptions, AppMessageState, AppMessageType } from "./utils/message";
