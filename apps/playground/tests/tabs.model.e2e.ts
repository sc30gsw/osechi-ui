import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import { consoleProblemsSinceLastAsked } from "#/tests/support/opening.ts";
import { manuallyOpenedTest as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { replayGraph } from "#/tests/support/graph-replay.ts";
import {
  controlledReplays,
  controlledTabsModel,
  rovingListModel,
  rovingReplay,
} from "#/tests/support/tabs-replay.ts";
import { tabsSetups } from "#/tests/support/tabs.ts";

const test = base.extend(showsOnly("../src/sections/TabsSection.tsx"));

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const rovingGraph = await checkedGraph(rovingListModel);
const controlledGraph = await checkedGraph(controlledTabsModel);

describe(
  "the models of Tabs, replayed on the playground",
  { tags: ["rule:drive-generated-check-replay", "rule:restated-model-tied"] },
  () => {
    for (const setup of tabsSetups) replayGraph(rovingReplay(rovingGraph, setup), test);
    for (const replay of controlledReplays(controlledGraph, "user")) replayGraph(replay, test);
  },
);
