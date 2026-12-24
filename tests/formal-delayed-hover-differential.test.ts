import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { delayedHoverSuccessors } from "#/tests/support/formal-delayed-hover-successors.ts";

const model = formalModels.delayedHover;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes DelayedHover and reaches 72 states, from the 4 starts that give openDelay and closeDelay or not",
  { tags: ["rule:restated-model-delayed-hover-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(72);
  },
);

test(
  "the delayed hover model takes, from each state it reaches, the steps that the kernel in packages/core/src/delayed-hover-states.ts gives for an open, a close, the end of a delay, a changed delay and an owner that leaves",
  { tags: ["rule:restated-model-delayed-hover-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, delayedHoverSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the delayed hover model when a call at once leaves what waits, and the model disagrees with a kernel that always waits",
  { tags: ["rule:restated-model-delayed-hover-tied"] },
  async () => {
    const dropsWhatWaits = "     ELSE waiting' = None /\\ Call(request)";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(dropsWhatWaits);
    const broken = await runTlc(model, {
      source: source.replace(dropsWhatWaits, "     ELSE waiting' = waiting /\\ Call(request)"),
    });
    const alwaysWaits = (vars: Parameters<typeof delayedHoverSuccessors>[0]) =>
      delayedHoverSuccessors(vars, (request) => ({ runs: undefined, waits: request }));

    expect(broken.rule).toBe("onlyTheLastAskedWaits");
    expect(disagreementsOf(await graph(), model, alwaysWaits)).not.toEqual([]);
  },
);
