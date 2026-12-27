import { isServer } from "@solidjs/web";
import { DEV } from "solid-js";

export function shown(given: unknown): string {
  return typeof given === "bigint" ? `${given}n` : (JSON.stringify(given) ?? typeof given);
}

export function warnInTheBrowserDuringDevelopment(message: () => string): void {
  if (DEV && !isServer) console.warn(`[osechi] ${message()}`);
}
