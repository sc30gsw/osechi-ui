import type { Entries, Entry } from "#/src/spec.ts";

export const anyRest = "*";

function entryNamed(entries: Entries, name: string): Entry | undefined {
  if (Object.hasOwn(entries, name)) return entries[name];
  const pattern = Object.keys(entries).find(
    (key) => key.endsWith(anyRest) && name.startsWith(key.slice(0, -anyRest.length)),
  );
  return pattern === undefined ? undefined : entries[pattern];
}

function takes({ literals, open, object }: Entry, value: unknown): boolean {
  if (literals.some((literal) => literal === value)) return true;
  if (typeof value === "string") return open === "text" || open === "text-or-number";
  if (typeof value === "number") return open === "number" || open === "text-or-number";
  return object && typeof value === "object" && value !== null;
}

export function refusalOf(entries: Entries, value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return "Write a JSON object.";
  }
  for (const [name, given] of Object.entries(value)) {
    const entry = entryNamed(entries, name);
    if (entry === undefined) return `This prop takes no ${JSON.stringify(name)}.`;
    if (!takes(entry, given))
      return `${JSON.stringify(name)} does not take ${JSON.stringify(given)}.`;
  }
  return undefined;
}
