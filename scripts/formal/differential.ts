import { edgesFrom, type StateGraph } from "#/scripts/formal/state-graph.ts";
import { keyOf, tlaText, type Vars } from "#/scripts/formal/tla-value.ts";

export type Successor = { label: string; to: Vars };

const shownCap = 3;

function stateText(vars: Vars | undefined): string {
  return vars === undefined
    ? "no state"
    : Object.keys(vars)
        .sort()
        .map((name) => `${name} = ${tlaText(vars[name])}`)
        .join(", ");
}

export function disagreementsOf(
  graph: StateGraph,
  model: string,
  successorsOf: (vars: Vars) => readonly Successor[],
): string[] {
  const out = edgesFrom(graph);
  const problems: string[] = [];
  let disagreeing = 0;
  for (const [id, state] of graph.states) {
    const code = new Map(
      successorsOf(state.vars).map(({ label, to }) => [`${label} -> ${keyOf(to)}`, { label, to }]),
    );
    const spec = new Map(
      (out.get(id) ?? []).map((edge) => [
        `${edge.label} -> ${keyOf(graph.states.get(edge.to)?.vars)}`,
        { label: edge.label, to: graph.states.get(edge.to)?.vars },
      ]),
    );
    const onlyInCode = [...code]
      .filter(([key]) => !spec.has(key))
      .map(([, { label, to }]) => `${label} to ${stateText(to)}`);
    const onlyInSpec = [...spec]
      .filter(([key]) => !code.has(key))
      .map(([, { label, to }]) => `${label} to ${stateText(to)}`);
    if (onlyInCode.length === 0 && onlyInSpec.length === 0) continue;
    disagreeing += 1;
    if (disagreeing <= shownCap) {
      problems.push(
        `${model}, from ${stateText(state.vars)}: the code alone takes ${onlyInCode.join("; ") || "no step"}, the model alone takes ${onlyInSpec.join("; ") || "no step"}.`,
      );
    }
  }
  return disagreeing === 0
    ? []
    : [...problems, `${model}: ${disagreeing} of ${graph.states.size} states disagree.`];
}
