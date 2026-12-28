import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { heldUpdates, pageThatWaits } from "#/spec/loading.ts";

export const createUncontrolledSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createUncontrolled.initial.default-value",
      says: "starts at defaultValue when uncontrolled and value is undefined",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [value, , controlled] = mount(() =>
          library.createUncontrolled({
            value: () => undefined,
            defaultValue: "test-default",
            finalValue: "test-final",
          }),
        );
        expect([value(), controlled()]).toEqual(["test-default", false]);
      },
    },
    {
      id: "createUncontrolled.initial.final-value",
      says: "starts at finalValue when value and defaultValue are undefined, and at undefined when neither is given",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [withFinal] = mount(() =>
          library.createUncontrolled({
            value: () => undefined,
            defaultValue: undefined,
            finalValue: "test-final",
          }),
        );
        const [withNothing] = mount(() => library.createUncontrolled<string>({}));
        expect([withFinal(), withNothing()]).toEqual(["test-final", undefined]);
      },
    },
    {
      id: "createUncontrolled.initial.read-once",
      says: "reads defaultValue and finalValue accessors once at creation",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [initial, setInitial] = createSignal("first");
        const [withDefault] = mount(() => library.createUncontrolled({ defaultValue: initial }));
        const [withFinal] = mount(() => library.createUncontrolled({ finalValue: initial }));
        setInitial("second");
        flush();
        expect([withDefault(), withFinal()]).toEqual(["first", "first"]);
      },
    },
    {
      id: "createUncontrolled.uncontrolled.updates-and-calls-onchange",
      says: "updates the uncontrolled value and calls onChange with value and payload",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: [string, number][] = [];
        const [value, setValue, controlled] = mount(() =>
          library.createUncontrolled<string, [number]>({
            defaultValue: "default-value",
            onChange: (next, payload) => calls.push([next, payload]),
          }),
        );
        setValue("change-value", 42);
        flush();
        expect([value(), controlled()]).toEqual(["change-value", false]);
        expect(calls).toEqual([["change-value", 42]]);
      },
    },
    {
      id: "createUncontrolled.controlled.preserves-value-and-calls-onchange",
      says: "returns the controlled value and forwards requests with payload to onChange",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const calls: [string, number][] = [];
        const [outside] = createSignal<string | undefined>("controlled-value");
        const [value, setValue, controlled] = mount(() =>
          library.createUncontrolled<string, [number]>({
            value: outside,
            onChange: (next, payload) => calls.push([next, payload]),
          }),
        );
        setValue("change-value", 7);
        flush();
        expect([value(), controlled()]).toEqual(["controlled-value", true]);
        expect(calls).toEqual([["change-value", 7]]);
      },
    },
    {
      id: "createUncontrolled.controlled.switch-preserves-uncontrolled",
      says: "switches dynamically between controlled and uncontrolled while preserving the uncontrolled value",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [outside, setOutside] = createSignal<string | undefined>(undefined);
        const [value, setValue, controlled] = mount(() =>
          library.createUncontrolled({ value: outside, defaultValue: "kept" }),
        );
        setOutside("outside");
        flush();
        expect([value(), controlled()]).toEqual(["outside", true]);
        setValue("ignored");
        setOutside(undefined);
        flush();
        expect([value(), controlled()]).toEqual(["kept", false]);
      },
    },
    {
      id: "createUncontrolled.request.deduplicates-same-value",
      says: "skips onChange when an uncontrolled request repeats the staged value or a controlled request repeats the request before it in the same tick",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const uncontrolledCalls: string[] = [];
        const [, setU] = mount(() =>
          library.createUncontrolled({
            defaultValue: "a",
            onChange: (next: string) => uncontrolledCalls.push(next),
          }),
        );
        setU("a");
        setU("b");
        setU("b");
        flush();
        const controlledCalls: string[] = [];
        const [outside] = createSignal<string | undefined>("x");
        const [, setC] = mount(() =>
          library.createUncontrolled({
            value: outside,
            onChange: (next: string) => controlledCalls.push(next),
          }),
        );
        setC("y");
        setC("y");
        setC("z");
        setC("y");
        flush();
        expect(uncontrolledCalls).toEqual(["b"]);
        expect(controlledCalls).toEqual(["y", "z", "y"]);
      },
    },
    {
      id: "createUncontrolled.request.held-update",
      says: "while the page keeps the old value because what the new one shows still loads, a controlled request calls onChange again for a value that the consumer took back or refused",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [outside, setOutside] = env.createSignal(1);
        const [takes, calls] = [{ requests: true }, new Array<number>()];
        const { waiting, load } = heldUpdates(env);
        const made: { setValue?: (next: number) => void } = {};
        const shown = pageThatWaits(env, () => {
          const [value, setValue] = env.library.createUncontrolled({
            value: outside,
            onChange: (next: number) => {
              calls.push(next);
              if (takes.requests) setOutside(next);
            },
          });
          made.setValue = setValue;
          const rows = waiting(value);
          return () => `rows of ${rows()}`;
        });
        const ask = (next: number) => {
          made.setValue?.(next);
          env.flush();
        };
        ask(2);
        expect([shown.text(), calls]).toEqual(["rows of 1", [2]]);
        setOutside(1);
        env.flush();
        ask(2);
        expect(calls).toEqual([2, 2]);
        takes.requests = false;
        ask(3);
        ask(3);
        expect(calls).toEqual([2, 2, 3, 3]);
        await load();
        expect(shown.text()).toBe("rows of 2");
      },
    },
    {
      id: "createUncontrolled.server.initial-value",
      says: "returns defaultValue (or finalValue) on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        let out = "";
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [a] = library.createUncontrolled({ defaultValue: "d", finalValue: "f" });
            const [b] = library.createUncontrolled({ finalValue: "f" });
            out = `${a()},${b()}`;
            return out;
          });
        });
        expect(touched).toEqual([]);
        expect(out).toBe("d,f");
      },
    },
  ],
};
