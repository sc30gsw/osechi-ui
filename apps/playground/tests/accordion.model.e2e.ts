import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { accordionModel } from "../../../formal/accordion/setups.ts";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import { accordionReplay } from "#/tests/support/accordion-replay.ts";
import { replayGraph } from "#/tests/support/graph-replay.ts";
import { manuallyOpenedTest as test } from "#/tests/support/e2e-playground.ts";
import { consoleProblemsSinceLastAsked } from "#/tests/support/opening.ts";

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const replay = accordionReplay(await checkedGraph(accordionModel), "user");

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
