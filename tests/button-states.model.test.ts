import { isDeepStrictEqual } from "node:util";
import { expect, test } from "vite-plus/test";
import {
  buttonFocusAttributes,
  type ButtonLoadingPhase,
  decideButtonClick,
  isLoaderMounted,
  nextLoadingPhase,
} from "#/packages/core/src/button-states.ts";
import { checkedGraph } from "#/scripts/formal/run.ts";
import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const buttonStatesModel = "formal/button-states/button-states.model.ts";
const graph = await checkedGraph(buttonStatesModel);

function phaseIn(value: TlaValue): ButtonLoadingPhase {
  const text = stringIn(value, buttonStatesModel);
  if (text === "idle" || text === "entering" || text === "loading" || text === "leaving") {
    return text;
  }
  throw new Error(`unexpected ButtonLoadingPhase ${JSON.stringify(text)}`);
}

test("tla-ts passes the button-states model and explores its reachable state graph", () => {
  expect(graph.states.size).toBeGreaterThan(0);
  expect(graph.edges.length).toBeGreaterThan(0);
});

test("the button-states kernel in JavaScript agrees with every transition of the checked tla-ts graph", () => {
  const disagreements: string[] = [];
  for (const { action, from, to } of graph.edges) {
    const before = graph.states.get(from)?.vars ?? {};
    const after = graph.states.get(to)?.vars ?? {};
    const disabled = booleanIn(before.disabled, buttonStatesModel);
    const dataDisabled = booleanIn(before.dataDisabled, buttonStatesModel);
    const loading = booleanIn(before.loading, buttonStatesModel);
    const phase = phaseIn(before.phase);
    if (action === "toggleLoading") {
      const next = nextLoadingPhase(phase, !loading, false);
      const expected = phaseIn(after.phase);
      if (next !== expected) {
        disagreements.push(`toggleLoading from ${phase}: JS=${next}, tla-ts=${expected}`);
      }
      if (isLoaderMounted(next) !== (next !== "idle")) {
        disagreements.push(`isLoaderMounted(${next}) disagreed`);
      }
    } else if (action === "transitionEnds") {
      const next = nextLoadingPhase(phase, loading, true);
      const expected = phaseIn(after.phase);
      if (next !== expected) {
        disagreements.push(`transitionEnds from ${phase}: JS=${next}, tla-ts=${expected}`);
      }
    } else if (action === "clickButton") {
      const decision = decideButtonClick({ disabled, dataDisabled, loading });
      const expectedCalled = booleanIn(after.lastClickCalled, buttonStatesModel);
      if (decision.callsHandler !== expectedCalled) {
        disagreements.push(
          `clickButton in ${JSON.stringify({ disabled, dataDisabled, loading })}: JS=${decision.callsHandler}, tla-ts=${expectedCalled}`,
        );
      }
    } else if (action === "focusButton") {
      const attrs = buttonFocusAttributes({ disabled, dataDisabled, loading });
      const expected = {
        disabled,
        ariaDisabled: loading,
        ariaBusy: loading,
        dataDisabled: disabled || dataDisabled,
        dataLoading: loading,
      };
      if (!isDeepStrictEqual(attrs, expected)) {
        disagreements.push(`buttonFocusAttributes disagreed: ${JSON.stringify(attrs)}`);
      }
    }
  }
  expect(disagreements).toEqual([]);
});
