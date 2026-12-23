import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { keyOf } from "#/scripts/formal/tla-value.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  scrubKernels,
  scrubStarts,
  scrubSuccessors,
} from "#/tests/support/formal-scrub-successors.ts";

const model = formalModels.scrub;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Scrub and reaches 15 states: a drag of createMove or createRadialMove that is on, waits for a frame, waits to end or is disposed, with the callbacks of the last step",
  { tags: ["rule:restated-model-scrub-tied"] },
  async () => {
    const { states } = await graph();
    const initial = [...states.values()].filter((state) => state.initial);

    expect(states.size).toBe(15);
    expect(initial.map(({ vars }) => keyOf(vars)).toSorted()).toEqual(
      scrubStarts().map(keyOf).toSorted(),
    );
  },
);

test(
  "the scrub model takes, from each state it reaches, the steps and the callbacks that moveAfter and radialMoveAfter in packages/primitives/src/internal-scrub-decisions.ts give",
  { tags: ["rule:restated-model-scrub-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, scrubSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the scrub model when a release drops the position that waits, and the model disagrees with a kernel that does",
  { tags: ["rule:restated-model-scrub-tied"] },
  async () => {
    const released =
      '     ELSE Become(FALSE, FALSE, TRUE, IF waiting THEN <<"change">> ELSE <<>>)\n\ncancel ==';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(released);
    const broken = await runTlc(model, {
      source: source.replace(released, "     ELSE Become(FALSE, FALSE, TRUE, <<>>)\n\ncancel =="),
    });

    expect(broken.rule).toBe("aReleaseLosesNoPosition");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        scrubSuccessors(vars, {
          ...scrubKernels,
          move: (scrub, signal) =>
            scrubKernels.move(signal === "release" ? { ...scrub, waiting: false } : scrub, signal),
        }),
      ),
    ).not.toEqual([]);
  },
);
