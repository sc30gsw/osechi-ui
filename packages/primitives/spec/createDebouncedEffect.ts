import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { pacedEffectEntries, pacedEffectIn } from "#/spec/paced-effect.ts";
import { onAClock } from "#/spec/paced.ts";

const name = "createDebouncedEffect";

type Options = Exclude<
  Parameters<PrimitiveBrowserEnv["library"]["createDebouncedEffect"]>[2],
  number | (() => number)
>;

function debouncedWith(
  { library, mount, createSignal, flush }: PrimitiveBrowserEnv,
  options: Options,
) {
  const [value, setValue] = createSignal(1);
  const ran: number[] = [];
  mount(() => library.createDebouncedEffect(value, (now) => void ran.push(now), options));
  flush();
  return {
    set: (next: number) => {
      setValue(next);
      flush();
    },
    ran: () => ran.splice(0),
  };
}

export const createDebouncedEffectSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDebouncedEffect.run.once-quiet",
      says: "runs once the source has kept its value for the delay, the first value included, with the last value",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { set, seen } = pacedEffectIn(env, name);
          pass(99);
          set(2);
          pass(99);
          expect(seen()).toEqual([]);
          pass(1);
          expect(seen()).toEqual(["run 2"]);
          set(3);
          set(4);
          pass(100);
          expect(seen()).toEqual(["clean 2", "run 4"]);
        }),
    },
    {
      id: "createDebouncedEffect.options.leading",
      says: "with leading, runs at once for the first value and drops the changes that follow until none has come for the delay",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { set, ran } = debouncedWith(env, { delay: 100, leading: true });
          expect(ran()).toEqual([1]);
          set(2);
          pass(100);
          expect(ran()).toEqual([]);
          set(3);
          expect(ran()).toEqual([3]);
        }),
    },
    {
      id: "createDebouncedEffect.options.maxWait",
      says: "with maxWait, runs with the latest value while changes keep coming",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { set, ran } = debouncedWith(env, { delay: 100, maxWait: 250 });
          for (const next of [2, 3, 4, 5]) {
            pass(80);
            set(next);
          }
          expect(ran()).toEqual([4]);
        }),
    },
    {
      id: "createDebouncedEffect.options.change-starts-over",
      says: "a change of an option starts the wait again with the new options, or with leading runs at once, though the source kept its value",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [delay, setDelay] = env.createSignal(1000);
          const [leading, setLeading] = env.createSignal(false);
          const { ran } = debouncedWith(env, { delay, leading });
          pass(500);
          setDelay(100);
          pass(99);
          expect(ran()).toEqual([]);
          pass(1);
          expect(ran()).toEqual([1]);
          setLeading(true);
          env.flush();
          expect(ran()).toEqual([1]);
          setDelay(200);
          env.flush();
          expect(ran()).toEqual([1]);
        }),
    },
    {
      id: "createDebouncedEffect.options.same-values",
      says: "an options object made again with the same values runs nothing",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const [level, setLevel] = env.createSignal(1);
          const { ran } = debouncedWith(env, { delay: () => (level() > 0 ? 100 : 0) });
          pass(100);
          expect(ran()).toEqual([1]);
          setLevel(2);
          env.flush();
          expect([ran(), running()]).toEqual([[], 0]);
        }),
    },
    ...pacedEffectEntries(name),
  ],
};
