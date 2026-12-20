import { createRoot } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createRuns } from "#/src/internal-runs.ts";
import { idleTiming, type Timing } from "#/src/internal-timing.ts";

function host(timing: Timing = idleTiming()) {
  const state = { timing, published: timing, staged: [] as Timing[], written: [] as Timing[] };
  return {
    state,
    cell: {
      read: () => ({ timing: state.timing }),
      published: () => ({ timing: state.published }),
      stage: (patch: { timing: Timing }) => {
        state.timing = patch.timing;
        state.staged.push(patch.timing);
      },
      write: (patch: { timing: Timing }) => {
        state.timing = patch.timing;
        state.published = patch.timing;
        state.written.push(patch.timing);
      },
    },
  };
}

test("createRuns stages a step the published view already shows and writes one it does not", () => {
  const same = host();
  const sameRuns = createRuns(same.cell, () => true);
  expect(sameRuns.advance({ kind: "start" })).toBe(true);
  expect(same.state.staged).toHaveLength(1);
  expect(same.state.written).toHaveLength(0);

  const changed = host();
  const changedRuns = createRuns(changed.cell, () => false);
  expect(changedRuns.advance({ kind: "start" })).toBe(true);
  expect(changed.state.written).toHaveLength(1);
  expect(changed.state.staged).toHaveLength(0);
});

test("createRuns writes nothing once its owner is disposed, and an unseen step still stages", () => {
  const seen = host();
  createRoot((dispose) => {
    const runs = createRuns(seen.cell, () => false);
    dispose();
    expect(runs.disposed()).toBe(true);
    expect(runs.advance({ kind: "start" })).toBe(false);
  });
  expect(seen.state.written).toHaveLength(0);

  const unseen = host();
  const open = createRuns(unseen.cell, () => false);
  expect(open.advance({ kind: "start" }, true)).toBe(true);
  expect(unseen.state.staged).toHaveLength(1);
});
