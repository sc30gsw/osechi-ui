import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { phaseAfter } from "#/packages/primitives/src/internal-scroll-into-view-decisions.ts";
import { dragAfter } from "#/packages/primitives/src/internal-scroller-decisions.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { type FormalModel, formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  scrollerSuccessors,
  scrollIntoViewSuccessors,
} from "#/tests/support/formal-scroll-to-successors.ts";

const { scroller, scrollIntoView } = formalModels;

const checked = new Map<FormalModel, Promise<StateGraph>>();

function graphOf(model: FormalModel): Promise<StateGraph> {
  const graph = checked.get(model) ?? checkedGraph(model);
  checked.set(model, graph);
  return graph;
}

function replacedIn(model: FormalModel, replace: string, by: string): string {
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(replace);
  return source.replace(replace, by);
}

test(
  "TLC passes Scroller and reaches 16 states: no drag, one that has moved far or one that has not, the task of its release that swallows clicks, draggable on or off, and what became of the last click",
  { tags: ["rule:restated-model-scroll-to-tied"] },
  async () => {
    expect((await graphOf(scroller)).states.size).toBe(16);
  },
);

test(
  "TLC passes ScrollIntoView and reaches 20 states: a scroll of two frames that is idle, running or about to stop, cancelable or not, and the callback the last step ran",
  { tags: ["rule:restated-model-scroll-to-tied"] },
  async () => {
    expect((await graphOf(scrollIntoView)).states.size).toBe(20);
  },
);

test(
  "the scroller model takes, from each state it reaches, the steps that dragAfter in packages/primitives/src/internal-scroller-decisions.ts gives for a press, a move, a release, a drag that is dropped and a click",
  { tags: ["rule:restated-model-scroll-to-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(scroller), scroller, scrollerSuccessors)).toEqual([]);
  },
);

test(
  "the scroll into view model takes, from each state it reaches, the steps that phaseAfter in packages/primitives/src/internal-scroll-into-view-decisions.ts gives for a call, a frame, a user's scroll and a cancel",
  { tags: ["rule:restated-model-scroll-to-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(scrollIntoView), scrollIntoView, scrollIntoViewSuccessors),
    ).toEqual([]);
  },
);

test(
  "TLC refuses a scroller model whose click ends the swallow, and the model disagrees with a kernel that arms it at every release",
  { tags: ["rule:restated-model-scroll-to-tied"] },
  async () => {
    const broken = await runTlc(scroller, {
      source: replacedIn(
        scroller,
        'ELSE "reaches"\n  /\\ UNCHANGED <<draggable, drag, swallowing>>',
        'ELSE "reaches"\n  /\\ swallowing\' = FALSE\n  /\\ UNCHANGED <<draggable, drag>>',
      ),
    });
    const alwaysArms = (vars: Parameters<typeof scrollerSuccessors>[0]) =>
      scrollerSuccessors(vars, (drag, signal) =>
        signal === "released"
          ? { ...dragAfter(drag, signal), swallowing: true }
          : dragAfter(drag, signal),
      );

    expect(broken.rule).toBe("theSwallowEndsWithTheTaskOfTheReleaseOrTheNextPress");
    expect(disagreementsOf(await graphOf(scroller), scroller, alwaysArms)).not.toEqual([]);
  },
);

test(
  "TLC refuses a scroll into view model whose cancel calls onScrollCancel, and the model disagrees with a kernel that finishes a scroll the user stopped",
  { tags: ["rule:restated-model-scroll-to-tied"] },
  async () => {
    const silent = 'cancelScroll ==\n  /\\ phase\' = "idle"\n  /\\ called\' = "none"';
    const broken = await runTlc(scrollIntoView, {
      source: replacedIn(
        scrollIntoView,
        silent,
        silent.replace('called\' = "none"', 'called\' = "onScrollCancel"'),
      ),
    });
    const finishes = (vars: Parameters<typeof scrollIntoViewSuccessors>[0]) =>
      scrollIntoViewSuccessors(vars, (phase, signal) =>
        phase === "stopping" && signal === "lastFrame"
          ? { phase: "idle", end: "finished" }
          : phaseAfter(phase, signal),
      );

    expect(broken.rule).toBe("onlyAUserEndsAScrollWithOnScrollCancel");
    expect(disagreementsOf(await graphOf(scrollIntoView), scrollIntoView, finishes)).not.toEqual(
      [],
    );
  },
);
