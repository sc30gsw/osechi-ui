export type HeldColorScheme = "light" | "dark" | "auto";

export type WrittenColorScheme = "light" | "dark";

export type NestedScheme = "own" | "pass" | "throw";

export function heldColorScheme(
  force: WrittenColorScheme | undefined,
  stored: HeldColorScheme | undefined,
  fallback: HeldColorScheme,
): HeldColorScheme {
  return force ?? stored ?? fallback;
}

export function writtenColorScheme(
  held: HeldColorScheme,
  prefersDark: boolean,
): WrittenColorScheme {
  if (held === "auto") return prefersDark ? "dark" : "light";
  return held;
}

export function schemeChangeAccepted(force: WrittenColorScheme | undefined): boolean {
  return force === undefined;
}

export function nestedScheme(
  inside: boolean,
  hasRoot: boolean,
  givenScheme: boolean,
): NestedScheme {
  if (!inside || hasRoot) return "own";
  if (givenScheme) return "throw";
  return "pass";
}
