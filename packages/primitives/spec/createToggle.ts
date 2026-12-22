import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import type { ToggleReturn } from "#/src/index.ts";

export const createToggleSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createToggle.initial.first-option",
      says: "starts at the first option, and at false when none are given",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [named] = mount(() => library.createToggle(["dark", "light"]));
        const [byDefault] = mount(() => library.createToggle());
        expect([named(), byDefault()]).toEqual(["dark", false]);
      },
    },
    {
      id: "createToggle.request.next-option",
      says: "toggle with no value moves to the next option and wraps around after the last",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const after = <T>([value, toggle]: ToggleReturn<T>, times: number) => {
          const seen: T[] = [];
          for (let step = 0; step < times; step += 1) {
            toggle();
            flush();
            seen.push(value());
          }
          return seen;
        };
        expect(
          after(
            mount(() => library.createToggle()),
            2,
          ),
        ).toEqual([true, false]);
        expect(
          after(
            mount(() => library.createToggle(["dark", "light"])),
            2,
          ),
        ).toEqual(["light", "dark"]);
        expect(
          after(
            mount(() => library.createToggle(["dark", "light", "normal"])),
            3,
          ),
        ).toEqual(["light", "normal", "dark"]);
      },
    },
    {
      id: "createToggle.request.named-option",
      says: "toggle with an option moves to it, keeps the current one, and the next toggle continues from there",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, toggle] = mount(() => library.createToggle(["dark", "light", "normal"]));
        const seen: string[] = [];
        for (const next of ["dark", "normal", undefined, undefined]) {
          toggle(next);
          flush();
          seen.push(value());
        }
        expect(seen).toEqual(["dark", "normal", "dark", "light"]);
      },
    },
    {
      id: "createToggle.request.updater",
      says: "toggle with a function moves to the option it returns for the current value",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, toggle] = mount(() => library.createToggle(["dark", "light", "normal"]));
        const received: string[] = [];
        toggle((current) => {
          received.push(current);
          return current;
        });
        flush();
        expect(value()).toBe("dark");
        toggle((current) => {
          received.push(current);
          return "normal";
        });
        flush();
        expect(value()).toBe("normal");
        expect(received).toEqual(["dark", "dark"]);
      },
    },
    {
      id: "createToggle.request.repeated-option",
      says: "an option listed twice is looked for from the current one on, so naming the current value keeps its place",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, toggle] = mount(() => library.createToggle(["a", "b", "a", "c"]));
        const seen: string[] = [];
        for (const next of ["b", "a", "a", undefined]) {
          toggle(next);
          flush();
          seen.push(value());
        }
        expect(seen).toEqual(["b", "a", "a", "c"]);
      },
    },
    {
      id: "createToggle.request.unknown-value",
      says: "a value that is not an option, given or returned by an updater, changes nothing",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, toggle] = mount(() => library.createToggle<string>(["a", "b", "c"]));
        toggle("b");
        flush();
        toggle("unknown");
        flush();
        expect(value()).toBe("b");
        toggle(() => "unknown");
        flush();
        expect(value()).toBe("b");
      },
    },
    {
      id: "createToggle.request.undefined-option",
      says: "undefined as an option takes its place in the cycle, so toggle leaves it",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, toggle] = mount(() =>
          library.createToggle<string | undefined>(["a", undefined]),
        );
        const seen: (string | undefined)[] = [];
        for (let step = 0; step < 2; step += 1) {
          toggle();
          flush();
          seen.push(value());
        }
        expect(seen).toEqual([undefined, "a"]);
      },
    },
    {
      id: "createToggle.server.initial-value",
      says: "gives its first value on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const seen: string[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [value] = library.createToggle(["dark", "light"]);
            seen.push(value());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual(["dark"]);
      },
    },
  ],
};
