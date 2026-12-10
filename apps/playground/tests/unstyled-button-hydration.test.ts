import type { Browser, Page } from "playwright";
import { expect, inject, test } from "vite-plus/test";
import {
  expectedRoot,
  type ExpectedRoot,
} from "../../../packages/core/tests/unstyled-button-oracle";
import {
  unstyledButtonCasesId,
  unstyledButtonSetups,
} from "#/src/sections/unstyled-button-setups.ts";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

const expected: ExpectedRoot[] = unstyledButtonSetups.map(expectedRoot);

type Opened = { page: Page; problems: string[]; close: () => Promise<void> };

function setStrictMode(): void {
  Reflect.set(globalThis, "__UI_SDK_STRICT__", true);
}

async function open(browser: Browser, javaScriptEnabled: boolean): Promise<Opened> {
  const context = await browser.newContext({ javaScriptEnabled });
  await context.addInitScript(setStrictMode);
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
  });
  await opened(page, url, javaScriptEnabled ? "hydrated" : "load");
  return { page, problems, close: () => context.close() };
}

function rootsOf(page: Page): Promise<ExpectedRoot[]> {
  return page.evaluate((id) => {
    const holder = document.getElementById(id);
    return [...(holder?.children ?? [])].map((root) => ({
      tag: root.localName,
      attributes: Object.fromEntries(
        root
          .getAttributeNames()
          .filter((name) => name !== "class" && name !== "style" && name !== "_hk")
          .map((name) => [name, root.getAttribute(name) ?? ""]),
      ),
    }));
  }, unstyledButtonCasesId);
}

inEveryEngine((browser) => {
  test("with scripts off, the server's markup gives every UnstyledButton case the root the reference gives it", async () => {
    const { page, close } = await open(browser(), false);
    try {
      expect(await rootsOf(page)).toEqual(expected);
    } finally {
      await close();
    }
  });

  test("hydrated with the SDK's strict mode on, every UnstyledButton case keeps the root the reference gives it, with no page error, console error or warning", async () => {
    const { page, problems, close } = await open(browser(), true);
    try {
      expect(await rootsOf(page)).toEqual(expected);
      expect(problems).toEqual([]);
    } finally {
      await close();
    }
  });
});
