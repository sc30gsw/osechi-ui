import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { isStepSelectable } from "#/packages/core/src/stepper-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { contentShownIn, stepperSuccessors } from "#/tests/support/formal-stepper-successors.ts";

const model = formalModels.stepper;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Stepper and reaches 160 states: a step of its own or the app's, later steps open or closed, an active index from 0 to 4, up to three steps and Completed there or not",
  { tags: ["rule:restated-model-stepper-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(160);
  },
);

test(
  "the stepper model takes, from each state it reaches, the steps that the kernel in packages/core/src/stepper-states.ts gives for a press, a control, an index the app writes, and steps that come and go",
  { tags: ["rule:restated-model-stepper-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, stepperSuccessors)).toEqual([]);
  },
);

test(
  "in every state of the stepper model the kernel shows the content of one step, or of Completed past the last step, or of nothing without a Completed",
  { tags: ["rule:restated-model-stepper-tied"] },
  async () => {
    for (const { vars } of (await graph()).states.values()) {
      const inside = Number(vars.active) < Number(vars.count);
      const past = vars.completed === true ? ["completed"] : [];
      expect(contentShownIn(vars), JSON.stringify(vars)).toEqual(inside ? [vars.active] : past);
    }
  },
);

test(
  "TLC refuses the stepper model when next goes past Completed, and the model disagrees with a kernel that lets a later step be pressed",
  { tags: ["rule:restated-model-stepper-tied"] },
  async () => {
    const stops = "count > 0 /\\ active < End";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(stops);
    const broken = await runTlc(model, {
      source: source.replace(stops, "count > 0 /\\ active < Most + 1"),
    });
    const open: typeof isStepSelectable = (step) =>
      isStepSelectable({ ...step, allowNextStepsSelect: true });

    expect(broken.rule).toBe("nextStopsAtTheEnd");
    expect(
      disagreementsOf(await graph(), model, (vars) => stepperSuccessors(vars, open)),
    ).not.toEqual([]);
  },
);
