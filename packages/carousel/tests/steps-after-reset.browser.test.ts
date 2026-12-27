import { expect, test } from "vite-plus/test";
import { takeEveryStepAfterReset } from "#/tests/support/steps-after-reset.ts";

const quiet = { id: "quiet", vars: { shown: 0, told: false }, initial: true };
const told = { id: "told", vars: { shown: 0, told: true }, initial: false };

async function stepsTaken(edges: { from: string; to: string; label: string }[]) {
  const steps = edges.map((edge) => ({ ...edge, action: edge.label, parameters: [] }));
  const graph = {
    states: new Map([quiet, told].map((state) => [state.id, state])),
    initial: [quiet],
    out: new Map([quiet, told].map(({ id }) => [id, steps.filter(({ from }) => from === id)])),
  };
  const taken: string[] = [];
  await takeEveryStepAfterReset(graph, quiet, {
    resets: ["told"],
    take: async ({ label, to }) => void taken.push(`${label} ${to}`),
  });
  return taken.sort();
}

test("a step from two states that differ only in what each step resets is taken once, to the state the model gives", async () => {
  expect(
    await stepsTaken([
      { from: "quiet", to: "told", label: "tell" },
      { from: "quiet", to: "quiet", label: "wait" },
      { from: "told", to: "told", label: "tell" },
      { from: "told", to: "quiet", label: "wait" },
    ]),
  ).toEqual(["tell told", "wait quiet"]);
});

test("a model whose steps depend on what each step resets is refused", async () => {
  await expect(
    stepsTaken([
      { from: "quiet", to: "told", label: "tell" },
      { from: "told", to: "quiet", label: "wait" },
    ]),
  ).rejects.toThrow("depend on told");
});
