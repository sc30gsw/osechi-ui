import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import * as fc from "fast-check";
import type { Page } from "playwright";
import { startServer } from "../../../tests/support/server-process.ts";
import { assertPropertyWithin } from "../../../tests/support/properties.ts";
import { seedFrom } from "../../../tests/support/property-seed.ts";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { livePage, playgroundUrl } from "#/tests/support/e2e-page.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { type Key, keys } from "#/tests/support/formal.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { lateReadWait, snapshotAfterThePoll } from "#/tests/support/late-read.ts";
import { hydrationTimeout, pageDidNotBecomeReady } from "#/tests/support/readiness.ts";
import {
  clickMissedItsTab,
  clickTab,
  optional,
  panelOf,
  setupOf,
  snapshotOf,
  stateFrom,
  type TabsSnapshot,
  afterClickByName,
  afterKeyByName,
  tabStopByName,
  type NamedRovingList,
  type NamedSelection,
  namedLists,
  keyDefaultDisagreement,
  tabList,
  tabNames,
  vertical,
} from "#/tests/support/tabs.ts";

const test = base.extend(showsOnly("../src/sections/TabsSection.tsx"));

const generatedRuns = 15;
const longestSequence = 12;
const generatedSequencesTimeout = 55_000;
const runsAsThePageMoves = 8;
const longestSequenceAsThePageMoves = 8;
const keyRuns = 12;
const scrollAwayFromThePointer = 200;
const notATab = "a tab the list does not have";
const unrenderedList = "<main><p>no list of tabs yet</p></main>";
const failsWithin = 5_000;
const pastTheBudget = 1_500;
const neverHydratesTestTimeout = 30_000;
type Model = NamedSelection & { list: NamedRovingList };
type Real = { page: Page; readyAt: number; url: string };

function become(model: Model, next: NamedSelection): void {
  model.selected = next.selected;
  model.focused = next.focused;
}

async function rejectionText(work: Promise<unknown>): Promise<string> {
  try {
    await work;
    return "";
  } catch (error) {
    return String(error);
  }
}

async function holdsItsNextRead(page: Page, milliseconds: number): Promise<void> {
  await page.evaluate((hold) => {
    const original: (selectors: string) => NodeListOf<Element> = Reflect.get(
      Element.prototype,
      "querySelectorAll",
    );
    Reflect.set(Element.prototype, "querySelectorAll", function (this: Element, selectors: string) {
      Reflect.set(Element.prototype, "querySelectorAll", original);
      for (const end = Date.now() + hold; Date.now() < end;);
      return original.call(this, selectors);
    });
  }, milliseconds);
}

async function expectAgreement(model: Model, { page, readyAt }: Real): Promise<void> {
  const { name: list } = model.list;
  const expected = {
    selected: model.selected,
    focused: model.focused,
    shown: model.selected === null ? [] : [panelOf(model.selected)],
  };
  const firstPoll = performance.now();
  let last: TabsSnapshot | undefined;
  let inFlight: Promise<TabsSnapshot> | undefined;
  try {
    await expect
      .poll(
        async () => {
          inFlight = snapshotOf(page, list);
          last = await inFlight;
          return stateFrom(last.lists, list);
        },
        { timeout: 1_000, intervals: [50] },
      )
      .toMatchObject(expected);
  } catch (cause) {
    const late = await snapshotAfterThePoll({ inFlight, cause, wait: lateReadWait });
    if (late !== undefined) last = late;
    if (late !== undefined && agrees(late, list, expected)) {
      return checkTheRest(model, late);
    }
    throw new Error(
      `${list}: the page does not agree with the model, which expects ${JSON.stringify(expected)}. It first polled ${Math.round(firstPoll - readyAt)} ms after the page was ready, and gave up ${Math.round(performance.now() - firstPoll)} ms later. The page showed ${last === undefined ? "nothing: no snapshot of it came back" : JSON.stringify(last)}.`,
      { cause },
    );
  }
  if (last === undefined) throw new Error(`${list}: the poll agreed with no snapshot of the page.`);
  return checkTheRest(model, last);
}

function agrees(snapshot: TabsSnapshot, list: string, expected: object): boolean {
  try {
    expect(stateFrom(snapshot.lists, list)).toMatchObject(expected);
    return true;
  } catch {
    return false;
  }
}

function checkTheRest(model: Model, snapshot: TabsSnapshot): void {
  const { active, ariaSelected, tabStops } = stateFrom(snapshot.lists, model.list.name);
  expect(
    active,
    "the tabs that carry data-active are the ones whose aria-selected is true",
  ).toEqual(ariaSelected);
  expect(tabStops, "the list has one tab stop").toHaveLength(1);
  expect(tabStops, "the tab stop is where the spec's tabStopOf puts it").toEqual([
    tabStopByName(model.list, model),
  ]);
}

abstract class Step implements fc.AsyncCommand<Model, Real> {
  abstract check(model: Model): boolean;
  abstract act(model: Model, real: Real): Promise<void>;
  abstract toString(): string;
  async run(model: Model, real: Real): Promise<void> {
    await this.act(model, real);
    await expectAgreement(model, real);
  }
}

class ClickTab extends Step {
  readonly position: number;
  constructor(position: number) {
    super();
    this.position = position;
  }
  index = ({ list }: Model) => this.position % list.names.length;
  check = (model: Model) => model.list.list.disabled[this.index(model)] !== true;
  async act(model: Model, { page }: Real) {
    const name = model.list.names[this.index(model)];
    await clickTab(page, model.list.name, name);
    become(model, afterClickByName(model.list, model, name));
  }
  toString = () => `click the enabled tab at position ${this.position}, counted round the list`;
}

class PressKey extends Step {
  readonly key: Key;
  constructor(key: Key) {
    super();
    this.key = key;
  }
  check = (model: Model) => model.focused !== null;
  async act(model: Model, { page }: Real) {
    const prevented = await pressKey(page, this.key);
    expect(keyDefaultDisagreement(model.list, this.key, prevented)).toBeUndefined();
    become(model, afterKeyByName(model.list, model, this.key));
  }
  toString = () => `press ${this.key}`;
}

const movesAt = ["mousemove", "mousedown", "mouseup"] as const;
type MoveUnderThePointer = { at: (typeof movesAt)[number]; by: number };

class ClickTabAsThePageMoves extends ClickTab {
  readonly move: MoveUnderThePointer;
  constructor(position: number, move: MoveUnderThePointer) {
    super(position);
    this.move = move;
  }
  override async run(model: Model, real: Real) {
    const { page } = real;
    const moving = await page.evaluateHandle(({ at, by }) => {
      const made = { moved: false };
      const moveThePage = () => {
        const from = window.scrollY;
        window.scrollBy({ top: by, behavior: "instant" });
        made.moved = window.scrollY !== from;
      };
      window.addEventListener(at, moveThePage, { capture: true, once: true });
      return {
        end: () => {
          window.removeEventListener(at, moveThePage, true);
          return made.moved;
        },
      };
    }, this.move);
    const missed = await this.act(model, real).then(
      () => undefined,
      (error: unknown) => error,
    );
    const moved = await moving.evaluate(({ end }) => end());
    await moving.dispose();
    if (missed === undefined) {
      await expectAgreement(model, real);
      return;
    }
    const said = missed instanceof Error ? missed.message : "";
    if (!moved || !said.includes(clickMissedItsTab)) throw missed;
    await opened(page, real.url, "hydrated");
    become(model, atTheStartOf(model.list));
  }
  override toString = () =>
    `click the enabled tab at position ${this.position}, counted round the list, as the page moves by ${this.move.by} px at ${this.move.at}`;
}

const { notes, files } = tabNames.optional;

function theList(name: string): NamedRovingList {
  const list = namedLists.find((each) => each.name === name);
  if (!list) throw new Error(`${name}: the playground describes no list of tabs so.`);
  return list;
}

function atTheStartOf(list: NamedRovingList): Model {
  return { list, selected: setupOf(list.name).initial, focused: null };
}

function clickOn(list: NamedRovingList, tab: string): ClickTab {
  return new ClickTab(list.names.indexOf(tab));
}

const steps = [
  fc.nat({ max: 11 }).map((position) => new ClickTab(position)),
  fc.constantFrom(...keys).map((key) => new PressKey(key)),
];

const stepsAsThePageMoves = [
  ...steps,
  fc
    .tuple(
      fc.nat({ max: 11 }),
      fc.record({ at: fc.constantFrom(...movesAt), by: fc.integer({ min: -120, max: 120 }) }),
    )
    .map(([position, move]) => new ClickTabAsThePageMoves(position, move)),
];

async function giveRoomToScroll(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.documentElement.style.paddingBlock = "100vh";
  });
}

function everyClickReachesItsTabOrSaysSoOn(page: Page, url: string) {
  return fc.property(
    fc.constantFrom(...namedLists),
    fc.commands(stepsAsThePageMoves, { maxCommands: longestSequenceAsThePageMoves }),
    async (list, sequence) => {
      await opened(page, url, "hydrated");
      await giveRoomToScroll(page);
      const real = { page, readyAt: performance.now(), url };
      await fc.asyncModelRun(() => ({ model: atTheStartOf(list), real }), sequence);
    },
  );
}

const positions = ["top", "halfway", "bottom", "theList"] as const;
type Position = (typeof positions)[number];
type KeyCase = { list: NamedRovingList; key: Key; at: Position; wide: boolean };
const settleWindow = 400;
const widerThanThePage = "a box that makes the page wider than its viewport";

async function placed(page: Page, { list, at, wide }: KeyCase): Promise<void> {
  await tabList(page, list.name)
    .locator('[role="tab"][tabindex="0"]')
    .evaluate((tab) => {
      if (tab instanceof HTMLElement) tab.focus({ preventScroll: true });
    });
  await page.evaluate(
    ({ at, wide, label }) => {
      const spacer = document.querySelector(`[aria-label="${label}"]`);
      if (wide && spacer === null) {
        const box = document.createElement("div");
        box.setAttribute("aria-label", label);
        box.style.width = "300vw";
        box.style.height = "1px";
        document.body.append(box);
      }
      if (!wide) spacer?.remove();
      const page = document.scrollingElement ?? document.documentElement;
      const bottom = page.scrollHeight - page.clientHeight;
      const focused = document.activeElement?.getBoundingClientRect();
      const onTheList =
        focused === undefined ? 0 : window.scrollY + focused.top - page.clientHeight / 2;
      const top = { top: 0, halfway: Math.round(bottom / 2), bottom, theList: onTheList }[at];
      const left = wide ? Math.round((page.scrollWidth - page.clientWidth) / 2) : 0;
      window.scrollTo({ top, left, behavior: "instant" });
    },
    { at, wide, label: widerThanThePage },
  );
}

function scrollsSeenWithin(page: Page, milliseconds: number) {
  return page.evaluate(
    (milliseconds) =>
      new Promise<string[]>((resolve) => {
        const positionOf = (target: EventTarget | null) =>
          target instanceof Element
            ? `(${target.scrollLeft}, ${target.scrollTop})`
            : `(${window.scrollX}, ${window.scrollY})`;
        const nameOf = (target: EventTarget | null) =>
          target instanceof Element ? `<${target.localName}>` : "the page";
        const scrollers = [
          document,
          ...[...document.querySelectorAll("*")].filter(
            (element) =>
              element.scrollHeight > element.clientHeight ||
              element.scrollWidth > element.clientWidth,
          ),
        ];
        const from = new Map<EventTarget, string>(
          scrollers.map((target) => [target, positionOf(target)]),
        );
        const moved: string[] = [];
        const note = ({ target }: Event) => {
          const at = positionOf(target);
          if (from.get(target ?? document) !== at) {
            moved.push(
              `${nameOf(target)} to ${at} from ${from.get(target ?? document) ?? "where it was"}`,
            );
          }
        };
        window.addEventListener("scroll", note, true);
        setTimeout(() => {
          window.removeEventListener("scroll", note, true);
          for (const [target, at] of from) {
            if (positionOf(target) !== at) {
              moved.push(`${nameOf(target)} ended at ${positionOf(target)} from ${at}`);
            }
          }
          resolve(moved);
        }, milliseconds);
      }),
    milliseconds,
  );
}

function focusedTabIsShown(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const box = document.activeElement?.getBoundingClientRect();
    return (
      box !== undefined &&
      box.top >= -1 &&
      box.left >= -1 &&
      box.bottom <= window.innerHeight + 1 &&
      box.right <= window.innerWidth + 1
    );
  });
}

const keyCases = fc.record({
  list: fc.constantFrom(...namedLists),
  key: fc.constantFrom(...keys),
  at: fc.constantFrom(...positions),
  wide: fc.boolean(),
});

function onlyWebKitsRevealScrollsAfterTheKeyStepOn(page: Page, isWebKit: boolean) {
  return fc.property(keyCases, async (keyCase) => {
    await placed(page, keyCase);
    const before = await page.evaluateHandle(() => document.activeElement);

    const prevented = await pressKey(page, keyCase.key);

    expect(keyDefaultDisagreement(keyCase.list, keyCase.key, prevented)).toBeUndefined();
    const focusMoved = await before.evaluate((element) => document.activeElement !== element);
    await before.dispose();
    const shownAtOnce = await focusedTabIsShown(page);
    const scrolls = await scrollsSeenWithin(page, settleWindow);
    const where = `after ${keyCase.key} in ${keyCase.list.name} at the ${keyCase.at} of the page${keyCase.wide ? ", wider than its viewport" : ""}`;
    if (isWebKit && prevented && focusMoved && !shownAtOnce) {
      expect(
        await focusedTabIsShown(page),
        `${where}, the tab that took focus was not scrolled into view; the page scrolled ${JSON.stringify(scrolls)}`,
      ).toBe(true);
      return;
    }
    expect(scrolls, `${where}, the page went on scrolling`).toEqual([]);
  });
}

function everySequenceAgreesOn(page: Page, url: string) {
  return fc.property(
    fc.constantFrom(...namedLists),
    fc.commands(steps, { maxCommands: longestSequence }),
    async (list, sequence) => {
      await opened(page, url, "hydrated");
      const real = { page, readyAt: performance.now(), url };
      const model = atTheStartOf(list);

      await expectAgreement(model, real);
      await fc.asyncModelRun(() => ({ model, real }), sequence);
    },
  );
}

const lateBy = 2_000;
const lateClientScripts: Record<string, string> = {
  "waits before it hydrates the page": `await new Promise((resolve) => setTimeout(resolve, ${lateBy}));`,
  "keeps the page busy before it hydrates it": `for (const end = Date.now() + ${lateBy}; Date.now() < end; );`,
};
const neverHydrates = "await new Promise(() => {});";
const thrownBeforeHydrating = "the client script threw before it hydrated the page";
const refusingAddress = "http://127.0.0.1:9/";
const throwsBeforeHydrating = `throw new Error(${JSON.stringify(thrownBeforeHydrating)});`;
const waitForAPageThatNeverHydrates = 1_000;
const waitForAPageThatRaisesBeforeHydrating = 5_000;
const streamedAfterTheMark = "streamed after the page was marked hydrated";
const streamsAfterItsMark = 1_000;
const answersAfter = waitForAPageThatNeverHydrates + 500;
const answersLateAndNeverHydrates = [
  'require("node:http").createServer((_, response) => {',
  `  setTimeout(() => response.end("<!doctype html><p>A page no script hydrates</p>"), ${answersAfter});`,
  '}).listen(0, "127.0.0.1", function () { console.log(`Listening on http://127.0.0.1:${this.address().port}`); });',
].join("\n");
const marksItselfThenStreams = [
  'require("node:http").createServer((_, response) => {',
  `  response.write(${JSON.stringify(`<!doctype html><html><head><meta charset="utf-8"></head><body><p>${"A shell long enough that every engine paints it before the rest arrives. ".repeat(20)}</p><script>document.documentElement.setAttribute("${hydratedMark}", "")</script>`)});`,
  `  setTimeout(() => response.end(${JSON.stringify(`<p>${streamedAfterTheMark}</p></body></html>`)}), ${streamsAfterItsMark});`,
  '}).listen(0, "127.0.0.1", function () { console.log(`Listening on http://127.0.0.1:${this.address().port}`); });',
].join("\n");
async function withItsClientScriptAfter(page: Page, delay: string): Promise<void> {
  await page.route("**/*.js", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `${delay}\n${await response.text()}` });
  });
}

const firstRunsThatFailedInCi = [
  { seed: -19_020_418, path: "0" },
  { seed: -2_077_914_389, path: "0" },
];

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

describe("the tabs protocol", { tags: ["ported"] }, () => {
  test(
    "for every generated sequence of clicks and keys on a list of tabs, the selected tab, the focused tab, the panel shown and the one tab stop agree with a model of that list, and the selected tab alone carries data-active",
    {
      tags: ["rule:generated-check-tabs-click", "rule:tab-carries-data-active-tabs"],
      timeout: generatedSequencesTimeout,
    },
    async ({ app, browser, pagePath }) => {
      const page = await livePage(app, browser, pagePath);

      await assertPropertyWithin(everySequenceAgreesOn(page, playgroundUrl(app, pagePath)), {
        numRuns: generatedRuns,
        seed: seedFrom(process.env.OSECHI_PROPERTY_SEED),
        startedAt: Date.now(),
        timeout: generatedSequencesTimeout,
      });
    },
  );

  test(
    "for generated sequences of clicks and keys in which the page moves under the pointer at a generated moment of a click, each click either reaches its tab, and the page then agrees with the model, or fails by saying that it did not reach its tab, and a click with no move always reaches it",
    { timeout: generatedSequencesTimeout },
    async ({ app, browser, pagePath }) => {
      const page = await livePage(app, browser, pagePath);

      await assertPropertyWithin(
        everyClickReachesItsTabOrSaysSoOn(page, playgroundUrl(app, pagePath)),
        {
          numRuns: runsAsThePageMoves,
          seed: seedFrom(process.env.OSECHI_PROPERTY_SEED),
          startedAt: Date.now(),
          timeout: generatedSequencesTimeout,
        },
      );
    },
  );

  test(
    "for a generated list, key and place on the page, the list in view or not and the page wider than its viewport or not, the list prevents the default of the arrows along it, Home and End and leaves the arrows across it to the browser, as the tabs pattern says, and once the drive's key step returns nothing on the page scrolls, except in WebKit the reveal of a tab that took focus, since the drive holds back the scroll of a key the page left to the browser",
    { tags: ["rule:drive-generated-check-replay"], timeout: generatedSequencesTimeout },
    async ({ app, browser, pagePath }) => {
      const page = await livePage(app, browser, pagePath);
      await opened(page, playgroundUrl(app, pagePath), "hydrated");
      await giveRoomToScroll(page);
      const [optionalList, verticalList] = [theList(optional), theList(vertical)];

      await assertPropertyWithin(
        onlyWebKitsRevealScrollsAfterTheKeyStepOn(page, browser.name === "webkit"),
        {
          numRuns: keyRuns,
          seed: seedFrom(process.env.OSECHI_PROPERTY_SEED),
          startedAt: Date.now(),
          timeout: generatedSequencesTimeout,
          examples: [
            [{ list: optionalList, key: "ArrowUp", at: "halfway", wide: false }],
            [{ list: optionalList, key: "ArrowDown", at: "theList", wide: false }],
            [{ list: verticalList, key: "ArrowLeft", at: "theList", wide: true }],
            [{ list: verticalList, key: "ArrowRight", at: "halfway", wide: true }],
            [{ list: verticalList, key: "ArrowDown", at: "theList", wide: false }],
            [{ list: verticalList, key: "Home", at: "theList", wide: true }],
            [{ list: optionalList, key: "End", at: "bottom", wide: true }],
            [{ list: optionalList, key: "Enter", at: "theList", wide: false }],
          ],
        },
      );
    },
  );

  for (const [how, delay] of Object.entries(lateClientScripts)) {
    test(`on a page whose client script ${how}, the sequences that failed in CI as the first run in a cold engine agree with the model`, async ({
      app,
      browser,
      pagePath,
    }) => {
      const page = await livePage(app, browser, pagePath);
      await withItsClientScriptAfter(page, delay);

      for (const { seed, path } of firstRunsThatFailedInCi) {
        await assertPropertyWithin(everySequenceAgreesOn(page, playgroundUrl(app, pagePath)), {
          seed,
          path,
          numRuns: 1,
          endOnFailure: true,
          startedAt: Date.now(),
          timeout: generatedSequencesTimeout,
        });
      }
    });
  }

  test(
    "on a page whose client script never hydrates it, the drive fails by saying that the page did not become ready, and by default it says so before the test's own timeout",
    {
      tags: ["rule:generated-check-tabs-acts", "rule:playground-test-shared-helper"],
      timeout: neverHydratesTestTimeout,
    },
    async ({ app, browser, pagePath }) => {
      const page = await livePage(app, browser, pagePath);
      await withItsClientScriptAfter(page, neverHydrates);

      const failure = await rejectionText(
        opened(page, playgroundUrl(app, pagePath), "hydrated", {
          timeout: waitForAPageThatNeverHydrates,
        }),
      );
      expect(failure).toContain(pageDidNotBecomeReady);
      expect(hydrationTimeout).toBeLessThan(neverHydratesTestTimeout);
    },
  );

  test("a server that takes longer to answer than the wait for hydration takes nothing from that wait, so the drive still says that the page did not become ready", async ({
    app,
    browser,
    pagePath,
  }) => {
    const page = await livePage(app, browser, pagePath);

    const server = await startServer({
      directory: import.meta.dirname,
      command: [process.execPath, "-e", answersLateAndNeverHydrates],
    });
    try {
      const failure = await rejectionText(
        opened(page, server.url, "hydrated", { timeout: waitForAPageThatNeverHydrates }),
      );
      expect(failure).toContain(pageDidNotBecomeReady);
    } finally {
      await server.stop();
    }
  });

  test("on a page that streams the rest of its document after its client script has marked it hydrated, the drive acts only once the document has arrived, so no late chunk moves the page under a click", async ({
    app,
    browser,
    pagePath,
  }) => {
    const page = await livePage(app, browser, pagePath);

    const server = await startServer({
      directory: import.meta.dirname,
      command: [process.execPath, "-e", marksItselfThenStreams],
    });
    try {
      await opened(page, server.url, "hydrated");

      expect(await page.getByText(streamedAfterTheMark).count()).toBe(1);
    } finally {
      await server.stop();
    }
  });

  test("on a page whose client script throws before it hydrates it, the drive fails by saying that the page did not become ready, with the error the page raised", async ({
    app,
    browser,
    pagePath,
  }) => {
    const page = await livePage(app, browser, pagePath);
    await withItsClientScriptAfter(page, throwsBeforeHydrating);

    const failure = await rejectionText(
      opened(page, playgroundUrl(app, pagePath), "hydrated", {
        timeout: waitForAPageThatRaisesBeforeHydrating,
        reportsToTheConsole: `pageerror: Error: ${thrownBeforeHydrating}`,
      }),
    );
    expect(failure).toContain(pageDidNotBecomeReady);
    expect(failure).toContain(thrownBeforeHydrating);
  });

  test("at an address that refuses the connection, opening fails with the navigation's own error and not as a page that did not become ready", async ({
    app,
    browser,
    pagePath,
  }) => {
    const page = await livePage(app, browser, pagePath);

    const failure = await rejectionText(
      opened(page, refusingAddress, "hydrated", {
        reportsToTheConsole: `error: Not allowed to use restricted network port 9: ${refusingAddress}`,
      }),
    );
    expect(failure).toContain("page.goto");
    expect(failure.includes(pageDidNotBecomeReady)).toBe(false);
  });

  test("a disagreement with the model says what the page showed: each tab and panel, the document's state, its stylesheets and its scroll", async ({
    app,
    browser,
    pagePath,
  }) => {
    const page = await livePage(app, browser, pagePath);
    const [list] = namedLists;
    if (list === undefined) throw new Error("the playground renders no list of tabs.");
    const model = atTheStartOf(list);
    model.focused = notATab;
    await opened(page, playgroundUrl(app, pagePath), "hydrated");

    const failure = await expectAgreement(model, {
      page,
      readyAt: performance.now(),
      url: playgroundUrl(app, pagePath),
    }).then(
      () => "",
      (error: unknown) => String(error),
    );

    for (const shown of [
      "after the page was ready",
      "readyState",
      "stylesheets",
      "scrollY",
      "ariaSelected",
      "dataActive",
      "hidden",
      "display",
    ]) {
      expect(failure).toContain(shown);
    }
    expect(failure).toContain(notATab);
  });

  test(
    "a first read that the page holds past the poll's budget and returns within the wait is judged as a snapshot, and agrees",
    { tags: ["rule:generated-check-tabs-disagreement"] },
    async ({ app, browser, pagePath }) => {
      const page = await livePage(app, browser, pagePath);
      const [list] = namedLists;
      if (list === undefined) throw new Error("the playground renders no list of tabs.");
      await opened(page, playgroundUrl(app, pagePath), "hydrated");
      await holdsItsNextRead(page, pastTheBudget);

      await expectAgreement(atTheStartOf(list), {
        page,
        readyAt: performance.now(),
        url: playgroundUrl(app, pagePath),
      });
    },
  );

  test(
    "a first read that the page holds past the poll's budget and returns within the wait says what the page showed when it disagrees",
    { tags: ["rule:generated-check-tabs-disagreement"] },
    async ({ app, browser, pagePath }) => {
      const page = await livePage(app, browser, pagePath);
      const [list] = namedLists;
      if (list === undefined) throw new Error("the playground renders no list of tabs.");
      const model = atTheStartOf(list);
      model.focused = notATab;
      await opened(page, playgroundUrl(app, pagePath), "hydrated");
      await holdsItsNextRead(page, pastTheBudget);
      const asked = performance.now();

      const failure = await expectAgreement(model, {
        page,
        readyAt: asked,
        url: playgroundUrl(app, pagePath),
      }).then(
        () => "",
        (error: unknown) => String(error),
      );

      expect(performance.now() - asked).toBeLessThan(failsWithin);
      expect(failure).toContain(notATab);
      expect(failure).toContain("readyState");
      expect(failure).not.toContain("no snapshot of it came back");
    },
  );

  test(
    "a disagreement on a page that renders no such list of tabs says what the page showed, well within the test's timeout",
    { tags: ["rule:generated-check-tabs-disagreement"] },
    async ({ app, browser, pagePath }) => {
      const page = await livePage(app, browser, pagePath);
      await page.setContent(unrenderedList);
      const [list] = namedLists;
      if (list === undefined) throw new Error("the playground renders no list of tabs.");
      const asked = performance.now();

      const failure = await expectAgreement(atTheStartOf(list), {
        page,
        readyAt: asked,
        url: "",
      }).then(
        () => "",
        (error: unknown) => String(error),
      );

      expect(performance.now() - asked).toBeLessThan(failsWithin);
      for (const shown of [list.name, "readyState", "stylesheets", "scrollY", "lists"]) {
        expect(failure).toContain(shown);
      }
    },
  );

  test("a click that does not reach its tab, because the page moves under the pointer, fails by saying so and not as a disagreement with the model", async ({
    app,
    browser,
    pagePath,
  }) => {
    const page = await livePage(app, browser, pagePath);
    await opened(page, playgroundUrl(app, pagePath), "hydrated");
    await giveRoomToScroll(page);
    const list = theList(optional);
    const model = atTheStartOf(list);
    const real = { page, readyAt: performance.now(), url: playgroundUrl(app, pagePath) };
    await clickOn(list, files).run(model, real);
    await page.evaluate((distance) => {
      window.addEventListener(
        "mousedown",
        () => window.scrollBy(0, window.scrollY > 0 ? -distance : distance),
        { capture: true, once: true },
      );
    }, scrollAwayFromThePointer);

    const failure = await rejectionText(clickOn(list, notes).run(model, real));
    expect(failure).toContain(clickMissedItsTab);
  });
});
