import type { Page } from "playwright";
import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { formalModels } from "../../../scripts/formal-verification.ts";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import { initialStateWhere, parseAction } from "../../../scripts/formal/state-graph.ts";
import { stepTable } from "../../../scripts/formal/step-table.ts";
import {
  schemeFadeId,
  schemeFadeNames,
  schemeFadeSection,
} from "#/src/sections/scheme-fade-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { type GraphReplay, projected, replayGraph } from "#/tests/support/graph-replay.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";

const test = base.extend(showsOnly("../src/sections/SchemeFadeSection.tsx"));

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const where = "the playground's scheme change fade";
const stopRule = 'style[data-osechi-rules="transition-stop"]';

type Seen = { alive: boolean; keeps: boolean };

const checked = await checkedGraph(formalModels.transitionStop);
const graph = {
  ...checked,
  edges: checked.edges.filter(({ action }) => action !== "serverChange"),
};

function sectionOf(page: Page) {
  return page.getByRole("region", { name: schemeFadeSection });
}

async function read(page: Page): Promise<Seen> {
  const section = sectionOf(page);
  return {
    alive: (await section.getByRole("button", { name: schemeFadeNames.switch }).count()) === 1,
    keeps: await section.getByLabel(schemeFadeNames.keep).isChecked(),
  };
}

async function stopsOf(page: Page): Promise<number> {
  const told = await sectionOf(page).getByLabel(schemeFadeNames.stops).textContent();
  return Number(told);
}

async function agrees(page: Page, shown: Partial<Seen>): Promise<void> {
  await expect
    .poll(async () => projected(await read(page), shown), { timeout: 2_000, intervals: [50] })
    .toEqual(shown);
}

const start = initialStateWhere(graph, formalModels.transitionStop, () => true);

const component = "createColorScheme keepTransitions";
const noPause = 0;

const replay: GraphReplay<Seen> = {
  recorded: {
    isolate: async (browser, page) => {
      if ((await page.locator("#recording-caption").count()) === 0) {
        await focusOn(browser, schemeFadeId, component);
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
    (vars) => ({ alive: vars.alive === true, keeps: vars.keeps === true }),
    ["settle"],
  ),
  actions: {
    change: async (page) => {
      const { alive, keeps } = await read(page);
      if (!alive) return;
      const before = await stopsOf(page);
      await sectionOf(page).getByRole("button", { name: schemeFadeNames.switch }).click();
      if (keeps) return;
      await expect.poll(() => stopsOf(page), { timeout: 2_000, intervals: [10] }).toBe(before + 1);
      await expect.poll(() => page.locator(stopRule).count(), { timeout: 2_000 }).toBe(0);
    },
    unmount: async (page) => {
      await sectionOf(page).getByRole("button", { name: schemeFadeNames.remove }).click();
    },
    mount: async (page) => {
      await sectionOf(page).getByRole("button", { name: schemeFadeNames.add }).click();
    },
    toggleKeep: async (page) => {
      await sectionOf(page).getByLabel(schemeFadeNames.keep).click();
    },
  },
  alsoFrom: () => [],
  shown: (_label, to) => to,
  reset: (page, url) => opened(page, url, "hydrated"),
  read,
  agrees,
  count: stopsOf,
  countedPerInternalStep: 1,
  told: ({ alive, keeps }) =>
    `with the probe ${alive === undefined ? "as it was" : alive ? "on the page" : "gone"} and keepTransitions ${keeps === undefined ? "as it was" : keeps ? "on" : "off"}`,
  toldAct: (label) => {
    const { action } = parseAction(label);
    if (action === "change") return "change the scheme";
    if (action === "unmount") return "remove the probe";
    if (action === "mount") return "add the probe";
    return "switch keepTransitions";
  },
};

describe(
  "the model of the transition stop, replayed on the playground",
  { tags: ["rule:drive-generated-check-replay", "rule:restated-model-tied"] },
  () => {
    test("reaches 4 states from the playground's start: the probe on the page or gone, keepTransitions on or off", ({
      platform: _platform,
    }) => {
      expect(replay.table.states.size).toBe(4);
    });
    replayGraph(replay, test);
  },
);
