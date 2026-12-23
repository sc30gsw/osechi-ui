import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { countdownSuccessors } from "#/tests/support/formal-countdown-successors.ts";

const model = formalModels.countdown;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Countdown and reaches 5024 states: seven instants of a clock, no date, an invalid one and two others, three values of countStart with one that is not a number, two intervals, with and without autoStart, the first three changed at any time",
  { tags: ["rule:restated-model-countdown-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(5024);
  },
);

test(
  "the countdown model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-countdown-decisions.ts gives for a mount, a tick on time or late, a start, a stop, a reset and a change of targetDate, countStart or interval",
  { tags: ["rule:restated-model-countdown-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, (vars) => countdownSuccessors(vars))).toEqual([]);
  },
);

test(
  "TLC refuses the countdown model when a start with no time left completes again, and the model disagrees with a kernel whose tick reports the exact time left",
  { tags: ["rule:restated-model-countdown-tied"] },
  async () => {
    const once = "  LET completes == completed' /\\ ~completed";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(once);
    const broken = await runTlc(model, {
      source: source.replace(once, "  LET completes == completed'"),
    });

    expect(broken.rule).toBe("itCompletesOnceAtZero");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        countdownSuccessors(vars, (countdown, now) =>
          countdown.run === undefined || now >= countdown.run.end
            ? { count: 0, completed: true, run: undefined }
            : { ...countdown, count: countdown.run.end - now },
        ),
      ),
    ).not.toEqual([]);
  },
);
