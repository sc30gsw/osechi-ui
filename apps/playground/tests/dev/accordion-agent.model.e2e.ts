import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { accordionModel } from "../../../../formal/accordion/setups.ts";
import { checkedGraph } from "../../../../scripts/formal/tlc.ts";
import { accordionReplays } from "#/tests/support/accordion-replay.ts";
import { replayGraph } from "#/tests/support/graph-replay.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { consoleProblemsSinceLastAsked } from "#/tests/support/opening.ts";

const test = base.extend(showsOnly("../../src/sections/AccordionSection.tsx"));

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const graph = await checkedGraph(accordionModel);

describe(
  "the model of Accordion, replayed with an agent on the development playground",
  { tags: ["rule:restated-model-tied"] },
  () => {
    for (const replay of accordionReplays(graph, "agent")) replayGraph(replay, test);
  },
);
