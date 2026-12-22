import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { timingAfter } from "#/packages/form/src/internal-timing.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { validationMovesSuccessors } from "#/tests/support/formal-moves-successors.ts";

const model = formalModels.validationMoves;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes ValidationMoves and reaches 25399 states: two rows that become at most three by two list changes, with a form validation, a field validation and a debounced one started up to twice in all, or once after one spent start and one list change, each result arriving in any order",
  { tags: ["rule:restated-model-validation-moves-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(25_399);
  },
);

test(
  "the validation moves model takes, from each state it reaches, the steps that the kernels in packages/form/src/internal-timing.ts and internal-lists.ts give for a start, a settle, a wait, a fire and each list change",
  { tags: ["rule:restated-model-validation-moves-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, validationMovesSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the validation moves model when a result is written where its rows were read, and the model disagrees with a kernel that does not move what is in flight",
  { tags: ["rule:restated-model-validation-moves-tied"] },
  async () => {
    const followed = "      judged == {<<run.spots[k], run.judged[k]>> : k \\in kept}";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(followed);
    const broken = await runTlc(model, {
      source: source.replace(followed, "      judged == {<<k, run.judged[k]>> : k \\in kept}"),
    });
    const stays = (vars: Parameters<typeof validationMovesSuccessors>[0]) =>
      validationMovesSuccessors(vars, (timing, event) =>
        event.kind === "move" ? { timing, current: true } : timingAfter(timing, event),
      );

    expect(broken.rule).toBe("everyErrorStandsOnTheRowItJudged");
    expect(disagreementsOf(await graph(), model, stays)).not.toEqual([]);
  },
);
