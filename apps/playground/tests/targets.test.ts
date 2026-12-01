import type { Locator, Page } from "playwright";
import { expect, inject, test } from "vite-plus/test";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";
import {
  computedStyleOfNumbered,
  nodeNumber,
  numberEveryElement,
  unnumberEveryElement,
} from "#/tests/support/targets.ts";

const url = inject("playgroundUrl");
const targetRoles = new Set([
  "button",
  "checkbox",
  "dialog",
  "heading",
  "link",
  "region",
  "tab",
  "tabpanel",
  "textbox",
]);
const properties = ["display", "color", "border-top-color", "font-weight", "width"];
const snapshotLine = /^\s*- (\w+) "((?:[^"\\]|\\.)*)"/;

function rolesAndNamesOf(snapshot: string): [string, string][] {
  const pairs = new Set<string>();
  for (const line of snapshot.split("\n")) {
    const [, role, quoted] = snapshotLine.exec(line) ?? [];
    if (role !== undefined && quoted !== undefined && targetRoles.has(role)) {
      pairs.add(JSON.stringify([role, JSON.parse(`"${quoted}"`)]));
    }
  }
  return [...pairs].map((pair) => JSON.parse(pair));
}

async function styleThroughTheNumber(
  page: Page,
  found: Locator,
  property: string,
): Promise<string> {
  await page.evaluate(numberEveryElement, nodeNumber);
  try {
    const number = await found.getAttribute(nodeNumber, { timeout: 1_000 });
    if (number === null) throw new Error(`the element carries no ${nodeNumber}.`);
    const request: [string, string, string] = [nodeNumber, number, property];
    return await page.evaluate(computedStyleOfNumbered, request);
  } finally {
    await page.evaluate(unnumberEveryElement, nodeNumber);
  }
}

inEveryEngine((browser) => {
  test("for every role and name in the playground's accessibility tree, the style read through the element number is the style of the element getByRole finds, and the read fails where a locator finds several", async () => {
    const page = await browser().newPage();
    await opened(page, url, "hydrated");
    const pairs = rolesAndNamesOf(await page.locator("body").ariaSnapshot());
    const counts = { one: 0, several: 0 };

    for (const [role, name] of pairs) {
      const found = page.getByRole(role as Parameters<Page["getByRole"]>[0], { name, exact: true });
      const count = await found.count();
      if (count === 1) {
        counts.one += 1;
        for (const property of properties) {
          expect(
            await styleThroughTheNumber(page, found, property),
            `${role} "${name}" ${property}`,
          ).toBe(
            await found.evaluate(
              (element, wanted) => getComputedStyle(element).getPropertyValue(wanted),
              property,
            ),
          );
        }
      } else {
        counts.several += 1;
        await expect(
          styleThroughTheNumber(page, found, "display"),
          `${role} "${name}"`,
        ).rejects.toThrow();
      }
    }

    expect(pairs.length).toBeGreaterThan(50);
    expect(counts.one).toBeGreaterThan(50);
    expect(await page.getByRole("tab").count()).toBeGreaterThan(1);
    await expect(styleThroughTheNumber(page, page.getByRole("tab"), "display")).rejects.toThrow(
      /strict mode violation/,
    );
    await page.close();
  }, 180_000);
});
