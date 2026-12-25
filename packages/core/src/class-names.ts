import type { JSX } from "@solidjs/web";

export function classNamesIn(given: JSX.ClassValue): string[] {
  if (Array.isArray(given)) return given.flatMap(classNamesIn);
  if (typeof given === "object" && given !== null) {
    return Object.entries(given).flatMap(([name, on]) => (on ? classNamesIn(name) : []));
  }
  if (typeof given !== "string" && typeof given !== "number") return [];
  return String(given)
    .split(/[\t\n\f\r ]+/)
    .filter(Boolean);
}
