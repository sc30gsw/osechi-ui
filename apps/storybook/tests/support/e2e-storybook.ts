import { type Browser, test as base } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import type config from "../../../../e2e.storybook.config.ts";
import {
  consoleProblemsKey,
  recordConsoleProblems,
  recordedConsoleProblems,
  recorderDidNotRun,
} from "../../../../tests/support/console-recorder.ts";

export const interfaceViewport = { width: 1400, height: 900 };
export const panelTimeout = 60_000;
export const previewFrame = "#storybook-preview-iframe";
export const storyRoot = "#storybook-root";
export const idleCallbacks = ["requestIdleCallback", "cancelIdleCallback"];

export const staticTest = base.extend<{}, {}, typeof config>({});

export function removeIdleCallbacks(names: readonly string[]): void {
  for (const name of names) {
    Reflect.deleteProperty(Window.prototype, name);
    Reflect.deleteProperty(window, name);
  }
}

export async function consoleProblems(browser: Browser): Promise<string[]> {
  return browser.evaluate(recordedConsoleProblems, [consoleProblemsKey, recorderDidNotRun]);
}

export async function interfaceConsoleProblems(browser: Browser): Promise<string[]> {
  return (await consoleProblems(browser)).filter((problem) => !problem.startsWith("warning: "));
}

export const interfaceTest = staticTest.extend<{ consoleClean: null }>({
  consoleClean: [
    async ({ browser }, use) => {
      await use(null);
      expect(await interfaceConsoleProblems(browser)).toEqual([]);
    },
    { auto: true },
  ],
});

type Opening = {
  path?: string;
  waitUntil?: "load" | "domcontentloaded" | "networkidle";
  withoutIdleCallbacks?: boolean;
};

export async function openInterface(
  app: App,
  browser: Browser,
  { path = "/", waitUntil = "load", withoutIdleCallbacks = false }: Opening = {},
): Promise<void> {
  await browser.addInitScript(recordConsoleProblems, consoleProblemsKey);
  if (withoutIdleCallbacks) await browser.addInitScript(removeIdleCallbacks, idleCallbacks);
  await browser.setViewport(interfaceViewport);
  await browser.goto(`${app.baseUrl}${path}`, { waitUntil });
}

export async function panelText(browser: Browser): Promise<string> {
  return (await browser.locator('[role="tabpanel"]').allTextContents()).join("\n");
}
