import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { loadingOption, onAClock } from "#/spec/paced.ts";
import { readOnTheServer } from "#/spec/server.ts";

type Name = "createDebouncedEffect" | "createThrottledEffect";
type Entries = PrimitiveSpec["entries"];

export function pacedEffectIn(
  { library, mount, createSignal, flush }: PrimitiveBrowserEnv,
  name: Name,
  wait = 100,
) {
  const [value, setValue] = createSignal(1);
  const seen: string[] = [];
  mount(() =>
    library[name](
      value,
      (now) => {
        seen.push(`run ${now}`);
        return () => void seen.push(`clean ${now}`);
      },
      wait,
    ),
  );
  flush();
  return {
    set: (next: number) => {
      setValue(next);
      flush();
    },
    seen: () => seen.splice(0),
  };
}

export function pacedEffectEntries(name: Name): Entries {
  return [
    {
      id: `${name}.cleanup.before-the-next-run`,
      says: "calls the function the effect returned right before its next run, and not when a change only waits",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { set, seen } = pacedEffectIn(env, name);
          pass(200);
          expect(seen()).toEqual(["run 1"]);
          set(2);
          set(3);
          pass(200);
          const ran = seen();
          expect(ran.slice(-2)).toEqual([expect.stringMatching(/^clean /), "run 3"]);
          expect(ran[0]).toBe("clean 1");
        }),
    },
    {
      id: `${name}.cleanup.nothing-returned`,
      says: "runs an effect that returns nothing, and calls nothing in its place",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const ran: number[] = [];
          const [value, setValue] = env.createSignal(1);
          env.mount(() => env.library[name](value, (now) => void ran.push(now), 100));
          pass(200);
          setValue(2);
          pass(200);
          env.unmount();
          expect(ran).toEqual([1, 2]);
        }),
    },
    {
      id: `${name}.cleanup.once-when-the-next-run-throws`,
      says: "an effect that throws leaves no function to call, and the one before it was called once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const failure = new Error("the effect failed");
          const seen: string[] = [];
          const [value, setValue] = env.createSignal(1);
          env.mount(() =>
            env.library[name](
              value,
              (now) => {
                if (now === 3) throw failure;
                return () => void seen.push(`clean ${now}`);
              },
              100,
            ),
          );
          pass(50);
          setValue(2);
          pass(100);
          setValue(3);
          expect(() => pass(100)).toThrow(failure);
          const before = seen.length;
          expect(seen.at(-1)).toBe("clean 2");
          env.unmount();
          expect(seen.length).toBe(before);
        }),
    },
    {
      id: `${name}.source.read-of-the-effect-not-followed`,
      says: "what the effect reads is not followed, as in Solid's createEffect",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const [value] = env.createSignal(1);
          const [other, setOther] = env.createSignal("a");
          const ran: string[] = [];
          env.mount(() =>
            env.library[name](value, (now) => void ran.push(`${now}${other()}`), 100),
          );
          pass(200);
          setOther("b");
          pass(200);
          expect([ran, running()]).toEqual([["1a"], 0]);
        }),
    },
    {
      id: `${name}.source.loading`,
      says: "while the source or the wait is still loading nothing runs, and the effect runs with the value once both have loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const source = loadingOption<string>();
        const wait = loadingOption<number>();
        const ran: string[] = [];
        env.mount(() =>
          env.library[name](source.option(), (now) => void ran.push(now), wait.option()),
        );
        env.flush();
        await source.loads("loaded");
        env.flush();
        expect(ran).toEqual([]);
        await wait.loads(1);
        env.flush();
        await expect.poll(() => ran).toEqual(["loaded"]);
      },
    },
    {
      id: `${name}.unmount.drops-the-waiting-run`,
      says: "when its owner is disposed it drops the run that waits and calls the function the last run returned, once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const { set, seen } = pacedEffectIn(env, name);
          pass(200);
          set(2);
          pass(50);
          const ran = seen().filter((each) => each.startsWith("run")).length;
          set(3);
          env.unmount();
          expect(running()).toBe(0);
          pass(500);
          expect(seen()).toEqual([`clean ${ran}`]);
        }),
    },
    {
      id: `${name}.server.does-nothing`,
      says: "on the server nothing runs and no browser global is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const ran: string[] = [];
        const { touched } = readOnTheServer(env, () => {
          env.library[name](
            () => 1,
            () => void ran.push("ran"),
            0,
          );
        });
        expect([touched, ran]).toEqual([[], []]);
      },
    },
  ];
}
