import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { besideModel } from "#/scripts/formal/chart.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

export type Reached = { readonly starts: number; readonly states: number; readonly steps: number };

export function reachedIn({ states, edges }: StateGraph): Reached {
  return {
    starts: [...states.values()].filter(({ initial }) => initial).length,
    states: states.size,
    steps: edges.length,
  };
}

export async function reachedOf(model: string): Promise<Reached> {
  const chart = pathToFileURL(join(repositoryRoot, besideModel(model, ".chart.ts")));
  const { reached }: { reached: Reached } = await import(chart.href);
  return reached;
}

export function unlikeTheChart(model: string, found: Reached, given: Reached): string | undefined {
  return isDeepStrictEqual(found, given)
    ? undefined
    : `${model} reaches ${JSON.stringify(found)}, but its .chart.ts gives ${JSON.stringify(given)}. Say which start, state or step came or went before you change the numbers.`;
}
