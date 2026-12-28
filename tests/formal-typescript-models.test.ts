import { expect, test } from "vite-plus/test";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { formalModels, type FormalModel } from "#/scripts/formal-verification.ts";

const reached: readonly (readonly [model: FormalModel, starts: number, states: number])[] = [
  [formalModels.delayedHover, 4, 72],
  [formalModels.pace, 15, 370],
];

test.each(reached)(
  "%s holds every rule from its %i starts and reaches %i states",
  { tags: ["rule:tla-model-specification"] },
  async (model, starts, states) => {
    const graph = await checkedGraph(model);
    expect([...graph.states.values()].filter(({ initial }) => initial)).toHaveLength(starts);
    expect(graph.states.size).toBe(states);
  },
);

test(
  "each model in TypeScript has the number of its states pinned here",
  { tags: ["rule:tla-model-specification"] },
  () => {
    const written = Object.values<FormalModel>(formalModels).filter((model) =>
      model.endsWith(".tla.ts"),
    );
    expect(reached.map(([model]) => model)).toEqual(written);
  },
);
