import type { Locator, Page } from "playwright";
import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import { initialStateWhere, parseAction } from "../../../scripts/formal/state-graph.ts";
import { stepTable } from "../../../scripts/formal/step-table.ts";
import { numberIn, numbersIn, type TlaValue } from "../../../scripts/formal/tla-value.ts";
import {
  closerName,
  modalStackNames,
  modalStackValues,
  openerName,
  stackedModals,
} from "#/src/sections/modal-stack-setups.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { type GraphReplay, projected, replayGraph } from "#/tests/support/graph-replay.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { expectReadToEqual } from "#/tests/support/late-read.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";

const test = base.extend(showsOnly("../src/sections/ModalStackSection.tsx"));

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const model = "formal/modal-stack/ModalStack.tla.ts";
const where = "the playground's Modal stack";
const labels: readonly string[] = stackedModals.map(({ label }) => label);

type Seen = { stack: number[]; covered: number[]; hidden: number[]; dims: number[] };

const graph = await checkedGraph(model);

function modalIn(parameters: readonly TlaValue[]): number {
  const [index] = parameters;
  if (typeof index !== "number") throw new Error(`${JSON.stringify(parameters)} names no Modal.`);
  return index;
}

function labelOf(index: number): string {
  const label = labels[index];
  if (label === undefined) throw new Error(`${index} is no Modal of ${labels.join(", ")}.`);
  return label;
}

function toldStack(stack: readonly number[]): string {
  return stack.length === 0 ? "no Modal open" : `${stack.map(labelOf).join(", then ")} open`;
}

function reachableModals(page: Page): Locator {
  return page.locator(
    `.${modalStackValues.portalClass} [role=dialog]:popover-open:not([inert], [inert] *)`,
  );
}

async function buttonNamed(page: Page, name: string): Promise<Locator> {
  const reachable = reachableModals(page);
  const scope = (await reachable.count()) > 0 ? reachable : page;
  return scope.getByRole("button", { name, exact: true });
}

async function settledOn(page: Page): Promise<void> {
  await expect
    .poll(
      async () => {
        const stacked = (await orderOn(page)).length;
        const open = (await drawnOn(page)).open.length;
        const reachable = await reachableModals(page).count();
        return { open: open - stacked, reachable: reachable - Math.min(stacked, 1) };
      },
      { timeout: 5_000, intervals: [50] },
    )
    .toEqual({ open: 0, reachable: 0 });
}

async function press(page: Page, name: string): Promise<void> {
  await settledOn(page);
  await (await buttonNamed(page, name)).click();
  await settledOn(page);
}

async function orderOn(page: Page): Promise<number[]> {
  const told = (await page.getByText(modalStackNames.order).locator("output").textContent()) ?? "";
  return told === modalStackNames.none
    ? []
    : told.split(", ").map((label) => {
        const index = labels.indexOf(label);
        if (index === -1) throw new Error(`the page lists ${label}, which is no Modal.`);
        return index;
      });
}

type Drawn = { open: string[]; covered: string[]; hidden: string[]; dims: string[] };

function drawnOn(page: Page): Promise<Drawn> {
  return page.evaluate((portal) => {
    const dialogs = [...document.querySelectorAll<HTMLElement>(`.${portal} [role=dialog]`)];
    const open = dialogs.filter((dialog) => dialog.matches(":popover-open"));
    const namesWhere = (holds: (dialog: HTMLElement) => boolean) =>
      open.filter(holds).map((dialog) => dialog.querySelector("h2")?.textContent ?? "");
    return {
      open: namesWhere(() => true),
      covered: namesWhere((dialog) => dialog.inert),
      hidden: namesWhere((dialog) => !dialog.checkVisibility({ opacityProperty: true })),
      dims: namesWhere(
        (dialog) =>
          dialog.parentElement
            ?.querySelector("[data-slot=dialog-backdrop]")
            ?.checkVisibility({ visibilityProperty: true }) === true,
      ),
    };
  }, modalStackValues.portalClass);
}

const indicesOf = (names: readonly string[]) =>
  names.map((name) => labels.indexOf(name)).sort((one, other) => one - other);

async function read(page: Page): Promise<Seen> {
  const { covered, hidden, dims } = await drawnOn(page);
  return {
    stack: await orderOn(page),
    covered: indicesOf(covered),
    hidden: indicesOf(hidden),
    dims: indicesOf(dims),
  };
}

async function agrees(page: Page, shown: Partial<Seen>): Promise<void> {
  await expectReadToEqual(async () => projected(await read(page), shown), shown);
  const stack = shown.stack ?? [];
  await expect
    .poll(async () => (await drawnOn(page)).open.sort(), { timeout: 2_000, intervals: [50] })
    .toEqual(stack.map(labelOf).sort());
}

const start = initialStateWhere(graph, model, () => true);

const component = "Modal.Stack";
const noPause = 0;

const replay: GraphReplay<Seen> = {
  recorded: {
    isolate: async (browser, page) => {
      if ((await page.locator("#recording-caption").count()) === 0) {
        await focusOn(browser, "modal-stack", component);
      }
    },
    before: async (browser, told) => {
      await caption(browser, component, `Step: before. ${told}`, noPause);
    },
    after: async (browser, told) => {
      await caption(browser, component, `Step: after. ${told}`, noPause);
    },
  },
  name: where,
  table: stepTable(
    graph,
    start,
    (vars) => ({
      stack: numbersIn(vars.stack, where),
      covered: numbersIn(vars.covered, where),
      hidden: numbersIn(vars.hidden, where),
      dims: vars.dims === "none" ? [] : [numberIn(vars.dims, where)],
    }),
    ["exitEnds"],
  ),
  actions: {
    open: (page, parameters) => press(page, openerName(labelOf(modalIn(parameters)))),
    close: (page, parameters) => press(page, closerName(labelOf(modalIn(parameters)))),
    closeAll: (page) => press(page, modalStackNames.closeAll),
    escape: async (page) => {
      await settledOn(page);
      await page.keyboard.press("Escape");
      await settledOn(page);
    },
  },
  alsoFrom: () => [],
  shown: (_label, to) => to,
  reset: async (page, url) => {
    await opened(page, url, "hydrated");
    await inSection(page, modalStackValues.href.slice(1))
      .getByRole("button", { name: modalStackNames.shallow, exact: true })
      .click();
  },
  read,
  agrees,
  count: () => Promise.resolve(0),
  countedPerInternalStep: 0,
  told: ({ stack }) => `with ${stack === undefined ? "the Modals as they were" : toldStack(stack)}`,
  toldAct: (label) => {
    const { action, parameters } = parseAction(label);
    if (action === "open") return `open ${labelOf(modalIn(parameters))}`;
    if (action === "close") return `close ${labelOf(modalIn(parameters))}`;
    if (action === "closeAll") return "close all";
    return "press Escape";
  },
};

describe(
  "the model of Modal.Stack, replayed on the playground",
  { tags: ["rule:drive-generated-check-replay", "rule:restated-model-tied"] },
  () => {
    test("reaches 16 states from the playground's start: every order of every subset of the three Modals", ({
      platform: _platform,
    }) => {
      expect(replay.table.states.size).toBe(16);
    });
    replayGraph(replay, test);
  },
);
