import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { booleanIn, keyOf, stringIn, tlaText } from "../../../scripts/formal/tla-value.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { withHeldTimers } from "#/spec/gestures.ts";
import { createHoldRepeat } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";

test("with the browser's own timers, a hold goes on until its callback stops it", async () => {
  const counted: number[] = [];
  const { start, stop } = mount(() =>
    createHoldRepeat(
      () => {
        counted.push(counted.length + 1);
        if (counted.length === 4) stop();
      },
      { delay: 20, interval: 5, onStop: () => counted.push(0) },
    ),
  );
  start();
  expect(counted).toEqual([1]);
  await expect.poll(() => counted, engineWait).toEqual([1, 2, 3, 4, 0]);
});

const holdRepeat = await modelGraph("formal/press-drag/HoldRepeat.tla.ts");
const inHoldRepeat = "the hold repeat replay";
const lengths = { delay: 100, interval: 10 };

function repeatsIn(id: string): number | undefined {
  return booleanIn(varsOf(holdRepeat, id).repeats, inHoldRepeat) ? lengths.interval : undefined;
}

function modelledHold(start: string, passes: (milliseconds: number) => void) {
  const calls: string[] = [];
  const inside: { run: (() => void) | undefined; begin: (() => void) | undefined } = {
    run: undefined,
    begin: undefined,
  };
  const [interval, setInterval] = createSignal(repeatsIn(start));
  const hold = mount(() =>
    createHoldRepeat(
      () => {
        calls.push("onTrigger");
        const { run } = inside;
        inside.run = undefined;
        run?.();
      },
      {
        delay: lengths.delay,
        interval,
        onStart: () => {
          calls.push("onStart");
          const { begin } = inside;
          inside.begin = undefined;
          begin?.();
        },
        onStop: () => calls.push("onStop"),
      },
    ),
  );
  const passed = (from: string) => {
    const waited = stringIn(varsOf(holdRepeat, from).waiting, inHoldRepeat);
    if (waited !== "delay" && waited !== "interval") throw new Error("nothing is due.");
    passes(lengths[waited] - 1);
    if (calls.length > 0) calls.push(`before the ${waited} ended`);
    passes(1);
  };
  const steps: Readonly<Record<string, (edge: GraphEdge) => void>> = {
    start: hold.start,
    startEnding: () => {
      inside.run = hold.stop;
      hold.start();
    },
    startRefused: () => {
      inside.begin = hold.stop;
      hold.start();
    },
    due: ({ from }) => passed(from),
    dueEnding: ({ from }) => {
      inside.run = hold.stop;
      passed(from);
    },
    dueRestarting: ({ from }) => {
      inside.run = hold.start;
      passed(from);
    },
    stop: hold.stop,
    option: ({ to }) => setInterval(repeatsIn(to)),
  };
  return (edge: GraphEdge) => {
    const step = steps[edge.label];
    if (step === undefined) throw new Error(`no hold takes the step ${edge.label}.`);
    calls.length = 0;
    step(edge);
    flush();
    return [...calls];
  };
}

const holdSteps = holdRepeat.initial.flatMap(({ id: start }) =>
  reachedFrom(holdRepeat, start).flatMap((from) => {
    const path = pathBetween(holdRepeat, start, from);
    return (holdRepeat.out.get(from) ?? []).map((edge) => ({ start, path, edge }));
  }),
);

test(
  "every step the hold repeat model takes calls what the model says, and waits only where it does",
  { tags: ["rule:restated-model-press-drag-tied"] },
  () => {
    const wrong: string[] = [];
    withHeldTimers(replaced, (passes, waiting) => {
      for (const { start, path, edge } of holdSteps) {
        const take = modelledHold(start, passes);
        for (const step of path) take(step);
        const got = { called: tlaText(take(edge)), waits: waiting() };
        const { called, waiting: waits } = varsOf(holdRepeat, edge.to);
        const expected = {
          called: tlaText(called),
          waits: stringIn(waits, inHoldRepeat) === "none" ? 0 : 1,
        };
        if (JSON.stringify(got) !== JSON.stringify(expected)) {
          wrong.push(
            `from ${keyOf(varsOf(holdRepeat, edge.from))}, ${edge.label}: ${JSON.stringify(got)}`,
          );
        }
        unmount();
      }
    });
    expect(holdRepeat.initial.length).toBe(2);
    expect(wrong).toEqual([]);
  },
);

test("a hold that its first trigger stops asks for no interval", () => {
  const asked: number[] = [];
  const { start, stop } = mount(() =>
    createHoldRepeat(() => stop(), {
      delay: 10,
      interval: (count) => {
        asked.push(count);
        return 10;
      },
    }),
  );

  start();
  expect(asked).toEqual([]);
});
