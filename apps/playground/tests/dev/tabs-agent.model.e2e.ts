import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { checkedGraph } from "../../../../scripts/formal/tlc.ts";
import { consoleProblemsSinceLastAsked } from "#/tests/support/opening.ts";
import { manuallyOpenedTest as test } from "#/tests/support/e2e-playground.ts";
import { replayGraph } from "#/tests/support/graph-replay.ts";
import { controlledReplays, controlledTabsModel } from "#/tests/support/tabs-replay.ts";

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const controlledGraph = await checkedGraph(controlledTabsModel);

describe(
  "the controlled model of Tabs, replayed with an agent on the development playground",
  { tags: ["rule:restated-model-tabs-tied"] },
  () => {
    for (const replay of controlledReplays(controlledGraph, "agent")) replayGraph(replay, test);
  },
);
