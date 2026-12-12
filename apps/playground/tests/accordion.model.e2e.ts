import type { Page } from "playwright";
import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { accordionModel, accordionStartOf } from "../../../formal/accordion/setups.ts";
import { accordionFocusKeys } from "../../../packages/core/src/accordion-focus.ts";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import {
  actionLabel,
  initialStateWhere,
  parseAction,
} from "../../../scripts/formal/state-graph.ts";
import { stepTable } from "../../../scripts/formal/step-table.ts";
import {
  indexOrNoneIn,
  numbersIn,
  type TlaValue,
  varsMatch,
} from "../../../scripts/formal/tla-value.ts";
import {
  accordionTestIds,
  modelledAccordion,
  accordionPanelOf,
} from "#/src/sections/accordion-setups.ts";
import { type GraphReplay, replayGraph } from "#/tests/support/graph-replay.ts";
import { manuallyOpenedTest as test } from "#/tests/support/e2e-playground.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { pressKey } from "#/tests/support/tabs.ts";

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const where = "the modelled accordion";
const controls = `[data-testid="${accordionTestIds.modelled}"] [data-accordion-control]`;
const labels = modelledAccordion.items.map(({ label }) => label);

type Seen = { open: number[]; focused: number | null };

const graph = await checkedGraph(accordionModel);

function controlIn(parameters: readonly TlaValue[]): number {
  const [index] = parameters;
  if (typeof index !== "number") throw new Error(`${JSON.stringify(parameters)} names no control.`);
  return index;
}

function keyIn(parameters: readonly TlaValue[]) {
  const [key] = parameters;
  const found = accordionFocusKeys.find((each) => each === key);
  if (found === undefined) throw new Error(`${JSON.stringify(parameters)} names no key.`);
  return found;
}

function control(page: Page, index: number) {
  return page.locator(controls).nth(index);
}

function seenOn(page: Page): Promise<Seen> {
  return page
    .locator(controls)
    .evaluateAll((nodes) => ({
      open: nodes.flatMap((node, index) =>
        node.getAttribute("aria-expanded") === "true" ? [index] : [],
      ),
      focused: nodes.findIndex((node) => node === document.activeElement),
    }))
    .then(({ open, focused }) => ({ open, focused: focused === -1 ? null : focused }));
}

function shownPanels(page: Page): Promise<string[]> {
  return Promise.all(
    labels.map(async (label) =>
      (await page.getByText(accordionPanelOf(label), { exact: true }).isVisible()) ? [label] : [],
    ),
  ).then((each) => each.flat());
}

async function agrees(page: Page, shown: Partial<Seen>): Promise<void> {
  await expect
    .poll(
      async () => {
        const seen = await seenOn(page);
        return Object.fromEntries(Object.keys(shown).map((key) => [key, Reflect.get(seen, key)]));
      },
      { timeout: 1_000, intervals: [50] },
    )
    .toEqual(shown);
  const { open } = await seenOn(page);
  await expect
    .poll(() => shownPanels(page), { timeout: 2_000, intervals: [50] })
    .toEqual(open.map((index) => labels[index]));
}

function named(index: number | null | undefined): string {
  return index === null || index === undefined ? "no control" : (labels[index] ?? "no control");
}

const disabledPresses = modelledAccordion.items.flatMap(({ disabled }, index) =>
  disabled ? [actionLabel("pressDisabledControl", [index])] : [],
);

const start = initialStateWhere(graph, accordionModel, (vars) =>
  varsMatch(vars, accordionStartOf(modelledAccordion)),
);

const replay: GraphReplay<Seen> = {
  name: where,
  table: stepTable(graph, start, (vars) => ({
    open: numbersIn(vars.open, where),
    focused: indexOrNoneIn(vars.focused, where),
  })),
  actions: {
    pressControl: (page, parameters) => control(page, controlIn(parameters)).click(),
    pressDisabledControl: (page, parameters) =>
      control(page, controlIn(parameters)).click({ force: true }),
    press: async (page, parameters) => {
      const key = keyIn(parameters);
      expect(
        await pressKey(page, key),
        `the accordion prevents the default of ${key}, a key it moves focus with`,
      ).toBe(true);
    },
  },
  alsoFrom: () => disabledPresses,
  shown: (label, to) =>
    parseAction(label).action === "pressDisabledControl" ? { open: to.open } : to,
  reset: (page, url) => opened(page, url, "hydrated"),
  read: seenOn,
  agrees,
  count: () => Promise.resolve(0),
  countedPerInternalStep: 0,
  told: ({ open, focused }) =>
    `with ${open === undefined ? "the items as they were" : open.length === 0 ? "every item closed" : `${open.map((index) => labels[index]).join(" and ")} open`}${focused === undefined ? "" : ` and focus on ${named(focused)}`}`,
  toldAct: (label) => {
    const { action, parameters } = parseAction(label);
    if (action === "pressControl") return `press ${labels[controlIn(parameters)]}`;
    if (action === "pressDisabledControl") {
      return `press the disabled ${labels[controlIn(parameters)]}`;
    }
    return `press ${keyIn(parameters)}`;
  },
};

describe(
  "the model of Accordion, replayed on the playground",
  { tags: ["rule:drive-generated-check-replay", "rule:restated-model-accordion-tied"] },
  () => {
    test("reaches 7 states from the playground's start: every item closed with focus elsewhere, and each of Shipping and Returns focused with every item closed, Shipping open or Returns open", ({
      platform: _platform,
    }) => {
      expect(replay.table.states.size).toBe(7);
    });
    replayGraph(replay, test);
  },
);
