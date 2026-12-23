import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { transitionStart, transitionStep } from "#/packages/core/src/transition-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { transitionSuccessors } from "#/tests/support/formal-transition-successors.ts";

const model = formalModels.transition;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Transition and reaches 120 states: a child shown or not, in each phase, waiting for a delay, the end of the update, a frame or the duration, with an enter and an exit of 0 or longer",
  { tags: ["rule:restated-model-transition-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(120);
  },
);

test(
  "the transition model takes, from each state it reaches, the steps that the kernel in packages/core/src/transition-states.ts gives for a toggle, the end of a delay, an update, a frame and the end of the duration",
  { tags: ["rule:restated-model-transition-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, transitionSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the transition model when a flip back to what shows runs a transition, and the model disagrees with a kernel that runs one",
  { tags: ["rule:restated-model-transition-tied"] },
  async () => {
    const rests = '  /\\ stage\' = IF phase = Settled(~mounted) THEN "rest"\n              ELSE IF';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(rests);
    const broken = await runTlc(model, {
      source: source.replace(rests, "  /\\ stage' = IF"),
    });
    const runsAgain: typeof transitionStart = (phase, mounted, timing) => {
      const start = transitionStart(phase, mounted, timing);
      return start.stage === "rest" ? { phase, stage: "first-frame" } : start;
    };

    expect(broken.rule).toBe("aFlipBackToWhatShowsRunsNothing");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        transitionSuccessors(vars, { start: runsAgain, step: transitionStep }),
      ),
    ).not.toEqual([]);
  },
);
