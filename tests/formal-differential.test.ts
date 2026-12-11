import { expect, test } from "vite-plus/test";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { stringIn } from "#/scripts/formal/tla-value.ts";
import {
  controlledSuccessors,
  rovingSuccessors,
  stepOverSuccessors,
} from "#/tests/support/formal-successors.ts";

const rovingList = "formal/tabs/RovingList.tla";
const stepOver = "formal/tabs/StepOver.tla";
const controlledTabs = "formal/tabs/ControlledTabs.tla";

type Model = typeof rovingList | typeof stepOver | typeof controlledTabs;

const graphs = new Map<Model, Promise<StateGraph>>();

function graphOf(model: Model): Promise<StateGraph> {
  const known = graphs.get(model);
  if (known !== undefined) return known;
  const checked = checkedGraph(model);
  graphs.set(model, checked);
  return checked;
}

const reachedStates: [Model, number][] = [
  [rovingList, 33_280],
  [stepOver, 8_352],
  [controlledTabs, 862],
];

test.each(reachedStates)(
  "TLC passes %s and reaches %i states, the number tla-ts 0.0.10 reached on the same model before it moved to TLC",
  async (model, reached) => {
    expect((await graphOf(model)).states.size).toBe(reached);
  },
);

test(
  "the roving list model takes, from each state it reaches, the steps that formal/tabs/roving-list.ts gives",
  { tags: ["rule:restated-model-tabs-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(rovingList), rovingList, rovingSuccessors)).toEqual([]);
  },
);

test(
  "the step over model takes, from each state it reaches, the step that stepPastDisabled in packages/core gives, for every list of two to four tabs that has an enabled tab, every starting tab, disabled or not, and every move",
  { tags: ["rule:restated-model-tabs-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(stepOver), stepOver, stepOverSuccessors)).toEqual([]);
  },
);

test(
  "the controlled list model takes, from each state it reaches, the steps that formal/tabs/controlled-list.ts gives",
  { tags: ["rule:restated-model-tabs-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(controlledTabs), controlledTabs, controlledSuccessors),
    ).toEqual([]);
  },
);

test("a kernel that ends one tab early, a spec that ignores the wrap and a controlled app that hears twice each disagree with the model", async () => {
  const endsEarly = (vars: Parameters<typeof stepOverSuccessors>[0]) =>
    stepOverSuccessors(vars).map(({ label, to }) => {
      const stepped = to.stepped;
      return stringIn(vars.key, "StepOver") === "End" &&
        typeof stepped === "object" &&
        stepped !== null &&
        !Array.isArray(stepped) &&
        typeof stepped.to === "number"
        ? { label, to: { ...to, stepped: { ...stepped, to: stepped.to + 1 } } }
        : { label, to };
    });
  const noWrap = (vars: Parameters<typeof rovingSuccessors>[0]) =>
    rovingSuccessors({ ...vars, loop: false });
  const hearsTwice = (vars: Parameters<typeof controlledSuccessors>[0]) =>
    controlledSuccessors(vars).filter(({ label }) => label !== "appHearsTheRequest");

  expect(disagreementsOf(await graphOf(stepOver), stepOver, endsEarly)).not.toEqual([]);
  expect(disagreementsOf(await graphOf(rovingList), rovingList, noWrap)).not.toEqual([]);
  expect(disagreementsOf(await graphOf(controlledTabs), controlledTabs, hearsTwice)).not.toEqual(
    [],
  );
  expect(
    stepPastDisabled([true, false], 0, "End", { vertical: false, rightToLeft: false, loop: false }),
  ).toEqual({
    handled: false,
    to: 0,
  });
});
