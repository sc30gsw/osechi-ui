import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import type { BrowserCommand } from "vite-plus/test/node";
import type { GraphEdge, GraphState } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

type ListedGraph = { states: GraphState[]; edges: GraphEdge[] };

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    stateGraphOf: (model: string) => Promise<ListedGraph>;
  }
}

const rootOfTheModels = dirname(realpathSync(join(repositoryRoot, "formal")));
const listed = new Map<string, Promise<ListedGraph>>();

async function listedGraphOf(model: string): Promise<ListedGraph> {
  const graph = await checkedGraph(model, { root: rootOfTheModels });
  return { states: [...graph.states.values()], edges: graph.edges };
}

const stateGraphOf: BrowserCommand<[model: string]> = (_context, model) => {
  const known = listed.get(model) ?? listedGraphOf(model);
  listed.set(model, known);
  return known;
};

export const formalCommands = { stateGraphOf };
