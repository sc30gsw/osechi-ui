import { createRoot } from "solid-js";
import { expect, test } from "vite-plus/test";
import { advanceTiming, createLifetime } from "#/src/internal-runs.ts";
import { idleTiming, type Timing } from "#/src/internal-timing.ts";

function host(timing: Timing = idleTiming()) {
  const state = { timing, published: timing, staged: [] as Timing[], written: [] as Timing[] };
  return {
    state,
    staged: {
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

test("advanceTiming stages a step the published view already shows and writes one it does not", () => {
  const lifetime = createLifetime();
  const same = host();
  expect(advanceTiming(same.staged, lifetime, { kind: "start" }, () => true, false)).toBe(true);
  expect(same.state.staged).toHaveLength(1);
  expect(same.state.written).toHaveLength(0);

  const changed = host();
  expect(advanceTiming(changed.staged, lifetime, { kind: "start" }, () => false, false)).toBe(true);
  expect(changed.state.written).toHaveLength(1);
  expect(changed.state.staged).toHaveLength(0);
});

test("advanceTiming writes nothing once the lifetime is disposed, and an unseen step still stages", () => {
  const lifetime = createLifetime();
  const seen = host();
  createRoot((dispose) => {
    lifetime.watch(() => undefined);
    dispose();
  });
  expect(lifetime.disposed()).toBe(true);
  expect(advanceTiming(seen.staged, lifetime, { kind: "start" }, () => false)).toBe(false);
  expect(seen.state.written).toHaveLength(0);

  const open = createLifetime();
  const unseen = host();
  expect(advanceTiming(unseen.staged, open, { kind: "start" }, () => false, true)).toBe(true);
  expect(unseen.state.staged).toHaveLength(1);
});
