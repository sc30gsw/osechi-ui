import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { storageStep } from "#/packages/primitives/src/internal-storage-decisions.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { storageSuccessors } from "#/tests/support/formal-storage-successors.ts";

const model = formalModels.storage;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Storage and reaches 3620 states: two hooks of one page and one of another on one key, started in any order, each set and removed at any time, by a hook or a function with none, with the storage refused or not, the second hook following or not and with a default of its own or none",
  { tags: ["rule:restated-model-storage-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(3620);
  },
);

test(
  "the storage model takes, from each state it reaches, the steps that storageStep in packages/primitives/src/internal-storage-decisions.ts gives for a start, a settle, a set, a removal and a change heard",
  { tags: ["rule:restated-model-storage-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, storageSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the storage model when a hook that heard a removal still owes its default, and the model disagrees with a kernel that stores what it hears",
  { tags: ["rule:restated-model-storage-tied"] },
  async () => {
    const heard = '       IF peer = hook \\/ Hears(peer, hook) THEN "kept" ELSE phase[peer]]';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(heard);
    const broken = await runTlc(model, {
      source: source.replace(heard, '       IF peer = hook THEN "kept" ELSE phase[peer]]'),
    });
    const owing: typeof storageStep = (signal, fallback) => {
      const step = storageStep(signal, fallback);
      return signal.kind === "hear" ? { ...step, held: { ...step.held, owes: true } } : step;
    };

    expect(broken.rule).toBe("aHookThatHeardOfARemovalDoesNotStoreItsDefaultAgain");
    expect(
      disagreementsOf(await graph(), model, (vars) => storageSuccessors(vars, owing)),
    ).not.toEqual([]);
  },
);

test(
  "TLC refuses the storage model when a settle stores what the hook started with, and the model disagrees with a kernel that does",
  { tags: ["rule:restated-model-storage-tied"] },
  async () => {
    const readAgain = "  /\\ LET now == OrDefault(Read, hook) IN\n     IF now";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(readAgain);
    const broken = await runTlc(model, {
      source: source.replace(
        readAgain,
        "  /\\ LET now == OrDefault(held[hook], hook) IN\n     IF now",
      ),
    });
    const remembering: typeof storageStep = (signal, fallback) =>
      storageStep(
        signal.kind === "settle" ? { ...signal, read: () => signal.held.value } : signal,
        fallback,
      );

    expect(broken.rule).toBe("aHookThatSettlesTakesWhatIsStored");
    expect(
      disagreementsOf(await graph(), model, (vars) => storageSuccessors(vars, remembering)),
    ).not.toEqual([]);
  },
);
