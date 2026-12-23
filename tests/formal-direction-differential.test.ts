import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { directionSuccessors } from "#/tests/support/formal-direction-successors.ts";

const model = formalModels.direction;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Direction and reaches 62 states: 16 before the provider mounts, one for each dir on <html>, starting direction and detectDirection, and 46 after it, with detectDirection switched or not and a change of <html> heard or still to hear",
  { tags: ["rule:restated-model-direction-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(62);
  },
);

test(
  "the direction model takes, from each state it reaches, the steps that the kernel in packages/core/src/direction-states.ts gives for a mount, a write of the page, a look at it, a control and a switch of detectDirection",
  { tags: ["rule:restated-model-direction-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, directionSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the direction model when detectDirection turned on reads the page, and the model disagrees with a kernel that writes the page each time",
  { tags: ["rule:restated-model-direction-tied"] },
  async () => {
    const readsNothing = "  /\\ UNCHANGED <<page, held, mounted, waiting>>";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(readsNothing);
    const broken = await runTlc(model, {
      source: source.replace(
        readsNothing,
        "  /\\ held' = Read\n  /\\ UNCHANGED <<page, mounted, waiting>>",
      ),
    });
    const writesAlways = (vars: Parameters<typeof directionSuccessors>[0]) =>
      directionSuccessors(vars, () => true);

    expect(broken.rule).toBe("aProviderThatDoesNotDetectChangesOnlyByItsControls");
    expect(disagreementsOf(await graph(), model, writesAlways)).not.toEqual([]);
  },
);
