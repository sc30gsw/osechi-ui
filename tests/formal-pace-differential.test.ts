import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { paceAfter } from "#/packages/primitives/src/internal-pace-decisions.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { paceSuccessors } from "#/tests/support/formal-pace-successors.ts";

const model = formalModels.pace;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Pace and reaches 370 states: a debounced callback, a debounced value and a throttle, with leading on and off and changed at any time, a wait of 2 ticks and a limit of none, 1 and 3",
  { tags: ["rule:restated-model-pace-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(370);
  },
);

test(
  "the pace model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-pace-decisions.ts gives for a call, the end of each timer, a flush, a cancel and an owner that goes away",
  { tags: ["rule:restated-model-pace-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, paceSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the pace model when a surplus call runs once it is quiet, and the model disagrees with a kernel that runs a surplus call once it is quiet",
  { tags: ["rule:restated-model-pace-tied"] },
  async () => {
    const lost = '  /\\ ran\' = (phase = "queued")';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(lost);
    const broken = await runTlc(model, {
      source: source.replace(lost, "  /\\ ran' = Waits"),
    });
    const runsSurplus = (vars: Parameters<typeof paceSuccessors>[0]) =>
      paceSuccessors(vars, (pacing, pace, signal) =>
        signal.kind === "quietEnded" && pace.phase === "surplus"
          ? paceAfter(pacing, { phase: "queued", limited: pace.limited }, signal)
          : paceAfter(pacing, pace, signal),
      );

    expect(broken.rule).toBe("aSurplusCallNeverRunsWhenItIsQuiet");
    expect(disagreementsOf(await graph(), model, runsSurplus)).not.toEqual([]);
  },
);
