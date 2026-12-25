import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { accordionModel } from "../../../formal/accordion/setups.ts";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import {
  accordionReplay,
  accordionReplays,
  playgroundAccordions,
} from "#/tests/support/accordion-replay.ts";
import { replayGraph } from "#/tests/support/graph-replay.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { consoleProblemsSinceLastAsked } from "#/tests/support/opening.ts";
import { modelledAccordion } from "#/src/sections/accordion-setups.ts";

const test = base.extend(showsOnly("../src/sections/AccordionSection.tsx"));

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const graph = await checkedGraph(accordionModel);
const modelledPlayground = playgroundAccordions[0];
if (modelledPlayground === undefined) {
  throw new Error("the playground names no modelled accordion.");
}
const modelled = accordionReplay(graph, "user", modelledPlayground);
const [shipping, returns] = modelledAccordion.items;

describe(
  "the model of Accordion, replayed on the playground",
  { tags: ["rule:drive-generated-check-replay", "rule:restated-model-tied"] },
  () => {
    test(`reaches 7 states from the playground's start: every item closed with focus elsewhere, and each of ${shipping.label} and ${returns.label} focused with every item closed, ${shipping.label} open or ${returns.label} open`, ({
      platform: _platform,
    }) => {
      expect(modelled.table.states.size).toBe(7);
    });
    for (const replay of accordionReplays(graph, "user")) replayGraph(replay, test);
  },
);
