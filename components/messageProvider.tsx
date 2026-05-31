"use client";

import { CheckCircle2, CircleAlert, Info, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { UI_MESSAGE_DEFAULTS } from "@/lib/config/constants";
import { cn } from "@/lib/utils";
import { subscribeAppMessage, type AppMessageState } from "@/lib/utils/message";

const MESSAGE_ICON = {
  loading: Loader2,
  success: CheckCircle2,
  error: CircleAlert,
  info: Info,
} as const;

const MESSAGE_ICON_CLASS = {
  loading: "animate-spin text-emerald-600",
  success: "text-emerald-600",
  error: "text-destructive",
  info: "text-primary",
} as const;

interface VisibleMessage extends AppMessageState {
  leaving?: boolean;
}

function MessageToast({ message }: { message: VisibleMessage }) {
  const Icon = MESSAGE_ICON[message.type];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-10 items-center gap-2 rounded-md border border-border/70 bg-card px-5 py-2 text-sm text-card-foreground shadow-lg transition-all duration-200 ease-out",
        message.leaving
          ? "-translate-y-2 scale-95 opacity-0"
          : "translate-y-0 scale-100 opacity-100 animate-in fade-in-0 slide-in-from-top-2",
      )}
    >
      <Icon className={cn("size-4", MESSAGE_ICON_CLASS[message.type])} />
      <span>{message.message}</span>
    </div>
  );
}

export function MessageProvider() {
  const [messages, setMessages] = useState<VisibleMessage[]>([]);

  useEffect(() => {
    const removeMessage = (id: string) => {
      setMessages((current) => current.map((item) => (item.id === id ? { ...item, leaving: true } : item)));
      window.setTimeout(() => {
        setMessages((current) => current.filter((item) => item.id !== id));
      }, UI_MESSAGE_DEFAULTS.dismissAnimationMs);
    };

    return subscribeAppMessage((event) => {
      if (event.action === "clear") {
        setMessages((current) => current.map((item) => ({ ...item, leaving: true })));
        window.setTimeout(() => setMessages([]), UI_MESSAGE_DEFAULTS.dismissAnimationMs);
        return;
      }

      if (event.action === "hide") {
        if (event.id) {
          removeMessage(event.id);
          return;
        }

        const latestMessage = messages.at(-1);
        if (latestMessage) {
          removeMessage(latestMessage.id);
        }
        return;
      }

      setMessages((current) => {
        const nextMessage: VisibleMessage = { ...event.message, leaving: false };
        const retainedMessages = current.filter((item) => item.id !== event.message.id);

        if (nextMessage.type === "loading") {
          return [...retainedMessages, nextMessage];
        }

        const loadingMessages = retainedMessages.filter((item) => item.type === "loading");
        const normalMessages = retainedMessages.filter((item) => item.type !== "loading");
        const visibleNormalMessages = [...normalMessages, nextMessage].slice(-UI_MESSAGE_DEFAULTS.maxToastCount);

        return [...loadingMessages, ...visibleNormalMessages];
      });

      if (event.message.durationMs > 0) {
        window.setTimeout(() => removeMessage(event.message.id), event.message.durationMs);
      }
    });
  }, [messages]);

  const loadingMessage = useMemo(
    () => messages.findLast((message) => message.type === "loading" && !message.leaving),
    [messages],
  );
  const normalMessages = useMemo(
    () => messages.filter((message) => message.type !== "loading"),
    [messages],
  );

  return (
    <>
      {loadingMessage?.mask ? (
        <div className="fixed inset-0 z-[70] bg-muted-foreground/25 transition-opacity duration-200" />
      ) : null}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[80] flex flex-col items-center gap-2 px-4">
        {loadingMessage ? <MessageToast message={loadingMessage} /> : null}
        {!loadingMessage
          ? normalMessages.map((message) => <MessageToast key={message.id} message={message} />)
          : null}
      </div>
    </>
  );
}