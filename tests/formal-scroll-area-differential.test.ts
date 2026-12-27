import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { axes, scrollAreaSuccessors } from "#/tests/support/formal-scroll-area-successors.ts";

const model = formalModels.scrollArea;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes ScrollArea and reaches 37 states of one axis: at the start, between or at the end, with content that fits or overflows, measured or not",
  { tags: ["rule:restated-model-scroll-area-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(37);
  },
);

test(
  "the scroll area model takes, from each state it reaches, the steps that the kernel in packages/core/src/scroll-area-states.ts gives for a scroll, a turn of the text, a scroll across, content that grows or shrinks and a measurement, in either direction and up to the pixel where an edge is reached",
  { tags: ["rule:restated-model-scroll-area-tied"] },
  async () => {
    for (const [name, axis] of Object.entries(axes)) {
      expect(
        disagreementsOf(await graph(), model, (vars) =>
          scrollAreaSuccessors(vars, undefined, axis),
        ),
        name,
      ).toEqual([]);
    }
  },
);

test(
  "TLC refuses the scroll area model when a measurement keeps an edge the area has left, and the model disagrees with a kernel that keeps it",
  { tags: ["rule:restated-model-scroll-area-tied"] },
  async () => {
    const forgets = "  /\\ seenEnd' = (seenEnd /\\ AtEnd(place, overflows))\n  /\\ told'";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(forgets);
    const broken = await runTlc(model, {
      source: source.replace(forgets, "  /\\ seenEnd' = seenEnd\n  /\\ told'"),
    });
    const keepsEveryEdge = (vars: Parameters<typeof scrollAreaSuccessors>[0]) =>
      scrollAreaSuccessors(vars, (last) => last);

    expect(broken.rule).toBe("aMeasuredAreaRemembersOnlyTheEdgesItIsAt");
    expect(disagreementsOf(await graph(), model, keepsEveryEdge)).not.toEqual([]);
  },
);

test(
  "TLC refuses the scroll area model when a measurement forgets an edge the area is still at",
  { tags: ["rule:restated-model-scroll-area-tied"] },
  async () => {
    const keeps = "  /\\ seenStart' = (seenStart /\\ AtStart(place))";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(keeps);
    const broken = await runTlc(model, {
      source: source.replace(keeps, "  /\\ seenStart' = FALSE"),
    });

    expect(broken.rule).toBe("aMeasuredAreaRemembersEachEdgeItIsAt");
  },
);
