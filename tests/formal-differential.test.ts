import { expect, test } from "vite-plus/test";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { stringIn } from "#/scripts/formal/tla-value.ts";
import {
  controlledTabsSuccessors,
  rovingSuccessors,
  stepOverSuccessors,
} from "#/tests/support/formal-successors.ts";
import { formalModels, type FormalModel } from "#/scripts/formal-verification.ts";

const rovingList = formalModels.rovingList;
const stepOver = formalModels.stepOver;
const controlledTabs = formalModels.controlledTabs;

type Model = FormalModel;

const graphs = new Map<Model, Promise<StateGraph>>();

function graphOf(model: Model): Promise<StateGraph> {
  const known = graphs.get(model);
  if (known !== undefined) return known;
  const checked = checkedGraph(model);
  graphs.set(model, checked);
  return checked;
}

const reachedStates: [Model, number][] = [
  [rovingList, 32_880],
  [stepOver, 8_352],
];

test.each(reachedStates)("TLC passes %s and reaches %i states", async (model, reached) => {
  expect((await graphOf(model)).states.size).toBe(reached);
});

test("TLC passes ControlledTabs and reaches 6834 states: a list of 2 to 4 tabs, one that wraps or not, an app that follows or holds, a refused tab or none, a list that deselects or keeps a tab, a value, the focused tab and the request the app has not heard, whether a user or an agent made it", async () => {
  expect((await graphOf(controlledTabs)).states.size).toBe(6834);
});

test(
  "the roving list model takes, from each state it reaches, the steps that formal/tabs/roving-list.ts gives",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(rovingList), rovingList, rovingSuccessors)).toEqual([]);
  },
);

test(
  "the controlled tabs model takes, from each state it reaches, the steps that tests/support/formal-successors.ts restates for a click, a key and the app, and the request reachesTheApp in packages/core/src/tabs-request.ts lets through for an agent that sets the value",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(controlledTabs), controlledTabs, controlledTabsSuccessors),
    ).toEqual([]);
  },
);

test(
  "a controlled list that deselects lets an agent ask the app for no tab",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const asked = controlledTabsSuccessors({
      size: 2,
      loop: true,
      follows: true,
      refused: null,
      deselects: true,
      value: 0,
      focused: 0,
      asked: undefined,
    }).find(({ label }) => label === "agent_none");
    expect(asked?.to.asked).toBe(null);
  },
);

test(
  "the step over model takes, from each state it reaches, the step that stepPastDisabled in packages/core gives, for every list of two to four tabs that has an enabled tab, every starting tab, disabled or not, and every move",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(stepOver), stepOver, stepOverSuccessors)).toEqual([]);
  },
);

test(
  "an unhandled step over writes handled false and no destination",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const [next] = stepOverSuccessors({
      size: 3,
      disabled: [],
      vertical: false,
      rightToLeft: false,
      loop: true,
      from: 0,
      key: "ArrowRight",
      stepped: null,
    });
    expect(next?.to.stepped).toEqual({ handled: false });
  },
);

test("a kernel that ends one tab early and a spec that ignores the wrap each disagree with the model, and stepPastDisabled leaves End to the roving list when the last tab is enabled", async () => {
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

  expect(disagreementsOf(await graphOf(stepOver), stepOver, endsEarly)).not.toEqual([]);
  expect(disagreementsOf(await graphOf(rovingList), rovingList, noWrap)).not.toEqual([]);
  expect(
    stepPastDisabled(
      [true, false],
      0,
      "End",
      { vertical: false, rightToLeft: false, loop: false },
      "exceptPlainMoves",
    ),
  ).toEqual({ handled: false });
});
