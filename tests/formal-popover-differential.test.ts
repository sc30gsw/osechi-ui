import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import type { answerTo } from "#/packages/core/src/popover-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { popoverSuccessors } from "#/tests/support/formal-popover-successors.ts";

const model = formalModels.popover;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Popover and reaches 48 states: open or closed, disabled or not, controlled or not, with closeOnEscape and closeOnClickOutside on or off, and what the last step asked of the app",
  { tags: ["rule:restated-model-popover-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(48);
  },
);

test(
  "the Popover model takes, from each state it reaches, the steps that the kernel in packages/core/src/popover-states.ts gives for a press, an Escape, a back gesture, an agent and the app",
  { tags: ["rule:restated-model-popover-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, popoverSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the Popover model when Escape on the target closes it, and the model disagrees with a kernel that does so",
  { tags: ["rule:restated-model-popover-tied"] },
  async () => {
    const staysOpen = "escapeElsewhere == Shown /\\ Ignored";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(staysOpen);
    const broken = await runTlc(model, {
      source: source.replace(staysOpen, "escapeElsewhere == Shown /\\ EscapeWhereItCloses"),
    });
    const { answerTo: answer } = await import("#/packages/core/src/popover-states.ts");
    const closesAnywhere: typeof answerTo = (ask, ...given) =>
      answer(ask === "escape-elsewhere" ? "escape-inside" : ask, ...given);

    expect(broken.rule).toBe("escapeElsewhereLeavesItOpen");
    expect(
      disagreementsOf(await graph(), model, (vars) => popoverSuccessors(vars, closesAnywhere)),
    ).not.toEqual([]);
  },
);
