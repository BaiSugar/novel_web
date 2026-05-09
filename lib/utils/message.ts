import { UI_MESSAGE_DEFAULTS, UI_MESSAGE_TEXT } from "@/lib/config/constants";

export type AppMessageType = "loading" | "success" | "error" | "info";

export interface AppMessageOptions {
  id?: string;
  type?: AppMessageType;
  message?: string;
  durationMs?: number;
  mask?: boolean;
}

export interface AppMessageState {
  id: string;
  type: AppMessageType;
  message: string;
  durationMs: number;
  mask: boolean;
}

type MessageEvent =
  | { action: "show"; message: AppMessageState }
  | { action: "hide"; id?: string }
  | { action: "clear" };

type MessageListener = (event: MessageEvent) => void;

const listeners = new Set<MessageListener>();

function createMessageId() {
  return `message-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeMessage(options: AppMessageOptions | string): AppMessageState {
  const nextOptions = typeof options === "string" ? { message: options } : options;
  const type = nextOptions.type ?? "info";

  return {
    id: nextOptions.id ?? createMessageId(),
    type,
    message: nextOptions.message ?? UI_MESSAGE_TEXT[type],
    durationMs: nextOptions.durationMs ?? (type === "loading" ? 0 : UI_MESSAGE_DEFAULTS.durationMs),
    mask: nextOptions.mask ?? type === "loading",
  };
}

function emit(event: MessageEvent) {
  listeners.forEach((listener) => listener(event));
}

export function subscribeAppMessage(listener: MessageListener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function showAppMessage(options: AppMessageOptions | string) {
  const message = normalizeMessage(options);
  emit({ action: "show", message });
  return message.id;
}

export function hideAppMessage(id?: string) {
  emit({ action: "hide", id });
}

export function clearAppMessages() {
  emit({ action: "clear" });
}

export const appMessage = {
  show: showAppMessage,
  hide: hideAppMessage,
  clear: clearAppMessages,
  loading(message: string = UI_MESSAGE_TEXT.loading, options: Omit<AppMessageOptions, "message" | "type"> = {}) {
    return showAppMessage({ ...options, type: "loading", message });
  },
  success(message: string = UI_MESSAGE_TEXT.success, options: Omit<AppMessageOptions, "message" | "type"> = {}) {
    return showAppMessage({ ...options, type: "success", message });
  },
  error(message: string = UI_MESSAGE_TEXT.error, options: Omit<AppMessageOptions, "message" | "type"> = {}) {
    return showAppMessage({ ...options, type: "error", message });
  },
  info(message: string = UI_MESSAGE_TEXT.info, options: Omit<AppMessageOptions, "message" | "type"> = {}) {
    return showAppMessage({ ...options, type: "info", message });
  },
};