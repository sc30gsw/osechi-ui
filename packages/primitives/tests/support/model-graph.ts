import { server } from "vite-plus/test/browser";
import type { GraphEdge, GraphState } from "../../../../scripts/formal/state-graph.ts";
import { keyOf, type Vars } from "../../../../scripts/formal/tla-value.ts";

type ModelGraph = {
  states: ReadonlyMap<string, GraphState>;
  initial: readonly GraphState[];
  out: ReadonlyMap<string, readonly GraphEdge[]>;
};

export async function modelGraph(model: string): Promise<ModelGraph> {
  const listed = await server.commands.stateGraphOf(model);
  const out = new Map<string, GraphEdge[]>();
  for (const edge of listed.edges) out.set(edge.from, [...(out.get(edge.from) ?? []), edge]);
  return {
    states: new Map(listed.states.map((state) => [state.id, state])),
    initial: listed.states.filter(({ initial }) => initial),
    out,
  };
}

export function varsOf(graph: ModelGraph, id: string): Vars {
  const state = graph.states.get(id);
  if (state === undefined) throw new Error(`the model's graph has no state ${id}.`);
  return state.vars;
}

function pathToNearest(
  graph: ModelGraph,
  from: string,
  isWanted: (id: string) => boolean,
): GraphEdge[] | undefined {
  const paths = new Map<string, GraphEdge[]>([[from, []]]);
  const queue = [from];
  for (const id of queue) {
    const path = paths.get(id) ?? [];
    if (isWanted(id)) return path;
    for (const edge of graph.out.get(id) ?? []) {
      if (!paths.has(edge.to)) {
        paths.set(edge.to, [...path, edge]);
        queue.push(edge.to);
      }
    }
  }
  return undefined;
}

export function pathBetween(graph: ModelGraph, from: string, to: string): GraphEdge[] {
  const path = pathToNearest(graph, from, (id) => id === to);
  if (path !== undefined) return path;
  throw new Error(
    `the model reaches no ${keyOf(varsOf(graph, to))} from ${keyOf(varsOf(graph, from))}.`,
  );
}

export function reachedFrom(graph: ModelGraph, start: string): string[] {
  const reached = [start];
  for (const id of reached) {
    for (const edge of graph.out.get(id) ?? []) {
      if (!reached.includes(edge.to)) reached.push(edge.to);
    }
  }
  return reached;
}

type Case = {
  readonly start: GraphState;
  readonly steps: readonly GraphEdge[];
  readonly edge: GraphEdge;
};

type Route = { readonly start: GraphState; readonly path: readonly GraphEdge[] };

export function shortestRoutes(graph: ModelGraph): ReadonlyMap<string, Route> {
  const routes = new Map<string, Route>(
    graph.initial.map((start) => [start.id, { start, path: [] }]),
  );
  for (const [from, { start, path }] of routes) {
    for (const edge of graph.out.get(from) ?? []) {
      if (!routes.has(edge.to)) routes.set(edge.to, { start, path: [...path, edge] });
    }
  }
  return routes;
}

export async function takeEveryStepFromAStart(
  graph: ModelGraph,
  take: (each: Case) => Promise<void>,
): Promise<number> {
  let taken = 0;
  for (const [from, { start, path }] of shortestRoutes(graph)) {
    const cases = (graph.out.get(from) ?? []).map((edge) => ({
      start,
      steps: [...path, edge],
      edge,
    }));
    await Promise.all(cases.map(take));
    taken += cases.length;
  }
  return taken;
}

export async function takeEveryStep(
  graph: ModelGraph,
  start: GraphState,
  take: (edge: GraphEdge) => Promise<void>,
  isAsked: (edge: GraphEdge) => boolean = () => true,
): Promise<void> {
  const left = new Map<string, GraphEdge[]>(
    reachedFrom(graph, start.id).map((id) => [id, (graph.out.get(id) ?? []).filter(isAsked)]),
  );
  let here = start.id;
  const go = async (edge: GraphEdge) => {
    await take(edge);
    here = edge.to;
  };
  for (;;) {
    const edge = left.get(here)?.pop();
    if (edge !== undefined) {
      await go(edge);
      continue;
    }
    const path = pathToNearest(graph, here, (id) => left.get(id)?.length !== 0);
    if (path === undefined) return;
    for (const step of path) await go(step);
  }
}
