import { randomUUID } from "node:crypto";
import { type App, expect } from "e2e";
import type { Browser } from "@e2e-dev/web";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { lateFolders, sentFolders } from "#/src/sections/breadcrumbs-setups.ts";
import { playgroundUrl, playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { opened } from "#/tests/support/opening.ts";
import { withParameter } from "#/tests/support/shows-only.ts";

const oneLine = "Loaded inside one line";

const loadedPaths = {
  "Loaded whole": ["Home", ">", "Library", ">", "Data"],
  "Loaded inside": ["Home", ">", "Library", ">", "Data", ">", "2026"],
  [oneLine]: ["Home", ">", "Library", ">", "Data"],
  "Nothing before a text": ["Home"],
  "Nothing between a link and a text": ["Home", ">", "Data"],
  "Texts before a button": ["2025", ">", "2026", ">", "More"],
  "A link and a text before a button": ["Library", ">", "2026", ">", "More"],
} as const;

const latePage = "A late page without a fallback";

const latePaths = {
  "A late text beside a button": ["Home", ">", "2026", ">", "More"],
  [latePage]: ["Home", ">", "Data", ">", "More"],
} as const;

export function loadedPathIn(browser: Browser, name: string): Promise<(string | null)[]> {
  return inSection(playwrightPage(browser), "breadcrumbs-loaded")
    .getByRole("navigation", { name, exact: true })
    .evaluate((root) =>
      [
        ...root.querySelectorAll(".osechi-Breadcrumbs-breadcrumb, .osechi-Breadcrumbs-separator"),
      ].map((part) => (part.ariaHidden === "true" ? ">" : part.textContent)),
    );
}

async function expectTheLineToCollapse(browser: Browser): Promise<void> {
  const path = inSection(playwrightPage(browser), "breadcrumbs-loaded").getByRole("navigation", {
    name: oneLine,
    exact: true,
  });
  await path.getByRole("button", { name: "Show collapsed breadcrumbs", exact: true }).waitFor();
  expect(await path.evaluate((root) => root.scrollWidth - root.clientWidth)).toBe(0);
}

export async function expectLoadedPaths(
  browser: Browser,
  paths: Readonly<Record<string, readonly string[]>> = loadedPaths,
): Promise<void> {
  for (const [name, path] of Object.entries(paths)) {
    await expect.poll(() => loadedPathIn(browser, name)).toEqual(path);
  }
  if (oneLine in paths) await expectTheLineToCollapse(browser);
}

async function expectLatePaths(browser: Browser): Promise<void> {
  await playwrightPage(browser).waitForLoadState("load");
  await expectLoadedPaths(browser, latePaths);
}

export async function openWhileFoldersWait(
  app: App,
  browser: Browser,
  pagePath: string,
): Promise<() => Promise<void>> {
  const name = randomUUID();
  const urlWith = (parameter: string) =>
    playgroundUrl(app, withParameter(pagePath, `${parameter}=${name}`));
  const page = playwrightPage(browser);
  await opened(page, urlWith(lateFolders), "commit");
  await page.locator(`html[${hydratedMark}]`).waitFor({ state: "attached" });
  expect(await loadedPathIn(browser, latePage), "the page still streams").not.toContain("Data");
  return async () => {
    await (await fetch(urlWith(sentFolders))).text();
    await expectLatePaths(browser);
  };
}

const changedPath = "Changed while others wait";

export async function changeThePathWhileOthersWait(browser: Browser): Promise<void> {
  const page = playwrightPage(browser);
  await inSection(page, "breadcrumbs-loaded")
    .getByRole("button", { name: "Open the settings", exact: true })
    .click();
  const changed = await loadedPathIn(browser, changedPath);
  expect(await loadedPathIn(browser, latePage), "the page still streams").not.toContain("Data");
  expect(changed).toEqual(["Home", ">", "Settings"]);
}
