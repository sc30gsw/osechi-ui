import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { timerWork } from "#/packages/primitives/src/internal-timer-decisions.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { timersSuccessors } from "#/tests/support/formal-timers-successors.ts";

const model = formalModels.timers;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Timers and reaches 61 states: a timeout, an interval or an idle wait of one or two units, that starts on its own or not, until its owner is disposed",
  { tags: ["rule:restated-model-timers-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(61);
  },
);

test(
  "the timers model takes, from each state it reaches, the wait that timerWork in packages/primitives/src/internal-timer-decisions.ts gives for each command, each change of the delay and each activity",
  { tags: ["rule:restated-model-timers-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, timersSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the timers model when a second start waits again from the beginning, and the model disagrees with a kernel that does so",
  { tags: ["rule:restated-model-timers-tied"] },
  async () => {
    const keeps = "  /\\ Leaves(IF left = 0 /\\ ~gone THEN delay ELSE left)";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(keeps);
    const broken = await runTlc(model, {
      source: source.replace(keeps, "  /\\ Leaves(IF gone THEN left ELSE delay)"),
    });

    expect(broken.rule).toBe("aSecondStartKeepsTheFirstWait");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        timersSuccessors(vars, (running, signal) =>
          signal === "start" ? "schedule" : timerWork(running, signal),
        ),
      ),
    ).not.toEqual([]);
  },
);
