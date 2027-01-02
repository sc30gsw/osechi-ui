import { isServer } from "@solidjs/web";
import { DEV } from "solid-js";

export function shown(given: unknown): string {
  const written = JSON.stringify(given, (_, each: unknown) =>
    typeof each === "bigint" ? `${each}n` : each,
  );
  return written ?? typeof given;
}

export function warnDuringDevelopment(message: () => string): void {
  if (DEV) console.warn(`[osechi] ${message()}`);
}

export function warnInTheBrowserDuringDevelopment(message: () => string): void {
  if (!isServer) warnDuringDevelopment(message);
}
