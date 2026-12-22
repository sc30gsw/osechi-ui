import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createPreviousSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createPrevious.initial.undefined",
      says: "is undefined until the value changes",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const previous = mount(() => library.createPrevious(() => 1));
        expect(previous()).toBe(undefined);
      },
    },
    {
      id: "createPrevious.value.before-latest-change",
      says: "is the value held before the latest change, told apart by Object.is",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const before = <T>(first: T, ...values: T[]) => {
          const [state, setState] = createSignal({ value: first });
          const previous = mount(() => library.createPrevious(() => state().value));
          return values.map((value) => {
            setState({ value });
            flush();
            return previous();
          });
        };
        expect(before(1, 2, 4)).toEqual([1, 2]);
        expect(before(-0, 0, 1)).toEqual([-0, 0]);
      },
    },
    {
      id: "createPrevious.value.equal-update",
      says: "an update that gives the value already held is no change and keeps the value before it",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [state, setState] = createSignal({ value: 1 });
        const previous = mount(() => library.createPrevious(() => state().value));
        const seen: (number | undefined)[] = [];
        for (const value of [1, 2, 2, 3]) {
          setState({ value });
          flush();
          seen.push(previous());
        }
        expect(seen).toEqual([undefined, 1, 1, 2]);
      },
    },
    {
      id: "createPrevious.server.initial-value",
      says: "gives its first value on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const seen: (number | undefined)[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const previous = library.createPrevious(() => 1);
            seen.push(previous());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([undefined]);
      },
    },
  ],
};
