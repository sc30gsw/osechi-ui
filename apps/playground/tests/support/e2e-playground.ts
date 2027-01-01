import { type Browser, test as base } from "@e2e-dev/web";
import { type App, expect, type Locator, type Screen } from "e2e";
import { type Expected, expectedValues } from "../../../../scripts/expected-values.ts";
import {
  consoleProblemsKey,
  type ExpectedReport,
  isExpected,
  recordConsoleProblems,
  recordedConsoleProblems,
  recorderDidNotRun,
} from "../../../../tests/support/console-recorder.ts";
import {
  problemsPrinted,
  unexpectedDiagnostics,
} from "../../../../tests/support/solid-diagnostics.ts";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { sectionParameter } from "#/src/section-order.ts";
import { takeStillsOf } from "#/tests/support/case-still.ts";
import { consoleProblemsSinceLastAsked } from "#/tests/support/opening.ts";
import {
  developmentHydrationTimeout,
  hydrationTimeout,
  notReady,
  pageDidNotBecomeReady,
} from "#/tests/support/readiness.ts";
import { wholePageInParts } from "#/tests/support/shows-only.ts";
import { styleThroughTheNumber, type Target } from "#/tests/support/targets.ts";

export type StyleOf = (target: Target, property: string) => Promise<string>;

const streamingSection = "GridSection";
const commitTarget: Target = { role: "button", name: "Default" };

export function consoleProblems(browser: Browser): Promise<string[]> {
  return browser.evaluate(recordedConsoleProblems, [consoleProblemsKey, recorderDidNotRun]);
}

const reportKind = /^(?:error|warning|pageerror): /;

export function diagnosticsInConsole(problem: string) {
  return problemsPrinted(problem.replace(reportKind, "")).diagnostics;
}

export function unexpectedInConsole(problem: string): string[] {
  const { diagnostics, otherLines } = problemsPrinted(problem.replace(reportKind, ""));
  return [...unexpectedDiagnostics(diagnostics), ...otherLines];
}

export function unexpectedConsoleProblems(problems: readonly string[]): string[] {
  return problems.flatMap(unexpectedInConsole);
}

export async function openHydrated(
  app: App,
  browser: Browser,
  path: string,
  timeout = hydrationTimeout,
): Promise<void> {
  const pageUrl = new URL(path, app.baseUrl).toString();
  const documentArrived = browser
    .waitForResponse((response) => response.url === pageUrl, { timeout })
    .then(async (response) => {
      await response.text();
    });
  await browser.goto(pageUrl, {
    waitUntil: "domcontentloaded",
    timeout,
  });
  try {
    await browser.locator(`html[${hydratedMark}]`).waitFor({ state: "attached", timeout });
  } catch (cause) {
    throw notReady(timeout, await consoleProblems(browser), cause);
  }
  try {
    await expect
      .poll(() => browser.evaluate(() => document.readyState === "complete"), {
        timeout,
      })
      .toBe(true);
    await documentArrived;
    const sections = new URL(pageUrl).searchParams.getAll(sectionParameter);
    if (sections.length === 0 || sections.includes(streamingSection))
      await browser
        .locator("xpath=//*[normalize-space(text())='Last streamed half']")
        .waitFor({ state: "attached", timeout });
  } catch (cause) {
    throw new Error(
      `${pageDidNotBecomeReady}: it hydrated, but its document had not finished arriving within ${timeout} ms, so a part the server streams late could still move the page. The page said: ${(await consoleProblems(browser)).join(" | ") || "nothing"}`,
      { cause },
    );
  }
}

export async function inEveryPart(
  app: App,
  browser: Browser,
  run: (part: string) => Promise<void>,
): Promise<void> {
  for (const part of wholePageInParts) {
    await openHydrated(app, browser, part);
    await run(part);
    expect(
      await consoleProblems(browser),
      `the console errors, warnings and page errors of ${part}. Fix their cause.`,
    ).toEqual([]);
  }
}

export async function openedHydrated(
  app: App,
  browser: Browser,
  path: string,
  timeout = hydrationTimeout,
): Promise<void> {
  await browser.addInitScript(recordConsoleProblems, consoleProblemsKey);
  await openHydrated(app, browser, path, timeout);
}

export function located(screen: Screen, target: Target): Locator {
  return "text" in target
    ? screen.getByText(target.text)
    : screen.getByRole(target.role, target.name);
}

export async function committed(screen: Screen, field: Target, value: string): Promise<void> {
  await located(screen, field).fill(value);
  await located(screen, commitTarget).focus();
}

export const test = base.extend<{
  pagePath: string;
  today: string | undefined;
  hydrationLimit: number;
  reportsToTheConsole: ExpectedReport | undefined;
  hydrated: Browser;
  expected: Expected;
  expectedLiteral: Expected;
  styleOf: StyleOf;
}>({
  pagePath: async ({ platform: _platform }) => {
    throw new Error(
      "this test names no section of the playground, and the whole page takes Firefox longer to hydrate with each section it gains. Name the sections the test uses, as base.extend(showsOnly(...)) from apps/playground/tests/support/shows-only.ts, or open every section with inEveryPart from apps/playground/tests/support/e2e-playground.ts.",
    );
  },
  today: async ({ platform: _platform }, use) => {
    await use(undefined);
  },
  hydrationLimit: async ({ platform: _platform }, use) => {
    await use(hydrationTimeout);
  },
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(undefined);
  },
  hydrated: [
    async ({ app, browser, hydrationLimit, pagePath, reportsToTheConsole, today }, use) => {
      takeStillsOf(app, browser);
      if (today !== undefined) await browser.clock.setFixedTime(`${today}T12:00:00Z`);
      await openedHydrated(app, browser, pagePath, hydrationLimit);
      await use(browser);
      expect(
        (await consoleProblems(browser)).filter(
          (problem) => !isExpected(problem, reportsToTheConsole),
        ),
        "the console errors, warnings and page errors the page reported during this test. Fix their cause, or give the test the message it must report as reportsToTheConsole.",
      ).toEqual([]);
    },
    { auto: true },
  ],
  expected: async ({ hydrated }, use) => {
    await use(await expectedValues((probe, input) => hydrated.evaluate(probe, input)));
  },
  expectedLiteral: async ({ hydrated }, use) => {
    await use(
      await expectedValues((probe, input) => hydrated.evaluate(probe, input), {
        sentinels: false,
      }),
    );
  },
  styleOf: async ({ hydrated, screen }, use) => {
    await use((target, property) =>
      styleThroughTheNumber(hydrated, located(screen, target), property),
    );
  },
});

type HydrationLimit = {
  hydrationLimit: (app: { app: App }, use: (limit: number) => Promise<void>) => Promise<void>;
};

export const servedInDevelopment: HydrationLimit = {
  hydrationLimit: async ({ app: _app }, use) => {
    await use(developmentHydrationTimeout);
  },
};

type Today = {
  today: (app: { app: App }, use: (today: string) => Promise<void>) => Promise<void>;
};

export function openedOn(today: string): Today {
  return {
    today: async ({ app: _app }, use) => {
      await use(today);
    },
  };
}

export const manuallyOpenedTest = test.extend({
  hydrated: [
    async ({ app, browser }, use) => {
      takeStillsOf(app, browser);
      await use(browser);
      expect(
        consoleProblemsSinceLastAsked(),
        "the console errors, warnings and page errors that pages opened through opened reported during this test. Fix their cause, or pass the message opened must report as reportsToTheConsole.",
      ).toEqual([]);
    },
    { auto: true },
  ],
});
