import { createRoot } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { followRows } from "#/src/internal-lists.ts";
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

test("a validation of a row that was removed is aborted, and no later list change brings it back", async () => {
  const { cell, state } = host();
  const runs = createRuns(cell, () => true);
  const answer = Promise.withResolvers<string>();
  const signals: AbortSignal[] = [];
  const superseded = vi.fn();
  const removed = runs.run({
    scope: "items.0",
    start: (signal) => {
      signals.push(signal);
      return answer.promise;
    },
    current: () => "written",
    superseded: () => {
      superseded();
      return "dropped";
    },
  });

  runs.move(followRows("items", { kind: "remove", index: 0 }, 2), undefined);
  runs.move(followRows("items", { kind: "insert", item: null, index: 0 }, 1), "items.0");
  answer.resolve("answer");

  expect(await removed).toBe("dropped");
  expect(superseded).toHaveBeenCalledTimes(1);
  expect(signals.map((signal) => signal.aborted)).toStrictEqual([true]);
  expect([...state.timing.waiting]).toStrictEqual([]);
});

test("a form's validation follows a row through each list change, and names the rows inserted since it began", async () => {
  const { cell } = host();
  const runs = createRuns(cell, () => true);
  const answer = Promise.withResolvers<string>();
  const heard = vi.fn();
  const settled = runs.run({
    scope: undefined,
    start: () => answer.promise,
    current: (_result, follow, inserted) => {
      heard(["items.0", "items.1"].map(follow), inserted);
      return "written";
    },
    superseded: () => "dropped",
  });

  runs.move(followRows("items", { kind: "remove", index: 0 }, 2), undefined);
  runs.move(followRows("items", { kind: "insert", item: null, index: 0 }, 1), "items.0");
  runs.move(followRows("items", { kind: "insert", item: null, index: 0 }, 2), "items.0");
  runs.move(followRows("items", { kind: "remove", index: 0 }, 3), undefined);
  answer.resolve("answer");

  expect(await settled).toBe("written");
  expect(heard).toHaveBeenCalledWith([undefined, "items.1"], ["items.0"]);
});

test("a validation that answered is not aborted by the next one of its path", () => {
  const { cell } = host();
  const runs = createRuns(cell, () => true);
  const signals: AbortSignal[] = [];
  const validate = () =>
    runs.run({
      scope: "a",
      start: (signal) => {
        signals.push(signal);
        return "now";
      },
      current: (result, _follow, inserted) => [result, ...inserted],
      superseded: () => [],
    });

  expect([validate(), validate()]).toStrictEqual([["now"], ["now"]]);
  runs.stop();
  expect(signals.map((signal) => signal.aborted)).toStrictEqual([false, false]);
});

test("a validation whose rule disposes the owner writes nothing", () => {
  const { cell, state } = host();

  createRoot((dispose) => {
    void createRuns(cell, () => false).run<null, null>({
      scope: undefined,
      start: () => {
        dispose();
        return Promise.resolve(null);
      },
      current: () => null,
      superseded: () => null,
    });
  });

  expect(state.written).toHaveLength(0);
});
