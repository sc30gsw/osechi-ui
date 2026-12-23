import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { copyAfter } from "#/packages/primitives/src/internal-clipboard-decisions.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { clipboardSuccessors } from "#/tests/support/formal-clipboard-successors.ts";

const model = formalModels.clipboard;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Clipboard and reaches 53 states: up to three copies, each landing or refused in any order, with a timeout and a reset at any moment",
  { tags: ["rule:restated-model-clipboard-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(53);
  },
);

test(
  "the clipboard model takes, from each state it reaches, the steps that copyAfter in packages/primitives/src/internal-clipboard-decisions.ts gives for a copy, its result, the timeout and a reset",
  { tags: ["rule:restated-model-clipboard-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, clipboardSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the clipboard model when an older copy's result shows, and the model disagrees with a kernel that shows it",
  { tags: ["rule:restated-model-clipboard-tied"] },
  async () => {
    const decided = "  /\\ outcome' = IF c = latest THEN result ELSE outcome";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(decided);
    const broken = await runTlc(model, {
      source: source.replace(decided, "  /\\ outcome' = result"),
    });
    const showsEveryResult: typeof copyAfter = (state, event) =>
      event.kind === "written" || event.kind === "refused"
        ? { ...copyAfter({ ...state, latest: event.copy }, event), latest: state.latest }
        : copyAfter(state, event);

    expect(broken.rule).toBeDefined();
    expect(
      disagreementsOf(await graph(), model, (vars) => clipboardSuccessors(vars, showsEveryResult)),
    ).not.toEqual([]);
  },
);
