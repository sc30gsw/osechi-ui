import fc from "fast-check";
import type { Page } from "playwright";
import { expect, inject, test } from "vite-plus/test";
import { hydrationTimeout, opened, pageDidNotBecomeReady } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";
import { serveApp } from "../../../tests/support/served-app.ts";
import { hydratedMark } from "#/src/hydrated-mark.ts";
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
  type NamedRovingList,
  type NamedSelection,
  namedLists,
  pressKey,
  tabList,
  tabNames,
  vertical,
} from "#/tests/support/tabs.ts";
import { type Key, keys } from "#/tests/support/formal.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const url = inject("playgroundUrl");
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
type Model = NamedSelection & { list: NamedRovingList; missed?: true };
type Real = { page: Page; readyAt: number };

function become(model: Model, next: NamedSelection): void {
  model.selected = next.selected;
  model.focused = next.focused;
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
  try {
    await expect
      .poll(async () => {
        last = await snapshotOf(page, list);
        return stateFrom(last.lists, list);
      })
      .toMatchObject(expected);
  } catch (cause) {
    throw new Error(
      `${list}: the page does not agree with the model, which expects ${JSON.stringify(expected)}. It first polled ${Math.round(firstPoll - readyAt)} ms after the page was ready, and gave up ${Math.round(performance.now() - firstPoll)} ms later. The page showed ${last === undefined ? "nothing: no snapshot of it came back" : JSON.stringify(last)}.`,
      { cause },
    );
  }
  if (last === undefined) throw new Error(`${list}: the poll agreed with no snapshot of the page.`);
  const { active, ariaSelected, tabStops } = stateFrom(last.lists, list);
  expect(
    active,
    "the tabs that carry data-active are the ones whose aria-selected is true",
  ).toEqual(ariaSelected);
  expect(tabStops, "the list has one tab stop").toHaveLength(1);
  if (model.selected !== null) {
    expect(tabStops, "the tab stop is the selected tab").toEqual([model.selected]);
  }
}

abstract class Step implements fc.AsyncCommand<Model, Real> {
  abstract fits(model: Model): boolean;
  check = (model: Model) => model.missed === undefined && this.fits(model);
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
  fits = (model: Model) => !model.list.list.disabled.has(this.index(model));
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
  fits = (model: Model) => model.focused !== null;
  async act(model: Model, { page }: Real) {
    await pressKey(page, this.key);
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
      const moveThePage = () => window.scrollBy({ top: by, behavior: "instant" });
      window.addEventListener(at, moveThePage, { capture: true, once: true });
      return { stop: () => window.removeEventListener(at, moveThePage, true) };
    }, this.move);
    const missed = await this.act(model, real).then(
      () => undefined,
      (error: unknown) => error,
    );
    await moving.evaluate(({ stop }) => stop());
    await moving.dispose();
    if (missed === undefined) {
      await expectAgreement(model, real);
      return;
    }
    const said = missed instanceof Error ? missed.message : "";
    if (this.move.by === 0 || !said.includes(clickMissedItsTab)) throw missed;
    model.missed = true;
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

function theOptionalList(): NamedRovingList {
  return theList(optional);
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

function everyClickReachesItsTabOrSaysSoOn(page: Page) {
  return fc.asyncProperty(
    fc.constantFrom(...namedLists),
    fc.commands(stepsAsThePageMoves, { maxCommands: longestSequenceAsThePageMoves }),
    async (list, sequence) => {
      await opened(page, url, "hydrated");
      const real = { page, readyAt: performance.now() };
      await fc.asyncModelRun(() => ({ model: atTheStartOf(list), real }), sequence);
    },
  );
}

const positions = ["top", "halfway", "bottom", "theList"] as const;
type Position = (typeof positions)[number];
type KeyCase = { list: NamedRovingList; key: Key; at: Position };
const settleWindow = 400;

async function placed(page: Page, { list, at }: KeyCase): Promise<void> {
  await tabList(page, list.name)
    .locator('[role="tab"][tabindex="0"]')
    .evaluate((tab) => {
      if (tab instanceof HTMLElement) tab.focus({ preventScroll: true });
    });
  await page.evaluate((at) => {
    const box = document.scrollingElement ?? document.documentElement;
    const bottom = box.scrollHeight - box.clientHeight;
    const focused = document.activeElement?.getBoundingClientRect();
    const onTheList =
      focused === undefined ? 0 : window.scrollY + focused.top - box.clientHeight / 2;
    const top = { top: 0, halfway: Math.round(bottom / 2), bottom, theList: onTheList }[at];
    window.scrollTo({ top, behavior: "instant" });
  }, at);
}

function scrollsSeenWithin(page: Page, milliseconds: number) {
  return page.evaluate(
    (milliseconds) =>
      new Promise<{ from: number; seen: number[] }>((resolve) => {
        const from = window.scrollY;
        const seen: number[] = [];
        const note = () => seen.push(window.scrollY);
        window.addEventListener("scroll", note, true);
        setTimeout(() => {
          window.removeEventListener("scroll", note, true);
          resolve({ from, seen: [...seen, window.scrollY] });
        }, milliseconds);
      }),
    milliseconds,
  );
}

const keyCases = fc.record({
  list: fc.constantFrom(...namedLists),
  key: fc.constantFrom(...keys),
  at: fc.constantFrom(...positions),
});

function theKeysScrollHasEndedWhenItsStepReturnsOn(page: Page) {
  return fc.asyncProperty(keyCases, async (keyCase) => {
    await placed(page, keyCase);

    await pressKey(page, keyCase.key);

    const { from, seen } = await scrollsSeenWithin(page, settleWindow);
    expect(
      seen.filter((scrollY) => scrollY !== from),
      `after ${keyCase.key} in ${keyCase.list.name} at the ${keyCase.at} of the page, the page went on scrolling from ${from}`,
    ).toEqual([]);
  });
}

function everySequenceAgreesOn(page: Page) {
  return fc.asyncProperty(
    fc.constantFrom(...namedLists),
    fc.commands(steps, { maxCommands: longestSequence }),
    async (list, sequence) => {
      await opened(page, url, "hydrated");
      const real = { page, readyAt: performance.now() };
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
const streamedAfterTheMark = "streamed after the page was marked hydrated";
const streamsAfterItsMark = 1_000;
const marksItselfThenStreams = [
  'require("node:http").createServer((_, response) => {',
  `  response.write(${JSON.stringify(`<!doctype html><html><head><meta charset="utf-8"></head><body><p>${"A shell long enough that every engine paints it before the rest arrives. ".repeat(20)}</p><script>document.documentElement.setAttribute("${hydratedMark}", "")</script>`)});`,
  `  setTimeout(() => response.end(${JSON.stringify(`<p>${streamedAfterTheMark}</p></body></html>`)}), ${streamsAfterItsMark});`,
  '}).listen(0, "127.0.0.1", function () { console.log(`Listening on http://127.0.0.1:${this.address().port}`); });',
].join("\n");
const streamingUrl = serveApp({
  directory: import.meta.dirname,
  command: [process.execPath, "-e", marksItselfThenStreams],
});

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

inEveryEngine((browser) => {
  test(
    "for every generated sequence of clicks and keys on a list of tabs, the selected tab, the focused tab, the panel shown and the one tab stop agree with a model of that list, and the selected tab alone carries data-active",
    { timeout: generatedSequencesTimeout },
    async (context) => {
      const page = await browser().newPage();

      await assertProperty(context, everySequenceAgreesOn(page), { numRuns: generatedRuns });

      await page.close();
    },
  );

  test(
    "for generated sequences of clicks and keys in which the page moves under the pointer at a generated moment of a click, each click either reaches its tab, and the page then agrees with the model, or fails by saying that it did not reach its tab, and a click with no move always reaches it",
    { timeout: generatedSequencesTimeout },
    async (context) => {
      const page = await browser().newPage();

      await assertProperty(context, everyClickReachesItsTabOrSaysSoOn(page), {
        numRuns: runsAsThePageMoves,
      });

      await page.close();
    },
  );

  test(
    "for a generated list, key and place on the page, the list itself in view or not, the drive's key step returns only once the scroll that the key started, as the browser's default action of a key the list leaves to the page, has ended, so nothing moves under the next click; an instant scroll just before the key, whose scrollend an engine may deliver only once the key's scroll has begun, does not end the wait, and a key that scrolls nothing makes it wait for nothing",
    { timeout: generatedSequencesTimeout },
    async (context) => {
      const page = await browser().newPage();
      await opened(page, url, "hydrated");
      const [optionalList, verticalList] = [theList(optional), theList(vertical)];

      await assertProperty(context, theKeysScrollHasEndedWhenItsStepReturnsOn(page), {
        numRuns: keyRuns,
        examples: [
          [{ list: optionalList, key: "ArrowUp", at: "halfway" }],
          [{ list: optionalList, key: "ArrowUp", at: "bottom" }],
          [{ list: optionalList, key: "ArrowDown", at: "top" }],
          [{ list: verticalList, key: "ArrowLeft", at: "halfway" }],
          [{ list: verticalList, key: "ArrowDown", at: "theList" }],
          [{ list: optionalList, key: "End", at: "halfway" }],
        ],
      });

      await page.close();
    },
  );

  for (const [how, delay] of Object.entries(lateClientScripts)) {
    test(`on a page whose client script ${how}, the sequences that failed in CI as the first run in a cold engine agree with the model`, async (context) => {
      const page = await browser().newPage();
      await withItsClientScriptAfter(page, delay);

      for (const { seed, path } of firstRunsThatFailedInCi) {
        await assertProperty(context, everySequenceAgreesOn(page), { seed, path, numRuns: 1 });
      }

      await page.close();
    });
  }

  test("on a page whose client script never hydrates it, the drive fails by saying that the page did not become ready, and by default it says so before the test's own timeout", async (context) => {
    const page = await browser().newPage();
    await withItsClientScriptAfter(page, neverHydrates);

    await expect(
      opened(page, url, "hydrated", { timeout: waitForAPageThatNeverHydrates }),
    ).rejects.toThrow(pageDidNotBecomeReady);
    expect(hydrationTimeout).toBeLessThan(context.task.timeout);

    await page.close();
  });

  test("on a page that streams the rest of its document after its client script has marked it hydrated, the drive acts only once the document has arrived, so no late chunk moves the page under a click", async () => {
    const page = await browser().newPage();

    await opened(page, streamingUrl(), "hydrated");

    expect(await page.getByText(streamedAfterTheMark).count()).toBe(1);
    await page.close();
  });

  test("on a page whose client script throws before it hydrates it, the drive fails by saying that the page did not become ready, with the error the page raised", async () => {
    const page = await browser().newPage();
    await withItsClientScriptAfter(page, throwsBeforeHydrating);

    const failure = opened(page, url, "hydrated", {
      timeout: waitForAPageThatNeverHydrates,
      reportsToTheConsole: `pageerror: Error: ${thrownBeforeHydrating}`,
    });
    await expect(failure).rejects.toThrow(pageDidNotBecomeReady);
    await expect(failure).rejects.toThrow(thrownBeforeHydrating);

    await page.close();
  });

  test("at an address that refuses the connection, opening fails with the navigation's own error and not as a page that did not become ready", async () => {
    const page = await browser().newPage();

    const failure = opened(page, refusingAddress, "hydrated", {
      reportsToTheConsole: `error: Not allowed to use restricted network port 9: ${refusingAddress}`,
    });
    await expect(failure).rejects.toThrow(/page\.goto/);
    await expect(failure).rejects.not.toThrow(pageDidNotBecomeReady);

    await page.close();
  });

  test("a disagreement with the model says what the page showed: each tab and panel, the document's state, its stylesheets and its scroll", async () => {
    const page = await browser().newPage();
    const [list] = namedLists;
    if (list === undefined) throw new Error("the playground renders no list of tabs.");
    const model = atTheStartOf(list);
    model.focused = notATab;
    await opened(page, url, "hydrated");

    const failure = await expectAgreement(model, { page, readyAt: performance.now() }).then(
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
    await page.close();
  });

  test("a disagreement on a page that renders no such list of tabs says what the page showed, well within the test's timeout", async () => {
    const page = await browser().newPage();
    await page.setContent(unrenderedList);
    const [list] = namedLists;
    if (list === undefined) throw new Error("the playground renders no list of tabs.");
    const asked = performance.now();

    const failure = await expectAgreement(atTheStartOf(list), { page, readyAt: asked }).then(
      () => "",
      (error: unknown) => String(error),
    );

    expect(performance.now() - asked).toBeLessThan(failsWithin);
    for (const shown of [list.name, "readyState", "stylesheets", "scrollY", "lists"]) {
      expect(failure).toContain(shown);
    }
    await page.close();
  });

  test("a click that does not reach its tab, because the page moves under the pointer, fails by saying so and not as a disagreement with the model", async () => {
    const page = await browser().newPage();
    await opened(page, url, "hydrated");
    const list = theOptionalList();
    const model = atTheStartOf(list);
    const real = { page, readyAt: performance.now() };
    await clickOn(list, files).run(model, real);
    await page.evaluate((distance) => {
      window.addEventListener(
        "mousedown",
        () => window.scrollBy(0, window.scrollY > 0 ? -distance : distance),
        { capture: true, once: true },
      );
    }, scrollAwayFromThePointer);

    await expect(clickOn(list, notes).run(model, real)).rejects.toThrow(clickMissedItsTab);
    await page.close();
  });
});
