import { type App, expect, type Screen } from "e2e";
import type { Browser } from "@e2e-dev/web";
import type config from "../../../../e2e.dev.config.ts";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { consoleProblems, test } from "#/tests/support/e2e-playground.ts";
import { hydrationTimeout } from "#/tests/support/readiness.ts";
import {
  account,
  controlled,
  optional,
  held,
  tabNames,
  tabNamesOf,
  valueOf,
} from "#/tests/support/tabs.ts";

const configuredTest = test.extend<{}, {}, typeof config>({});
const { overview, members } = tabNames.account;
const { drafts } = tabNames.controlled;
const { notes } = tabNames.optional;
const { asked, kept } = tabNames.held;

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const controlledRefusal = new RegExp(
  `\\bvalue\\b.*"${escaped(valueOf(asked))}".*details\\.cancel\\(\\)`,
);

const strictTest = configuredTest.extend({
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(controlledRefusal);
  },
});

type TabsState = {
  selected: string | null;
  focused: string | null;
};

type DriveResult = {
  controlledValue: string | null;
  accountSelected: string | null;
  accountFocused: string | null;
  optionalSelected: string | null;
  heldSelected: string | null;
  heldRequests: string | null;
  styles: { count: number; everyPresent: boolean; allTheSame: boolean };
  reports: string[];
};

function tabsState([list, names]: [string, readonly string[]]): TabsState {
  const roots = [...document.querySelectorAll('[role="tablist"]')].filter(
    (element) => element.getAttribute("aria-label") === list,
  );
  const [root, ...more] = roots;
  if (root === undefined || more.length > 0) {
    throw new Error(
      `${list}: the page renders ${roots.length} lists of tabs by that name, not one.`,
    );
  }
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  if (tabs.length !== names.length) {
    throw new Error(
      `${list}: the page renders ${tabs.length} tabs, and the setup names ${names.length}.`,
    );
  }
  const { activeElement } = root.getRootNode() as Document | ShadowRoot;
  const nameOf = (tab: Element) => tab.textContent ?? "";
  const selected = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
  const focused = tabs.find((tab) => tab === activeElement);
  return {
    selected: selected === undefined ? null : nameOf(selected),
    focused: focused === undefined ? null : nameOf(focused),
  };
}

function styleNonces(): { count: number; everyPresent: boolean; allTheSame: boolean } {
  const nonces = [...document.querySelectorAll("style")].map((style) => style.nonce ?? "");
  return {
    count: nonces.length,
    everyPresent: nonces.every((nonce) => nonce !== ""),
    allTheSame: new Set(nonces).size <= 1,
  };
}

function setStrictMode(): null {
  Reflect.set(globalThis, "__UI_SDK_STRICT__", true);
  return null;
}

async function openActiveTab(app: App, browser: Browser): Promise<void> {
  if (app.baseUrl === undefined) throw new Error("the playground target has no baseUrl");
  await browser.goto(`${app.baseUrl}/`, { waitUntil: "load" });
  await browser
    .locator(`html[${hydratedMark}]`)
    .waitFor({ state: "attached", timeout: hydrationTimeout });
}

async function drive(app: App, browser: Browser, screen: Screen): Promise<DriveResult> {
  const tabIn = (list: string, name: string) =>
    screen
      .getByRole("tablist", list)
      .getByRole("tab")
      .filter({ has: screen.getByText(name) });

  await tabIn(controlled, drafts).click();
  const controlledValue = await screen.getByLabel("Controlled value").textContent();

  await tabIn(account, overview).focus();
  await browser.keyboard.press("ArrowRight");
  const accountState = await browser.evaluate(tabsState, [account, tabNamesOf(account)]);

  await tabIn(optional, notes).click();
  await tabIn(optional, notes).click();
  const optionalState = await browser.evaluate(tabsState, [optional, tabNamesOf(optional)]);

  await tabIn(held, asked).click();
  await expect.poll(async () => (await consoleProblems(browser)).length, { timeout: 3000 }).toBe(1);
  const heldState = await browser.evaluate(tabsState, [held, tabNamesOf(held)]);
  const heldRequests = await screen.getByLabel("Held requests").textContent();

  return {
    controlledValue,
    accountSelected: accountState.selected,
    accountFocused: accountState.focused,
    optionalSelected: optionalState.selected,
    heldSelected: heldState.selected,
    heldRequests,
    styles: await browser.evaluate(styleNonces),
    reports: await consoleProblems(browser),
  };
}

strictTest(
  "strict mode keeps the hydrated Tabs behavior unchanged and turns the controlled-refusal warning into a page error",
  async ({ app, browser, screen }) => {
    const off = await drive(app, browser, screen);

    const afterTab = await browser.newTab();
    await openActiveTab(app, browser);
    await browser.evaluate(setStrictMode);
    const afterHydration = await drive(app, browser, screen);

    await browser.addInitScript(setStrictMode);
    const beforeTab = await browser.newTab();
    await openActiveTab(app, browser);
    const beforeHydration = await drive(app, browser, screen);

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
      expect(result.reports.filter((problem) => !controlledRefusal.test(problem))).toEqual([]);
    }

    expect(
      off.reports.filter(
        (problem) => problem.startsWith("warning: ") && controlledRefusal.test(problem),
      ),
    ).toHaveLength(1);
    expect(off.reports.filter((problem) => problem.startsWith("pageerror: "))).toEqual([]);
    for (const result of [beforeHydration, afterHydration]) {
      expect(
        result.reports.filter(
          (problem) => problem.startsWith("warning: ") && controlledRefusal.test(problem),
        ),
      ).toEqual([]);
      expect(
        result.reports.filter(
          (problem) => problem.startsWith("pageerror: ") && controlledRefusal.test(problem),
        ),
      ).toHaveLength(1);
    }

    const withoutReports = ({ reports: _reports, ...rest }: DriveResult) => rest;
    expect(withoutReports(beforeHydration)).toEqual(withoutReports(off));
    expect(withoutReports(afterHydration)).toEqual(withoutReports(off));

    await beforeTab.close();
    await afterTab.close();
  },
);
