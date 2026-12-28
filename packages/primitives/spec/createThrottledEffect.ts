import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { pacedEffectEntries, pacedEffectIn } from "#/spec/paced-effect.ts";
import { onAClock } from "#/spec/paced.ts";

const name = "createThrottledEffect";

export const createThrottledEffectSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createThrottledEffect.run.first-at-once-last-at-the-end",
      says: "runs at once for the first value, and for the last of the changes that follow when the wait ends, which starts another wait",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { set, seen } = pacedEffectIn(env, name);
          expect(seen()).toEqual(["run 1"]);
          set(2);
          pass(50);
          set(3);
          pass(49);
          expect(seen()).toEqual([]);
          pass(1);
          expect(seen()).toEqual(["clean 1", "run 3"]);
          set(4);
          expect(seen()).toEqual([]);
          pass(100);
          expect(seen()).toEqual(["clean 3", "run 4"]);
        }),
    },
    {
      id: "createThrottledEffect.options.wait-read-when-it-starts",
      says: "reads the wait each time one starts, and a change of it runs nothing",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [value, setValue] = env.createSignal(1);
          const [wait, setWait] = env.createSignal(100);
          const ran: number[] = [];
          env.mount(() =>
            env.library.createThrottledEffect(value, (now) => void ran.push(now), wait),
          );
          env.flush();
          setWait(300);
          pass(100);
          expect(ran).toEqual([1]);
          setValue(2);
          env.flush();
          setValue(3);
          pass(299);
          expect(ran).toEqual([1, 2]);
          pass(1);
          expect(ran).toEqual([1, 2, 3]);
        }),
    },
    ...pacedEffectEntries(name),
  ],
};
