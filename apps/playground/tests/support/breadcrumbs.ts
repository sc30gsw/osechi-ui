import { expect } from "e2e";
import type { Browser } from "@e2e-dev/web";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";

export const loadedPaths = {
  "Loaded whole": ["Home", ">", "Library", ">", "Data"],
  "Loaded inside": ["Home", ">", "Library", ">", "Data", ">", "2026"],
  "Nothing before a text": ["Home"],
  "Nothing between a link and a text": ["Home", ">", "Data"],
  "Texts before a button": ["2025", ">", "2026", ">", "More"],
  "A link and a text before a button": ["Library", ">", "2026", ">", "More"],
} as const;

export const latePaths = {
  "A late text beside a button": ["Home", ">", "2026", ">", "More"],
  "A late page without a fallback": ["Home", ">", "Data", ">", "More"],
} as const;

export function loadedPathIn(browser: Browser, name: string): Promise<(string | null)[]> {
  return inSection(playwrightPage(browser), "breadcrumbs-loaded")
    .getByRole("navigation", { name, exact: true })
    .evaluate((root) =>
      [...root.children].map((part) => (part.ariaHidden === "true" ? ">" : part.textContent)),
    );
}

export async function expectLoadedPaths(
  browser: Browser,
  paths: Readonly<Record<string, readonly string[]>> = loadedPaths,
): Promise<void> {
  for (const [name, path] of Object.entries(paths)) {
    await expect.poll(() => loadedPathIn(browser, name)).toEqual(path);
  }
}
