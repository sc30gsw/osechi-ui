import type { Page } from "playwright";
import { inSection } from "#/tests/support/in-section.ts";
import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { formalModels } from "../../../scripts/formal-verification.ts";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import { initialStateWhere, parseAction } from "../../../scripts/formal/state-graph.ts";
import { stepTable } from "../../../scripts/formal/step-table.ts";
import { stringIn } from "../../../scripts/formal/tla-value.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { type GraphReplay, projected, replayGraph } from "#/tests/support/graph-replay.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { settled } from "#/tests/support/settled.ts";

const test = base.extend(showsOnly("../src/sections/ModalSection.tsx"));

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const model = formalModels.modal;
const where = "the playground's Modal";
const sectionId = "modal";

const switches = {
  escapeCloses: "Escape closes",
  outsideCloses: "Press outside closes",
  keepMounted: "Keep mounted",
} as const;

type Switch = keyof typeof switches;

type Seen = {
  opened: boolean;
  dialog: string;
  escapeCloses: boolean;
  outsideCloses: boolean;
  keepMounted: boolean;
  typed: boolean;
};

const graph = await checkedGraph(model);

const dialogOf = (page: Page) => inSection(page, `${sectionId}-portal`).locator("[role=dialog]");

const switchOf = (page: Page, name: Switch) =>
  inSection(page, sectionId).getByRole("button", { name: switches[name], exact: true });

async function pressed(page: Page, name: Switch): Promise<boolean> {
  return (await switchOf(page, name).getAttribute("aria-pressed")) === "true";
}

async function read(page: Page): Promise<Seen> {
  const seen = await dialogOf(page).evaluate((dialog) => ({
    shown: dialog.matches(":popover-open"),
    name: dialog.querySelector("input")?.value ?? "",
  }));
  const record =
    (await inSection(page, sectionId)
      .getByText(/^The app records the modal as/)
      .textContent()) ?? "";
  return {
    opened: record.endsWith("opened."),
    dialog: seen.shown ? "open" : "closed",
    escapeCloses: await pressed(page, "escapeCloses"),
    outsideCloses: await pressed(page, "outsideCloses"),
    keepMounted: await pressed(page, "keepMounted"),
    typed: seen.name !== "",
  };
}

async function closings(page: Page): Promise<number> {
  const told =
    (await inSection(page, sectionId)
      .getByText(/^The modal finished opening/)
      .textContent()) ?? "";
  const found = /closing (\d+) times/.exec(told);
  if (found === null)
    throw new Error(`the page says ${JSON.stringify(told)}, no count of closings.`);
  return Number(found[1]);
}

async function agrees(page: Page, shown: Partial<Seen>): Promise<void> {
  await expect
    .poll(async () => projected(await read(page), shown), { timeout: 2_000, intervals: [50] })
    .toEqual(shown);
}

async function settledThen(page: Page, act: () => Promise<void>): Promise<void> {
  await settled(page);
  await act();
}

async function dragOut(page: Page): Promise<void> {
  const box = await dialogOf(page).getByText("Modal content", { exact: true }).boundingBox();
  if (box === null) throw new Error("the dialog's text has no box to press on.");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(2, 2, { steps: 5 });
  await page.mouse.up();
}

const start = initialStateWhere(graph, model, () => true);

const component = "Modal";
const noPause = 0;

const told = (state: Partial<Seen>): string => {
  if (state.dialog === undefined) return "with the Modal as it was";
  const on = (Object.keys(switches) as Switch[])
    .filter((name) => state[name] === true)
    .map((name) => switches[name]);
  return `with the Modal ${state.dialog}, the app recording it ${state.opened === true ? "opened" : "closed"}, ${on.length === 0 ? "no switch" : on.join(", ")} on, and the Name field ${state.typed === true ? "holding text" : "empty"}`;
};

const acts: Readonly<Record<string, string>> = {
  open: "press Open modal",
  escape: "press Escape",
  pressOutside: "press outside the dialog",
  closeButton: "press the Close button",
  pressInside: "press inside the dialog",
  dragOut: "press inside the dialog and release outside it",
  typeText: "type in the Name field",
  toggleEscape: `switch ${switches.escapeCloses}`,
  toggleOutside: `switch ${switches.outsideCloses}`,
  toggleKeep: `switch ${switches.keepMounted}`,
};

const replay: GraphReplay<Seen> = {
  recorded: {
    isolate: async (browser, page) => {
      if ((await inSection(page, "recording-caption").count()) === 0) {
        await focusOn(browser, sectionId, component);
      }
    },
    before: async (browser, text) => {
      await caption(browser, component, `Step: before. ${text}`, noPause);
    },
    after: async (browser, text) => {
      await caption(browser, component, `Step: after. ${text}`, noPause);
    },
  },
  name: where,
  table: stepTable(
    graph,
    start,
    (vars) => ({
      opened: vars.opened === true,
      dialog: stringIn(vars.dialog, where),
      escapeCloses: vars.escapeCloses === true,
      outsideCloses: vars.outsideCloses === true,
      keepMounted: vars.keepMounted === true,
      typed: vars.typed === true,
    }),
    ["exitEnds"],
  ),
  actions: {
    open: (page) =>
      settledThen(page, () =>
        inSection(page, sectionId).getByRole("button", { name: "Open modal", exact: true }).click(),
      ),
    escape: (page) => settledThen(page, () => page.keyboard.press("Escape")),
    pressOutside: (page) => settledThen(page, () => page.mouse.click(2, 2)),
    closeButton: (page) =>
      settledThen(page, () =>
        dialogOf(page).getByRole("button", { name: "Close", exact: true }).click(),
      ),
    pressInside: (page) =>
      settledThen(page, () => dialogOf(page).getByText("Modal content", { exact: true }).click()),
    dragOut: (page) => settledThen(page, () => dragOut(page)),
    typeText: (page) =>
      settledThen(page, () =>
        dialogOf(page).getByRole("textbox", { name: "Name", exact: true }).fill("a"),
      ),
    toggleEscape: (page) => settledThen(page, () => switchOf(page, "escapeCloses").click()),
    toggleOutside: (page) => settledThen(page, () => switchOf(page, "outsideCloses").click()),
    toggleKeep: (page) => settledThen(page, () => switchOf(page, "keepMounted").click()),
  },
  alsoFrom: () => [],
  shown: (_label, to) => to,
  reset: (page, url) => opened(page, url, "hydrated"),
  read,
  agrees,
  count: closings,
  countedPerInternalStep: 1,
  told,
  toldAct: (label) => acts[parseAction(label).action] ?? label,
};

describe(
  "the model of the Modal, replayed on the playground",
  { tags: ["rule:restated-model-tied"] },
  () => {
    test("reaches 28 states from the playground's start: the Modal closed or open under each of the 8 settings of its three switches, with the Name field empty or holding text where it is mounted", ({
      platform: _platform,
    }) => {
      expect(replay.table.states.size).toBe(28);
    });
    replayGraph(replay, test);
  },
);
