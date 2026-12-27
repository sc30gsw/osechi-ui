import { isServer } from "@solidjs/web";
import { DEV } from "solid-js";

export function warnDuringDevelopment(message: () => string): void {
  if (DEV) console.warn(`[osechi] ${message()}`);
}

export function warnInTheBrowserDuringDevelopment(message: () => string): void {
  if (!isServer) warnDuringDevelopment(message);
}
