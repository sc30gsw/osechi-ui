import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { targetsAfter } from "#/packages/dropzone/src/internal-drag-targets.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { fullScreenSuccessors } from "#/tests/support/formal-dropzone-full-screen-successors.ts";

const model = formalModels.dropzoneFullScreen;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes DropzoneFullScreen and reaches 25 states: a drag of files or text off the page or over one of two elements, one of which can be removed under it, and the dropzone on or off",
  { tags: ["rule:restated-model-dropzone-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(25);
  },
);

test(
  "the full-screen dropzone model takes, from each state it reaches, the steps that the kernel in packages/dropzone/src/internal-drag-targets.ts gives for a drag that enters, leaves and ends",
  { tags: ["rule:restated-model-dropzone-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, fullScreenSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the full-screen dropzone model when an element removed under the drag stays held, and the model disagrees with a kernel that holds it",
  { tags: ["rule:restated-model-dropzone-tied"] },
  async () => {
    const dropsRemoved = 'LAMBDA target : ~(pageIsGone /\\ target = "page")';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(dropsRemoved);
    const broken = await runTlc(model, {
      source: source.replace(dropsRemoved, "LAMBDA target : TRUE"),
    });
    const holdsRemoved: typeof targetsAfter<"page" | "overlay"> = (targets, signal) =>
      targetsAfter(targets, signal.type === "left" ? { ...signal, isInside: () => true } : signal);

    expect(broken.rule).toBe("itShowsExactlyWhileADragOfFilesItHeardIsOverThePage");
    expect(
      disagreementsOf(await graph(), model, (vars) => fullScreenSuccessors(vars, holdsRemoved)),
    ).not.toEqual([]);
  },
);
