import { type Browser, test as base } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import type config from "../../../../e2e.storybook.config.ts";
import {
  consoleProblemsKey,
  recordConsoleProblems,
  recordedConsoleProblems,
  recorderDidNotRun,
} from "../../../../tests/support/console-recorder.ts";

const interfaceViewport = { width: 1400, height: 900 };
export const panelTimeout = 60_000;
const docsRenderTimeout = 25_000;
export const previewFrame = "#storybook-preview-iframe";
export const storyRoot = "#storybook-root";
const idleCallbacks = ["requestIdleCallback", "cancelIdleCallback"];

const staticTest = base.extend<{}, {}, typeof config>({});

function removeIdleCallbacks(names: readonly string[]): void {
  for (const name of names) {
    Reflect.deleteProperty(Window.prototype, name);
    Reflect.deleteProperty(window, name);
  }
}

async function consoleProblems(browser: Browser): Promise<string[]> {
  return browser.evaluate(recordedConsoleProblems, [consoleProblemsKey, recorderDidNotRun]);
}

async function interfaceConsoleProblems(browser: Browser): Promise<string[]> {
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

type Channel = {
  on: (event: string, listener: (id: string) => void) => void;
  emit: (event: string, payload: { storyId: string; viewMode: "docs" }) => void;
};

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

function shownDocs([docsId, storyInDocs, timeout]: readonly [
  string,
  string,
  number,
]): Promise<null> {
  const frame = document.querySelector("#storybook-preview-iframe");
  if (!(frame instanceof HTMLIFrameElement) || frame.contentWindow === null) {
    throw new Error("Storybook has no preview frame.");
  }
  const channel = Reflect.get(frame.contentWindow, "__STORYBOOK_ADDONS_CHANNEL__") as Channel;
  return new Promise((resolve, reject) => {
    const awaited = new Set([docsId, storyInDocs]);
    const late = setTimeout(
      () => reject(new Error(`${docsId}: ${[...awaited].join(" and ")} did not render.`)),
      timeout,
    );
    const rendered = (id: string) => {
      awaited.delete(id);
      if (awaited.size > 0) return;
      clearTimeout(late);
      resolve(null);
    };
    channel.on("docsRendered", rendered);
    channel.on("storyRendered", rendered);
    channel.emit("selectStory", { storyId: docsId, viewMode: "docs" });
  });
}

export async function showDocs(
  browser: Browser,
  docsId: string,
  storyInDocs: string,
): Promise<void> {
  await browser.evaluate(shownDocs, [docsId, storyInDocs, docsRenderTimeout]);
}

export async function panelText(browser: Browser): Promise<string> {
  return (await browser.locator('[role="tabpanel"]').allTextContents()).join("\n");
}
