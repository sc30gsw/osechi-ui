import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createCounterSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createCounter.initial.clamped",
      says: "starts at initialValue, 0 by default, clamped to min and max",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [byDefault] = mount(() => library.createCounter());
        const [inside] = mount(() => library.createCounter(20, { min: 0, max: 100 }));
        const [above] = mount(() => library.createCounter(11, { min: -10, max: 10 }));
        const [below] = mount(() => library.createCounter(-5, { min: 0 }));
        expect([byDefault(), inside(), above(), below()]).toEqual([0, 20, 10, 0]);
      },
    },
    {
      id: "createCounter.move.by-step",
      says: "increment and decrement move by the absolute value of step, 1 by default, with no bound by default",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const moved = (options?: { step: number }) => {
          const [count, { increment, decrement }] = mount(() => library.createCounter(0, options));
          increment();
          increment();
          flush();
          const up = count();
          for (let step = 0; step < 3; step += 1) decrement();
          flush();
          return [up, count()];
        };
        expect([moved(), moved({ step: 5 }), moved({ step: -5 })]).toEqual([
          [2, -1],
          [10, -5],
          [10, -5],
        ]);
      },
    },
    {
      id: "createCounter.move.clamped",
      says: "a move past a bound stops at the bound, and the next move starts from there",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [count, { increment, decrement }] = mount(() =>
          library.createCounter(0, { min: -3, max: 3, step: 5 }),
        );
        const seen: number[] = [];
        for (const move of [increment, decrement, decrement]) {
          move();
          flush();
          seen.push(count());
        }
        expect(seen).toEqual([3, -2, -3]);
      },
    },
    {
      id: "createCounter.set.clamped",
      says: "set writes the value it is given, clamped to min and max",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [count, { set }] = mount(() => library.createCounter(0, { min: -10, max: 10 }));
        const seen: number[] = [];
        for (const value of [5, 20, -20]) {
          set(value);
          flush();
          seen.push(count());
        }
        expect(seen).toEqual([5, 10, -10]);
      },
    },
    {
      id: "createCounter.reset.clamped-initial-value",
      says: "reset returns to initialValue, clamped to min and max",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [plain, plainHandlers] = mount(() => library.createCounter());
        const [bounded, boundedHandlers] = mount(() => library.createCounter(11, { max: 10 }));
        for (const { set } of [plainHandlers, boundedHandlers]) set(5);
        flush();
        expect([plain(), bounded()]).toEqual([5, 5]);
        for (const { reset } of [plainHandlers, boundedHandlers]) reset();
        flush();
        expect([plain(), bounded()]).toEqual([0, 10]);
      },
    },
    {
      id: "createCounter.reset.latest-initial-value",
      says: "reset returns to the initialValue that its accessor gives when reset runs",
      status: { until: "createCounter 1", fails: "expected 3 to be 7" },
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [initial, setInitial] = createSignal(3);
        const [count, { reset }] = mount(() => library.createCounter(initial));
        setInitial(7);
        flush();
        reset();
        flush();
        expect(count()).toBe(7);
      },
    },
    {
      id: "createCounter.options.read-by-handlers",
      says: "min, max and step given as accessors apply from the next handler, and a count out of new bounds stays until then",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [bounds, setBounds] = createSignal({ min: 0, max: 10, step: 1 });
        const [count, { increment, decrement, set }] = mount(() =>
          library.createCounter(8, {
            min: () => bounds().min,
            max: () => bounds().max,
            step: () => bounds().step,
          }),
        );
        setBounds({ min: -4, max: 5, step: 3 });
        flush();
        const seen = [count()];
        for (const move of [increment, decrement, () => set(-9)]) {
          move();
          flush();
          seen.push(count());
        }
        expect(seen).toEqual([8, 5, 2, -4]);
      },
    },
    {
      id: "createCounter.server.initial-value",
      says: "gives its first value on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const seen: number[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [count] = library.createCounter(11, { min: 0, max: 10 });
            seen.push(count());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([10]);
      },
    },
  ],
};
