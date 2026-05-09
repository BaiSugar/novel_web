import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export { appMessage, clearAppMessages, hideAppMessage, showAppMessage, subscribeAppMessage } from "./utils/message";
export type { AppMessageOptions, AppMessageState, AppMessageType } from "./utils/message";
