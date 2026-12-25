import type { GraphEdge, GraphState } from "../../../../scripts/formal/state-graph.ts";
import { keyOf } from "../../../../scripts/formal/tla-value.ts";
import {
  type modelGraph,
  reachedFrom,
  takeEveryStep,
  varsOf,
} from "../../../primitives/tests/support/model-graph.ts";

type ModelGraph = Awaited<ReturnType<typeof modelGraph>>;

function known<Key, Value>(map: ReadonlyMap<Key, Value>, key: Key): Value {
  const value = map.get(key);
  if (value === undefined) throw new Error("the replay left the steps it merged.");
  return value;
}

export async function takeEveryStepAfterReset(
  graph: ModelGraph,
  start: GraphState,
  { resets, take }: { resets: readonly string[]; take: (edge: GraphEdge) => Promise<void> },
): Promise<void> {
  const keptOf = (id: string) =>
    keyOf(
      Object.fromEntries(
        Object.entries(varsOf(graph, id)).filter(([name]) => !resets.includes(name)),
      ),
    );
  const stepsOf = (id: string) => graph.out.get(id) ?? [];
  const takenFrom = (id: string) => keyOf(stepsOf(id).map(({ label, to }) => [label, to]));
  const firstAt = new Map<string, string>();
  for (const id of reachedFrom(graph, start.id)) {
    const kept = keptOf(id);
    const first = firstAt.get(kept) ?? id;
    if (takenFrom(first) !== takenFrom(id)) {
      throw new Error(`the steps from ${kept} depend on ${resets.join(" or ")}.`);
    }
    firstAt.set(kept, first);
  }
  const modelled = new Map<GraphEdge, GraphEdge>();
  const out = new Map(
    [...firstAt.values()].map((id) => [
      id,
      stepsOf(id).map((edge) => {
        const step = { ...edge, to: known(firstAt, keptOf(edge.to)) };
        modelled.set(step, edge);
        return step;
      }),
    ]),
  );
  await takeEveryStep({ ...graph, out }, start, (step) => take(known(modelled, step)));
}
