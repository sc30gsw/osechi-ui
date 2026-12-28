import { isServer } from "@solidjs/web";
import { DEV } from "solid-js";

export function shown(given: unknown): string {
  const written = JSON.stringify(given, (_, each: unknown) =>
    typeof each === "bigint" ? `${each}n` : each,
  );
  return written ?? typeof given;
}

export function warnInTheBrowserDuringDevelopment(message: () => string): void {
  if (DEV && !isServer) console.warn(`[osechi] ${message()}`);
}
