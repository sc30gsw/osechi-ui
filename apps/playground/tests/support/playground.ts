import { join } from "node:path";
import type { Browser, BrowserContextOptions, Locator, Page } from "playwright";
import {
  type Expected,
  expectedValues,
  type ProbeReader,
} from "../../../../scripts/expected-values.ts";
import { opened } from "#/tests/support/opening.ts";
import { lookProperties } from "#/tests/support/look-properties.ts";

export { computed, inEveryEngine } from "../../../../tests/support/served-app.ts";

export type { Expected } from "../../../../scripts/expected-values.ts";

export const appDirectory = join(import.meta.dirname, "../..");

export const scriptModes: [label: string, javaScriptEnabled: boolean][] = [
  ["on", true],
  ["off", false],
];

export type OpenPage = {
  page: Page;
  expected: Expected;
  close: () => Promise<void>;
};

export function readerOf(page: Page): ProbeReader {
  return (probe, input) => page.evaluate(probe, input);
}

export async function openPage(
  browser: Browser,
  url: string,
  options: BrowserContextOptions = {},
  { sentinels }: { sentinels?: boolean } = {},
): Promise<OpenPage> {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await opened(page, url, options.javaScriptEnabled === false ? "load" : "hydrated");
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
  const expected = await expectedValues(readerOf(page), { sentinels });
  return { page, expected, close: () => context.close() };
}

export function lookOf(element: Locator): Promise<Record<string, string>> {
  return element.evaluate(
    (node, properties) =>
      Object.fromEntries(
        properties.map((property) => [property, getComputedStyle(node).getPropertyValue(property)]),
      ),
    lookProperties,
  );
}
