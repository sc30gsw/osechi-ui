import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { indicatorAfter } from "#/packages/core/src/floating-indicator-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { floatingIndicatorSuccessors } from "#/tests/support/formal-floating-indicator-successors.ts";

const model = formalModels.floatingIndicator;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes FloatingIndicator and reaches 570 states, from the 150 starts that a target, two boxes and a hidden indicator give",
  { tags: ["rule:restated-model-floating-indicator-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(570);
  },
);

test(
  "the floating indicator model takes, from each state it reaches, the steps that the kernel in packages/core/src/floating-indicator-states.ts gives for another target, a resize, another order, the end of a slide and an indicator that is shown",
  { tags: ["rule:restated-model-floating-indicator-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, floatingIndicatorSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the floating indicator model when a slide left behind ends the one under way, and the model disagrees with a kernel that slides after a resize",
  { tags: ["rule:restated-model-floating-indicator-tied"] },
  async () => {
    const leftBehind =
      '  /\\ waits\' = waits \\ {"stale"}\n  /\\ UNCHANGED <<target, boxes, place, sliding, hidden, heard>>';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(leftBehind);
    const broken = await runTlc(model, {
      source: source.replace(
        leftBehind,
        '  /\\ waits\' = waits \\ {"stale"}\n  /\\ sliding\' = FALSE\n  /\\ heard\' = IF sliding THEN "end" ELSE heard\n  /\\ UNCHANGED <<target, boxes, place, hidden>>',
      ),
    });
    const slidesAfterAResize = (vars: Parameters<typeof floatingIndicatorSuccessors>[0]) =>
      floatingIndicatorSuccessors(vars, (last, _cause, place, hidden) =>
        indicatorAfter(last, "order", place, hidden),
      );

    expect(broken.rule).toBe("aSlideLeftBehindNeverEnds");
    expect(disagreementsOf(await graph(), model, slidesAfterAResize)).not.toEqual([]);
  },
);
