import * as fc from "fast-check";
import { createEffect } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { keyOf, numberIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import { createClipboard } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Settle = { land: () => void; refuse: (error: Error) => void };

const timeout = 1000;

function settledByTheTest(): Settle[] {
  const writes: Settle[] = [];
  const writeText = () => {
    const written = Promise.resolve();
    vi.spyOn(written, "then").mockImplementation((land, refuse) => {
      writes.push({ land: () => land?.(), refuse: (error) => refuse?.(error) });
      return Promise.race([]);
    });
    return written;
  };
  onTestFinished(replaced(navigator, "clipboard", { writeText }));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  return writes;
}

const graph = await modelGraph("formal/clipboard/Clipboard.tla.ts");
const inClipboard = "the clipboard replay";

function errorOf(copy: number): Error {
  return new Error(`copy ${copy} was refused`);
}

function expectedIn(vars: Vars) {
  const outcome = stringIn(vars.outcome, inClipboard);
  return {
    copied: outcome === "copied",
    error: outcome === "failed" ? errorOf(numberIn(vars.by, inClipboard)).message : undefined,
  };
}

test(
  "every step the clipboard model takes shows in copied and error what the model says",
  { tags: ["rule:restated-model-clipboard-tied"] },
  () => {
    const writes = settledByTheTest();
    const [start] = graph.initial;
    const wrong: string[] = [];
    const steps = reachedFrom(graph, start.id).flatMap((from) => graph.out.get(from) ?? []);
    expect(steps).not.toEqual([]);
    for (const edge of steps) {
      writes.length = 0;
      const { copy, reset, copied, error } = mount(() => createClipboard({ timeout }));
      const take = ({ label, action, parameters }: GraphEdge) => {
        const id = Number(parameters[0]);
        const actions: Readonly<Record<string, () => void>> = {
          ask: () => copy(id),
          land: () => writes[id - 1].land(),
          refuse: () => writes[id - 1].refuse(errorOf(id)),
          expire: () => vi.advanceTimersByTime(timeout),
          reset,
        };
        const run = actions[action];
        if (run === undefined) throw new Error(`the page takes no step ${label}.`);
        run();
        flush();
      };
      for (const step of [...pathBetween(graph, start.id, edge.from), edge]) take(step);
      const got = { copied: copied(), error: error()?.message };
      const expected = expectedIn(varsOf(graph, edge.to));
      if (got.copied !== expected.copied || got.error !== expected.error) {
        wrong.push(
          `from ${keyOf(varsOf(graph, edge.from))}, ${edge.label}: ${JSON.stringify(got)}`,
        );
      }
      unmount();
    }
    expect(wrong).toEqual([]);
  },
);

type Shown = { copied: boolean; error: string | null };
type Model = Tick<Shown> & { latest: number; pending: number[]; asked: number; left: number };
type Real = ReturnType<typeof createClipboard> & { writes: Settle[] };

const nothing: Shown = { copied: false, error: null };

const settles = (lands: boolean) =>
  fc.nat(3).map((pick) =>
    command<Model, Real>(`${lands ? "land" : "refuse"} pending ${pick}`, (model, real) => {
      const [id] = model.pending.splice(pick % Math.max(1, model.pending.length), 1);
      if (id === undefined) return;
      if (lands) real.writes[id - 1].land();
      else real.writes[id - 1].refuse(errorOf(id));
      if (id !== model.latest) return;
      model.staged = lands
        ? { copied: true, error: null }
        : { copied: false, error: errorOf(id).message };
      model.left = lands ? timeout : 0;
    }),
  );

const commands = [
  fc.constant(
    command<Model, Real>("copy", (model, real) => {
      real.copy("text");
      model.asked += 1;
      model.latest = model.asked;
      model.pending.push(model.asked);
    }),
  ),
  settles(true),
  settles(false),
  fc.constantFrom(1, timeout / 2, timeout - 1, timeout).map((passed) =>
    command<Model, Real>(`${passed} ms pass`, (model) => {
      vi.advanceTimersByTime(passed);
      model.left -= passed;
      if (model.staged.copied && model.left <= 0) model.staged = nothing;
    }),
  ),
  fc.constant(
    command<Model, Real>("reset", (model, real) => {
      real.reset();
      model.latest = 0;
      model.staged = nothing;
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      expect({ copied: real.copied(), error: real.error()?.message ?? null }).toEqual(
        model.committed,
      );
    }),
  ),
];

test("for every generated sequence of copies, results in any order, waits, resets and flushes, it agrees with a model of the latest copy and its timeout", async (context) => {
  const writes = settledByTheTest();
  await assertProperty(
    context,
    fc.property(fc.commands(commands, { maxCommands: 40, size: "medium" }), (sequence) => {
      writes.length = 0;
      const clipboard = mount(() => createClipboard({ timeout }));
      const model: Model = {
        staged: nothing,
        committed: nothing,
        latest: 0,
        pending: [],
        asked: 0,
        left: 0,
      };
      fc.modelRun(() => ({ model, real: { ...clipboard, writes } }), sequence);
      unmount();
    }),
  );
});

test("a reset with nothing copied reads copied and error no second time", () => {
  let reads = 0;
  const { reset } = mount(() => {
    const clipboard = createClipboard();
    createEffect(
      () => {
        reads += 1;
        return [clipboard.copied(), clipboard.error()];
      },
      () => undefined,
    );
    return clipboard;
  });

  reset();
  flush();
  expect(reads).toBe(1);
});
