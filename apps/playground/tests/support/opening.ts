import type { ConsoleMessage, Page } from "playwright";
import { type ExpectedReport, isExpected } from "../../../../tests/support/console-recorder.ts";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { lateRead } from "#/tests/support/late-read.ts";
import { hydrationTimeout, notReady, pageDidNotBecomeReady } from "#/tests/support/readiness.ts";

type OpenedUntil = "hydrated" | "stylesheetsLoaded" | "commit" | "load";

type Heard = { problems: string[]; asked: number; expected?: ExpectedReport };

const heardOnEachPage = new Map<Page, Heard>();

const firefoxNotices = [
  /^warning: \[JavaScript Warning: "“127\.0\.0\.1” has been classified as a bounce tracker\. If it does not receive user activation within the next 3,600 seconds it will have its state purged\."\]$/,
  /^warning: \[JavaScript Warning: "Scroll anchoring was disabled in a scroll container because of too many consecutive adjustments \(\d+\) with too little total distance \([^)]*\)\." \{file: "[^"]*" line: \d+\}\]$/,
  /^warning: \[JavaScript Warning: "Layout was forced before the page was fully loaded\. If stylesheets are not yet loaded this may cause a flash of unstyled content\." \{file: "[^"]*" line: 0\}\]$/,
  /^warning: \[JavaScript Warning: "Use of the orientation sensor is deprecated\." \{file: "[^"]*" line: \d+\}\]$/,
];

function isFirefox(page: Page): boolean {
  return page.context().browser()?.browserType().name() === "firefox";
}

function problemOf(message: ConsoleMessage): string | undefined {
  const type = message.type();
  return type === "error" || type === "warning" ? `${type}: ${message.text()}` : undefined;
}

function keepListening(page: Page, expected: ExpectedReport | undefined): void {
  let heard = heardOnEachPage.get(page);
  if (heard === undefined) {
    const kept: Heard = { problems: [], asked: 0 };
    const ownedByTheBrowser = isFirefox(page);
    page.on("console", (message) => {
      const problem = problemOf(message);
      if (problem === undefined) return;
      if (ownedByTheBrowser && firefoxNotices.some((notice) => notice.test(problem))) return;
      kept.problems.push(problem);
    });
    page.on("pageerror", (error) => kept.problems.push(`pageerror: ${String(error)}`));
    heardOnEachPage.set(page, kept);
    heard = kept;
  }
  if (expected !== undefined) heard.expected = expected;
}

export function consoleProblemsSinceLastAsked(): string[] {
  const found: string[] = [];
  for (const [page, heard] of heardOnEachPage) {
    found.push(
      ...heard.problems
        .slice(heard.asked)
        .filter((problem) => !isExpected(problem, heard.expected)),
    );
    heard.asked = heard.problems.length;
    if (page.isClosed()) heardOnEachPage.delete(page);
  }
  return found;
}

function heardFrom(page: Page): { said: string[]; stop: () => void } {
  const said: string[] = [];
  const onConsole = (message: ConsoleMessage) => said.push(`${message.type()}: ${message.text()}`);
  const onError = (error: Error) => said.push(`pageerror: ${String(error)}`);
  page.on("console", onConsole);
  page.on("pageerror", onError);
  return {
    said,
    stop: () => {
      page.off("console", onConsole);
      page.off("pageerror", onError);
    },
  };
}

function notArrived(timeout: number, said: readonly string[], cause: unknown): Error {
  return new Error(
    `${pageDidNotBecomeReady}: it hydrated, but its document had not finished arriving within ${timeout} ms, so a part the server streams late could still move the page. The page said: ${said.join(" | ") || "nothing"}`,
    { cause },
  );
}

function withWhatThePageSaid(said: string[], cause: unknown): Error {
  return new Error(`${String(cause)} The page said: ${said.join(" | ") || "nothing"}`, { cause });
}

type StylesheetSnapshot = {
  href: string;
  outcome: "loaded" | "failed" | "pending" | "not watched";
  rules: number | "no sheet" | "unreadable";
};

const stylesheetOutcomesKey = "__stylesheetOutcomes";

function watchStylesheetOutcomes(key: string): void {
  const outcomes = new WeakMap<Element, "loaded" | "failed">();
  Object.defineProperty(window, key, { value: outcomes });
  for (const [type, outcome] of [
    ["load", "loaded"],
    ["error", "failed"],
  ] as const) {
    document.addEventListener(
      type,
      ({ target }) => {
        if (target instanceof HTMLLinkElement) outcomes.set(target, outcome);
      },
      true,
    );
  }
}

export type DocumentSnapshot = {
  readyState: DocumentReadyState;
  bodyParsed: boolean;
  scrollY: number;
  stylesheets: StylesheetSnapshot[];
};

function documentSnapshot(outcomesAt: string): DocumentSnapshot {
  const outcomes: unknown = Reflect.get(window, outcomesAt);
  const outcomeOf = (link: HTMLLinkElement): StylesheetSnapshot["outcome"] =>
    outcomes instanceof WeakMap ? (outcomes.get(link) ?? "pending") : "not watched";
  const rulesOf = (link: HTMLLinkElement): StylesheetSnapshot["rules"] => {
    if (link.sheet === null) return "no sheet";
    try {
      return link.sheet.cssRules.length;
    } catch {
      return "unreadable";
    }
  };
  return {
    readyState: document.readyState,
    bodyParsed: document.body !== null,
    scrollY: window.scrollY,
    stylesheets: [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(
      (link) => ({ href: link.href, outcome: outcomeOf(link), rules: rulesOf(link) }),
    ),
  };
}

export function snapshotOfDocument(page: Page): Promise<DocumentSnapshot> {
  return page.evaluate(documentSnapshot, stylesheetOutcomesKey);
}

export const linksNoStylesheet = "the page links no stylesheet";
export const stylesheetDidNotLoad = "a stylesheet did not load";
export const stylesheetUnreadable = "a stylesheet loaded but cannot be read";
export const notEveryStylesheetLoaded = "not every stylesheet loaded";
const pollEvery = 25;

type StylesheetsState = "pending" | "settled" | { failure: string };

function stylesheetsState(snapshot: DocumentSnapshot | undefined): StylesheetsState {
  if (snapshot === undefined) return "pending";
  const failed = snapshot.stylesheets.filter(({ outcome }) => outcome === "failed");
  if (failed.length > 0) {
    return {
      failure: `${stylesheetDidNotLoad}: ${failed.map(({ href }) => href).join(", ")} fired its error event.`,
    };
  }
  const unreadable = snapshot.stylesheets.filter(({ rules }) => rules === "unreadable");
  if (unreadable.length > 0) {
    return {
      failure: `${stylesheetUnreadable}, as a sheet from another origin served without CORS cannot, so nothing tells that it styles the page: ${unreadable.map(({ href }) => href).join(", ")}.`,
    };
  }
  if (!snapshot.bodyParsed) return "pending";
  if (snapshot.stylesheets.length === 0) {
    return {
      failure: `${linksNoStylesheet}, so there is none to wait for. Open it until "hydrated", "load" or "commit".`,
    };
  }
  return snapshot.stylesheets.every(
    ({ outcome, rules }) => outcome === "loaded" && typeof rules === "number",
  )
    ? "settled"
    : "pending";
}

const watchedPages = new WeakSet<Page>();

async function watchStylesheets(page: Page): Promise<void> {
  if (watchedPages.has(page)) return;
  await page.addInitScript(watchStylesheetOutcomes, stylesheetOutcomesKey);
  watchedPages.add(page);
}

async function untilStylesheetsLoaded(
  page: Page,
  { deadline, timeout, said }: { deadline: number; timeout: number; said: readonly string[] },
): Promise<void> {
  const failure = (why: string) =>
    new Error(`${pageDidNotBecomeReady}: ${why} The page said: ${said.join(" | ") || "nothing"}`);
  let snapshot: DocumentSnapshot | undefined;
  for (;;) {
    snapshot =
      (await lateRead(snapshotOfDocument(page), Math.max(1, deadline - Date.now()))) ?? snapshot;
    const state = stylesheetsState(snapshot);
    if (state === "settled") return;
    if (state !== "pending") throw failure(state.failure);
    if (Date.now() >= deadline) {
      throw failure(
        `${notEveryStylesheetLoaded} within ${timeout} ms. Its stylesheets were ${JSON.stringify(snapshot?.stylesheets ?? "not read")}.`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, pollEvery));
  }
}

async function untilHydrated(
  page: Page,
  { deadline, timeout, said }: { deadline: number; timeout: number; said: readonly string[] },
): Promise<void> {
  await page
    .waitForFunction((mark) => document.querySelector(`:root[${mark}]`) !== null, hydratedMark, {
      timeout: Math.max(1, deadline - Date.now()),
    })
    .catch((cause: unknown) => {
      throw notReady(timeout, said, cause);
    });
  await page
    .waitForFunction(() => document.readyState !== "loading", undefined, {
      timeout: Math.max(1, deadline - Date.now()),
    })
    .catch((cause: unknown) => {
      throw notArrived(timeout, said, cause);
    });
}

type Readiness = {
  readonly prepare: (page: Page) => Promise<void>;
  readonly ready: typeof untilHydrated;
};

const readinessOf: Readonly<Record<"hydrated" | "stylesheetsLoaded", Readiness>> = {
  hydrated: { prepare: async () => {}, ready: untilHydrated },
  stylesheetsLoaded: { prepare: watchStylesheets, ready: untilStylesheetsLoaded },
};

export async function opened(
  page: Page,
  url: string,
  until: OpenedUntil,
  {
    timeout = hydrationTimeout,
    reportsToTheConsole,
  }: { timeout?: number; reportsToTheConsole?: ExpectedReport } = {},
): Promise<void> {
  keepListening(page, reportsToTheConsole);
  if (until === "commit" || until === "load") {
    await page.goto(url, { waitUntil: until });
    return;
  }
  const { prepare, ready } = readinessOf[until];
  await prepare(page);
  const heard = heardFrom(page);
  try {
    await page
      .goto(url, { waitUntil: "commit", timeout: hydrationTimeout })
      .catch((cause: unknown) => {
        throw withWhatThePageSaid(heard.said, cause);
      });
    await ready(page, { deadline: Date.now() + timeout, timeout, said: heard.said });
  } finally {
    heard.stop();
  }
}
