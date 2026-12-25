import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { statesAfter } from "#/packages/dropzone/src/internal-dropzone-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { dropzoneSuccessors } from "#/tests/support/formal-dropzone-successors.ts";

const model = formalModels.dropzone;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Dropzone and reaches 288 states: two reads that each serve a drag, a drop, a paste or a pick, or neither, the verdict shown, a drag over the dropzone or not, its file dialog open or not, and it disabled or not",
  { tags: ["rule:restated-model-dropzone-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(288);
  },
);

test(
  "the dropzone model takes, from each state it reaches, the steps that the kernel in packages/dropzone/src/internal-dropzone-states.ts gives for a drag, a drop, a paste, the file dialog, and a read that ends",
  { tags: ["rule:restated-model-dropzone-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, dropzoneSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the dropzone model when a late read of a drag shows its verdict, and the model disagrees with a kernel that shows it",
  { tags: ["rule:restated-model-dropzone-tied"] },
  async () => {
    const lateReadIsDropped = "  /\\ shown' = IF dragRead = read THEN verdict ELSE shown";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(lateReadIsDropped);
    const broken = await runTlc(model, {
      source: source.replace(lateReadIsDropped, "  /\\ shown' = verdict"),
    });
    const showsLateReads: typeof statesAfter<1 | 2> = (states, signal) =>
      signal.type === "dragJudged"
        ? { ...statesAfter(states, signal), shown: signal.shown }
        : statesAfter(states, signal);

    expect(broken.rule).toBe("aReadThatIsLateChangesNoVerdict");
    expect(
      disagreementsOf(await graph(), model, (vars) => dropzoneSuccessors(vars, showsLateReads)),
    ).not.toEqual([]);
  },
);
