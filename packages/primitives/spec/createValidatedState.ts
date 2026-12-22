import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import type { ValidatedState } from "#/src/index.ts";

function shown<T>(state: ValidatedState<T>) {
  return [state.value(), state.lastValidValue(), state.valid()];
}

export const createValidatedStateSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createValidatedState.initial.judged",
      says: "starts at initialValue, judged by validate, and holds it as the last valid value only when it passes",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [valid] = mount(() =>
          library.createValidatedState("test", (text) => text === "test"),
        );
        const [invalid] = mount(() =>
          library.createValidatedState("test", (text) => text === "no"),
        );
        expect([shown(valid), shown(invalid)]).toEqual([
          ["test", "test", true],
          ["test", undefined, false],
        ]);
      },
    },
    {
      id: "createValidatedState.initial.verdict",
      says: "a boolean initialValidationState replaces the first verdict only, and not the last valid value",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const started = (initial: string, verdict: boolean) =>
          mount(() => library.createValidatedState(initial, (text) => text === "test", verdict));
        const [forcedValid, setValue] = started("other", true);
        const [forcedInvalid] = started("test", false);
        expect([shown(forcedValid), shown(forcedInvalid)]).toEqual([
          ["other", undefined, true],
          ["test", "test", false],
        ]);
        setValue("other");
        flush();
        expect(shown(forcedValid)).toEqual(["other", undefined, false]);
      },
    },
    {
      id: "createValidatedState.set.last-valid-value",
      says: "a value that fails keeps the last valid value through any run of them, and one that passes replaces it, told apart by Object.is",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [state, setValue] = mount(() =>
          library.createValidatedState("start", (text) => text.length > 3),
        );
        const seen: unknown[] = [];
        for (const text of ["no", "nor", "valid-again"]) {
          setValue(text);
          flush();
          seen.push(shown(state));
        }
        expect(seen).toEqual([
          ["no", "start", false],
          ["nor", "start", false],
          ["valid-again", "valid-again", true],
        ]);
        const [zero, setZero] = mount(() => library.createValidatedState(-0, () => true));
        setZero(0);
        flush();
        expect(shown(zero)).toEqual([0, 0, true]);
      },
    },
    {
      id: "createValidatedState.set.function-value",
      says: "a function set as the value is stored and judged, never called",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const named = (name: string) => () => calls.push(name);
        const [first, valid, invalid] = [named("first"), named("valid"), named("invalid")];
        const [state, setValue] = mount(() =>
          library.createValidatedState<() => number>(
            () => first,
            (value) => value !== invalid,
          ),
        );
        const seen: unknown[] = [];
        for (const next of [valid, invalid]) {
          setValue(next);
          flush();
          seen.push(shown(state));
        }
        expect(seen).toEqual([
          [valid, valid, true],
          [invalid, valid, false],
        ]);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createValidatedState.initial.function-value",
      says: "a function as initialValue is given in an accessor, and is stored without being called",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const calls: string[] = [];
        const formatter = (text: string) => {
          calls.push(text);
          return text;
        };
        const [state] = mount(() =>
          library.createValidatedState<typeof formatter>(
            () => formatter,
            () => true,
          ),
        );
        expect(state.value()).toBe(formatter);
        expect(state.lastValidValue()).toBe(formatter);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createValidatedState.server.initial-value",
      says: "gives its first value on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const seen: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [state] = library.createValidatedState("ab", (text) => text.length > 2);
            seen.push(shown(state));
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([["ab", undefined, false]]);
      },
    },
  ],
};
