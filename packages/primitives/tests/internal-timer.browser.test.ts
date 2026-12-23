import {
  type Accessor,
  children,
  createMemo,
  createSignal,
  Errored,
  Loading,
  onCleanup,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import { type FakeClock, fakeClock } from "#/spec/fake-clock.ts";
import { createIdle, createInterval, createTimeout } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";

const timers = await modelGraph(formalModels.timers);
const inTimers = "the timers replay";
const unit = 100;

type Commands = {
  start?: () => void;
  stop?: () => void;
  toggle?: () => void;
  value: () => boolean;
};

function modelledTimer(initial: Vars) {
  const clock = fakeClock(replaced);
  const [units, setUnits] = createSignal(numberIn(initial.delay, inTimers));
  const delay = () => units() * unit;
  const autoInvoke = booleanIn(initial.auto, inTimers);
  const heard = { calls: 0 };
  const reaction: { run: (() => void) | undefined } = { run: undefined };
  const callback = () => {
    heard.calls += 1;
    reaction.run?.();
  };
  const hooks: Readonly<Record<string, () => Commands>> = {
    timeout: () => {
      const { start, clear } = createTimeout(callback, delay, { autoInvoke });
      return { start, stop: clear, value: () => false };
    },
    interval: () => {
      const { active, ...commands } = createInterval(callback, delay, { autoInvoke });
      return { ...commands, value: active };
    },
    idle: () => ({
      value: createIdle(delay, { initialState: booleanIn(initial.value, inTimers) }),
    }),
  };
  const commands = mount(hooks[stringIn(initial.hook, inTimers)]);
  const waitAnd = (run?: () => void) => {
    reaction.run = run;
    clock.advance(unit);
    reaction.run = undefined;
  };
  const steps: Readonly<Record<string, () => void>> = {
    start: () => commands.start?.(),
    stop: () => commands.stop?.(),
    toggle: () => commands.toggle?.(),
    changeDelay: () => {
      setUnits((now) => 3 - now);
    },
    act: () => {
      document.dispatchEvent(new Event("mousemove", { bubbles: true }));
    },
    wait: () => waitAnd(),
    waitAndStartInTheCallback: () => waitAnd(commands.start),
    waitAndStopInTheCallback: () => waitAnd(commands.stop),
    dispose: unmount,
  };
  return {
    take: ({ label }: GraphEdge) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      heard.calls = 0;
      step();
      flush();
    },
    got: () => ({ waits: clock.waits(), value: commands.value(), calls: heard.calls }),
    leave: () => {
      unmount();
      clock.restore();
    },
  };
}

function toldBy(vars: Vars) {
  const left = numberIn(vars.left, inTimers);
  return {
    waits: left === 0 ? [] : [left * unit],
    value: booleanIn(vars.value, inTimers),
    calls: booleanIn(vars.called, inTimers) ? 1 : 0,
  };
}

test(
  "every step the timers model takes leaves the primitive waiting as long as the model says, with its value and its call",
  { tags: ["rule:restated-model-timers-tied"] },
  () => {
    let replayed = 0;
    for (const initial of timers.initial) {
      for (const from of reachedFrom(timers, initial.id)) {
        for (const edge of timers.out.get(from) ?? []) {
          const timer = modelledTimer(initial.vars);
          try {
            expect(timer.got(), `${inTimers} at ${initial.id}`).toEqual(toldBy(initial.vars));
            for (const step of [...pathBetween(timers, initial.id, from), edge]) {
              timer.take(step);
              expect(timer.got(), `${step.label} from ${step.from}`).toEqual(
                toldBy(varsOf(timers, step.to)),
              );
            }
          } finally {
            timer.leave();
          }
          replayed += 1;
        }
      }
    }
    expect(replayed).toBeGreaterThan(timers.states.size);
  },
);

const noop = () => undefined;

type Create = (
  length: Accessor<number>,
  autoInvoke?: Accessor<boolean>,
) => { readonly start: () => void };

const commanded: readonly (readonly [name: string, create: Create])[] = [
  ["createTimeout", (length, autoInvoke) => createTimeout(noop, length, { autoInvoke })],
  ["createInterval", (length, autoInvoke) => createInterval(noop, length, { autoInvoke })],
];

const idleOnActivity: readonly [name: string, create: Create] = [
  "createIdle",
  (length) => {
    createIdle(length);
    return {
      start: () => {
        document.dispatchEvent(new Event("mousemove", { bubbles: true }));
      },
    };
  },
];

async function withAFakeClock(check: (clock: FakeClock) => void | Promise<void>): Promise<void> {
  const clock = fakeClock(replaced);
  try {
    await check(clock);
  } finally {
    unmount();
    clock.restore();
  }
}

function shownInBoundaries(content: () => string): unknown[] {
  return mount(() =>
    watch(
      children(() =>
        Errored({
          fallback: "errored",
          get children() {
            return Loading({
              fallback: "loading",
              get children() {
                return content();
              },
            });
          },
        }),
      ),
    ),
  );
}

test.each(commanded)(
  "%s, started while its owner waits for an answer, leaves nothing waiting once the owner is disposed",
  (_name, create) =>
    withAFakeClock((clock) => {
      const handle: { start?: () => void } = {};
      const shown = shownInBoundaries(() => {
        handle.start = create(() => 100).start;
        return createMemo(() => new Promise<string>(noop))();
      });
      handle.start?.();
      expect([shown, clock.waits()]).toEqual([["loading"], [100]]);
      unmount();
      expect(clock.waits()).toEqual([]);
    }),
);

test.each([...commanded, idleOnActivity])(
  "%s, started again after its owner's disposal has reached it, leaves nothing waiting",
  (_name, create) =>
    withAFakeClock((clock) => {
      const handle: { start?: () => void } = {};
      mount(() => {
        onCleanup(() => handle.start?.());
        handle.start = create(() => 100).start;
      });
      handle.start?.();
      unmount();
      expect(clock.waits()).toEqual([]);
    }),
);

test.each([
  ...[...commanded, idleOnActivity].map(
    ([name, create]) =>
      [
        name,
        "its length",
        (answer: Promise<number>) =>
          create(
            createMemo(() => answer),
            () => true,
          ),
      ] as const,
  ),
  ...commanded.map(
    ([name, create]) =>
      [
        name,
        "autoInvoke",
        (answer: Promise<number>) =>
          create(
            () => 100,
            createMemo(() => answer.then((ms) => ms > 0)),
          ),
      ] as const,
  ),
])("%s waits for %s that is still loading, then starts on its own", (_name, _what, create) =>
  withAFakeClock(async (clock) => {
    const answer = Promise.withResolvers<number>();
    const shown = shownInBoundaries(() => {
      create(answer.promise);
      return "shown";
    });
    expect([shown, clock.waits()]).toEqual([["shown"], []]);
    answer.resolve(100);
    await expect.poll(() => clock.waits(), engineWait).toEqual([100]);
    expect(shown).toEqual(["shown"]);
  }),
);

test("createIdle starts its wait again on an activity while a new timeout is still loading", () =>
  withAFakeClock((clock) => {
    const [asked, setAsked] = createSignal(false);
    mount(() => {
      const loading = createMemo(() => new Promise<number>(noop));
      createIdle(() => (asked() ? loading() : 100));
    });
    setAsked(true);
    flush();
    clock.advance(40);
    document.dispatchEvent(new Event("mousemove", { bubbles: true }));
    expect(clock.waits()).toEqual([100]);
  }));
