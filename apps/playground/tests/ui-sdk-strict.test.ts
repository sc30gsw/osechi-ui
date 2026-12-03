import { join } from "node:path";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, test } from "vite-plus/test";
import { browserType, enginesToVerify } from "../../../scripts/browser-engines.mjs";
import { installedVp } from "../../../scripts/repository";
import {
  type RunningServer,
  startServer,
  viteOnAFreePort,
} from "../../../tests/support/server-process";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { policyHeader } from "#/src/middleware.ts";
import {
  account,
  controlled,
  optional,
  held,
  stateOf,
  tabNamed,
  tabNames,
  valueOf,
} from "#/tests/support/tabs.ts";

const { overview, members } = tabNames.account;
const { drafts } = tabNames.controlled;
const { notes } = tabNames.optional;
const { asked, kept } = tabNames.held;
const appDirectory = join(import.meta.dirname, "..");

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const controlledRefusal = new RegExp(
  `\\bvalue\\b.*"${escaped(valueOf(asked))}".*details\\.cancel\\(\\)`,
);

let server: RunningServer | undefined;

beforeAll(async () => {
  server = await startServer({
    directory: appDirectory,
    command: [installedVp, "dev", "--force", ...viteOnAFreePort],
    environment: { NODE_ENV: "development" },
  });
});

afterAll(async () => {
  await server?.stop();
});

function url(): string {
  if (server === undefined) throw new Error("The development server did not start.");
  return server.url;
}

type DriveResult = {
  controlledValue: string | null;
  accountSelected: string | null;
  accountFocused: string | null;
  optionalSelected: string | null;
  heldSelected: string | null;
  heldRequests: string | null;
  styles: { count: number; everyPresent: boolean; allTheSame: boolean };
  consoleMessages: { type: string; text: string }[];
  pageErrors: string[];
};

async function drive(page: Page): Promise<DriveResult> {
  const consoleMessages: { type: string; text: string }[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      consoleMessages.push({ type: message.type(), text: message.text() });
    }
  });
  page.on("pageerror", (error) => pageErrors.push(String(error)));

  await tabNamed(page, controlled, drafts).click();
  const controlledValue = await page.getByLabel("Controlled value").textContent();

  await tabNamed(page, account, overview).focus();
  await page.keyboard.press("ArrowRight");
  const accountState = await stateOf(page, account);

  await tabNamed(page, optional, notes).click();
  await tabNamed(page, optional, notes).click();
  const optionalState = await stateOf(page, optional);

  await tabNamed(page, held, asked).click();
  await expect.poll(() => consoleMessages.length + pageErrors.length, { timeout: 3000 }).toBe(1);
  const heldState = await stateOf(page, held);
  const heldRequests = await page.getByLabel("Held requests").textContent();

  const styles = await page.evaluate(() => {
    const nonces = [...document.querySelectorAll("style")].map((style) => style.nonce ?? "");
    return {
      count: nonces.length,
      everyPresent: nonces.every((nonce) => nonce !== ""),
      allTheSame: new Set(nonces).size <= 1,
    };
  });

  return {
    controlledValue,
    accountSelected: accountState.selected,
    accountFocused: accountState.focused,
    optionalSelected: optionalState.selected,
    heldSelected: heldState.selected,
    heldRequests,
    styles,
    consoleMessages,
    pageErrors,
  };
}

async function openDrivenPage(
  browser: Browser,
  strict: "off" | "before hydration" | "after hydration",
): Promise<DriveResult> {
  const page = await browser.newPage();
  if (strict === "before hydration") {
    await page.addInitScript(() => Reflect.set(globalThis, "__UI_SDK_STRICT__", true));
  }
  await opened(page, url(), "hydrated");
  if (strict === "after hydration") {
    await page.evaluate(() => Reflect.set(globalThis, "__UI_SDK_STRICT__", true));
  }
  const result = await drive(page);
  await page.close();
  return result;
}

describe.each(enginesToVerify())("in %s", (engine) => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await browserType(engine).launch();
  });

  afterAll(async () => {
    await browser.close();
  });

  test("strict mode keeps the hydrated Tabs behavior unchanged and turns the controlled-refusal warning into a page error", async () => {
    const off = await openDrivenPage(browser, "off");
    const beforeHydration = await openDrivenPage(browser, "before hydration");
    const afterHydration = await openDrivenPage(browser, "after hydration");

    for (const result of [off, beforeHydration, afterHydration]) {
      expect(result.controlledValue).toBe(valueOf(drafts));
      expect(result.accountSelected).toBe(members);
      expect(result.accountFocused).toBe(members);
      expect(result.optionalSelected).toBe(null);
      expect(result.heldSelected).toBe(kept);
      expect(result.heldRequests).toBe("1");
      expect(result.styles.count).toBeGreaterThan(0);
      expect(result.styles.everyPresent).toBe(true);
      expect(result.styles.allTheSame).toBe(true);
      expect(
        result.consoleMessages.filter((message) => !controlledRefusal.test(message.text)),
      ).toEqual([]);
      expect(result.pageErrors.filter((error) => !controlledRefusal.test(error))).toEqual([]);
    }

    expect(
      off.consoleMessages.filter(
        (message) => message.type === "warning" && controlledRefusal.test(message.text),
      ),
    ).toHaveLength(1);
    expect(off.pageErrors).toEqual([]);
    for (const result of [beforeHydration, afterHydration]) {
      expect(
        result.consoleMessages.filter(
          (message) => message.type === "warning" && controlledRefusal.test(message.text),
        ),
      ).toEqual([]);
      expect(result.pageErrors.filter((error) => controlledRefusal.test(error))).toHaveLength(1);
    }

    const withoutReports = ({
      consoleMessages: _consoleMessages,
      pageErrors: _pageErrors,
      ...rest
    }: DriveResult) => rest;
    expect(withoutReports(beforeHydration)).toEqual(withoutReports(off));
    expect(withoutReports(afterHydration)).toEqual(withoutReports(off));
    expect(
      consoleProblemsSinceLastAsked().filter((problem) => !controlledRefusal.test(problem)),
    ).toEqual([]);
  });
});

test("the development server's SSR markup carries Tabs and the style nonce before hydration", async () => {
  const response = await fetch(url());
  const html = await response.text();

  expect(response.headers.get(policyHeader)).toContain("style-src 'self' 'nonce-");
  expect(html).toContain('role="tab"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain("nonce=");
});
