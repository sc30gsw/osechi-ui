import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { timerRunSuccessors } from "#/tests/support/formal-timer-run-successors.ts";

const model = formalModels.timerRun;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes TimerRun and reaches 12274 states: six instants of a clock, up and down, two values of startMs, no targetMs and two others, two intervals, with and without autoStart, the options changed at any time or never",
  { tags: ["rule:restated-model-timer-run-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(12274);
  },
);

test(
  "the timer model takes, from each state it reaches, the steps that the kernel in packages/core/src/timer-states.ts gives for a mount, a tick on time or late, a start, a pause, a reset, a restart and a change of countdown, startMs, targetMs or interval",
  { tags: ["rule:restated-model-timer-run-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, (vars) => timerRunSuccessors(vars))).toEqual([]);
  },
);

test(
  "TLC refuses the timer model when a pause drops the time since the last tick, and the model disagrees with a kernel whose tick counts one interval however late it is",
  { tags: ["rule:restated-model-timer-run-tied"] },
  async () => {
    const pauses = 'ELSE "paused", Now, Time(Now))';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(pauses);
    const broken = await runTlc(model, {
      source: source.replace(pauses, 'ELSE "paused", Now, at)'),
    });

    expect(broken.rule).toBe("aPauseLosesNoTime");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        timerRunSuccessors(vars, (timer, _now, settings) =>
          timer.phase === "running"
            ? { ...timer, at: timer.at + (settings.countdown ? -1 : 1) * settings.interval }
            : timer,
        ),
      ),
    ).not.toEqual([]);
  },
);
