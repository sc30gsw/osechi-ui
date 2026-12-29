import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import * as fc from "fast-check";
import type { Locator, Page } from "playwright";
import {
  BEHAVIOUR_SDK_LAYER,
  LIBRARY_CASCADE_LAYER,
} from "../../../packages/core/build-pipeline.mjs";
import {
  builtRootPart,
  builtStableClass,
  builtStylesheet,
} from "../../../packages/core/tests/built-library.ts";
import { assertPropertyWithin } from "../../../tests/support/properties.ts";
import { seedFrom } from "../../../tests/support/property-seed.ts";
import { opened } from "#/tests/support/opening.ts";
import { computed } from "#/tests/support/playground.ts";
import { pageStyleRules, theSdkHidesParts } from "#/tests/support/page-styles.ts";
import { runTimeWrites, writesOnceTheSdkHasMeasured } from "#/tests/support/run-time-writes.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inEveryPart, test as base } from "#/tests/support/e2e-playground.ts";
import { showsSections } from "#/tests/support/shows-only.ts";
import {
  account,
  clickTab,
  controlled,
  elementsNamedBy,
  generated,
  inAShadowRoot,
  optional,
  panelOf,
  stateOf,
  tabList,
  tabNamed,
  tabNames,
} from "#/tests/support/tabs.ts";

const { inbox, drafts, locked } = tabNames.controlled;
const { near, far } = tabNames.inAShadowRoot;
const { overview, members, security } = tabNames.account;
const { notes } = tabNames.optional;
const test = base.extend(showsSections(["TabsSection"]));
const boxTest = base.extend(showsSections(["BoxSection"]));
const generatedRuns = 25;
const generatedTimeout = 30_000;

const tabValues = fc.uniqueArray(
  fc
    .oneof(
      fc.string({ minLength: 1 }),
      fc.string({ unit: "grapheme", minLength: 1 }),
      fc.constantFrom(" a", "%", "a\tb", "a\nb", "a b", "100%", "%20", "a%20b"),
    )
    .filter((value) => value.trim() !== ""),
  { minLength: 1, maxLength: 5 },
);

function tabValuesField(page: Page): Locator {
  return page.getByRole("textbox", { name: "Tab values", exact: true });
}

describe("behaviour seam", () => {
  test(
    "the library's stylesheet alone, with no behaviour component mounted, leaves a hidden element of another library, whose class holds the stable class prefix only inside a word, to the display its style gives, and keeps hidden a part with a class that starts with the stable class prefix, first or after another class, when its style gives it a display",
    { tags: ["rule:library-stylesheet-first-orders"] },
    async ({ app, hydrated }) => {
      const page = playwrightPage(hydrated);
      const probe = new URL("/library-stylesheet-alone", app.baseUrl).toString();
      await page.route(probe, (route) =>
        route.fulfill({
          contentType: "text/html",
          body: [
            "<!doctype html>",
            `<style>${builtStylesheet}</style>`,
            '<div data-slot="x" hidden class="notosechi-thing tp-flex" style="display:block">Another library</div>',
            `<div data-slot="tabs-panel" hidden class="${builtStableClass("TabsPanel", builtRootPart)}" style="display:grid">A part</div>`,
            `<div data-slot="tabs-panel" hidden class="app-grid ${builtStableClass("TabsPanel", builtRootPart)}" style="display:grid">A part after a class of the app's</div>`,
          ].join(""),
        }),
      );
      await opened(page, probe, "load");

      expect(await computed(page.getByText("Another library"), "display")).toBe("block");
      expect(await computed(page.getByText("A part", { exact: true }), "display")).toBe("none");
      expect(await computed(page.getByText("A part after a class of the app's"), "display")).toBe(
        "none",
      );
    },
  );

  boxTest(
    "a hidden element that a style prop gives a display stays hidden, and one hidden until found is left to the browser",
    async ({ hydrated }) => {
      const page = playwrightPage(hydrated);

      expect(await computed(page.getByText("Hidden with a display"), "display")).toBe("none");
      expect(await computed(page.getByText("Hidden until found with a display"), "display")).toBe(
        "flex",
      );
    },
  );

  test("before a script runs the page adds no style but the library's own, which it marks, and after it the page holds no rule, style, class or inert element but what the library, the SDK in its own layer, among them the hidden rule as the build reads it from the SDK, and the app give, and the linked stylesheet orders the SDK's layer before the library's", async ({
    app,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await inEveryPart(app, hydrated, async (part) => {
      const rules = await pageStyleRules(page);
      const linkedLayerOrder = rules
        .filter(
          ({ addedAtRunTime, fromTheLibrary, layers }) =>
            !addedAtRunTime && !fromTheLibrary && layers.length > 0,
        )
        .map(({ layers: [outermost] }) => outermost);
      const { styleAttributesOnTheTabsParts } = writesOnceTheSdkHasMeasured;
      const holdsTabs = part.includes("TabsSection");

      expect(await runTimeWrites(page), part).toEqual({
        ...writesOnceTheSdkHasMeasured,
        theSdkAddedTheHiddenRuleTheBuildReadsFromIt: holdsTabs || (await theSdkHidesParts(page)),
        styleAttributesOnTheTabsParts: holdsTabs ? styleAttributesOnTheTabsParts : [],
      });
      expect(rules.filter(({ fromTheLibrary }) => fromTheLibrary)).not.toEqual([]);
      expect([...new Set(linkedLayerOrder)]).toEqual([BEHAVIOUR_SDK_LAYER, LIBRARY_CASCADE_LAYER]);
    });
  });

  test("after clicks and keys on the tabs, the page still holds no rule, style, class or inert element but what the library, the SDK in its own layer and the app give", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const landed = (list: string, name: string) =>
      expect.poll(() => stateOf(page, list)).toMatchObject({ selected: name, focused: name });
    await clickTab(page, account, overview);
    await landed(account, overview);
    for (const [key, name] of [
      ["ArrowRight", members],
      ["End", security],
      ["Home", overview],
    ] as const) {
      await page.keyboard.press(key);
      await landed(account, name);
    }
    await clickTab(page, optional, notes);
    await landed(optional, notes);
    await clickTab(page, optional, notes);
    await expect.poll(() => stateOf(page, optional)).toMatchObject({ selected: null });

    await expect.poll(() => runTimeWrites(page)).toEqual(writesOnceTheSdkHasMeasured);
  });

  test(
    "a handler the app gives a tab after the first render, of an event neither the component nor the SDK handles, reaches the tab",
    { tags: ["rule:part-bound-behaviour-slot"] },
    async ({ hydrated }) => {
      const page = playwrightPage(hydrated);
      const hovers = page.getByRole("status", { name: "Drafts hovers" });
      const draftsTab = tabNamed(page, controlled, drafts);

      await draftsTab.hover();

      expect(await hovers.textContent()).toBe("0");

      await page.getByRole("button", { name: "Count hovers over Drafts" }).click();
      await draftsTab.hover();

      await expect.poll(() => hovers.textContent()).toBe("1");
    },
  );

  test(
    "every tab stays the element it was, and an element passed as a section is created once, across a click on another tab, an arrow key, and a handler given to the list after the first render",
    { tags: ["rule:playground-controlled-tabs"] },
    async ({ hydrated }) => {
      const page = playwrightPage(hydrated);
      const list = tabList(page, controlled);
      const created = page.getByRole("status", { name: "Section elements created" });
      const hovers = page.getByRole("status", { name: "List hovers" });
      const kept = () =>
        list.evaluate((node) =>
          [...node.querySelectorAll('[role="tab"]')].map(
            (tab) => (tab as Element & { keptSince?: string }).keptSince ?? "a new element",
          ),
        );
      const sinceTheStart = ["the start", "the start", "the start"];
      await list.evaluate((node) => {
        for (const tab of node.querySelectorAll('[role="tab"]')) {
          (tab as Element & { keptSince?: string }).keptSince = "the start";
        }
      });

      await tabNamed(page, controlled, inbox).click();

      await expect.poll(() => stateOf(page, controlled)).toMatchObject({ selected: inbox });
      expect(await kept(), "after a click on another tab").toEqual(sinceTheStart);

      await page.keyboard.press("ArrowRight");

      await expect.poll(() => stateOf(page, controlled)).toMatchObject({ selected: drafts });
      expect(await kept(), "after an arrow key").toEqual(sinceTheStart);

      await page.getByRole("button", { name: "Count hovers over the list" }).click();
      await page.mouse.move(0, 0);
      await tabNamed(page, controlled, locked).hover();

      await expect.poll(() => hovers.textContent()).toBe("1");
      expect(await kept(), "after the list is given a handler").toEqual(sinceTheStart);
      expect(await created.textContent()).toBe("1");
    },
  );

  test("tabs rendered in a shadow root keep focus and their arrow keys across a selection that steps over a disabled tab", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await page.getByRole("button", { name: "Render tabs in a shadow root" }).click();
    await tabNamed(page, inAShadowRoot, near).click();

    await page.keyboard.press("ArrowRight");

    await expect
      .poll(() => stateOf(page, inAShadowRoot))
      .toMatchObject({ selected: far, focused: far, shown: [panelOf(far)] });

    await page.keyboard.press("ArrowLeft");

    await expect
      .poll(() => stateOf(page, inAShadowRoot))
      .toMatchObject({ selected: near, focused: near, shown: [panelOf(near)] });
  });

  test(
    "typing tab values while the generated list wraps over several rows moves neither the page nor the field",
    { tags: ["rule:typing-playground-tab-values"] },
    async ({ hydrated }) => {
      const page = playwrightPage(hydrated);
      const field = tabValuesField(page);
      const list = tabList(page, generated);
      const wrapping = Array.from(
        { length: 12 },
        (_, index) => `a wide tab number ${index} of a list that wraps`,
      );
      const where = () =>
        field.evaluate((element) => ({
          scrolled: window.scrollY,
          fieldTop: element.getBoundingClientRect().top,
        }));
      const listHeight = () => list.evaluate((element) => element.getBoundingClientRect().height);
      const show = async (labels: string[]) => {
        await field.fill(JSON.stringify(labels));
        await expect.poll(() => list.getByRole("tab").count()).toBe(labels.length);
      };
      await show(["x"]);
      const oneTabHigh = await listHeight();
      await show(wrapping);
      const before = await where();

      expect(await listHeight()).toBeGreaterThan(oneTabHigh);

      for (const labels of [["x"], wrapping, ["y"], wrapping]) {
        await show(labels);

        expect(await where(), JSON.stringify(labels)).toEqual(before);
      }
    },
  );

  test("typing a tab value that is blank leaves the generated list as it was, and the next values typed show", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const field = tabValuesField(page);
    const tabs = tabList(page, generated).getByRole("tab");
    await field.fill('["before"]');
    await expect.poll(() => tabs.allTextContents()).toEqual(["before"]);

    for (const blank of ["", " ", "\t"]) {
      await field.fill(JSON.stringify(["other", blank]));

      expect(await tabs.allTextContents(), JSON.stringify(blank)).toEqual(["before"]);
    }

    await field.fill('["after"]');
    await expect.poll(() => tabs.allTextContents()).toEqual(["after"]);
  });

  test(
    "for generated tab values under a root id, every tab's aria-controls names exactly one element, its panel, and every panel's aria-labelledby names exactly one element, its tab",
    { tags: ["rule:generated-tab-values-them"], timeout: generatedTimeout },
    async ({ hydrated }) => {
      const page = playwrightPage(hydrated);
      const values = tabValuesField(page);
      await assertPropertyWithin(
        fc.property(tabValues, async (drawn) => {
          await values.fill(JSON.stringify(drawn));

          await expect
            .poll(() => elementsNamedBy(page, generated))
            .toEqual(drawn.map(() => ({ tab: [["its own"]], panel: [["its own"]] })));
        }),
        {
          numRuns: generatedRuns,
          examples: [[["my tab"]]],
          seed: seedFrom(process.env.OSECHI_PROPERTY_SEED),
          startedAt: Date.now(),
          timeout: generatedTimeout,
        },
      );
    },
  );
});
